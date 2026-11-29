#!/usr/bin/env node
/* tools/web3d/build.js — Les personnages 3D de la version web (v2.8).
   Lance, depuis la racine du dépôt :
     cd tools/web3d && npm install && cd ../..
     RUNNER_LOD=0.6 <python avec bpy> godot/blender/runner.py /tmp/runner_web.glb     (le modèle allégé)
     node tools/web3d/build.js /tmp/runner_web.glb
   Fabrique :
   - js/vendor/three-lite.js : three.js (licence MIT) réduit à ce que demande js/render/chars3d.js, en un seul fichier
     classique (pas de module) : le jeu marche toujours en double-cliquant sur index.html ;
   - js/render/chars3d-model.js : le modèle, compressé par gltfpack (meshopt), rangé en base64 dans le code (rien à
     télécharger pendant le jeu, et pas de fetch : ça marche aussi depuis un fichier).
   Le build Poki (tools/build-poki.js) refuse console.log et les adresses http : on remplace console.log par
   console.warn (three.js s'en sert pour « contexte WebGL perdu »). Et Math.random par un générateur à part (voir plus bas). */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const HERE = __dirname;
const glb = process.argv[2];
if (!glb || !fs.existsSync(glb)) { console.error('usage : node tools/web3d/build.js <runner_web.glb>'); process.exit(1); }

// 1. three.js réduit
const esbuild = path.join(HERE, 'node_modules', '.bin', 'esbuild');
const tmpJs = path.join(HERE, 'three-lite.tmp.js');
execFileSync(esbuild, [path.join(HERE, 'entry.js'), '--bundle', '--minify', '--format=iife', '--target=es2018',
  '--legal-comments=none', `--outfile=${tmpJs}`], { stdio: 'inherit' });
let js = fs.readFileSync(tmpJs, 'utf8').replace(/console\.log\(/g, 'console.warn(');
fs.unlinkSync(tmpJs);
// three.js tire ses identifiants internes (uuid) avec Math.random. Il prend ici son propre petit générateur : charger la
// 3D ne change pas le hasard visuel du jeu (la poussière, les étincelles…). tools/tests/compare_frames.py le vérifie.
const nRnd = (js.match(/Math\.random\(\)/g) || []).length;
js = js.replace(/Math\.random\(\)/g, '__soleilRnd()');
js = '(function () {\nvar __soleilRnd = (function () { var s = 0x2545F491; return function () { s ^= s << 13; s ^= s >>> 17; ' +
  's ^= s << 5; return (s >>> 0) / 4294967296; }; })();\n' + js.trim() + '\n})();';
const threeVer = require(path.join(HERE, 'node_modules', 'three', 'package.json')).version;
// Les deux licences MIT, en entier, en tête du fichier : elles voyagent avec le code (le build Poki met tout dans game.js)
const lic = f => fs.readFileSync(f, 'utf8').trim().replace(/\*\//g, '* /').split('\n').map(l => '   ' + l).join('\n');
const header = `/* js/vendor/three-lite.js — three.js ${threeVer} réduit à ce que demandent les personnages 3D (js/render/chars3d.js),
   avec le décodeur meshoptimizer. Fabriqué par tools/web3d/build.js : ne pas modifier à la main.
   Une retouche : three.js tire ses identifiants internes avec son propre petit générateur au lieu de Math.random
   (${nRnd} endroits), pour ne pas changer le hasard visuel du jeu.

   three.js :
${lic(path.join(HERE, 'node_modules', 'three', 'LICENSE'))}

   meshoptimizer (le décodeur du modèle compressé) :
${lic(path.join(HERE, 'node_modules', 'meshoptimizer', 'LICENSE.md'))}
*/\n`;
fs.writeFileSync(path.join(ROOT, 'js', 'vendor', 'three-lite.js'), header + js.trim() + '\n');
fs.copyFileSync(path.join(HERE, 'node_modules', 'three', 'LICENSE'), path.join(ROOT, 'js', 'vendor', 'LICENSE-three.txt'));
fs.copyFileSync(path.join(HERE, 'node_modules', 'meshoptimizer', 'LICENSE.md'), path.join(ROOT, 'js', 'vendor', 'LICENSE-meshoptimizer.txt'));

// 2. le modèle compressé, en base64
const packed = path.join(HERE, 'runner_web.packed.glb');
execFileSync(process.execPath, [path.join(HERE, 'node_modules', 'gltfpack', 'cli.js'), '-i', glb, '-o', packed,
  '-cc', '-kn', '-km', '-af', '0', '-ac', '-vn', '10'], { stdio: 'inherit' });
const b64 = fs.readFileSync(packed).toString('base64');
fs.unlinkSync(packed);
fs.writeFileSync(path.join(ROOT, 'js', 'render', 'chars3d-model.js'),
  `/* js/render/chars3d-model.js — Le modèle des personnages 3D (godot/blender/runner.py, allégé : RUNNER_LOD=0.6),\n` +
  `   compressé par gltfpack, en base64. Fabriqué par tools/web3d/build.js : ne pas modifier à la main. */\n` +
  `window.SoleilModel = '${b64}';\n`);
const kb = f => (fs.statSync(f).size / 1024).toFixed(0) + ' Ko';
console.log('three-lite.js', kb(path.join(ROOT, 'js', 'vendor', 'three-lite.js')), '· chars3d-model.js', kb(path.join(ROOT, 'js', 'render', 'chars3d-model.js')));
