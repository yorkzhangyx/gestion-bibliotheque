/**
 * Tests de la couche metier : persistance, recherche, emprunts et statistiques.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Bibliotheque } from '../src/bibliotheque.js';
import { JsonStore } from '../src/store.js';

/** Cree une bibliotheque isolee sur un fichier temporaire. */
async function bibliothequeTemporaire(t) {
  const dossier = await mkdtemp(join(tmpdir(), 'biblio-test-'));
  t.after(async () => {
    await rm(dossier, { recursive: true, force: true });
  });
  const fichier = join(dossier, 'catalogue.json');
  const bibliotheque = await new Bibliotheque(new JsonStore(fichier)).charger();
  return { bibliotheque, fichier };
}

test('ajoute un livre et le persiste sur disque', async (t) => {
  const { bibliotheque, fichier } = await bibliothequeTemporaire(t);

  const livre = await bibliotheque.ajouterLivre({
    titre: 'Dune', auteur: 'Frank Herbert', annee: 1965,
  });
  assert.equal(livre.titre, 'Dune');

  // Relecture depuis le disque : le catalogue doit contenir l'ouvrage.
  const relue = await new Bibliotheque(new JsonStore(fichier)).charger();
  assert.equal(relue.livres.length, 1);
  assert.equal(relue.livres[0].titre, 'Dune');
});

test('refuse un doublon d ISBN', async (t) => {
  const { bibliotheque } = await bibliothequeTemporaire(t);

  await bibliotheque.ajouterLivre({
    titre: 'Dune', auteur: 'Frank Herbert', annee: 1965, isbn: '9780441013593',
  });

  await assert.rejects(
    () => bibliotheque.ajouterLivre({
      titre: 'Dune Messiah', auteur: 'Frank Herbert', annee: 1969, isbn: '978-0-441-01359-3',
    }),
    /existe deja/i,
  );
  assert.equal(bibliotheque.livres.length, 1);
});

test('liste et filtre par statut', async (t) => {
  const { bibliotheque } = await bibliothequeTemporaire(t);

  await bibliotheque.ajouterLivre({ titre: 'A', auteur: 'X', annee: 2000 });
  const b = await bibliotheque.ajouterLivre({ titre: 'B', auteur: 'Y', annee: 2001 });
  await bibliotheque.emprunter(b.id, 'Marie');

  assert.equal(bibliotheque.listerLivres().length, 2);
  assert.equal(bibliotheque.listerLivres({ statut: 'disponible' }).length, 1);
  assert.equal(bibliotheque.listerLivres({ statut: 'emprunte' }).length, 1);
});

test('recherche sans tenir compte de la casse ni des accents', async (t) => {
  const { bibliotheque } = await bibliothequeTemporaire(t);

  await bibliotheque.ajouterLivre({ titre: 'Cafe au lait', auteur: 'Jean Dupont', annee: 2001 });
  await bibliotheque.ajouterLivre({ titre: 'Les Miserables', auteur: 'Victor Hugo', annee: 1862 });

  assert.equal(bibliotheque.rechercher('cafe').length, 1);
  assert.equal(bibliotheque.rechercher('CAFE').length, 1);
  assert.equal(bibliotheque.rechercher('miserables').length, 1);
  assert.equal(bibliotheque.rechercher('hugo').length, 1);
  assert.equal(bibliotheque.rechercher('introuvable').length, 0);
  assert.equal(bibliotheque.rechercher('   ').length, 0);
});

test('emprunte puis retourne un ouvrage', async (t) => {
  const { bibliotheque } = await bibliothequeTemporaire(t);
  const livre = await bibliotheque.ajouterLivre({ titre: 'Dune', auteur: 'F. H.', annee: 1965 });

  const emprunte = await bibliotheque.emprunter(livre.id, 'Marie');
  assert.equal(emprunte.statut, 'emprunte');
  assert.equal(emprunte.empruntePar, 'Marie');
  assert.ok(emprunte.dateEmprunt);

  const rendu = await bibliotheque.retourner(livre.id);
  assert.equal(rendu.statut, 'disponible');
  assert.equal(rendu.empruntePar, null);
  assert.equal(rendu.dateEmprunt, null);
});

test('refuse un second emprunt du meme ouvrage', async (t) => {
  const { bibliotheque } = await bibliothequeTemporaire(t);
  const livre = await bibliotheque.ajouterLivre({ titre: 'Dune', auteur: 'F. H.', annee: 1965 });

  await bibliotheque.emprunter(livre.id, 'Marie');
  await assert.rejects(() => bibliotheque.emprunter(livre.id, 'Paul'), /deja emprunte/i);
});

test('refuse un emprunt sans nom d emprunteur', async (t) => {
  const { bibliotheque } = await bibliothequeTemporaire(t);
  const livre = await bibliotheque.ajouterLivre({ titre: 'Dune', auteur: 'F. H.', annee: 1965 });

  await assert.rejects(() => bibliotheque.emprunter(livre.id, '   '), /emprunteur/i);
});

test('refuse le retour d un ouvrage non emprunte', async (t) => {
  const { bibliotheque } = await bibliothequeTemporaire(t);
  const livre = await bibliotheque.ajouterLivre({ titre: 'Dune', auteur: 'F. H.', annee: 1965 });

  await assert.rejects(() => bibliotheque.retourner(livre.id), /pas en cours d.emprunt/i);
});

test('retrouve un ouvrage par prefixe d identifiant', async (t) => {
  const { bibliotheque } = await bibliothequeTemporaire(t);
  const livre = await bibliotheque.ajouterLivre({ titre: 'Dune', auteur: 'F. H.', annee: 1965 });

  assert.equal(bibliotheque.trouverParId(livre.id.slice(0, 8)).id, livre.id);
  assert.throws(() => bibliotheque.trouverParId('inconnu'), /Aucun ouvrage/i);
});

test('calcule les statistiques du fonds', async (t) => {
  const { bibliotheque } = await bibliothequeTemporaire(t);

  await bibliotheque.ajouterLivre({ titre: 'A', auteur: 'Victor Hugo', annee: 1862 });
  await bibliotheque.ajouterLivre({ titre: 'B', auteur: 'Victor Hugo', annee: 1874 });
  const c = await bibliotheque.ajouterLivre({ titre: 'C', auteur: 'Emile Zola', annee: 1885 });
  await bibliotheque.emprunter(c.id, 'Marie');

  assert.deepEqual(bibliotheque.statistiques(), {
    total: 3, disponibles: 2, empruntes: 1, auteurs: 2,
  });
});
