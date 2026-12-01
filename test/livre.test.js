/**
 * Tests du modele Livre : validation des saisies et normalisation.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { creerLivre, normaliserIsbn, nettoyerTexte } from '../src/livre.js';

test('cree un livre valide en nettoyant les espaces', () => {
  const livre = creerLivre({
    titre: '  Le   Petit Prince ',
    auteur: ' Antoine  de Saint-Exupery ',
    annee: '1943',
  });

  assert.equal(livre.titre, 'Le Petit Prince');
  assert.equal(livre.auteur, 'Antoine de Saint-Exupery');
  assert.equal(livre.annee, 1943);
  assert.equal(livre.statut, 'disponible');
  assert.equal(livre.empruntePar, null);
  assert.match(livre.id, /^[0-9a-f-]{36}$/);
});

test('normalise un ISBN saisi avec des tirets', () => {
  const livre = creerLivre({
    titre: 'Dune',
    auteur: 'Frank Herbert',
    annee: 1965,
    isbn: '978-2-07-061275-8',
  });

  assert.equal(livre.isbn, '9782070612758');
});

test('accepte un livre sans ISBN', () => {
  const livre = creerLivre({ titre: 'Sans ISBN', auteur: 'Anonyme', annee: 2000, isbn: null });
  assert.equal(livre.isbn, null);
});

test('refuse un titre vide', () => {
  assert.throws(
    () => creerLivre({ titre: '   ', auteur: 'Quelqu un', annee: 2000 }),
    /titre est obligatoire/i,
  );
});

test('refuse un auteur vide', () => {
  assert.throws(
    () => creerLivre({ titre: 'Titre', auteur: '', annee: 2000 }),
    /auteur est obligatoire/i,
  );
});

test('refuse une annee non entiere ou hors bornes', () => {
  assert.throws(() => creerLivre({ titre: 'T', auteur: 'A', annee: 1999.5 }), /annee/i);
  assert.throws(() => creerLivre({ titre: 'T', auteur: 'A', annee: 1300 }), /annee/i);
  assert.throws(
    () => creerLivre({ titre: 'T', auteur: 'A', annee: new Date().getFullYear() + 5 }),
    /annee/i,
  );
});

test('refuse un ISBN de longueur invalide', () => {
  assert.throws(
    () => creerLivre({ titre: 'T', auteur: 'A', annee: 2000, isbn: '12345' }),
    /ISBN/i,
  );
});

test('normaliserIsbn renvoie null pour une valeur absente ou invalide', () => {
  assert.equal(normaliserIsbn(null), null);
  assert.equal(normaliserIsbn('   '), null);
  assert.equal(normaliserIsbn('abc'), null);
  assert.equal(normaliserIsbn('2-07-061275-8'), '2070612758');
});

test('nettoyerTexte compresse les espaces', () => {
  assert.equal(nettoyerTexte('  a   b  '), 'a b');
  assert.equal(nettoyerTexte(null), '');
});
