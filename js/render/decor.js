/* js/render/decor.js — v3.0 : le décor 3D du monde 1 « La cour de récré » (arbre, banc, panier de basket, plot,
   ballon, école ; v3.5 : jardinière fleurie, structure de jeux avec toboggan, l'école vue de côté ; v3.6 : 3 arbres
   ronds, 2 hauts, 2 buissons, des fleurs). v3.6 : un seul style, les modèles du jeu (godot/assets/models/cour.glb) ;
   seules la jardinière et la structure de jeux sont faites avec Meshy (meshy.ai, licence CC BY 4.0, crédit dans le
   menu pause du monde 1 et dans README.md). Tous rendus en images « dessin animé » par tools/make_decor.py :
   js/render/decor-data.js (data URI WebP : rien à télécharger, le jeu marche en file://).
   - Une image par côté du chemin : l'objet à gauche est vu un peu depuis sa droite, et inversement.
   - L'image est posée au sol par son « pied » (ax, ay) et mise à l'échelle en mètres (ppm = pixels par mètre).
   - v3.6 : le liseré doré du soir (mis dans la copie éclairée : aucun dessin de plus) et l'effacement près du soleil
     (S.decorKeep), demandés par la cour.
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
const DUSK_TINT = [1, 0.82, 0.64];     // soleil couchant : orangé (v3.6 : plus chaud, comme le sol de la cour)
const NIGHT_TINT = [0.6, 0.65, 0.86];  // nuit : bleuté (le bitume reste clair la nuit, le décor aussi)
const STEP = 32;                       // lumière et brume arrondies (32 niveaux) : les copies ne sont refaites que si ça change
const FOG_STEPS = 16;                  // la brume des petites copies : 16 niveaux
const MIPS = 3;                        // petites copies : 1/2, 1/4, 1/8 de l'image
const MIN_PX = 2;                      // plus petit que ça à l'écran : rien à dessiner

const canvasOf = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
// v3.0.1 : Chrome dessine une image toute prête (ImageBitmap) bien plus vite qu'un canvas (≈ 40 dessins par image du jeu) :
// chaque copie est un canvas le temps de la fabriquer, puis devient son ImageBitmap dès qu'il est prêt (holder[key])
function bitmapLater(holder, key) {
  const cv = holder[key];
  if (typeof createImageBitmap !== 'function' || !cv || !cv.getContext) return;
  createImageBitmap(cv).then(b => { if (holder[key] === cv) holder[key] = b; }, () => {});
}

// Une entrée par image. Décodée tout de suite (pas au premier dessin, qui ralentirait une image du jeu).
const ENT = {};
for (const k of Object.keys(DATA)) {
  ENT[k] = DATA[k].views.map((v, i) => {
    const e = { v, side: i ? 1 : -1, img: new Image(), ok: false, key: "", lit: null, bmp: null, bmpAsked: false, haze: null, base: null, mips: [], rim: null };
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
// arrondies. Recalculées seulement quand la palette bouge. v3.6 : rim = le liseré doré du soir (dans la cour du monde 1,
// pas en qualité basse), en 8 niveaux.
let lastD = NaN, lastN = NaN, lastH = '', lastR = -1, cur = { tint: [1, 1, 1], haze: [255, 255, 255], rim: 0, key: '' };
function light() {
  const hz = pal.haze ? rgb(pal.haze) : [255, 255, 255], hk = hz.join(',');
  const yard = S.state === 'level' && S.Levels && S.Levels.def && (S.Levels.def.world || 1) === 1 && S.Q && S.Q.level < 2;
  const rim = yard ? Math.round(clamp(pal.dusk || 0, 0, 1) * 0.85 * 8) / 8 : 0;
  if (pal.dusk === lastD && pal.night === lastN && hk === lastH && rim === lastR) return cur;
  lastD = pal.dusk; lastN = pal.night; lastH = hk; lastR = rim;
  let t = mixA([1, 1, 1], DUSK_TINT, clamp(pal.dusk || 0, 0, 1) * 0.8);
  t = mixA(t, NIGHT_TINT, clamp(pal.night || 0, 0, 1)).map(x => Math.round(x * STEP) / STEP);
  const h = hz.map(x => Math.min(255, Math.round(Math.round(x / 255 * STEP) * 255 / STEP)));
  cur = { tint: t, haze: h, rim, key: t.join(',') + '|' + h.join(',') + '|' + rim };
  return cur;
}

// La copie éclairée (l'image × la lumière) et la silhouette couleur brume, en pleine taille ; les petites copies
// sont jetées (elles seront refaites à la demande avec la nouvelle lumière).
function sync(e, L) {
  if (e.key === L.key) return;
  const { w, h } = e.v;
  e.key = L.key; e.mips = []; e.bmp = null; e.bmpAsked = false; e.haze = null;
  if (!e.lit) e.lit = canvasOf(w, h);
  const x = e.lit.getContext('2d');
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h); x.drawImage(e.img, 0, 0);
  if (L.tint.some(c => c < 1)) {
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = `rgb(${L.tint.map(c => Math.round(c * 255)).join(',')})`; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(e.img, 0, 0);   // on remet la transparence
    x.globalCompositeOperation = 'source-over';
  }
  if (L.rim > 0.03) { x.globalAlpha = L.rim; x.drawImage(rimOf(e), 0, 0); x.globalAlpha = 1; }   // v3.6 : le liseré, dans la copie
  // v3.0.1 : les petites copies sans brume (½, ¼, ⅛), chacune réduite de moitié depuis la précédente (bon marché :
  // le lissage normal fait la moyenne de 2 × 2 pixels) ; les copies avec brume partent de celles-ci, à la même taille.
  // v3.6 : elles, la silhouette couleur brume et l'ImageBitmap sont faites à la demande (baseOf, hazeOf, drawSprite) :
  // un objet proche n'a besoin que de la grande, un objet loin d'une seule petite.
  e.base = [e.lit];
}
function baseOf(e, lv) {
  if (!e.base[lv]) {
    const p = baseOf(e, lv - 1), bw = Math.max(1, Math.round(e.v.w / (1 << lv))), bh = Math.max(1, Math.round(e.v.h / (1 << lv)));
    const cv = canvasOf(bw, bh);
    cv.getContext('2d').drawImage(p, 0, 0, bw, bh);
    e.base[lv] = cv;
    bitmapLater(e.base, lv);
  }
  return e.base[lv];
}
function hazeOf(e, L) {
  if (!e.haze) {
    const { w, h } = e.v, cv = canvasOf(w, h), x = cv.getContext('2d');
    x.drawImage(e.img, 0, 0);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${L.haze.join(',')})`; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
    e.haze = cv;
    bitmapLater(e, 'haze');
  }
  return e.haze;
}

// Une petite copie (niveau lv : 1/2, 1/4, 1/8) avec la brume fb (sur FOG_STEPS) déjà mélangée
function mip(e, lv, fb, L) {
  const row = e.mips[lv] || (e.mips[lv] = []);
  if (fb === 0) return baseOf(e, lv);                              // sans brume : la petite copie elle-même
  let cv = row[fb];
  if (!cv) {                                                        // une copie de la même taille, puis la brume
    const b = baseOf(e, lv), w = b.width, h = b.height;
    cv = canvasOf(w, h);
    const x = cv.getContext('2d');
    x.drawImage(b, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = fb / FOG_STEPS;   // seulement là où il y a de l'image
    x.fillStyle = `rgb(${L.haze.join(',')})`; x.fillRect(0, 0, w, h);
    row[fb] = cv;
    bitmapLater(row, fb);
  }
  return cv;
}

// v3.6 : le liseré doré (le soleil couchant est devant, derrière les objets) : une bande de quelques pixels le long du
// bord de l'image du côté du soleil (en haut, et vers le milieu de l'écran : vers la droite pour un objet à gauche du
// chemin), juste à l'intérieur du contour noir. Fait avec 3 dessins (la silhouette, moins elle-même décalée vers le
// soleil de 7 px, gardée seulement là où elle décalée de 3 px est pleine) : pas de lecture de pixels, une fois par image.
const RIM_COL = 'rgb(255,206,140)';
function rimOf(e) {
  if (e.rim) return e.rim;
  const v = e.v, w = v.w, h = v.h, cv = canvasOf(w, h), x = cv.getContext('2d');
  const ux = e.side > 0 ? -0.55 : 0.55, uy = -0.83;
  x.drawImage(e.img, 0, 0, w, h);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = RIM_COL; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'destination-out'; x.drawImage(e.img, -ux * 7, -uy * 7, w, h);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(e.img, -ux * 3, -uy * 3, w, h);
  x.globalCompositeOperation = 'source-over';
  e.rim = cv;
  return cv;
}

// Dessine l'objet k posé au sol en (x, y) : sc = pixels par mètre à cette distance, fog = brume (0 à 1),
// side = côté du chemin (-1 gauche, 1 droite), k2 = agrandissement (variété des arbres), day = toujours la lumière de
// midi (la carte des mondes : elle ne suit pas l'heure du dernier niveau). false : pas d'image prête.
const DAY = { tint: [1, 1, 1], haze: [255, 255, 255], key: 'midi' };
function decorSprite(k, x, y, sc, fog, side, k2 = 1, day = false) {
  const e = entry(k, side);
  if (!e) return false;
  const v = e.v, s = sc * k2 / DATA[k].ppm, dw = v.w * s, dh = v.h * s;
  if (dh < MIN_PX) return true;
  const dx = x - v.ax * s, dy = y - v.ay * s, g = S.ctx;
  if (dx > S.W || dx + dw < 0 || dy > S.H || dy + dh < 0) return true;
  // v3.6 : le soleil reste dégagé (render/playground.js) : l'objet s'efface en approchant de son disque et de ses rayons
  const ka = S.decorKeep && !day ? S.decorKeep(dx, dy, dx + dw, dy + dh) : 1;
  if (ka <= 0.01) return true;
  const ga0 = g.globalAlpha;
  if (ka < 1) g.globalAlpha = ga0 * ka;
  const r = drawSprite(e, k, v, dx, dy, dw, dh, fog, day, side);
  g.globalAlpha = ga0;
  return r;
}
// v3.6 : les copies éclairées sont faites au plus 3 par image : au début d'un niveau (en attendant, l'image brute, sous
// la carte du niveau) et quand la lumière change (le soir qui tombe : les petites, au loin, gardent un instant
// l'ancienne lumière ; celles de plus de 60 px de haut sont refaites tout de suite, ça se verrait). Avant, toutes d'un
// coup : la 1re image d'un niveau du monde 1 prenait 0,2 s (34 images 3D depuis la v3.6, 10 avant).
let budF = -1, budget = 0;
function drawSprite(e, k, v, dx, dy, dw, dh, fog, day, side) {
  const g = S.ctx, L = day ? DAY : light();
  if (e.key !== L.key) {
    if (S.frameNo !== budF) { budF = S.frameNo; budget = 3; }
    if (day || (e.lit && dh > 60) || budget-- > 0) sync(e, L);    // (une grande déjà faite : tout de suite, la lumière se verrait)
    else if (!e.lit) { g.drawImage(e.img, dx, dy, dw, dh); return true; }
  }
  const px = dh * (S.DPR || 1);                                    // hauteur à l'écran, en vrais pixels
  let lv = 0;
  while (lv < MIPS && v.h / (2 << lv) >= px) lv++;                 // la plus petite copie encore plus grande que le dessin
  if (lv > 0) { g.drawImage(mip(e, lv, Math.round(clamp(fog, 0, 1) * FOG_STEPS), L), dx, dy, dw, dh); return true; }
  if (!e.bmp && !e.bmpAsked && typeof createImageBitmap === 'function') {   // plus rapide à dessiner, dès qu'elle est prête
    e.bmpAsked = true;
    const key = e.key;
    createImageBitmap(e.lit).then(b => { if (e.key === key) e.bmp = b; }, () => {});
  }
  g.drawImage(e.bmp || e.lit, dx, dy, dw, dh);
  const a = g.globalAlpha;
  if (fog > 0.08) {                                                // v3.5 : sous 5 % de brume (v3.6 : 8 %), on ne la voit pas (un dessin de moins)
    g.globalAlpha = a * Math.min(1, fog);
    g.drawImage(hazeOf(e, L), dx, dy, dw, dh);
  }
  g.globalAlpha = a;
  return true;
}

// v3.5 : la lumière du moment [r, g, b] (0 à 1), pour ce qui est dessiné en code à côté des images (le préau, le
// grillage, le sol peint de la cour : js/render/playground.js)
const decorTint = () => light().tint;
// Taille d'un objet en mètres [largeur, hauteur, profondeur] (null s'il n'y est pas)
const decorSize = k => (DATA[k] ? DATA[k].m : null);
// Toutes les images sont décodées (pour les tests)
const decorReady = () => Object.values(ENT).every(list => list.every(e => e.ok));

Object.assign(S, { decorSprite, decorHas: has, decorSize, decorReady, decorTint });
})(window.Soleil);
