/* js/render/playground.js — Le décor du monde 1 « La cour de récré ».
   v3.5 : une vraie cour d'école, dessinée d'après un plan. Avant, les objets étaient semés au hasard le long du chemin
   et l'école flottait sur l'horizon, derrière le soleil.
   Le plan (x : de côté, en m, + à droite ; z : le long du chemin, en m depuis le départ) :
   - l'allée : un platane tous les 13,5 m de chaque côté du chemin, et entre les arbres des bancs et des jardinières
     fleuries. Devant l'école, des jardinières et des bancs, pas d'arbre : ils la cacheraient ;
   - à gauche : l'école, posée au sol, sa façade vers le chemin, au début de la cour ; une cible peinte au sol ; le coin
     des jeux (tapis de sol et toboggan) et le bac à sable ; le préau (dessiné ici, en code), ses bancs et les dessins
     des enfants sur le mur du fond ; des ronds de couleur peints au sol ;
   - à droite : le terrain de basket peint au sol et ses 2 paniers, des ballons, un slalom de plots, le coin jardin, le
     petit terrain de foot et ses buts ;
   - au fond, de chaque côté : le grillage vert, puis l'herbe et une rangée d'arbres ;
   - sur le chemin : des marelles de couleur.
   Le plan se répète tous les YARD m (l'école n'est qu'au début). Les objets 3D sont des images (js/render/decor.js) ;
   le préau, le grillage et le sol peint sont dessinés ici, à la même lumière (soir doré, nuit bleue) et dans la même
   brume. La brume de la cour est plus légère qu'ailleurs (render/ground.js demande S.groundFog).
   Ordre de dessin, du fond vers l'avant : le sol (l'herbe du dehors, les terrains, les tapis, les marelles),
   les arbres du dehors, le grillage, les grands objets (école, préau, jeux, paniers…), puis l'allée. Ce qui est plus
   près du chemin, de côté, n'est jamais caché par ce qui en est plus loin : il est toujours dessiné après.
   Tout est placé à la main ou avec hash() : le même décor à chaque essai. Rien ici ne touche à la logique du jeu. */
(function (S) {
'use strict';
const { INK, TAU, PATH_W, FAR, CAM_H, clamp, css, mix, mixA, rgb, hash, pal, Lt, yAt, rrp, drawProp } = S;

// ---------- Réglages ----------
const YARD = 170;                // le plan se répète tous les 170 m (un niveau du monde 1 fait 130 à 180 m)
const DIST = 118;                // les objets sont dessinés jusqu'à 118 m devant la caméra (× la qualité : S.Q.decor)
const GROUND_FOG = 1.35;         // brume de la cour : (distance / 150 m) ^ 1,35 (ailleurs : ^ 0,7, bien plus brumeux)
const NEAR = 1;                  // le sol peint est coupé à 1 m devant la caméra
const AV_X = PATH_W + 3.65;      // l'allée, à 4,6 m du milieu du chemin (les rivaux courent à moins de 2 m)
const AV_STEP = 4.5;             // un emplacement tous les 4,5 m : un platane tous les 3 emplacements, entre eux bancs et jardinières
const FENCE_X = 24, FENCE_H = 1.9, POST = 2.5;   // le grillage, de chaque côté (un poteau tous les 2,5 m)
const OUT_X = 28, OUT_STEP = 9;  // les arbres du dehors, derrière le grillage
const HOP_EVERY = 38;            // une marelle sur le chemin tous les 38 m (environ)
// Le plan
const COURT = { x0: PATH_W + 6.5, x1: PATH_W + 21.5, z0: 14, z1: 42 };          // le terrain de basket (15 × 28 m)
const CXC = (COURT.x0 + COURT.x1) / 2;
const SCHOOL = { x: -(PATH_W + 5.5 + 3.3), z: 36, clear: 52 };   // l'école (le milieu de son pied) ; pas d'arbre devant
const TARGET = { x: -(PATH_W + 8.4), z: 15, r: [2.2, 1.65, 1.1, 0.55] };        // une cible peinte au sol (à gauche)
const PLAY = { x0: -(PATH_W + 5.5), x1: -(PATH_W + 12.5), z0: 66, z1: 80 };     // le coin des jeux (tapis de sol)
const SAND = { x0: -(PATH_W + 6.4), x1: -(PATH_W + 11.4), z0: 84.5, z1: 90.5 };  // le bac à sable
const GARDEN = { x0: PATH_W + 8, x1: PATH_W + 16.6, z0: 56, z1: 67 };           // le coin jardin (pelouse, jardinières)
const PREAU = { x0: -(PATH_W + 6.2), x1: -(PATH_W + 13.2), z0: 98, z1: 116, h0: 3.2, h1: 5.6, t: 0.35, eave: 0.6 };   // toit en pente
const PITCH = { x0: PATH_W + 7.5, x1: PATH_W + 20.5, z0: 80, z1: 110 };         // le petit terrain de foot (à droite)
const PXC = (PITCH.x0 + PITCH.x1) / 2;
const DOTS = { x: -(PATH_W + 7.6), z: 54, step: 1.35, r: 0.5 };                // des ronds de couleur peints (à gauche)
// Les couleurs
const TRACK = '#E07A5F', TRACK2 = '#D66D53', LINE = '#F6F1E7', ASPHALT = '#A0A8B8', ASPHALT2 = '#9DA5B5';
const COURT_C = '#4E9CD2', KEY_C = '#E6735A', PAINT = '#FFFFFF', MAT_C = '#F2A65A', MAT_EDGE = '#5FB0E0';
const LAWN = '#7CCB5E', LAWN_EDGE = '#B98A5E', SAND_C = '#EED59B', SHADOW = '#3A3550';
const FENCE_C = '#2E8A5A', POST_C = '#1F5E3E', TABLE_C = '#2E8B6E', TABLE_EDGE = '#1F604D', CONCRETE = '#B4B2AE';
const ROOF = '#DB6B42', ROOF_EDGE = '#A94A2C', WALL = '#F4E3C1', WALL_LOW = '#D7BC93', WOOD = '#8B5A3B';
const PANELS = ['#EF476F', '#FFD166', '#06D6A0', '#118AB2'];
const HOP_C = ['#FFD166', '#7ED3F7', '#F78FB3', '#9BE08A'];

// Les grands objets de la cour (à plus de 6,95 m du milieu du chemin : toujours derrière l'allée), triés de près à loin.
// first : seulement au début de la cour (pas quand le plan se répète).
const BIG = [
  { k: 'hoop', x: CXC, z: COURT.z0 + 0.3 }, { k: 'hoop', x: CXC, z: COURT.z1 - 0.3 },
  { k: 'ball', x: CXC - 2.6, z: 23 }, { k: 'ball2', x: CXC + 2.9, z: 35.5 },
  { k: 'schoolSide', x: SCHOOL.x, z: SCHOOL.z, first: true },
  { k: 'play', x: -(PATH_W + 8.6), z: 73 }, { k: 'ball2', x: -(PATH_W + 6.6), z: 78.5 },
  { k: 'preau', x: PREAU.x0, z: PREAU.z0 },
  { k: 'goal', x: PXC, z: PITCH.z0, d: 1 }, { k: 'goal', x: PXC, z: PITCH.z1, d: -1 }, { k: 'ball', x: PXC - 1.8, z: 92 },
  { k: 'table', x: -(PATH_W + 9), z: 136 }, { k: 'table', x: PATH_W + 9.5, z: 154 }      // les tables de ping-pong en béton
];
for (let i = 0; i < 5; i++) BIG.push({ k: 'cone', x: PATH_W + 8.3, z: 122 + i * 2.6 });              // un slalom
for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) BIG.push({ k: 'planter', x: GARDEN.x0 + 1.5 + i * 2.8, z: GARDEN.z0 + 3 + r * 5 });
BIG.forEach(o => { o.key = o.z + Math.abs(o.x) * 1e-3; });    // même distance : le plus loin du chemin d'abord
BIG.sort((a, b) => a.key - b.key);

// ---------- Outils ----------
let CAM = 0, TINT = [1, 1, 1], GRASS = [127, 216, 90], GKEY = '';
const GRAD = new Map();
const isYard = () => S.state === 'level' && !!S.Levels.def && (S.Levels.def.world || 1) === 1;
const groundFog = () => (isYard() ? GROUND_FOG : 0);           // render/ground.js : la brume du sol dans la cour
const gfog = dz => Math.pow(clamp(dz / FAR, 0, 1), GROUND_FOG);
function ofog(dz, far) {                                         // les objets : la brume du sol, et ils s'effacent avant la limite
  const f = gfog(dz), t = clamp((dz - far * 0.7) / (far * 0.3), 0, 1);
  return f + (1 - f) * t * t * (3 - 2 * t);
}
// La couleur c à la lumière du moment (comme les images 3D : js/render/decor.js), dans la brume. raw : couleur déjà
// à la lumière du moment (celles de la palette)
function col(c, fog, al, raw) {
  c = rgb(c);
  const t = raw ? [1, 1, 1] : TINT;
  return css(mixA([c[0] * t[0], c[1] * t[1], c[2] * t[2]], pal.haze, fog), al);
}
// Le dégradé « couleur c au sol, dans la brume », de 1 m à l'horizon : un seul pour tout ce qui est peint de cette
// couleur (la brume ne dépend que de la hauteur à l'écran). Gardé tant que l'écran, la brume et la lumière ne changent
// pas (drawPlayground).
function ground(c, al = 1, id = c, raw = false) {
  const k = id + al;
  let gr = GRAD.get(k);
  if (!gr) {
    const y0 = yAt(NEAR), y1 = yAt(FAR);
    gr = S.ctx.createLinearGradient(0, y0, 0, y1);
    for (const dz of [1, 2, 4, 8, 16, 32, 64, 100, 150]) gr.addColorStop(clamp((yAt(dz) - y0) / (y1 - y0), 0, 1), col(c, gfog(dz), al, raw));
    GRAD.set(k, gr);
  }
  return gr;
}
const sx = (x, dz) => Lt.cx + x * Lt.F / dz;                    // un point (x m de côté, h m de haut, à dz m) → l'écran
const sy = (h, dz) => yAt(dz) - h * Lt.F / dz;
// Un polygone posé au sol (points [x, z], z le long du chemin), coupé à 1 m devant la caméra, ajouté au chemin en
// cours s'il est (au moins en partie) à l'écran. Rend true s'il a été ajouté. ADDED : combien depuis begin().
const PX = [], PY = [];
let ADDED = 0, DZ0 = 1e9, DZ1 = 0;                               // DZ0, DZ1 : le plus près et le plus loin depuis begin()
function begin(g) { g.beginPath(); ADDED = 0; DZ0 = 1e9; DZ1 = 0; }
function gpoly(g, pts) {
  let n = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, d0 = 1e9, d1 = 0;
  const put = (x, dz) => { const X = sx(x, dz), Y = yAt(dz); PX[n] = X; PY[n] = Y; n++; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (dz < d0) d0 = dz; if (dz > d1) d1 = dz; };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], da = a[1] - CAM, db = b[1] - CAM;
    if (da >= NEAR) put(a[0], da);
    if ((da >= NEAR) !== (db >= NEAR)) put(a[0] + (b[0] - a[0]) * (NEAR - da) / (db - da), NEAR);
  }
  if (n < 3 || x1 < 0 || x0 > S.W || y0 > S.H) return false;     // derrière la caméra, ou hors de l'écran
  g.moveTo(PX[0], PY[0]);
  for (let i = 1; i < n; i++) g.lineTo(PX[i], PY[i]);
  g.closePath(); ADDED++;
  if (d0 < DZ0) DZ0 = d0; if (d1 > DZ1) DZ1 = d1;
  return true;
}
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
function circle(x, z, r, n) { const pts = []; for (let i = 0; i < n; i++) { const a = TAU * i / n; pts.push([x + Math.sin(a) * r, z + Math.cos(a) * r]); } return pts; }
function gline(g, xa, za, xb, zb, w) {                           // un trait peint au sol, w m de large
  const dx = xb - xa, dz = zb - za, n = Math.hypot(dx, dz) || 1, ox = -dz / n * w / 2, oz = dx / n * w / 2;
  return gpoly(g, [[xa + ox, za + oz], [xb + ox, zb + oz], [xb - ox, zb - oz], [xa - ox, za - oz]]);
}
function garc(g, x, z, r, a0, a1, n, w) {                        // un arc peint au sol (angle 0 : vers les z croissants)
  let px = x + Math.sin(a0) * r, pz = z + Math.cos(a0) * r;
  for (let i = 1; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n, qx = x + Math.sin(a) * r, qz = z + Math.cos(a) * r;
    gline(g, px, pz, qx, qz, w); px = qx; pz = qz;
  }
}
// Un trait peint en travers du chemin (z constant) : une barre à l'écran, d'au moins 1 pixel de haut (sinon il
// disparaît au loin, comme les traits des mètres : render/ground.js)
function hbar(g, xa, xb, z, w) {
  const dz = z - CAM;
  if (dz < NEAR) return;
  const th = Math.max(1, w * CAM_H * Lt.F / (dz * dz)), a = sx(xa, dz), b = sx(xb, dz);
  if (Math.max(a, b) < 0 || Math.min(a, b) > S.W) return;
  g.rect(Math.min(a, b), yAt(dz) - th / 2, Math.abs(b - a), th); ADDED++;
  if (dz < DZ0) DZ0 = dz; if (dz > DZ1) DZ1 = dz;
}
// Peint ce qui a été ajouté depuis begin() : d'une seule couleur si la brume y change à peine (bien plus rapide),
// sinon avec le dégradé de la brume
function paint(g, c, al) {
  if (!ADDED) return;
  const f0 = gfog(DZ0), f1 = gfog(DZ1);
  g.fillStyle = f1 - f0 < 0.05 ? col(c, (f0 + f1) / 2, al) : ground(c, al);
  g.fill();
}
const paintLines = g => paint(g, PAINT, 0.92);                    // les lignes blanches des terrains

// ---------- Les couleurs de la cour ----------
// Le chemin devient une piste rouge, l'herbe devient du bitume. v3.5 : à la lumière du moment, comme les objets (le soir
// un peu doré, la nuit bleutée : avant, le bitume et la piste restaient clairs sous le ciel de nuit)
function tintPlayground() {
  GRASS = pal.grass1;                                            // l'herbe du moment : pour le dehors, derrière le grillage
  const t = S.decorTint ? S.decorTint() : [1, 1, 1], lit = c => { c = rgb(c); return [c[0] * t[0], c[1] * t[1], c[2] * t[2]]; };
  pal.path1 = mixA(pal.path1, lit(TRACK), 0.8); pal.path2 = mixA(pal.path2, lit(TRACK2), 0.8); pal.edge = mixA(pal.edge, lit(LINE), 0.85);
  pal.grass1 = mixA(pal.grass1, lit(ASPHALT), 0.85); pal.grass2 = mixA(pal.grass2, lit(ASPHALT2), 0.85);
}

// ---------- Le sol ----------
// L'herbe du dehors, derrière le grillage, de chaque côté (du grillage au bord de l'écran)
function drawOutside(g) {
  const dzN = 1.5, yN = yAt(dzN), yF = yAt(FAR);
  g.fillStyle = ground(GRASS, 1, 'herbe', true);
  for (const s of [-1, 1]) {
    const e = s < 0 ? -40 : S.W + 40;
    g.beginPath(); g.moveTo(sx(s * FENCE_X, FAR), yF); g.lineTo(e, yF); g.lineTo(e, yN); g.lineTo(sx(s * FENCE_X, dzN), yN); g.closePath(); g.fill();
  }
}

// Le terrain de basket : le fond bleu, les raquettes orange, les lignes blanches
function drawCourt(g, z0) {
  const C = COURT, a = z0 + C.z0, b = z0 + C.z1, zc = (a + b) / 2, W = 0.1, KW = 2.45, KL = 5.8;
  if (b - CAM < NEAR || a - CAM > FAR) return;
  begin(g); if (!gpoly(g, rect(C.x0, a, C.x1, b))) return;      // tout le terrain hors de l'écran : rien à peindre
  paint(g, COURT_C);
  begin(g); gpoly(g, rect(CXC - KW, a, CXC + KW, a + KL)); gpoly(g, rect(CXC - KW, b - KL, CXC + KW, b)); paint(g, KEY_C);
  begin(g);
  hbar(g, C.x0, C.x1, a, W); gline(g, C.x1, a, C.x1, b, W); hbar(g, C.x0, C.x1, b, W); gline(g, C.x0, b, C.x0, a, W);
  hbar(g, C.x0, C.x1, zc, W);
  garc(g, CXC, zc, 1.8, 0, TAU, 14, W);
  const A = Math.asin(6.6 / 6.75);
  for (const [zb, d] of [[a, 1], [b, -1]]) {                    // chaque moitié : raquette, lancers francs, ligne à 3 points
    const zf = zb + d * KL, zk = zb + d * 1.575, o = d > 0 ? 0 : Math.PI, ze = zk + d * 6.75 * Math.cos(A);
    hbar(g, CXC - KW, CXC + KW, zf, W); gline(g, CXC - KW, zb, CXC - KW, zf, W); gline(g, CXC + KW, zb, CXC + KW, zf, W);
    garc(g, CXC, zf, 1.8, o - Math.PI / 2, o + Math.PI / 2, 7, W);
    garc(g, CXC, zk, 6.75, o - A, o + A, 12, W);
    gline(g, CXC - 6.6, zb, CXC - 6.6, ze, W); gline(g, CXC + 6.6, zb, CXC + 6.6, ze, W);
  }
  paintLines(g);
  YS.court++;
}

// Le coin des jeux (tapis de sol, bord bleu), le bac à sable, le coin jardin (pelouse, bordure en bois), l'ombre sous
// le préau, la cible et les ronds de couleur. Au-delà de PAD_FAR, ils ne font que quelques pixels : pas dessinés.
const PAD_FAR = 80;
function drawPads(g, z0) {
  const P = PLAY, G = GARDEN, R = PREAU, T = TARGET, vis = (a, b) => z0 + b - CAM > NEAR && z0 + a - CAM < PAD_FAR;
  if (vis(P.z0, P.z1)) {
    begin(g); if (gpoly(g, rect(P.x1, z0 + P.z0, P.x0, z0 + P.z1))) {
      paint(g, MAT_EDGE); begin(g); gpoly(g, rect(P.x1 + 0.6, z0 + P.z0 + 0.6, P.x0 - 0.6, z0 + P.z1 - 0.6)); paint(g, MAT_C);
    }
  }
  if (vis(SAND.z0, SAND.z1)) {
    begin(g); if (gpoly(g, rect(SAND.x0, z0 + SAND.z0, SAND.x1, z0 + SAND.z1))) {
      paint(g, LAWN_EDGE); begin(g); gpoly(g, rect(SAND.x0 - 0.3, z0 + SAND.z0 + 0.3, SAND.x1 + 0.3, z0 + SAND.z1 - 0.3)); paint(g, SAND_C);
    }
  }
  if (vis(G.z0, G.z1)) {
    begin(g); if (gpoly(g, rect(G.x0, z0 + G.z0, G.x1, z0 + G.z1))) {
      paint(g, LAWN_EDGE); begin(g); gpoly(g, rect(G.x0 + 0.35, z0 + G.z0 + 0.35, G.x1 - 0.35, z0 + G.z1 - 0.35)); paint(g, LAWN);
    }
  }
  if (vis(R.z0, R.z1)) { begin(g); gpoly(g, rect(R.x1, z0 + R.z0 - 0.4, R.x0 + 0.5, z0 + R.z1)); paint(g, SHADOW, 0.22); }
  if (vis(T.z - 2.2, T.z + 2.2)) {                                // la cible : 4 anneaux
    const TC = ['#118AB2', '#FFFFFF', '#EF476F', '#FFD166'];
    for (let i = 0; i < 4; i++) { begin(g); if (!gpoly(g, circle(T.x, z0 + T.z, T.r[i], 22))) break; paint(g, TC[i], 0.95); }
  }
  if (vis(DOTS.z - 0.5, DOTS.z + 6)) {                            // les ronds : une couleur par rangée, 5 ronds par rangée
    for (let c = 0; c < 4; c++) {
      begin(g);
      for (let j = 0; j < 5; j++) gpoly(g, circle(DOTS.x - c * DOTS.step, z0 + DOTS.z + j * DOTS.step, DOTS.r, 10));
      paint(g, PANELS[c], 0.95);
    }
  }
}

// Le petit terrain de foot : les lignes blanches (les buts sont dessinés avec les grands objets : drawGoal)
function drawPitch(g, z0) {
  const P = PITCH, a = z0 + P.z0, b = z0 + P.z1, zc = (a + b) / 2, W = 0.1;
  if (b - CAM < NEAR || a - CAM > PAD_FAR + 10) return;
  begin(g);
  hbar(g, P.x0, P.x1, a, W); gline(g, P.x1, a, P.x1, b, W); hbar(g, P.x0, P.x1, b, W); gline(g, P.x0, b, P.x0, a, W);
  hbar(g, P.x0, P.x1, zc, W); garc(g, PXC, zc, 2.2, 0, TAU, 14, W);
  for (const [zb, d] of [[a, 1], [b, -1]]) {
    const zf = zb + d * 4;
    hbar(g, PXC - 3.6, PXC + 3.6, zf, W); gline(g, PXC - 3.6, zb, PXC - 3.6, zf, W); gline(g, PXC + 3.6, zb, PXC + 3.6, zf, W);
  }
  paintLines(g);
}

// Marelle de couleur sur le chemin (1-2-3 / 4-5 / 6 / 7-8 / CIEL) : les cases peintes, puis le contour blanc
const HOP = [[1], [2], [3], [4, 5], [6], [7, 8]], HCW = 0.55;
function hopCells(g, z0, c) {
  let n = 0;
  HOP.forEach((row, i) => {
    const za = z0 + i * HCW, x0 = -HCW * row.length / 2;
    for (let k = 0; k < row.length; k++, n++) if (c < 0 || n % 4 === c) gpoly(g, rect(x0 + k * HCW, za, x0 + (k + 1) * HCW, za + HCW));
  });
  const zc = z0 + HOP.length * HCW, pts = [];                    // le « CIEL » en demi-cercle
  for (let i = 0; i <= 12; i++) { const an = Math.PI * i / 12; pts.push([Math.cos(an) * HCW, zc + Math.sin(an) * HCW * 0.9]); }
  if (c < 0 || c === 0) gpoly(g, pts);
}
function drawHopscotch(g, z0) {
  const dz0 = z0 - CAM;
  if (dz0 < -4 || dz0 > 70) return;
  for (let c = 0; c < 4; c++) { begin(g); hopCells(g, z0, c); paint(g, HOP_C[c], 0.9); }
  begin(g); hopCells(g, z0, -1);
  if (!ADDED) return;
  g.strokeStyle = col(PAINT, gfog(Math.max(dz0, 1)), 0.85); g.lineWidth = Math.max(1, 0.05 * Lt.F / Math.max(dz0, 1.5)); g.lineJoin = 'round'; g.stroke();
}

// ---------- Le grillage ----------
// Un grand rectangle (le grillage, vert transparent) et ses poteaux, de chaque côté. Seulement la partie à l'écran ;
// les poteaux sont groupés par brume (4 couleurs) : peu de dessins.
function drawFence(g, far) {
  const dzF = Math.min(FAR, far * 1.25), F = Lt.F, fm = ofog((2 * FENCE_X * F / S.W + dzF) / 3, far * 1.25);
  for (const s of [-1, 1]) {
    const X = s * FENCE_X, dzN = Math.max(2, FENCE_X * F / (S.W / 2 + 60)), x0 = sx(X, dzN), x1 = sx(X, dzF);
    if (dzN >= dzF || (s < 0 ? x1 < -5 : x1 > S.W + 5)) continue;   // téléphone en hauteur : hors de l'écran
    // le grillage (vert transparent) et ses 3 fils (de minces bandes : bien plus rapides que des traits)
    g.beginPath(); g.moveTo(x0, yAt(dzN)); g.lineTo(x1, yAt(dzF)); g.lineTo(x1, sy(FENCE_H, dzF)); g.lineTo(x0, sy(FENCE_H, dzN)); g.closePath();
    g.fillStyle = col(FENCE_C, fm, 0.32); g.fill();
    g.beginPath();
    for (const h of [0.08, FENCE_H * 0.5, FENCE_H]) {
      const ya = sy(h, dzN), yb = sy(h, dzF);
      g.moveTo(x0, ya - 0.8); g.lineTo(x1, yb - 0.6); g.lineTo(x1, yb + 0.6); g.lineTo(x0, ya + 0.8); g.closePath();
    }
    g.fillStyle = col(POST_C, fm); g.fill();
    // les poteaux, groupés par brume (4 couleurs), en rectangles
    const z0 = Math.ceil((CAM + dzN) / POST) * POST;
    for (let b = 0; b < 4; b++) {
      const da = dzN + (dzF - dzN) * b / 4, db = dzN + (dzF - dzN) * (b + 1) / 4;
      g.fillStyle = col(POST_C, ofog((da + db) / 2, far * 1.25));
      for (let z = z0; z < CAM + db; z += POST) {
        const dz = z - CAM;
        if (dz < da) continue;
        if (FENCE_X * F * POST / (dz * dz) < 3) break;              // plus serrés que 3 px : on ne les voit plus
        const x = sx(X, dz), top = sy(FENCE_H, dz), w = Math.max(1, 0.07 * F / dz);
        g.fillRect(x - w / 2, top, w, yAt(dz) - top);
      }
    }
  }
  YS.fence++;
}

// ---------- Les objets en 3D (images), et leur dessin d'avant en code ----------
// Les petits objets s'effacent plus tôt (au loin, ils ne font que quelques pixels) : moins de dessins
const SMALL = { bench: 0.68, planter: 0.68, cone: 0.55, ball: 0.5, ball2: 0.5 };
function spr(k, xw, z, side, far, k2 = 1) {                     // l'objet k posé au sol en (xw m de côté, z)
  const dz = z - CAM;
  if (SMALL[k]) far *= SMALL[k];
  if (dz < 1.5 || dz > far) return;
  const sc = Lt.F / dz, x = Lt.cx + xw * sc;
  if (x < -6 * sc * k2 || x > S.W + 6 * sc * k2) return;
  const fog = ofog(dz, far), y = yAt(dz);
  if (S.decorSprite && S.decorSprite(k, x, y, sc, fog, side, k2)) return;
  drawYardProp(k, x, y, sc * k2, fog, Math.round(z * 7 + side));  // pas d'image (pas encore décodée, ou WebP illisible)
}
function drawYardProp(k, x, y, sc, fog, seed) {
  const g = S.ctx, f = c => mix(c, pal.haze, fog), ol = fog < 0.6 && sc > 4;
  g.lineWidth = Math.max(1, 0.05 * sc); g.strokeStyle = css(INK, 1 - fog); g.lineJoin = 'round'; g.lineCap = 'round';
  if (k === 'tree') { drawProp(0.1, x, y, sc, fog, seed); return; }
  if (k === 'bench') {
    const w = 1.5 * sc, h = 0.45 * sc;
    g.fillStyle = f('#2A9D8F');
    rrp(g, x - w / 2, y - h - 0.12 * sc, w, 0.14 * sc, 0.05 * sc); g.fill(); if (ol) g.stroke();
    rrp(g, x - w / 2, y - h - 0.5 * sc, w, 0.14 * sc, 0.05 * sc); g.fill(); if (ol) g.stroke();
    g.fillStyle = f('#5C4033');
    for (const sd of [-1, 1]) { rrp(g, x + sd * w * 0.38 - 0.05 * sc, y - h, 0.1 * sc, h, 0.03 * sc); g.fill(); if (ol) g.stroke(); }
    return;
  }
  if (k === 'planter') {
    const w = 1.9 * sc, h = 0.5 * sc;
    g.fillStyle = f('#6CC4B4'); rrp(g, x - w / 2, y - h, w, h, 0.06 * sc); g.fill(); if (ol) g.stroke();
    for (let i = 0; i < 5; i++) {
      g.fillStyle = f(i % 2 ? '#B57BE0' : '#F2789F');
      g.beginPath(); g.arc(x - w * 0.4 + i * w * 0.2, y - h - 0.12 * sc, 0.16 * sc, 0, TAU); g.fill();
    }
    return;
  }
  if (k === 'hoop') {
    const h = 2.9 * sc;
    g.fillStyle = f('#8D99AE'); rrp(g, x - 0.06 * sc, y - h, 0.12 * sc, h, 0.04 * sc); g.fill(); if (ol) g.stroke();
    g.fillStyle = f('#FFFFFF'); rrp(g, x - 0.55 * sc, y - h - 0.35 * sc, 1.1 * sc, 0.7 * sc, 0.06 * sc); g.fill(); if (ol) g.stroke();
    g.strokeStyle = f('#EF476F'); g.lineWidth = Math.max(1, 0.05 * sc);
    g.strokeRect(x - 0.22 * sc, y - h - 0.12 * sc, 0.44 * sc, 0.3 * sc);
    g.strokeStyle = f('#FF7A00'); g.lineWidth = Math.max(1.2, 0.07 * sc);
    g.beginPath(); g.ellipse(x, y - h + 0.28 * sc, 0.26 * sc, 0.07 * sc, 0, 0, TAU); g.stroke();
    return;
  }
  if (k === 'cone') {
    g.fillStyle = f('#FF7A00');
    g.beginPath(); g.moveTo(x - 0.22 * sc, y); g.lineTo(x, y - 0.55 * sc); g.lineTo(x + 0.22 * sc, y); g.closePath(); g.fill(); if (ol) g.stroke();
    g.fillStyle = f('#FFFFFF'); g.fillRect(x - 0.12 * sc, y - 0.3 * sc, 0.24 * sc, 0.08 * sc);
    return;
  }
  if (k === 'ball' || k === 'ball2') {
    const r = 0.22 * sc, by = y - r;
    g.fillStyle = f(k === 'ball' ? '#EF476F' : '#FFD166');
    g.beginPath(); g.arc(x, by, r, 0, TAU); g.fill(); if (ol) g.stroke();
    g.fillStyle = css('#FFFFFF', 0.5 * (1 - fog)); g.beginPath(); g.arc(x - r * 0.35, by - r * 0.35, r * 0.3, 0, TAU); g.fill();
  }
  // l'école et la structure de jeux : rien tant que leur image n'est pas prête
}

// ---------- L'allée ----------
// Ce qu'il y a à l'emplacement k (z = k × 4,5 m) du côté s : un platane tous les 3 emplacements (tous les 13,5 m :
// on voit la cour entre eux) ; entre eux, des bancs, des jardinières ou rien. Devant l'école (au début de la cour, à
// gauche) : des jardinières et des bancs, pas d'arbre (ils la cacheraient).
function avenueAt(k, s) {
  const z = k * AV_STEP, h = hash(k * 3.71 + s * 1.37);
  if (s < 0 && z < SCHOOL.clear) return k % 2 ? (h < 0.5 ? 'bench' : '') : 'planter';
  if (k % 3 === 0) return 'tree';
  return k % 3 === 1 ? (h < 0.5 ? 'planter' : h < 0.85 ? 'bench' : '') : (h < 0.3 ? 'bench' : h < 0.6 ? 'planter' : '');
}
function drawAvenue(far) {
  const k0 = Math.max(0, Math.ceil((CAM + 1.5) / AV_STEP)), k1 = Math.floor((CAM + far) / AV_STEP);
  for (let k = k1; k >= k0; k--) for (let s = -1; s <= 1; s += 2) {
    const what = avenueAt(k, s);
    if (what) spr(what, s * AV_X, k * AV_STEP, s, far, what === 'tree' ? 0.94 + 0.12 * hash(k * 5.3 + s) : 1);
  }
}

// ---------- Le préau ----------
// Un toit en pente (plus haut au fond : on voit ses tuiles d'en haut, la caméra est plus haute que sa pente), posé sur
// des poteaux en bois devant et sur le mur du fond ; sous le toit, l'ombre, des bancs et les dessins des enfants.
function drawPreau(g, z0, far) {
  const P = PREAU, near = z0 + P.z0, za = Math.max(near, CAM + 1.2), zb = z0 + P.z1;
  if (zb - CAM < 1.6 || za - CAM > far * 0.85) return;
  const dA = za - CAM, dB = zb - CAM, f = ofog((dA + dB) / 2, far), lw = Math.max(1, 0.04 * Lt.F / ((dA + dB) / 2));
  const poly = pts => { g.beginPath(); for (let i = 0; i < pts.length; i += 3) { const X = sx(pts[i], pts[i + 2]), Y = sy(pts[i + 1], pts[i + 2]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.closePath(); };
  const fill = (c, ink) => { g.fillStyle = col(c, f); g.fill(); if (ink) { g.strokeStyle = css(INK, 1 - f); g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); } };
  // le mur du fond (crème, soubassement plus foncé) et les dessins des enfants
  poly([P.x1, 0, dA, P.x1, 0, dB, P.x1, P.h1, dB, P.x1, P.h1, dA]); fill(WALL);
  poly([P.x1, 0, dA, P.x1, 0, dB, P.x1, 0.7, dB, P.x1, 0.7, dA]); fill(WALL_LOW);
  for (let i = 0; i < 8; i++) {
    const a = near + 0.7 + i * 2.2 - CAM, b = a + 1.4;
    if (a < 1.2 || b > dB) continue;
    poly([P.x1, 1.25, a, P.x1, 1.25, b, P.x1, 2.25 + (i % 2) * 0.2, b, P.x1, 2.25 + (i % 2) * 0.2, a]); fill(PANELS[(i * 3) % 4]);
  }
  // les bancs, du fond vers l'avant
  for (const bz of [12.5, 7.5, 2.5]) spr('bench', P.x1 + 1.3, near + bz, -1, far);
  // les poteaux, tous les 4,5 m sur le devant
  for (let zp = P.z1; zp >= P.z0 - 0.01; zp -= 4.5) {
    const dz = z0 + zp - CAM;
    if (dz < 1.2) continue;
    const w = 0.14 * Lt.F / dz, x = sx(P.x0, dz), top = sy(P.h0, dz);
    g.beginPath(); g.rect(x - w, top, 2 * w, yAt(dz) - top); fill(WOOD, true);
  }
  // le toit (il dépasse un peu devant les poteaux) : le dessus en tuiles et ses rangées, la bordure de devant, et le
  // côté (s'il n'est pas coupé)
  const t = P.t, xe = P.x0 + P.eave, he = P.h0 - P.eave * (P.h1 - P.h0) / (P.x0 - P.x1);
  poly([xe, he + t, dA, xe, he + t, dB, P.x1, P.h1 + t, dB, P.x1, P.h1 + t, dA]); fill(ROOF, true);
  g.beginPath();
  for (const u of [0.2, 0.4, 0.6, 0.8]) {
    const x = xe + (P.x1 - xe) * u, h = he + (P.h1 - he) * u + t;
    g.moveTo(sx(x, dA), sy(h, dA)); g.lineTo(sx(x, dB), sy(h, dB));
  }
  g.strokeStyle = col(ROOF_EDGE, f); g.lineWidth = lw; g.stroke();
  poly([xe, he, dA, xe, he, dB, xe, he + t, dB, xe, he + t, dA]); fill(ROOF_EDGE, true);
  if (near >= za) { poly([xe, he, dA, xe, he + t, dA, P.x1, P.h1 + t, dA, P.x1, P.h1, dA]); fill(ROOF_EDGE, true); }
  YS.preau++;
}

// ---------- Les buts du petit terrain de foot ----------
// d = 1 : le but du bout près de toi (il regarde le terrain : on voit d'abord son filet) ; d = -1 : celui du fond
function drawGoal(g, xc, zg, d, far) {
  const dz = zg - CAM, zb = zg - d * 1.1;                        // zb : le fond du filet, derrière la ligne
  if (dz < 2 || zb - CAM < 1.5 || dz > far * 0.6) return;
  const f = ofog(dz, far * 0.6), W2 = 1.5, H = 1.6, HB = 1.05, lw = Math.max(1.5, 0.09 * Lt.F / dz);
  const P = (x, h, z) => [sx(x, z - CAM), sy(h, z - CAM)];
  const net = () => {                                            // le filet : fond, dessus et côtés, blanc transparent
    g.beginPath();
    for (const q of [[P(xc - W2, 0, zb), P(xc + W2, 0, zb), P(xc + W2, HB, zb), P(xc - W2, HB, zb)],
                     [P(xc - W2, H, zg), P(xc + W2, H, zg), P(xc + W2, HB, zb), P(xc - W2, HB, zb)],
                     [P(xc - W2, 0, zg), P(xc - W2, H, zg), P(xc - W2, HB, zb), P(xc - W2, 0, zb)],
                     [P(xc + W2, 0, zg), P(xc + W2, H, zg), P(xc + W2, HB, zb), P(xc + W2, 0, zb)]]) {
      g.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) g.lineTo(q[i][0], q[i][1]); g.closePath();
    }
    g.fillStyle = css('#FFFFFF', 0.22 * (1 - f)); g.fill();
    g.strokeStyle = css('#FFFFFF', 0.55 * (1 - f)); g.lineWidth = 1; g.stroke();
  };
  const frame = () => {                                          // les poteaux et la barre : blancs, contour noir
    const a = P(xc - W2, 0, zg), b = P(xc - W2, H, zg), c = P(xc + W2, H, zg), e = P(xc + W2, 0, zg);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(e[0], e[1]);
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = css(INK, 1 - f); g.lineWidth = lw * 1.8; g.stroke();
    g.strokeStyle = col('#FFFFFF', f); g.lineWidth = lw; g.stroke();
  };
  if (d > 0) { frame(); net(); } else { net(); frame(); }
}

// ---------- Les tables de ping-pong (en béton, comme dans les cours d'école) ----------
// Une boîte posée au sol : on voit son dessus (la caméra est plus haute), son côté vers le chemin et son bout vers toi
function box(g, x0, x1, h0, h1, z0, z1, cTop, cSide, f, lw) {
  const a = Math.max(z0, CAM + 1.2) - CAM, b = z1 - CAM, xs = x1 < 0 ? x1 : x0;
  if (b <= a) return;
  const face = (q, c) => {
    g.beginPath();
    for (let i = 0; i < q.length; i += 3) { const X = sx(q[i], q[i + 2]), Y = sy(q[i + 1], q[i + 2]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
    g.closePath(); g.fillStyle = col(c, f); g.fill(); g.strokeStyle = css(INK, 1 - f); g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
  };
  face([xs, h0, a, xs, h0, b, xs, h1, b, xs, h1, a], cSide);
  if (z0 >= CAM + 1.2) face([x0, h0, a, x1, h0, a, x1, h1, a, x0, h1, a], cSide);
  face([x0, h1, a, x1, h1, a, x1, h1, b, x0, h1, b], cTop);
}
function drawTable(g, x, z, far) {
  const dz = z - CAM;
  if (dz < 2.5 || dz > far * 0.75) return;
  const f = ofog(dz, far * 0.75), lw = Math.max(1, 0.035 * Lt.F / dz), W2 = 0.76, L2 = 1.37, H = 0.76;
  box(g, x - 0.28, x + 0.28, 0, H - 0.08, z - 0.85, z + 0.85, CONCRETE, '#9C9A96', f, lw);        // le pied
  box(g, x - W2, x + W2, H - 0.08, H, z - L2, z + L2, TABLE_C, TABLE_EDGE, f, lw);                 // le plateau
  const P = (px, pz) => [sx(px, pz - CAM), sy(H, pz - CAM)];
  g.beginPath();                                                   // les lignes blanches : le bord et le milieu
  for (const q of [[x - W2 + 0.04, z - L2 + 0.04], [x + W2 - 0.04, z - L2 + 0.04], [x + W2 - 0.04, z + L2 - 0.04], [x - W2 + 0.04, z + L2 - 0.04]]) {
    const [X, Y] = P(q[0], q[1]); g.lineTo(X, Y);                  // (le 1er lineTo d'un chemin vide sert de moveTo)
  }
  g.closePath();
  const m0 = P(x, z - L2 + 0.04), m1 = P(x, z + L2 - 0.04); g.moveTo(m0[0], m0[1]); g.lineTo(m1[0], m1[1]);
  g.strokeStyle = col('#FFFFFF', f, 0.9); g.lineWidth = Math.max(1, 0.025 * Lt.F / dz); g.stroke();
  const n0 = [sx(x - W2 - 0.12, dz), sy(H, dz)], n1 = [sx(x + W2 + 0.12, dz), sy(H, dz)];   // le filet, au milieu
  const t0 = [n0[0], sy(H + 0.16, dz)], t1 = [n1[0], sy(H + 0.16, dz)];
  g.beginPath(); g.moveTo(n0[0], n0[1]); g.lineTo(n1[0], n1[1]); g.lineTo(t1[0], t1[1]); g.lineTo(t0[0], t0[1]); g.closePath();
  g.fillStyle = css('#FFFFFF', 0.45 * (1 - f)); g.fill(); g.strokeStyle = css(INK, 1 - f); g.lineWidth = lw; g.stroke();
}

// ---------- Toute la cour ----------
const YS = { court: 0, preau: 0, fence: 0 };                     // ce qui a été dessiné à la dernière image (pour les tests)
function drawPlayground(camZ) {
  const g = S.ctx, far = DIST * S.Q.decor;
  CAM = camZ; YS.court = YS.preau = YS.fence = 0;
  TINT = S.decorTint ? S.decorTint() : [1, 1, 1];
  const gk = Lt.hy + '|' + Lt.F + '|' + S.tiltPx + '|' + pal.haze + '|' + TINT + '|' + GRASS;   // les dégradés du sol : à refaire ?
  if (gk !== GKEY) { GKEY = gk; GRAD.clear(); }
  const p0 = Math.max(0, Math.floor((camZ - YARD * 0.5) / YARD)), p1 = Math.floor((camZ + FAR) / YARD);
  // 1. le sol : le dehors, puis ce qui est peint (du loin vers le près)
  drawOutside(g);
  for (let p = p1; p >= p0; p--) { drawCourt(g, p * YARD); drawPitch(g, p * YARD); drawPads(g, p * YARD); }
  const h0 = Math.ceil((camZ - 10) / HOP_EVERY), h1 = Math.floor((camZ + 70) / HOP_EVERY);   // la 1re : juste après le départ
  for (let k = h1; k >= Math.max(0, h0); k--) drawHopscotch(g, k ? k * HOP_EVERY + hash(k * 9.1) * 6 : 5);
  // 2. les arbres du dehors, puis le grillage
  const o0 = Math.max(0, Math.ceil((camZ + 1.5 - 4) / OUT_STEP)), o1 = Math.floor((camZ + far * 0.85 - 4) / OUT_STEP);
  for (let k = o1; k >= o0; k--) for (let s = -1; s <= 1; s += 2) {
    const z = 4 + k * OUT_STEP + hash(k * 1.9 + s) * 3;
    spr('tree', s * (OUT_X + hash(k * 4.1 + s * 2) * 3.5), z, s, far, 1.12 + 0.3 * hash(k * 7.7 + s));
  }
  drawFence(g, far);
  // 3. les grands objets de la cour, du loin vers le près
  for (let p = p1; p >= p0; p--) {
    for (let i = BIG.length - 1; i >= 0; i--) {
      const o = BIG[i], z = p * YARD + o.z;
      if (o.first && p > 0) continue;
      if (o.k === 'preau') drawPreau(g, p * YARD, far);
      else if (o.k === 'goal') drawGoal(g, o.x, z, o.d, far);
      else if (o.k === 'table') drawTable(g, o.x, z, far);
      else spr(o.k, o.x, z, o.x < 0 ? -1 : 1, far);
    }
  }
  // 4. l'allée (platanes, bancs, jardinières), du loin vers le près
  drawAvenue(far);
}

Object.assign(S, { tintPlayground, drawPlayground, groundFog, Yard: { YARD, COURT, SCHOOL, PREAU, PLAY, GARDEN, AV_X, FENCE_X, drawn: YS } });
})(window.Soleil);
