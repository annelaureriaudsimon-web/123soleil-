/* js/platform/later.js — v3.1 : ce qui se télécharge APRÈS le démarrage.
   Les personnages 3D (three.js, le modèle et render/chars3d.js) pèsent la moitié du jeu. Ils arrivent une fois le jeu
   prêt (après gameLoadingFinished, js/platform/flow.js) : le premier écran s'affiche bien plus vite, surtout sur un
   téléphone en 4G. En attendant, les personnages sont dessinés comme avant (render/characters.js), comme sur les
   appareils sans 3D ; ils passent en 3D dès que c'est prêt.
   Sans WebGL 2, ou avec une carte graphique imitée par le processeur (la 3D y serait trop lente : voir chars3d.js),
   rien n'est téléchargé. ?chars=2d : jamais ; ?chars=3d (ou start(true), pour les tests) : toujours.
   Le build Poki (tools/build-poki.js) réunit ces fichiers en un seul, game3d.js (la ligne marquée « @later »).
   Rien ici ne change le jeu : seulement l'image. */
(function (S) {
'use strict';

const FILES = ['js/vendor/three-lite.js', 'js/render/chars3d-model.js', 'js/render/chars3d.js'];   // @later
const me = document.currentScript;
const VER = (me && /\?v=[^&#]*/.exec(me.src) || [''])[0];      // la même version que ce fichier (tools/version.js)
const L = { state: 'attente', done: null };                     // attente → téléchargement → prêt / non / raté

// La 3D a-t-elle une chance de bien marcher ici ? (le même test que render/chars3d.js, sans charger three.js)
function capable() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    let name = String(gl.getParameter(gl.RENDERER) || '');
    if (/^webkit webgl$/i.test(name.trim())) {                    // nom caché (Chrome, Safari) : on demande le vrai
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || name);
    }
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();                                 // on rend tout de suite ce contexte d'essai
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch (e) { return false; }
}

function script(src) {
  return new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = src + VER;
    s.async = false;                                              // dans l'ordre : three.js, le modèle, puis chars3d.js
    s.onload = ok; s.onerror = ko;
    document.head.appendChild(s);
  });
}

// Appelé une fois le jeu prêt. force : même sans bonne carte graphique (les tests, ?chars=3d)
function start(force) {
  if (L.done && (L.state !== 'non' || !force)) return L.done;
  const q = location.search;
  const want = !/[?&]chars=2d\b/.test(q) && (force || /[?&]chars=3d\b/.test(q) || capable());
  if (!want) { L.state = 'non'; return (L.done = Promise.resolve(false)); }
  L.state = 'téléchargement';
  L.done = FILES.reduce((p, f) => p.then(() => script(f)), Promise.resolve())
    .then(() => { L.state = 'prêt'; return true; }, () => { L.state = 'raté'; return false; });
  return L.done;
}

S.Later = { start, files: FILES, get state() { return L.state; } };
})(window.Soleil);
