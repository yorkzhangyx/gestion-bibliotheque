#!/usr/bin/env node
/**
 * Point d'entree de l'application.
 *
 * Usage : node bin/biblio.js <commande> [options]
 */

import { executer } from '../src/cli.js';

try {
  const code = await executer(process.argv.slice(2));
  process.exitCode = code;
} catch (erreur) {
  console.error(`Erreur inattendue : ${erreur.message}`);
  process.exitCode = 1;
}
