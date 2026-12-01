/**
 * Persistance du catalogue dans un fichier JSON local.
 *
 * L'ecriture est dite « atomique » : on ecrit d'abord dans un fichier temporaire
 * puis on le renomme. Ainsi, une coupure pendant l'ecriture ne laisse jamais un
 * fichier JSON tronque (le fichier precedent reste valide).
 */

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export class JsonStore {
  /** @type {string} */
  #chemin;

  /**
   * @param {string} chemin chemin du fichier JSON (relatif ou absolu).
   */
  constructor(chemin) {
    if (!chemin) throw new Error('Le chemin du fichier de donnees est obligatoire.');
    this.#chemin = chemin;
  }

  /** @returns {string} */
  get chemin() {
    return this.#chemin;
  }

  /**
   * Charge le catalogue. Si le fichier n'existe pas encore, renvoie une
   * bibliotheque vide (premier lancement).
   *
   * @returns {Promise<{livres: Array<object>}>}
   */
  async charger() {
    try {
      const brut = await readFile(this.#chemin, 'utf8');
      const donnees = JSON.parse(brut);
      if (!donnees || !Array.isArray(donnees.livres)) {
        throw new Error(`Fichier de donnees invalide : ${this.#chemin}`);
      }
      return donnees;
    } catch (erreur) {
      if (erreur.code === 'ENOENT') {
        return { livres: [] };
      }
      throw erreur;
    }
  }

  /**
   * Sauvegarde le catalogue de facon atomique.
   *
   * @param {{livres: Array<object>}} donnees
   * @returns {Promise<void>}
   */
  async sauvegarder(donnees) {
    const dossier = dirname(this.#chemin);
    await mkdir(dossier, { recursive: true });

    const temporaire = `${this.#chemin}.tmp`;
    const contenu = `${JSON.stringify(donnees, null, 2)}\n`;
    await writeFile(temporaire, contenu, 'utf8');
    await rename(temporaire, this.#chemin);
  }
}
