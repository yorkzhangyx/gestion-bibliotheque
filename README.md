# Gestion de bibliothèque — application en ligne de commande

Projet réalisé dans le cadre du TP **« Utiliser GitHub pour gérer et suivre un projet
informatique »**.

[![Tests](https://img.shields.io/badge/tests-24%20%2F%2024-brightgreen)](#tests)
[![Node](https://img.shields.io/badge/node-%E2%89%A520-brightgreen)](#technologies-utilisées)
[![Dépendances](https://img.shields.io/badge/d%C3%A9pendances-0-blue)](#technologies-utilisées)

---

## Contexte

Une petite bibliothèque de quartier gère son fonds documentaire dans un cahier papier :
les prêts ne sont pas tracés et il est impossible de savoir rapidement quels ouvrages
sont disponibles. Ce projet propose un outil en ligne de commande, léger et sans
dépendance, permettant de tenir ce catalogue à jour et de suivre les emprunts.

Le projet sert aussi de support concret à la mise en pratique de Git et GitHub :
chaque étape de développement correspond à un commit identifiable.

## Objectifs

- **Centraliser** le catalogue (titre, auteur, année, ISBN) dans un fichier unique.
- **Connaître à tout moment** la disponibilité de chaque ouvrage.
- **Tracer les prêts** : qui a emprunté quoi, et depuis quand.
- **Retrouver un ouvrage** par une recherche libre (titre, auteur, ISBN), insensible
  à la casse et aux accents.
- **Obtenir des statistiques** simples sur l'état du fonds.
- **Garantir l'intégrité des données** : validation des saisies, refus des doublons,
  écriture atomique du fichier de sauvegarde.

## Fonctionnalités réalisées

| Commande | Description |
|---|---|
| `ajouter` | Ajoute un ouvrage avec validation (titre, auteur, année, ISBN optionnel) et refus des doublons d'ISBN |
| `lister` | Affiche le catalogue sous forme de tableau, avec filtre `--disponibles` / `--empruntes` |
| `rechercher` | Recherche libre sur le titre, l'auteur et l'ISBN, sans tenir compte de la casse ni des accents |
| `emprunter` | Enregistre un prêt avec le nom de l'emprunteur et horodate l'opération |
| `rendre` | Enregistre le retour et remet l'ouvrage à disposition |
| `stats` | Nombre d'ouvrages, de disponibles, d'empruntés et d'auteurs distincts |
| `aide` | Affiche l'aide et la liste des commandes |

Détails d'implémentation :

- **Validation stricte** : titre et auteur obligatoires, année entière comprise entre
  1400 et l'année courante + 1, ISBN à 10 ou 13 chiffres (tirets acceptés).
- **Identifiants courts** : chaque ouvrage reçoit un UUID ; les commandes acceptent un
  préfixe de 8 caractères, plus lisible qu'un identifiant complet.
- **Persistance atomique** : écriture dans un fichier `.tmp` puis renommage, afin de ne
  jamais laisser un JSON tronqué en cas d'interruption.
- **Messages d'erreur explicites** : chaque refus métier explique la règle enfreinte.

## Technologies utilisées

| Élément | Choix | Pourquoi |
|---|---|---|
| Langage | JavaScript (ES modules) | Aucune compilation, lisible, adapté à un TP |
| Exécution | Node.js 20 ou plus | Runtime unique, déjà disponible sur les postes du lycée |
| Persistance | Fichier JSON local | Suffisant pour un fonds de quelques milliers d'ouvrages, zéro installation |
| Tests | `node:test` + `node:assert` | Bibliothèque standard : pas de dépendance externe |
| Interface | Ligne de commande | Léger, scriptable, sans interface graphique à maintenir |
| Versionnage | Git + GitHub | Suivi de l'évolution, historique et collaboration |

**Aucune dépendance externe** : le projet ne nécessite pas de `npm install`.

## Installation

```bash
git clone https://github.com/yorkzhangyx/gestion-bibliotheque.git
cd gestion-bibliotheque
node --version   # doit afficher v20 ou plus
```

## Utilisation

```bash
# Ajouter un ouvrage
node bin/biblio.js ajouter --titre "Le Petit Prince" \
  --auteur "Antoine de Saint-Exupery" --annee 1943 --isbn 978-2-07-061275-8

# Consulter le catalogue
node bin/biblio.js lister
node bin/biblio.js lister --disponibles

# Rechercher
node bin/biblio.js rechercher hugo

# Prêter puis récupérer un ouvrage
node bin/biblio.js emprunter a47b1dfc --par "Marie"
node bin/biblio.js rendre a47b1dfc

# Statistiques
node bin/biblio.js stats
```

Exemple de sortie :

```text
$ node bin/biblio.js lister
  ID        Titre            Auteur                  Annee  Statut      Emprunte par
  --------  ---------------  ----------------------  -----  ----------  ------------
  8ed6dae1  Le Petit Prince  Antoine de Saint-Ex...  1943   disponible  -
  a47b1dfc  1984             George Orwell           1949   emprunte    Marie

  2 ouvrage(s) affiche(s).
```

## Structure du projet

```text
gestion-bibliotheque/
├── bin/
│   └── biblio.js            # point d'entrée (shebang)
├── src/
│   ├── livre.js             # modèle Livre + validation
│   ├── store.js             # persistance JSON atomique
│   ├── bibliotheque.js      # règles métier (prêt, retour, recherche, stats)
│   ├── cli.js               # analyse des arguments et affichage
│   └── algo/                # version algorithmique (AlgoBox)
│       ├── gestion_prets.algo
│       └── emprunt_retour.algo
├── test/
│   ├── livre.test.js
│   ├── bibliotheque.test.js
│   └── cli.test.js
├── data/                    # catalogue généré (ignoré par Git)
├── docs/
│   └── historique-commits.png
├── .gitignore
├── package.json
└── README.md
```

Le code est séparé en couches : le modèle ne connaît pas le stockage, la logique métier
ne connaît pas la ligne de commande. Cette séparation rend chaque couche testable
isolément.

## Tests

```bash
npm test
```

```text
ℹ tests 24
ℹ pass 24
ℹ fail 0
```

Les tests couvrent : validation du modèle, normalisation de l'ISBN, persistance et
relecture, refus des doublons, filtres de liste, recherche insensible aux accents,
cycle emprunt/retour, cas d'erreur (double prêt, nom vide, retour impossible) et
analyse des arguments du CLI.

## Version AlgoBox (sources `.algo`)

Le dossier `src/algo/` contient deux algorithmes au **format natif d'AlgoBox**
(fichiers XML `.algo`), conformément au format de rendu demandé :

| Fichier | Contenu |
|---|---|
| `gestion_prets.algo` | Saisie des ouvrages d'un fonds, contrôle du titre (`titre.length`), total / moyenne / maximum des prêts et comptage des ouvrages jamais empruntés |
| `emprunt_retour.algo` | Machine à états d'un ouvrage : emprunt, retour, consultation de l'état, refus du double emprunt et du retour impossible |

**Comment ouvrir et exécuter :**

1. Lancer AlgoBox.
2. `Fichier → Ouvrir` puis sélectionner le fichier `.algo` (le filtre peut être sur
   `.alg` : taper le nom complet du fichier dans la zone « Nom du fichier »).
3. Cliquer sur **Tester** (bouton ▶ de la barre d'outils), puis sur
   **Lancer Algorithme** dans la fenêtre de test : la console affiche les questions
   et attend les saisies (`LIRE`).

Les deux programmes ont été ouverts et exécutés dans AlgoBox 1.2.0 pour vérification.
Ils n'utilisent que les types du logiciel (`NOMBRE`, `CHAINE`) et les structures
`SI / SINON`, `POUR`, `TANT_QUE`, `LIRE`, `AFFICHER` — AlgoBox ne proposant pas de
tableaux de chaînes, le catalogue complet (titres, auteurs, ISBN) est géré par
l'application JavaScript, et les algorithmes ci-dessus en reprennent les règles
calculables.

## Historique des commits

Vue GitHub du dépôt : <https://github.com/yorkzhangyx/gestion-bibliotheque/commits/main>

![Historique des commits sur GitHub](docs/historique-github.png)

Capture équivalente en terminal (`git log --graph --oneline --decorate --all`) :

![Historique des commits en terminal](docs/historique-commits.png)

Le développement a été découpé en étapes, chacune avec un message de commit explicite :

1. `chore` — initialisation du dépôt et de la structure
2. `feat` — modèle `Livre` et validation
3. `feat` — persistance JSON avec écriture atomique
4. `feat` — opérations métier
5. `feat` — interface en ligne de commande
6. `test` — couverture des règles métier
7. `docs` — documentation finale
8. `docs` — capture de l'historique des commits

## Démarche Git

- Une branche `main` unique, des commits petits et thématiques.
- Messages au format `type: description` (`feat`, `test`, `docs`, `chore`).
- Chaque commit laisse le projet dans un état cohérent (les tests passent).
- Dépôt distant : `origin` → <https://github.com/yorkzhangyx/gestion-bibliotheque.git>

## Pistes d'amélioration

- Export CSV du catalogue.
- Date de retour prévue et alerte de retard.
- Gestion de plusieurs exemplaires d'un même ouvrage.
- Import depuis un fichier CSV existant.

## Auteur

Projet de TP — *Gestion de bibliothèque* — [@yorkzhangyx](https://github.com/yorkzhangyx)
