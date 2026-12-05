/* js/render/decor.js — v3.0 : le décor 3D du monde 1 « La cour de récré » (arbre, banc, panier de basket, plot,
   ballon, et l'école au loin). Les modèles 3D ont été faits avec Meshy (meshy.ai, licence CC BY 4.0, crédit dans le
   menu pause du monde 1 et dans README.md), puis rendus en images « dessin animé » par tools/make_decor.py :
   js/render/decor-data.js (data URI WebP : rien à télécharger, le jeu marche en file://).
   - Une image par côté du chemin : l'objet à gauche est vu un peu depuis sa droite, et inversement.
   - L'image est posée au sol par son « pied » (ax, ay) et mise à l'échelle en mètres (ppm = pixels par mètre).
   - La lumière du moment (soir doré, nuit bleue) est mélangée une fois dans une copie de l'image, refaite seulement
     quand la lumière ou la brume changent (en pratique : au début d'un niveau, et quand la nuit tombe).
   - Vitesse : un objet proche est dessiné en 2 fois (l'image, puis sa silhouette couleur brume, plus ou moins
     transparente) ; un objet plus loin vient d'une petite copie (1/2, 1/4, 1/8) où la brume est déjà mélangée
     (16 niveaux) : 1 seul dessin, d'une image à peine plus grande que ce qu'on voit.
   Tant qu'une image n'est pas décodée (ou si le navigateur ne lit pas le WebP), decorSprite() répond false et
   l'appelant dessine l'objet d'avant (en code) : jamais de trou à l'écran. Rien ici ne touche à la logique du jeu. */
(function (S) {
'use strict';
const { pal, mixA, clamp, rgb } = S;   // déjà chargés
const DATA = S.DECOR_DATA || {};

// ---------- Réglages ----------
const DUSK_TINT = [1, 0.9, 0.82];      // soleil couchant : un peu doré
const NIGHT_TINT = [0.6, 0.65, 0.86];  // nuit : bleuté (le bitume reste clair la nuit, le décor aussi)
const STEP = 32;                       // lumière et brume arrondies (32 niveaux) : les copies ne sont refaites que si ça change
const FOG_STEPS = 16;                  // la brume des petites copies : 16 niveaux
const MIPS = 3;                        // petites copies : 1/2, 1/4, 1/8 de l'image
const MIN_PX = 2;                      // plus petit que ça à l'écran : rien à dessiner

const canvasOf = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };

// Une entrée par image. Décodée tout de suite (pas au premier dessin, qui ralentirait une image du jeu).
const ENT = {};
for (const k of Object.keys(DATA)) {
  ENT[k] = DATA[k].views.map(v => {
    const e = { v, img: new Image(), ok: false, key: '', lit: null, bmp: null, haze: null, mips: [] };
    const ready = () => { e.ok = e.img.naturalWidth > 0; };
    e.img.src = v.src;
    if (e.img.decode) e.img.decode().then(ready, () => {}); else e.img.onload = ready;   // WebP illisible : on reste à false
    return e;
  });
}
const has = k => !!ENT[k];
function entry(k, side) {
  const list = ENT[k];
  if (!list) return null;
  const e = list[side > 0 && list.length > 1 ? 1 : 0];
  return e.ok ? e : null;
}

// La lumière du moment (comme le liseré des personnages : js/render/characters.js) et la couleur de la brume,
// arrondies. Recalculées seulement quand la palette bouge.
let lastD = NaN, lastN = NaN, lastH = '', cur = { tint: [1, 1, 1], haze: [255, 255, 255], key: '' };
function light() {
  const hz = pal.haze ? rgb(pal.haze) : [255, 255, 255], hk = hz.join(',');
  if (pal.dusk === lastD && pal.night === lastN && hk === lastH) return cur;
  lastD = pal.dusk; lastN = pal.night; lastH = hk;
  let t = mixA([1, 1, 1], DUSK_TINT, clamp(pal.dusk || 0, 0, 1) * 0.7);
  t = mixA(t, NIGHT_TINT, clamp(pal.night || 0, 0, 1)).map(x => Math.round(x * STEP) / STEP);
  const h = hz.map(x => Math.min(255, Math.round(Math.round(x / 255 * STEP) * 255 / STEP)));
  cur = { tint: t, haze: h, key: t.join(',') + '|' + h.join(',') };
  return cur;
}

// La copie éclairée (l'image × la lumière) et la silhouette couleur brume, en pleine taille ; les petites copies
// sont jetées (elles seront refaites à la demande avec la nouvelle lumière).
function sync(e, L) {
  if (e.key === L.key) return;
  const { w, h } = e.v;
  e.key = L.key; e.mips = []; e.bmp = null;
  if (!e.lit) e.lit = canvasOf(w, h);
  let x = e.lit.getContext('2d');
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h); x.drawImage(e.img, 0, 0);
  if (L.tint.some(c => c < 1)) {
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = `rgb(${L.tint.map(c => Math.round(c * 255)).join(',')})`; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(e.img, 0, 0);   // on remet la transparence
    x.globalCompositeOperation = 'source-over';
  }
  if (!e.haze) e.haze = canvasOf(w, h);
  x = e.haze.getContext('2d');
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); x.drawImage(e.img, 0, 0);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${L.haze.join(',')})`; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'source-over';
  if (typeof createImageBitmap === 'function') {                   // plus rapide à dessiner, dès qu'elle est prête
    const key = e.key;
    createImageBitmap(e.lit).then(b => { if (e.key === key) e.bmp = b; }, () => {});
  }
}

// Une petite copie (niveau lv : 1/2, 1/4, 1/8) avec la brume fb (sur FOG_STEPS) déjà mélangée
function mip(e, lv, fb, L) {
  const row = e.mips[lv] || (e.mips[lv] = []);
  let cv = row[fb];
  if (!cv) {
    const f = 1 / (1 << lv), w = Math.max(1, Math.round(e.v.w * f)), h = Math.max(1, Math.round(e.v.h * f));
    cv = canvasOf(w, h);
    const x = cv.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(e.lit, 0, 0, w, h);
    if (fb > 0) {                                                   // la brume, seulement là où il y a de l'image
      x.globalCompositeOperation = 'source-atop'; x.globalAlpha = fb / FOG_STEPS;
      x.fillStyle = `rgb(${L.haze.join(',')})`; x.fillRect(0, 0, w, h);
    }
    row[fb] = cv;
  }
  return cv;
}

// Dessine l'objet k posé au sol en (x, y) : sc = pixels par mètre à cette distance, fog = brume (0 à 1),
// side = côté du chemin (-1 gauche, 1 droite), k2 = agrandissement (variété des arbres). false : pas d'image prête.
function decorSprite(k, x, y, sc, fog, side, k2 = 1) {
  const e = entry(k, side);
  if (!e) return false;
  const v = e.v, s = sc * k2 / DATA[k].ppm, dw = v.w * s, dh = v.h * s;
  if (dh < MIN_PX) return true;
  const dx = x - v.ax * s, dy = y - v.ay * s, g = S.ctx;
  if (dx > S.W || dx + dw < 0 || dy > S.H || dy + dh < 0) return true;
  const L = light();
  sync(e, L);
  const px = dh * (S.DPR || 1);                                    // hauteur à l'écran, en vrais pixels
  let lv = 0;
  while (lv < MIPS && v.h / (2 << lv) >= px) lv++;                 // la plus petite copie encore plus grande que le dessin
  if (lv > 0) { g.drawImage(mip(e, lv, Math.round(clamp(fog, 0, 1) * FOG_STEPS), L), dx, dy, dw, dh); return true; }
  g.drawImage(e.bmp || e.lit, dx, dy, dw, dh);
  if (fog > 0.02) {
    const a = g.globalAlpha;
    g.globalAlpha = a * Math.min(1, fog);
    g.drawImage(e.haze, dx, dy, dw, dh);
    g.globalAlpha = a;
  }
  return true;
}

// Taille d'un objet en mètres [largeur, hauteur, profondeur] (null s'il n'y est pas)
const decorSize = k => (DATA[k] ? DATA[k].m : null);
// Toutes les images sont décodées (pour les tests)
const decorReady = () => Object.values(ENT).every(list => list.every(e => e.ok));

Object.assign(S, { decorSprite, decorHas: has, decorSize, decorReady });
})(window.Soleil);
