/**
 * Tests de l'interface en ligne de commande : analyse des arguments et
 * messages d'erreur, sans dependre du terminal.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { analyserArguments, executer } from '../src/cli.js';

/** Capture les lignes ecrites par le CLI. */
async function capturer(argv, dossierDonnees) {
  const lignes = [];
  const code = await executer(argv, {
    ecrire: (texte) => lignes.push(String(texte)),
    cheminDonnees: join(dossierDonnees, 'catalogue.json'),
  });
  return { code, sortie: lignes.join('\n') };
}

test('analyse les options avec et sans valeur', () => {
  const { positionnels, options } = analyserArguments([
    'ajouter', '--titre', 'Dune', '--annee=1965', '--disponibles',
  ]);

  assert.deepEqual(positionnels, ['ajouter']);
  assert.equal(options.titre, 'Dune');
  assert.equal(options.annee, '1965');
  assert.equal(options.disponibles, true);
});

test('affiche l aide et renvoie 0', async () => {
  const { code, sortie } = await capturer(['aide'], await mkdtemp(join(tmpdir(), 'cli-')));
  assert.equal(code, 0);
  assert.match(sortie, /commandes disponibles/i);
  assert.match(sortie, /emprunter/);
});

test('ajoute un ouvrage puis le liste', async (t) => {
  const dossier = await mkdtemp(join(tmpdir(), 'cli-'));
  t.after(async () => rm(dossier, { recursive: true, force: true }));

  const ajout = await capturer(
    ['ajouter', '--titre', 'Dune', '--auteur', 'Frank Herbert', '--annee', '1965'],
    dossier,
  );
  assert.equal(ajout.code, 0);
  assert.match(ajout.sortie, /Ouvrage ajoute/);

  const liste = await capturer(['lister'], dossier);
  assert.equal(liste.code, 0);
  assert.match(liste.sortie, /Dune/);
  assert.match(liste.sortie, /1 ouvrage\(s\) affiche\(s\)/);
});

test('renvoie 1 et un message clair si le titre manque', async (t) => {
  const dossier = await mkdtemp(join(tmpdir(), 'cli-'));
  t.after(async () => rm(dossier, { recursive: true, force: true }));

  const { code, sortie } = await capturer(['ajouter', '--auteur', 'Anonyme', '--annee', '2000'], dossier);
  assert.equal(code, 1);
  assert.match(sortie, /Le titre est obligatoire/);
});

test('renvoie 1 sur une commande inconnue', async (t) => {
  const dossier = await mkdtemp(join(tmpdir(), 'cli-'));
  t.after(async () => rm(dossier, { recursive: true, force: true }));

  const { code, sortie } = await capturer(['exploser'], dossier);
  assert.equal(code, 1);
  assert.match(sortie, /Commande inconnue/);
});
