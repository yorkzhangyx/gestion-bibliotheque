/**
 * Logique metier de la bibliotheque : ajout, consultation, recherche,
 * emprunt, retour et statistiques.
 *
 * Cette classe ne connait ni la ligne de commande ni le format de stockage :
 * elle recoit un `store` (voir src/store.js) et applique les regles metier.
 */

import { creerLivre, STATUT_DISPONIBLE, STATUT_EMPRUNTE } from './livre.js';

export class Bibliotheque {
  /** @type {import('./store.js').JsonStore} */
  #store;

  /** @type {Array<object>} */
  #livres = [];

  /**
   * @param {import('./store.js').JsonStore} store
   */
  constructor(store) {
    if (!store) throw new Error('Un store de persistance est requis.');
    this.#store = store;
  }

  /**
   * Charge le catalogue depuis le stockage.
   * @returns {Promise<this>}
   */
  async charger() {
    const donnees = await this.#store.charger();
    this.#livres = donnees.livres;
    return this;
  }

  /** @returns {Array<object>} copie defensive du catalogue */
  get livres() {
    return [...this.#livres];
  }

  /**
   * Normalise un texte pour une recherche insensible a la casse et aux accents.
   * @param {unknown} texte
   * @returns {string}
   */
  static normaliser(texte) {
    return String(texte ?? '')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .trim();
  }

  /**
   * Ajoute un livre apres validation.
   * @param {{titre: string, auteur: string, annee: number|string, isbn?: string|null}} infos
   * @returns {Promise<object>} le livre cree
   */
  async ajouterLivre(infos) {
    const livre = creerLivre(infos);

    if (livre.isbn) {
      const doublon = this.#livres.find((l) => l.isbn === livre.isbn);
      if (doublon) {
        throw new Error(`Un ouvrage avec l'ISBN ${livre.isbn} existe deja : "${doublon.titre}".`);
      }
    }

    this.#livres.push(livre);
    await this.#persister();
    return livre;
  }

  /**
   * Liste les livres, eventuellement filtres par statut.
   * @param {{statut?: string|null}} [options]
   * @returns {Array<object>}
   */
  listerLivres({ statut = null } = {}) {
    if (!statut) return [...this.#livres];
    return this.#livres.filter((l) => l.statut === statut);
  }

  /**
   * Recherche libre sur le titre, l'auteur et l'ISBN.
   * @param {string} texte
   * @returns {Array<object>}
   */
  rechercher(texte) {
    const requete = Bibliotheque.normaliser(texte);
    if (!requete) return [];
    return this.#livres.filter((livre) => {
      const cible = Bibliotheque.normaliser(`${livre.titre} ${livre.auteur} ${livre.isbn ?? ''}`);
      return cible.includes(requete);
    });
  }

  /**
   * Retrouve un livre par son identifiant (ou un prefixe d'identifiant).
   * @param {string} id
   * @returns {object}
   */
  trouverParId(id) {
    const recherche = String(id ?? '').trim().toLowerCase();
    if (!recherche) throw new Error('Identifiant manquant.');

    const livre = this.#livres.find((l) => l.id.toLowerCase() === recherche)
      ?? this.#livres.find((l) => l.id.toLowerCase().startsWith(recherche));

    if (!livre) throw new Error(`Aucun ouvrage ne correspond a l'identifiant "${id}".`);
    return livre;
  }

  /**
   * Enregistre un emprunt.
   * @param {string} id
   * @param {string} empruntePar
   * @returns {Promise<object>}
   */
  async emprunter(id, empruntePar) {
    const livre = this.trouverParId(id);
    const nom = String(empruntePar ?? '').replace(/\s+/g, ' ').trim();

    if (livre.statut === STATUT_EMPRUNTE) {
      throw new Error(`"${livre.titre}" est deja emprunte par ${livre.empruntePar}.`);
    }
    if (!nom) {
      throw new Error("Le nom de l'emprunteur est obligatoire.");
    }

    livre.statut = STATUT_EMPRUNTE;
    livre.empruntePar = nom;
    livre.dateEmprunt = new Date().toISOString();
    await this.#persister();
    return livre;
  }

  /**
   * Enregistre le retour d'un ouvrage.
   * @param {string} id
   * @returns {Promise<object>}
   */
  async retourner(id) {
    const livre = this.trouverParId(id);
    if (livre.statut !== STATUT_EMPRUNTE) {
      throw new Error(`"${livre.titre}" n'est pas en cours d'emprunt.`);
    }

    livre.statut = STATUT_DISPONIBLE;
    livre.empruntePar = null;
    livre.dateEmprunt = null;
    await this.#persister();
    return livre;
  }

  /**
   * Statistiques d'ensemble.
   * @returns {{total: number, disponibles: number, empruntes: number, auteurs: number}}
   */
  statistiques() {
    const total = this.#livres.length;
    const empruntes = this.#livres.filter((l) => l.statut === STATUT_EMPRUNTE).length;
    const auteurs = new Set(
      this.#livres.map((l) => Bibliotheque.normaliser(l.auteur)).filter(Boolean),
    );
    return { total, disponibles: total - empruntes, empruntes, auteurs: auteurs.size };
  }

  /**
   * Persiste l'etat courant.
   * @returns {Promise<void>}
   */
  async #persister() {
    await this.#store.sauvegarder({ livres: this.#livres });
  }
}
