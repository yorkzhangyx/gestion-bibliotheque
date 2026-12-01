# Gestion de bibliotheque — application en ligne de commande

Projet realise dans le cadre du TP « Utiliser GitHub pour gerer et suivre un projet
informatique ».

## Contexte

Une petite bibliotheque de quartier gere son fonds documentaire dans un cahier
papier : les prets ne sont pas traces et il est impossible de savoir rapidement
quels ouvrages sont disponibles. Ce projet propose un outil en ligne de commande,
leger et sans dependance, permettant de tenir ce catalogue a jour et de suivre
les emprunts.

## Objectifs

- Centraliser le catalogue (titre, auteur, annee, ISBN) dans un fichier unique.
- Connaitre a tout moment la disponibilite de chaque ouvrage.
- Enregistrer les emprunts et les retours avec le nom de l'emprunteur.
- Retrouver un ouvrage par une recherche libre (titre, auteur, ISBN).
- Offrir des statistiques simples sur l'etat du fonds.

## Fonctionnalites (avancement)

- [ ] Modele de donnees `Livre` et validation des saisies
- [ ] Persistance JSON du catalogue
- [ ] Operations metier : ajout, liste, recherche, emprunt, retour, statistiques
- [ ] Interface en ligne de commande
- [ ] Tests automatises

## Technologies utilisees

| Element | Choix |
|---|---|
| Langage | JavaScript (ES modules) |
| Execution | Node.js 20+ |
| Persistance | Fichier JSON local (atomic write) |
| Tests | `node:test` + `node:assert` (bibliotheque standard) |
| Dependances | Aucune |

## Installation

```bash
git clone <url-du-depot>
cd gestion-bibliotheque
node --version   # doit afficher v20 ou plus
```

## Utilisation

```bash
node bin/biblio.js aide
```

## Tests

```bash
npm test
```
