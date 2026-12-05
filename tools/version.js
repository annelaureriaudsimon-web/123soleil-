/* tools/version.js — v3.0.1 : le numéro de version collé aux fichiers du jeu dans index.html (« ?v=3.0.1 »).
   Pourquoi : GitHub Pages dit aux navigateurs de garder chaque fichier 10 minutes. Juste après une mise à jour, un
   simple rechargement de la page reprenait les anciens scripts (encore « frais ») : on voyait l'ancienne version.
   Avec « ?v= », la nouvelle page demande de nouvelles adresses : un rechargement suffit pour avoir tout le nouveau jeu.
   Lance :  node tools/version.js          → affiche la version actuelle
            node tools/version.js 3.0.2    → la change partout dans index.html (à faire à chaque nouvelle version,
                                             avec la même que le CHANGELOG ; tools/build-poki.js le vérifie) */
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '..', 'index.html');
const LOCAL = /(<script src="js\/[^"?]+|<link rel="stylesheet" href="css\/[^"?]+)(\?v=[^"]*)?"/g;   // nos fichiers, pas le SDK
const html = fs.readFileSync(FILE, 'utf8');
const found = [...new Set([...html.matchAll(LOCAL)].map(m => (m[2] || '').slice(3) || '(aucune)'))];
const want = process.argv[2];
if (!want) { console.log('Version dans index.html :', found.join(', ')); process.exit(0); }
if (!/^\d+\.\d+(\.\d+)?$/.test(want)) { console.error('Version attendue comme 3.0.2'); process.exit(1); }
let n = 0;
fs.writeFileSync(FILE, html.replace(LOCAL, (_, a) => { n++; return `${a}?v=${want}"`; }));
console.log(`index.html : ${n} fichiers en ?v=${want} (avant : ${found.join(', ')})`);
