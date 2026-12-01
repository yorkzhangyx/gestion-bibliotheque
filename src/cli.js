/**
 * Interface en ligne de commande.
 *
 * Le CLI reste volontairement simple : analyse des arguments, appel de la
 * couche metier, puis affichage formate. Toute la logique est testable via
 * `executer()` en injectant une fonction d'ecriture.
 */

import { Bibliotheque } from './bibliotheque.js';
import { JsonStore } from './store.js';
import { STATUT_DISPONIBLE, STATUT_EMPRUNTE } from './livre.js';

export const AIDE = `Gestion de bibliotheque - commandes disponibles

  node bin/biblio.js ajouter --titre "Titre" --auteur "Auteur" --annee 1999 [--isbn 1234567890]
  node bin/biblio.js lister [--disponibles | --empruntes]
  node bin/biblio.js rechercher <texte>
  node bin/biblio.js emprunter <identifiant> --par "Nom"
  node bin/biblio.js rendre <identifiant>
  node bin/biblio.js stats
  node bin/biblio.js aide

Options globales
  --fichier <chemin>   chemin du fichier de donnees (defaut : data/bibliotheque.json)
`;

/** Largeur maximale d'une colonne texte avant troncature. */
const LARGEUR_TITRE = 34;
const LARGEUR_AUTEUR = 22;

/**
 * Decoupe les arguments en positionnels et options `--cle valeur` / `--flag`.
 * @param {string[]} argv
 * @returns {{positionnels: string[], options: Record<string, string|boolean>}}
 */
export function analyserArguments(argv = []) {
  const positionnels = [];
  const options = {};

  for (let i = 0; i < argv.length; i += 1) {
    const argument = argv[i];
    if (argument.startsWith('--')) {
      const [cle, ...reste] = argument.slice(2).split('=');
      if (reste.length > 0) {
        options[cle] = reste.join('=');
      } else if (argv[i + 1] && !argv[i + 1].startsWith('--')) {
        options[cle] = argv[i + 1];
        i += 1;
      } else {
        options[cle] = true;
      }
    } else {
      positionnels.push(argument);
    }
  }

  return { positionnels, options };
}

/** @param {string} texte @param {number} max @returns {string} */
function tronquer(texte, max) {
  const valeur = String(texte ?? '');
  return valeur.length <= max ? valeur : `${valeur.slice(0, max - 3)}...`;
}

/**
 * Ne garde que les valeurs textuelles d'option : un drapeau sans valeur vaut
 * `true` cote analyseur et doit etre ignore (sinon il deviendrait "true").
 * @param {unknown} valeur
 * @returns {string|undefined}
 */
function valeurTexte(valeur) {
  return typeof valeur === 'string' ? valeur : undefined;
}

/** @param {string} statut @returns {string} */
function libelleStatut(statut) {
  return statut === STATUT_EMPRUNTE ? 'emprunte' : 'disponible';
}

/**
 * @param {Array<object>} livres
 * @returns {string}
 */
function tableau(livres) {
  if (livres.length === 0) return '  (aucun ouvrage)';

  const entetes = ['ID', 'Titre', 'Auteur', 'Annee', 'Statut', 'Emprunte par'];
  const lignes = livres.map((livre) => [
    livre.id.slice(0, 8),
    tronquer(livre.titre, LARGEUR_TITRE),
    tronquer(livre.auteur, LARGEUR_AUTEUR),
    String(livre.annee),
    libelleStatut(livre.statut),
    livre.empruntePar ?? '-',
  ]);

  const largeurs = entetes.map((entete, i) => Math.max(
    entete.length,
    ...lignes.map((ligne) => ligne[i].length),
  ));

  const formater = (cellules) => cellules
    .map((cellule, i) => cellule.padEnd(largeurs[i]))
    .join('  ')
    .trimEnd();

  const separateur = largeurs.map((largeur) => '-'.repeat(largeur)).join('  ');

  return [
    `  ${formater(entetes)}`,
    `  ${separateur}`,
    ...lignes.map((ligne) => `  ${formater(ligne)}`),
  ].join('\n');
}

/**
 * Execute une commande.
 *
 * @param {string[]} argv arguments (sans node ni le nom du script)
 * @param {{ecrire?: (texte: string) => void, cheminDonnees?: string}} [contexte]
 * @returns {Promise<number>} code de sortie
 */
export async function executer(argv = [], contexte = {}) {
  const { ecrire = (texte) => console.log(texte), cheminDonnees } = contexte;
  const { positionnels, options } = analyserArguments(argv);
  const commande = (positionnels[0] ?? 'aide').toLowerCase();

  const fichier = String(
    valeurTexte(options.fichier) ?? process.env.BIBLIO_FICHIER ?? cheminDonnees ?? 'data/bibliotheque.json',
  );

  if (['aide', 'help', '--help', '-h'].includes(commande)) {
    ecrire(AIDE);
    return 0;
  }

  const bibliotheque = await new Bibliotheque(new JsonStore(fichier)).charger();

  try {
    switch (commande) {
      case 'ajouter': {
        const livre = await bibliotheque.ajouterLivre({
          titre: valeurTexte(options.titre),
          auteur: valeurTexte(options.auteur),
          annee: valeurTexte(options.annee),
          isbn: valeurTexte(options.isbn) ?? null,
        });
        ecrire(`Ouvrage ajoute : "${livre.titre}" (${livre.id.slice(0, 8)}).`);
        return 0;
      }

      case 'lister': {
        let statut = null;
        if (options.disponibles) statut = STATUT_DISPONIBLE;
        if (options.empruntes) statut = STATUT_EMPRUNTE;

        const livres = bibliotheque.listerLivres({ statut });
        ecrire(tableau(livres));
        ecrire(`\n  ${livres.length} ouvrage(s) affiche(s).`);
        return 0;
      }

      case 'rechercher': {
        const texte = positionnels.slice(1).join(' ');
        if (!texte) {
          ecrire('Usage : biblio rechercher <texte>');
          return 1;
        }
        const resultats = bibliotheque.rechercher(texte);
        ecrire(tableau(resultats));
        ecrire(`\n  ${resultats.length} resultat(s) pour "${texte}".`);
        return 0;
      }

      case 'emprunter': {
        const id = positionnels[1];
        if (!id) {
          ecrire('Usage : biblio emprunter <identifiant> --par "Nom"');
          return 1;
        }
        const livre = await bibliotheque.emprunter(id, valeurTexte(options.par) ?? '');
        ecrire(`"${livre.titre}" emprunte par ${livre.empruntePar}.`);
        return 0;
      }

      case 'rendre':
      case 'retourner': {
        const id = positionnels[1];
        if (!id) {
          ecrire('Usage : biblio rendre <identifiant>');
          return 1;
        }
        const livre = await bibliotheque.retourner(id);
        ecrire(`"${livre.titre}" est de nouveau disponible.`);
        return 0;
      }

      case 'stats': {
        const { total, disponibles, empruntes, auteurs } = bibliotheque.statistiques();
        ecrire('Statistiques de la bibliotheque');
        ecrire(`  Ouvrages      : ${total}`);
        ecrire(`  Disponibles   : ${disponibles}`);
        ecrire(`  Empruntes     : ${empruntes}`);
        ecrire(`  Auteurs       : ${auteurs}`);
        return 0;
      }

      default:
        ecrire(`Commande inconnue : "${commande}". Utilisez "aide" pour la liste des commandes.`);
        return 1;
    }
  } catch (erreur) {
    ecrire(`Erreur : ${erreur.message}`);
    return 1;
  }
}
