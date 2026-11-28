/* js/render/sprites.js — Les effets d'artiste (Kenney, CC0) : chargement, teinte et dessin.
   Les images sont dans js/render/sprites-data.js (data URI : rien à télécharger, le jeu marche en file://).
   - « white » : blanc + transparence ; la couleur demandée remplace le blanc (étincelles, lueurs, traits) ;
   - « grey »  : gris + transparence ; la couleur demandée MULTIPLIE les gris, le relief reste (poussière, fumée).
   Une image teintée est gardée en cache (au plus CACHE_MAX), la couleur arrondie à 16 niveaux par canal, puis
   copiée en ImageBitmap (plus rapide à dessiner) dès que le navigateur l'a prête.
   Vitesse : dessiner une image tournée coûte deux fois plus cher. Les bouffées (« grey ») ne tournent donc jamais
   pour de vrai : on prend une de leurs 4 copies déjà tournées d'un quart de tour (angle → copie la plus proche).
   Tant qu'une image n'est pas prête (les toutes premières images du jeu), sprite() répond false et l'appelant
   dessine l'ancien effet (un rond) : jamais de trou à l'écran. Rien ici ne touche à la logique du jeu. */
(function (S) {
'use strict';
const DATA = S.SPRITE_DATA || {};

// ---------- Réglages ----------
const CACHE_MAX = 120;         // images teintées gardées en mémoire (une image de 48 px pèse ~9 Ko)
const STEP = 16;               // arrondi des couleurs (16 niveaux par canal) pour ne pas remplir le cache
const QUARTER = Math.PI / 2;

const IMG = {};
for (const k of Object.keys(DATA)) { const im = new Image(); im.src = DATA[k].src; IMG[k] = im; }
const ready = k => { const im = IMG[k]; return !!(im && im.complete && im.naturalWidth > 0); };

// '#RRGGBB', [r, g, b] ou 'rgb(r,g,b)' → [r, g, b] arrondi
function toRGB(c) {
  let v;
  if (Array.isArray(c)) v = c;
  else if (typeof c === 'string' && c[0] === '#') v = S.rgb(c);
  else if (typeof c === 'string') { const m = c.match(/\d+(\.\d+)?/g); v = m ? m.slice(0, 3).map(Number) : [255, 255, 255]; }
  else v = [255, 255, 255];
  return v.map(x => Math.min(255, Math.round(x / STEP) * STEP));
}

// Une image prête à dessiner : le canvas tout de suite, l'ImageBitmap dès qu'il existe
function entryOf(cv) {
  const e = { cv, bmp: null };
  if (typeof createImageBitmap === 'function') createImageBitmap(cv).then(b => { e.bmp = b; }, () => {});
  return e;
}
function canvasOf(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }

const cache = new Map();
const quick = new Map();       // couleur texte ('#FFD166') → entrée, sans recalcul (les couleurs fixes des effets)
function tinted(k, col, turn) {
  const qk = typeof col === 'string' ? k + col + turn : null;
  if (qk) { const q = quick.get(qk); if (q) return q; }
  const c = toRGB(col), key = `${k}|${c[0]},${c[1]},${c[2]}|${turn}`;
  let e = cache.get(key);
  if (!e) {
    const d = DATA[k], im = IMG[k], cv = canvasOf(d.w, d.h), x = cv.getContext('2d');
    x.drawImage(im, 0, 0);
    x.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    if (d.kind === 'grey') {                       // la couleur multiplie les gris, puis on remet la transparence
      x.globalCompositeOperation = 'multiply'; x.fillRect(0, 0, d.w, d.h);
      x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
    } else { x.globalCompositeOperation = 'source-in'; x.fillRect(0, 0, d.w, d.h); }
    let out = cv;
    if (turn) {                                    // une copie tournée d'un, deux ou trois quarts de tour
      out = canvasOf(turn & 1 ? d.h : d.w, turn & 1 ? d.w : d.h);
      const y = out.getContext('2d');
      y.translate(out.width / 2, out.height / 2); y.rotate(turn * QUARTER); y.drawImage(cv, -d.w / 2, -d.h / 2);
    }
    e = entryOf(out);
    if (cache.size >= CACHE_MAX) { cache.delete(cache.keys().next().value); quick.clear(); }
    cache.set(key, e);
  }
  if (qk && quick.size < CACHE_MAX) quick.set(qk, e);
  return e;
}

// Dessine l'effet k centré en (x, y) ; size = sa plus grande dimension (px) ; col = teinte (rien : blanc ou gris d'origine) ;
// a = opacité ; rot = rotation (bouffées : choisit la copie tournée la plus proche, sans tourner) ; add = lumière qui s'ajoute
// (« lighter ») ; sy = étirement vertical (1 par défaut).
// Répond false si l'image n'est pas encore prête (l'appelant dessine alors son ancien effet).
function sprite(g, k, x, y, size, col, a, rot, add, sy) {
  if (!ready(k)) return false;
  if (!(a > 0.003) || !(size > 0)) return true;
  const d = DATA[k], grey = d.kind === 'grey';
  const turn = grey && rot ? ((Math.round(rot / QUARTER) % 4) + 4) % 4 : 0;
  const src = col || turn ? tinted(k, col || '#FFFFFF', turn) : null;
  const img = src ? (src.bmp || src.cv) : IMG[k];
  const m = Math.max(d.w, d.h), w = size * d.w / m, h = size * d.h / m * (sy || 1);
  const ga = g.globalAlpha, op = g.globalCompositeOperation;
  g.globalAlpha = ga * Math.min(1, a);
  if (add) g.globalCompositeOperation = 'lighter';
  if (rot && !grey) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(img, -w / 2, -h / 2, w, h); g.restore(); }
  else g.drawImage(img, x - w / 2, y - h / 2, w, h);
  g.globalAlpha = ga; g.globalCompositeOperation = op;
  return true;
}

Object.assign(S, { sprite, spriteReady: ready });
})(window.Soleil);
