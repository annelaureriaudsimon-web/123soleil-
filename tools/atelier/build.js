#!/usr/bin/env node
/* tools/atelier/build.js — Fabrique l'atelier du personnage (une page à publier) dans dist/atelier/ :
     node tools/atelier/build.js <modèle .glb allégé>      (le même que pour le jeu : RUNNER_LOD=0.6, voir godot/README.md)
   - index.html : la page (tools/atelier/index.html) ;
   - chars3d.js : les personnages 3D du jeu, tels quels (js/render/chars3d.js) ;
   - chars3d-model.js : le modèle en base64, quantifié par gltfpack mais SANS la compression meshopt (pas de
     WebAssembly à charger dans la page publiée).
   three.js vient de cdn.jsdelivr.net (licence MIT), comme le permet la page publiée. Il faut tools/web3d installé
   (cd tools/web3d && npm install). */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'dist', 'atelier');
const glb = process.argv[2];
if (!glb || !fs.existsSync(glb)) { console.error('usage : node tools/atelier/build.js <runner_web.glb>'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const packed = path.join(OUT, 'runner.tmp.glb');
execFileSync(process.execPath, [path.join(ROOT, 'tools', 'web3d', 'node_modules', 'gltfpack', 'cli.js'), '-i', glb, '-o', packed,
  '-kn', '-km', '-af', '0', '-ac', '-vn', '10'], { stdio: 'inherit' });
const b64 = fs.readFileSync(packed).toString('base64');
fs.unlinkSync(packed);
fs.writeFileSync(path.join(OUT, 'chars3d-model.js'),
  `/* Le modèle des personnages de « 1, 2, 3… SOLEIL ! » (godot/blender/runner.py), quantifié, en base64. */\n` +
  `window.SoleilModel = '${b64}';\n`);
fs.copyFileSync(path.join(ROOT, 'js', 'render', 'chars3d.js'), path.join(OUT, 'chars3d.js'));
fs.copyFileSync(path.join(__dirname, 'index.html'), path.join(OUT, 'index.html'));
for (const f of fs.readdirSync(OUT)) console.log('dist/atelier/' + f, (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + ' Ko');
