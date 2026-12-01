/**
 * Modele metier : un livre du catalogue.
 *
 * Un livre est immuable sur ses donnees bibliographiques (titre, auteur, annee,
 * ISBN) mais son statut de pret evolue : `disponible` ou `emprunte`.
 */

import { randomUUID } from 'node:crypto';

export const STATUT_DISPONIBLE = 'disponible';
export const STATUT_EMPRUNTE = 'emprunte';

/** Annee de publication minimale acceptee (avant l'imprimerie, aucun sens ici). */
const ANNEE_MIN = 1400;

/**
 * Supprime les espaces superflus et normalise les espaces internes.
 * @param {unknown} valeur
 * @returns {string}
 */
export function nettoyerTexte(valeur) {
  return String(valeur ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalise un ISBN : suppression des tirets et des espaces.
 * @param {unknown} isbn
 * @returns {string|null} ISBN a 10 ou 13 chiffres, ou null si absent/invalide.
 */
export function normaliserIsbn(isbn) {
  if (isbn === null || isbn === undefined || String(isbn).trim() === '') return null;
  const chiffres = String(isbn).replace(/[-\s]/g, '');
  return /^\d{10}$|^\d{13}$/.test(chiffres) ? chiffres : null;
}

/**
 * Cree un livre valide a partir d'une saisie utilisateur.
 *
 * @param {{titre?: string, auteur?: string, annee?: number|string, isbn?: string|null}} infos
 * @returns {{id: string, titre: string, auteur: string, annee: number, isbn: string|null,
 *            statut: string, empruntePar: string|null, dateEmprunt: string|null}}
 * @throws {Error} si une donnee est manquante ou invalide.
 */
export function creerLivre({ titre, auteur, annee, isbn = null } = {}) {
  const titreNettoye = nettoyerTexte(titre);
  if (!titreNettoye) {
    throw new Error('Le titre est obligatoire.');
  }

  const auteurNettoye = nettoyerTexte(auteur);
  if (!auteurNettoye) {
    throw new Error("L'auteur est obligatoire.");
  }

  const anneeNum = Number(annee);
  const anneeMax = new Date().getFullYear() + 1;
  if (!Number.isInteger(anneeNum) || anneeNum < ANNEE_MIN || anneeNum > anneeMax) {
    throw new Error(`L'annee doit etre un entier compris entre ${ANNEE_MIN} et ${anneeMax}.`);
  }

  const isbnNettoye = normaliserIsbn(isbn);
  if (String(isbn ?? '').trim() !== '' && isbnNettoye === null) {
    throw new Error("L'ISBN doit contenir 10 ou 13 chiffres (tirets acceptes).");
  }

  return {
    id: randomUUID(),
    titre: titreNettoye,
    auteur: auteurNettoye,
    annee: anneeNum,
    isbn: isbnNettoye,
    statut: STATUT_DISPONIBLE,
    empruntePar: null,
    dateEmprunt: null,
  };
}
