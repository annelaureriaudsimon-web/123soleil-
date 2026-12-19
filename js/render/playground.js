/* js/render/playground.js — Le décor du monde 1 « La cour de récré ».
   v3.5 : une vraie cour d'école, dessinée d'après un plan. v3.6 : sa direction artistique (le visuel seulement) :
   - le sol : un bitume chaud (gris beige rosé, qui prend la lumière du soir), des taches de couleur, des fissures, des
     plaques d'égout, des feuilles mortes sous les arbres ; une bordure nette entre le bitume et l'herbe ;
   - les ombres : chaque objet a la sienne au sol ; le soleil est devant, elles s'étirent vers la caméra (plus longues le
     soir) ; le liseré doré du soir sur les images 3D (js/render/decor.js) ;
   - un seul style : les images 3D viennent des modèles du jeu (godot/assets/models/cour.glb : arbres, buisson, banc,
     panier, école) ou sont ramenées à des aplats (tools/make_decor.py) ;
   - les arbres : 3 sortes (rond, haut, buisson), de taille et d'orientation variées, en petits groupes irréguliers,
     jamais en miroir d'un côté à l'autre ; une grille en fonte ou un carré de terre au pied ; des bancs à leur ombre ;
     près du chemin, seulement des objets bas (petits arbres, buissons, bancs, jardinières) : le centre reste lisible ;
   - le soleil reste dégagé : un objet qui s'approcherait de son disque ou de ses rayons s'efface avant (keepA) ; en
     paysage (le soleil y prend plus de place), la cour s'écarte du chemin (SL) ;
   - l'horizon : à la place du grillage et de sa rangée d'arbres, l'herbe derrière la bordure, puis 3 plans de fond de
     plus en plus pâles (toits et arbres, la ville et son clocher, les collines) et la brume couleur du ciel.
   Le plan (x : de côté, en m, + à droite ; z : le long du chemin, en m) est fait une fois, au chargement (buildPlan) ;
   il se répète tous les YARD m (l'école n'est qu'au début). Ordre de dessin, du fond vers l'avant : le sol, les ombres,
   les objets de l'herbe, ceux de la cour, ceux près du chemin (ce qui est plus près du chemin n'est jamais caché par
   ce qui en est plus loin). Rien ici ne touche à la logique du jeu. */
(function (S) {
'use strict';
const { INK, TAU, FAR, CAM_H, clamp, css, mix, mixA, rgb, hash, pal, Lt, yAt, rrp, drawProp } = S;

// ---------- Réglages ----------
const YARD = 170;                // le plan se répète tous les 170 m (un niveau du monde 1 fait 130 à 180 m)
const DIST = 118;                // les objets sont dessinés jusqu'à 118 m devant la caméra (× la qualité : S.Q.decor)
const GROUND_FOG = 1.35;         // brume de la cour : (distance / 150 m) ^ 1,35 (ailleurs : ^ 0,7, bien plus brumeux)
const NEAR = 1;                  // le sol peint est coupé à 1 m devant la caméra
const CURB = 21;                 // la bordure : le bitume avant, l'herbe après (m de côté)
const IN_X = 6;                  // jusque-là : les objets près du chemin (toujours bas : jamais au-dessus de l'horizon)
const HOP_EVERY = 38;            // une marelle sur le chemin tous les 38 m (environ)
// Le plan : cx = le milieu de chaque coin (en m, téléphone en hauteur ; × SL en paysage), hw = sa demi-largeur
const COURT = { cx: 14.95, hw: 7.5, z0: 14, z1: 42 };            // le terrain de basket (15 × 28 m)
const PITCH = { cx: 14.95, hw: 6.5, z0: 80, z1: 110 };           // le petit terrain de foot
const GARDEN = { cx: 13.25, hw: 4.3, z0: 56, z1: 67 };           // le coin jardin (pelouse, jardinières)
const SCHOOL = { cx: -10.15, hw: 2.55, z: 12, hl: 5.8 };          // l'école (sa façade vers le chemin), au début
const TARGET = { cx: -9.4, z: 33, r: [2.2, 1.65, 1.1, 0.55] };    // une cible peinte au sol
const DOTS = { cx: -8.0, z: 52.5, step: 1.35, r: 0.5 };          // des ronds de couleur peints
const PLAY = { cx: -9.95, hw: 3.5, z0: 66, z1: 80 };             // le coin des jeux (tapis de sol, toboggan)
const SAND = { cx: -8.9, hw: 2.5, z0: 84.5, z1: 90.5 };          // le bac à sable
// le préau : un toit à peine en pente, toujours plus bas que la caméra (3 m) : il ne monte jamais au-dessus de l'horizon,
// donc jamais vers le soleil (v3.5 : 5,6 m au fond, il s'effaçait tout entier près du soleil)
const PREAU = { cx: -10.65, hw: 3.5, z0: 98, z1: 116, h0: 2.3, h1: 2.64, t: 0.28, eave: 0.6 };
const TABLES = [{ cx: -9.95, z: 136 }, { cx: 10.45, z: 154 }];   // les tables de ping-pong en béton
const CONES = { x: 9.25, z: 122 };                                // un slalom de plots
// Les couleurs
const TRACK = '#E07A5F', TRACK2 = '#D66D53', LINE = '#F6F1E7';
const ASPHALT = '#BCAAA3', ASPHALT2 = '#B8A69F';                 // v3.6 : un bitume chaud, gris beige rosé
const PATCH_C = ['#C9B9B1', '#A99891'], STAIN_C = '#8E7D78', CRACK_C = '#7A6964';
const COURT_C = '#4E9CD2', KEY_C = '#E6735A', PAINT = '#FFFFFF', MAT_C = '#F2A65A', MAT_EDGE = '#5FB0E0';
const LAWN = '#7CCB5E', LAWN_EDGE = '#B98A5E', SAND_C = '#EED59B', CURB_C = '#DDD5CC';
const GRATE_F = '#8E857F', GRATE_C = '#5E5651', DIRT_F = '#7A5A40', DIRT_C = '#8E6B4C', MULCH = '#7E5E45';
const MANHOLE_F = '#6E6560', MANHOLE_C = '#8A807A', LEAF_C = ['#E08A3A', '#C9622B', '#E9B44C'];
const SHADOW_C = '#3A2A4E', TABLE_C = '#2E8B6E', TABLE_EDGE = '#1F604D', CONCRETE = '#B4B2AE';
const ROOF = '#DB6B42', ROOF_EDGE = '#A94A2C', WALL = '#F4E3C1', WALL_LOW = '#D7BC93', WOOD = '#8B5A3B';
const PANELS = ['#EF476F', '#FFD166', '#06D6A0', '#118AB2'];
const HOP_C = ['#FFD166', '#7ED3F7', '#F78FB3', '#9BE08A'];

// ---------- Le plan (fait une fois) ----------
// Trois bandes d'objets, chacune triée de près à loin : OUT (l'herbe, derrière la bordure), YD (la cour), IN (près du
// chemin, objets bas). Un objet : { k (image), x, z, k2 (taille), kind, first }. Et le sol : taches, fissures, bases…
const IN = [], YD = [], OUT = [];
const DEC = { patch: [[], []], stain: [], crack: [], manhole: [], grate: [], dirt: [], mulch: [], leaf: [[], [], []], game: [] };
const ZONES = [];                                                // les coins (pas d'arbre dedans) : [x0, x1, z0, z1]
function buildPlan() {
  let seed = 7;
  const rnd = () => hash(seed++ * 1.618 + 0.37), pick = a => a[Math.floor(rnd() * a.length) % a.length];
  const zone = (cx, hw, z0, z1) => ZONES.push([cx - hw - 0.9, cx + hw + 0.9, z0 - 0.9, z1 + 0.9]);
  zone(COURT.cx, COURT.hw, COURT.z0, COURT.z1); zone(PITCH.cx, PITCH.hw, PITCH.z0, PITCH.z1); zone(GARDEN.cx, GARDEN.hw, GARDEN.z0, GARDEN.z1);
  zone(SCHOOL.cx, SCHOOL.hw, SCHOOL.z - SCHOOL.hl, SCHOOL.z + SCHOOL.hl); zone(TARGET.cx, 2.2, TARGET.z - 2.2, TARGET.z + 2.2);
  zone(DOTS.cx - 2, 2.6, DOTS.z - 0.6, DOTS.z + 6); zone(PLAY.cx, PLAY.hw, PLAY.z0, PLAY.z1); zone(SAND.cx, SAND.hw, SAND.z0, SAND.z1);
  zone(PREAU.cx, PREAU.hw, PREAU.z0, PREAU.z1); for (const t of TABLES) zone(t.cx, 1.2, t.z - 1.8, t.z + 1.8);
  zone(CONES.x, 0.8, CONES.z - 1, CONES.z + 12);
  const free = (x, z) => !ZONES.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
  const ROUND = ['tree', 'tree_b', 'tree_c'], TALL = ['treeT', 'treeT_b'], BUSH = ['bush', 'bush_b'];
  // les feuilles mortes autour d'un arbre : [x de l'arbre, z, décalage x, décalage z, angle]
  const leaves = (x, z, n) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = 0.7 + rnd() * 1.6; DEC.leaf[i % 3].push([x, z, Math.cos(a) * r, Math.sin(a) * r * 0.9, rnd() * TAU]); } };
  // jamais la même chose en miroir de l'autre côté, à la même distance : décalé de 2,6 m s'il le faut
  const unmirror = (k, x, z) => {
    for (let n = 0; n < 3; n++) {
      if (![IN, YD, OUT].some(L => L.some(o => o.k === k && o.x * x < 0 && Math.abs(o.x + x) < 1.5 && Math.abs(o.z - z) < 1.5))) break;
      z += 2.6;
    }
    return z;
  };
  const put = (list, k, x, z, k2) => { z = unmirror(k, x, z); list.push({ k, x, z, k2, kind: 'spr' }); return z; };
  // un arbre (ou un buisson) et sa base au sol : grille en fonte ou carré de terre (fleuri une fois sur deux) sur le
  // bitume, terre dans l'herbe
  function tree(list, k, x, z, k2, onGrass) {
    z = put(list, k, x, z, k2);
    if (k.startsWith('bush')) return;
    if (onGrass) { DEC.mulch.push([x, z]); return; }
    if (rnd() < 0.6) DEC.grate.push([x, z]);
    else {
      DEC.dirt.push([x, z]);
      if (rnd() < 0.5) list.push({ k: 'flowers', x: x + Math.sign(x) * 0.3, z: z - 0.3, k2: 0.75, kind: 'spr' });   // (au pied : pas décalé)
    }
    leaves(x, z, 7 + Math.floor(rnd() * 6));
  }
  for (const s of [-1, 1]) {
    // près du chemin : des objets bas, irréguliers (de petits arbres de moins de 3 m : ils ne montent jamais au-dessus
    // de l'horizon, la caméra est à 3 m)
    for (let z = 3 + rnd() * 3; z < YARD - 2; z += 4 + rnd() * 4.5) {
      const r = rnd(), x = s * (3.5 + rnd() * 1.9), zz = z + (rnd() - 0.5) * 1.5;   // (à 3,5 m au moins : les rivaux courent à moins de 2 m)
      if (r < 0.28) tree(IN, pick(ROUND), x, zz, 0.58 + rnd() * 0.19, false);
      else if (r < 0.52) { tree(IN, pick(BUSH), x, zz, 0.8 + rnd() * 0.45, false); if (rnd() < 0.5) tree(IN, pick(BUSH), x + s * 0.9, zz + 1.1, 0.75 + rnd() * 0.4, false); }
      else if (r < 0.66) put(IN, 'planter', x, zz, 1);
      else if (r < 0.78) put(IN, 'bench', x, zz, 1);
      else if (r < 0.85) put(IN, 'flowers', x, zz, 0.9 + rnd() * 0.3);
    }
    // la cour : des groupes de 2 à 4 arbres de toutes sortes, entre les coins, chacun avec un banc à son ombre
    const groups = s < 0 ? [[4, 8.8], [44, 9.5], [61.5, 8.4], [93.5, 9.8], [124, 10.5], [149, 9.5], [163.5, 12]]
                         : [[7.5, 9.2], [49.5, 9.6], [72.5, 10.2], [116.5, 9.8], [140.5, 11], [162, 9.4]];
    for (const [gz, gx] of groups) {
      const n = 2 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const x = s * Math.max(IN_X + 0.6, gx + (rnd() - 0.5) * 4.5), z = gz + (rnd() - 0.5) * 5, r = rnd();
        if (!free(x, z)) continue;
        if (i === 0 || r < 0.45) tree(YD, pick(ROUND), x, z, 0.8 + rnd() * 0.45, false);
        else if (r < 0.72) tree(YD, pick(TALL), x, z, 0.8 + rnd() * 0.4, false);
        else tree(YD, pick(BUSH), x, z, 0.85 + rnd() * 0.4, false);
      }
      put(IN, 'bench', s * (gx - 3.6), gz - 2.2, 1);
    }
    // l'herbe, derrière la bordure : des groupes de grands arbres, et des buissons le long de la bordure
    for (let z = rnd() * 8; z < YARD; z += 10 + rnd() * 8) {
      const gx = 23.5 + rnd() * 10, n = 2 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const x = s * (gx + (rnd() - 0.5) * 6), zz = z + (rnd() - 0.5) * 7, r = rnd();
        if (r < 0.45) tree(OUT, pick(ROUND), x, zz, 0.85 + rnd() * 0.45, true);
        else if (r < 0.8) tree(OUT, pick(TALL), x, zz, 0.85 + rnd() * 0.4, true);
        else tree(OUT, pick(BUSH), x, zz, 0.9 + rnd() * 0.4, true);
      }
    }
    for (let z = rnd() * 5; z < YARD; z += 5 + rnd() * 6) if (rnd() < 0.7) put(OUT, pick(BUSH), s * (CURB + 1.1 + rnd() * 0.6), z, 0.9 + rnd() * 0.4);
    // le sol : taches de couleur, taches sombres, fissures
    for (let z = rnd() * 6; z < YARD; z += 7 + rnd() * 8) {
      const cx = s * (3 + rnd() * 16.5), rx = 1.6 + rnd() * 2.2, rz = 1.6 + rnd() * 2.6, pts = [];
      for (let i = 0; i < 7; i++) { const a = TAU * i / 7, k = 0.72 + rnd() * 0.4; pts.push([Math.sin(a) * rx * k, Math.cos(a) * rz * k]); }
      DEC.patch[rnd() < 0.5 ? 0 : 1].push({ cx, z, pts });
    }
    for (let z = rnd() * 8; z < YARD; z += 9 + rnd() * 10) DEC.stain.push({ cx: s * (2.4 + rnd() * 15), z, rx: 0.35 + rnd() * 0.6, rz: 0.3 + rnd() * 0.7 });
    for (let z = rnd() * 6; z < YARD; z += 6 + rnd() * 8) {
      const pts = [[0, 0]];
      let x = 0, zz = 0, a = (rnd() - 0.5) * 1.4;
      for (let i = 0, n = 3 + Math.floor(rnd() * 3); i < n; i++) { a += (rnd() - 0.5) * 1.6; const l = 0.4 + rnd() * 0.7; x += Math.sin(a) * l; zz += Math.cos(a) * l; pts.push([x, zz]); }
      DEC.crack.push({ cx: s * (1.8 + rnd() * 12), z, pts });
    }
  }
  for (let k = 0; k < 5; k++) DEC.manhole.push({ cx: (k % 2 ? 1 : -1) * 2.35, z: 17 + k * 34 });
  // des jeux peints au sol, juste à côté du chemin (le premier plan, sans rien cacher) : une échelle de cases, une
  // rangée de ronds
  let side = 1;
  for (let z = 9 + rnd() * 4; z < YARD - 8; z += 12 + rnd() * 9) {
    side = rnd() < 0.7 ? -side : side;
    DEC.game.push({ t: rnd() < 0.55 ? 'ladder' : 'dots', x: side * (2.05 + rnd() * 0.5), z, c: Math.floor(rnd() * 4) });
  }
  // les grands objets de la cour (les coins)
  const C = COURT, G = GARDEN, P = PITCH;
  YD.push({ k: 'hoop', x: C.cx, z: C.z0 + 0.3, k2: 1, kind: 'spr' }, { k: 'hoop', x: C.cx, z: C.z1 - 0.3, k2: 1, kind: 'spr' },
          { k: 'ball', x: C.cx - 2.6, z: 23, k2: 1, kind: 'spr' }, { k: 'ball2', x: C.cx + 2.9, z: 35.5, k2: 1, kind: 'spr' },
          { k: 'schoolSide', x: SCHOOL.cx, z: SCHOOL.z, k2: 1, kind: 'school', first: true },
          { k: 'play', x: PLAY.cx + 1.3, z: 73, k2: 1, kind: 'spr' }, { k: 'ball2', x: PLAY.cx + 3, z: 78.5, k2: 1, kind: 'spr' },
          { k: 'preau', x: PREAU.cx, z: PREAU.z0, kind: 'preau' },
          { k: 'goal', x: P.cx, z: P.z0, d: 1, kind: 'goal' }, { k: 'goal', x: P.cx, z: P.z1, d: -1, kind: 'goal' },
          { k: 'ball', x: P.cx - 1.8, z: 92, k2: 1, kind: 'spr' });
  for (const t of TABLES) YD.push({ k: 'table', x: t.cx, z: t.z, kind: 'table' });
  for (let i = 0; i < 5; i++) YD.push({ k: 'cone', x: CONES.x, z: CONES.z + i * 2.6, k2: 1, kind: 'spr' });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) YD.push({ k: 'planter', x: G.cx - 2.8 + i * 2.8, z: G.z0 + 3 + r * 5, k2: 1, kind: 'spr' });
  // trier chaque bande de près à loin (même distance : le plus loin du chemin d'abord)
  let id = 0;
  for (const L of [IN, YD, OUT]) { L.forEach(o => { o.key = o.z + Math.abs(o.x) * 1e-3; o.id = id++; }); L.sort((a, b) => a.key - b.key); }
}
buildPlan();

// ---------- Outils ----------
let CAM = 0, TINT = [1, 1, 1], GRASS = [127, 216, 90], GKEY = '', SL = 1, KO = null, DETAIL = 0;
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
// pas (drawPlayground). shade : une ombre (sa transparence baisse au loin, au lieu de prendre la couleur de la brume).
function ground(c, al = 1, id = c, raw = false, shade = false) {
  const k = id + al + (shade ? 's' : '');
  let gr = GRAD.get(k);
  if (!gr) {
    const y0 = yAt(NEAR), y1 = yAt(FAR);
    gr = S.ctx.createLinearGradient(0, y0, 0, y1);
    for (const dz of [1, 2, 4, 8, 16, 32, 64, 100, 150]) {
      const t = clamp((yAt(dz) - y0) / (y1 - y0), 0, 1);
      gr.addColorStop(t, shade ? css(c, al * (1 - gfog(dz))) : col(c, gfog(dz), al, raw));
    }
    GRAD.set(k, gr);
  }
  return gr;
}
const sx = (x, dz) => Lt.cx + x * Lt.F / dz;                    // un point (x m de côté, h m de haut, à dz m) → l'écran
const sy = (h, dz) => yAt(dz) - h * Lt.F / dz;
const lat = x => x * SL;                                         // v3.6 : en paysage, la cour s'écarte du chemin
// Un polygone posé au sol (points [x, z] + le décalage ox, oz), coupé à 1 m devant la caméra, ajouté au chemin en
// cours s'il est (au moins en partie) à l'écran. Rend true s'il a été ajouté. ADDED : combien depuis begin().
const PX = [], PY = [];
let ADDED = 0, DZ0 = 1e9, DZ1 = 0;                               // DZ0, DZ1 : le plus près et le plus loin depuis begin()
function begin(g) { g.beginPath(); ADDED = 0; DZ0 = 1e9; DZ1 = 0; }
function gpoly(g, pts, ox = 0, oz = 0) {
  let n = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, d0 = 1e9, d1 = 0;
  const put = (x, dz) => { const X = sx(x, dz), Y = yAt(dz); PX[n] = X; PY[n] = Y; n++; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (dz < d0) d0 = dz; if (dz > d1) d1 = dz; };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ax = a[0] + ox, bx = b[0] + ox, da = a[1] + oz - CAM, db = b[1] + oz - CAM;
    if (da >= NEAR) put(ax, da);
    if ((da >= NEAR) !== (db >= NEAR)) put(ax + (bx - ax) * (NEAR - da) / (db - da), NEAR);
  }
  if (n < 3 || x1 < 0 || x0 > S.W || y0 > S.H) return false;     // derrière la caméra, ou hors de l'écran
  g.moveTo(PX[0], PY[0]);
  for (let i = 1; i < n; i++) g.lineTo(PX[i], PY[i]);
  g.closePath(); ADDED++;
  if (d0 < DZ0) DZ0 = d0; if (d1 > DZ1) DZ1 = d1;
  return true;
}
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
function circle(x, z, r, n, rz = r) { const pts = []; for (let i = 0; i < n; i++) { const a = TAU * i / n; pts.push([x + Math.sin(a) * r, z + Math.cos(a) * rz]); } return pts; }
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
function paint(g, c, al, flat = false) {                         // flat : toujours d'une seule couleur (taches discrètes)
  if (!ADDED) return;
  const f0 = gfog(DZ0), f1 = gfog(DZ1);
  g.fillStyle = flat || f1 - f0 < 0.05 ? col(c, (f0 + f1) / 2, al) : ground(c, al);
  g.fill();
}
const paintLines = g => paint(g, PAINT, 0.92);                    // les lignes blanches des terrains
const inRange = (z, near, far) => z - CAM > near && z - CAM < far;

// ---------- Le soleil reste dégagé ----------
// Le disque, ses rayons (jusqu'à 1,95 rayon du centre quand ils grandissent) et une marge : rien de ce qui est
// au-dessus de l'horizon n'y entre. keepA(rectangle à l'écran) = combien l'objet peut se voir : 1 loin du soleil, 0
// s'il le toucherait ; entre les deux (KEEP_RAMP rayons de marge en plus), il s'efface.
const KEEP_R = 1.98, KEEP_RAMP = 0.35;
function keepOut() {
  const w = S.watcher, R = Lt.R;
  KO = { x: Lt.cx, y: Lt.sunY + (w ? w.offY : 0) + (S.sunSink || 0), r: R * KEEP_R, ramp: R * KEEP_RAMP, hy: Lt.hy };
  return KO;
}
function keepA(x0, y0, x1, y1) {
  const K = KO;
  if (!K || y0 >= K.hy) return 1;                                // tout sous l'horizon : jamais sur le soleil
  const px = clamp(K.x, x0, x1), py = clamp(K.y, y0, Math.min(y1, K.hy));
  const gap = Math.hypot(K.x - px, K.y - py) - K.r;
  if (gap >= K.ramp) return 1;
  if (gap <= 0) return 0;
  const t = gap / K.ramp;
  return t * t * (3 - 2 * t);
}

// ---------- Les couleurs de la cour ----------
// Le chemin devient une piste rouge, l'herbe devient du bitume chaud, à la lumière du moment (le soir orangé, la nuit
// bleutée). v3.6 : la brume prend la couleur du bas du ciel : au loin, le sol se fond dans le ciel.
function tintPlayground() {
  GRASS = pal.grass1;                                            // l'herbe du moment : pour l'herbe derrière la bordure
  const t = S.decorTint ? S.decorTint() : [1, 1, 1], lit = c => { c = rgb(c); return [c[0] * t[0], c[1] * t[1], c[2] * t[2]]; };
  pal.path1 = mixA(pal.path1, lit(TRACK), 0.8); pal.path2 = mixA(pal.path2, lit(TRACK2), 0.8); pal.edge = mixA(pal.edge, lit(LINE), 0.85);
  pal.grass1 = lit(ASPHALT); pal.grass2 = lit(ASPHALT2);         // (v3.5 : 12 % de l'herbe restait : le bitume tirait sur le vert)
  pal.haze = mixA(pal.haze, pal.skyBot, 0.6);
}

// ---------- Le sol ----------
// L'herbe derrière la bordure (de la bordure au bord de l'écran) et la bordure en béton, de chaque côté. L'herbe : 8
// tranches d'une seule couleur chacune, de plus en plus dans la brume (un dégradé sur cette grande surface coûtait cher)
const GRASS_DZ = [1.5, 6, 12, 20, 32, 48, 70, 100, FAR];
function drawGrass(g) {
  const X = lat(CURB) + 0.35;
  for (let i = 0; i < GRASS_DZ.length - 1; i++) {
    const a = GRASS_DZ[i], b = GRASS_DZ[i + 1], ya = yAt(a), yb = Math.min(yAt(b), ya) - (i < GRASS_DZ.length - 2 ? 0.6 : 0);
    if (yb > S.H) continue;
    g.beginPath();
    for (const s of [-1, 1]) {
      const e = s < 0 ? -40 : S.W + 40;
      if (s < 0 ? sx(-X, b) < -40 : sx(X, b) > S.W + 40) continue;
      g.moveTo(sx(s * X, b), yb); g.lineTo(e, yb); g.lineTo(e, ya); g.lineTo(sx(s * X, a), ya); g.closePath();
    }
    g.fillStyle = col(GRASS, gfog(Math.sqrt(a * b)), 1, true); g.fill();
  }
  begin(g);
  for (const s of [-1, 1]) gpoly(g, rect(s * lat(CURB), CAM + 1, s * (lat(CURB) + 0.35), CAM + FAR));
  paint(g, CURB_C);
}

// Les détails du bitume : taches de couleur, taches sombres, fissures, plaques d'égout (moins en qualité basse)
function drawAsphalt(g, periods) {
  if (DETAIL < 2) {
    for (let t = 0; t < 2; t++) {
      begin(g);
      for (const p of periods) for (const o of DEC.patch[t]) if (inRange(o.z + p, -4, 90)) gpoly(g, o.pts, lat(o.cx), o.z + p);
      paint(g, PATCH_C[t], 0.55, true);
    }
    begin(g);
    for (const p of periods) for (const o of DEC.stain) if (inRange(o.z + p, -1, 60)) gpoly(g, circle(0, 0, o.rx, 9, o.rz), lat(o.cx), o.z + p);
    paint(g, STAIN_C, 0.28, true);
  }
  if (DETAIL === 0) {                                              // les fissures : un seul trait pour toutes
    g.beginPath();
    let n = 0;
    for (const p of periods) for (const o of DEC.crack) {
      if (!inRange(o.z + p, 2, 45)) continue;
      const ox = lat(o.cx), oz = o.z + p;
      o.pts.forEach((q, i) => { const dz = q[1] + oz - CAM; if (dz < NEAR) return; const X = sx(q[0] + ox, dz), Y = yAt(dz); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
      n++;
    }
    if (n) { g.strokeStyle = ground(CRACK_C, 0.7); g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke(); }
  }
  for (const [c, r] of [[MANHOLE_F, 0.38], [MANHOLE_C, 0.3]]) {    // les plaques d'égout : le cadre, la plaque
    begin(g);
    for (const p of periods) for (const o of DEC.manhole) if (inRange(o.z + p, 1, 80)) gpoly(g, circle(o.cx, o.z + p, r, 14));
    paint(g, c);
  }
}

// Les jeux peints au sol à côté du chemin
function drawGames(g, periods) {
  for (let c = 0; c < 4; c++) {
    begin(g);
    for (const p of periods) for (const o of DEC.game) {
      const z0 = o.z + p;
      if (!inRange(z0, -6, 60)) continue;
      const x = lat(o.x);
      if (o.t === 'ladder') for (let i = 0; i < 6; i++) { if ((i + o.c) % 4 === c) gpoly(g, rect(x - 0.3, z0 + i * 0.66, x + 0.3, z0 + i * 0.66 + 0.58)); }
      else for (let i = 0; i < 5; i++) { if ((i + o.c) % 4 === c) gpoly(g, circle(x, z0 + i * 0.95, 0.3, 10)); }
    }
    paint(g, HOP_C[c], 0.88);
  }
}

// La base de chaque arbre (grille en fonte, carré de terre, terre dans l'herbe) et les feuilles mortes autour
function drawBases(g, periods) {
  const sq = (r, list, c, far) => {
    begin(g);
    for (const p of periods) for (const o of list) if (inRange(o[1] + p, 1, far)) gpoly(g, rect(-r, -r, r, r), lat(o[0]), o[1] + p);
    paint(g, c);
  };
  sq(0.78, DEC.grate, GRATE_F, 90); sq(0.62, DEC.grate, GRATE_C, 70);
  sq(0.74, DEC.dirt, DIRT_F, 90); sq(0.6, DEC.dirt, DIRT_C, 70);
  begin(g);
  for (const p of periods) for (const o of DEC.mulch) if (inRange(o[1] + p, 1, 80)) gpoly(g, circle(0, 0, 0.7, 10), lat(o[0]), o[1] + p);
  paint(g, MULCH, 0.8);
  if (DETAIL > 0) return;
  for (let c = 0; c < 3; c++) {                                    // les feuilles : 3 couleurs, un dessin par couleur
    begin(g);
    for (const p of periods) for (const o of DEC.leaf[c]) {
      if (!inRange(o[1] + p, 1.5, 42)) continue;
      const ca = Math.cos(o[4]) * 0.09, sa = Math.sin(o[4]) * 0.09;
      gpoly(g, [[-ca - sa * 0.6, -sa + ca * 0.6], [ca - sa * 0.6, sa + ca * 0.6], [ca + sa * 0.6, sa - ca * 0.6], [-ca + sa * 0.6, -sa - ca * 0.6]], lat(o[0]) + o[2], o[1] + o[3] + p);
    }
    paint(g, LEAF_C[c], 0.95);
  }
}

// Le terrain de basket : le fond bleu, les raquettes orange, les lignes blanches
function drawCourt(g, z0) {
  const C = COURT, a = z0 + C.z0, b = z0 + C.z1, zc = (a + b) / 2, W = 0.1, KW = 2.45, KL = 5.8;
  const xc = lat(C.cx), x0 = xc - C.hw, x1 = xc + C.hw;
  if (b - CAM < NEAR || a - CAM > FAR) return;
  begin(g); if (!gpoly(g, rect(x0, a, x1, b))) return;            // tout le terrain hors de l'écran : rien à peindre
  paint(g, COURT_C);
  begin(g); gpoly(g, rect(xc - KW, a, xc + KW, a + KL)); gpoly(g, rect(xc - KW, b - KL, xc + KW, b)); paint(g, KEY_C);
  begin(g);
  hbar(g, x0, x1, a, W); gline(g, x1, a, x1, b, W); hbar(g, x0, x1, b, W); gline(g, x0, b, x0, a, W);
  hbar(g, x0, x1, zc, W);
  garc(g, xc, zc, 1.8, 0, TAU, 14, W);
  const A = Math.asin(6.6 / 6.75);
  for (const [zb, d] of [[a, 1], [b, -1]]) {                    // chaque moitié : raquette, lancers francs, ligne à 3 points
    const zf = zb + d * KL, zk = zb + d * 1.575, o = d > 0 ? 0 : Math.PI, ze = zk + d * 6.75 * Math.cos(A);
    hbar(g, xc - KW, xc + KW, zf, W); gline(g, xc - KW, zb, xc - KW, zf, W); gline(g, xc + KW, zb, xc + KW, zf, W);
    garc(g, xc, zf, 1.8, o - Math.PI / 2, o + Math.PI / 2, 7, W);
    garc(g, xc, zk, 6.75, o - A, o + A, 12, W);
    gline(g, xc - 6.6, zb, xc - 6.6, ze, W); gline(g, xc + 6.6, zb, xc + 6.6, ze, W);
  }
  paintLines(g);
  YS.court++;
}

// Le coin des jeux (tapis de sol, bord bleu), le bac à sable, le coin jardin (pelouse, bordure en bois), l'ombre sous
// le préau, la cible et les ronds de couleur. Au-delà de PAD_FAR, ils ne font que quelques pixels : pas dessinés.
const PAD_FAR = 80;
function drawPads(g, z0) {
  const vis = (a, b) => z0 + b - CAM > NEAR && z0 + a - CAM < PAD_FAR;
  const box2 = (F, inset, c1, c2) => {
    const xc = lat(F.cx);
    begin(g); if (!gpoly(g, rect(xc - F.hw, z0 + F.z0, xc + F.hw, z0 + F.z1))) return;
    paint(g, c1); begin(g); gpoly(g, rect(xc - F.hw + inset, z0 + F.z0 + inset, xc + F.hw - inset, z0 + F.z1 - inset)); paint(g, c2);
  };
  if (vis(PLAY.z0, PLAY.z1)) box2(PLAY, 0.6, MAT_EDGE, MAT_C);
  if (vis(SAND.z0, SAND.z1)) box2(SAND, 0.3, LAWN_EDGE, SAND_C);
  if (vis(GARDEN.z0, GARDEN.z1)) box2(GARDEN, 0.35, LAWN_EDGE, LAWN);
  if (vis(PREAU.z0, PREAU.z1)) { const xc = lat(PREAU.cx); begin(g); gpoly(g, rect(xc - PREAU.hw, z0 + PREAU.z0 - 0.4, xc + PREAU.hw - 0.1, z0 + PREAU.z1)); paint(g, SHADOW_C, 0.22); }
  if (vis(TARGET.z - 2.2, TARGET.z + 2.2)) {                      // la cible : 4 anneaux
    const TC = ['#118AB2', '#FFFFFF', '#EF476F', '#FFD166'];
    for (let i = 0; i < 4; i++) { begin(g); if (!gpoly(g, circle(lat(TARGET.cx), z0 + TARGET.z, TARGET.r[i], 22))) break; paint(g, TC[i], 0.95); }
  }
  if (vis(DOTS.z - 0.5, DOTS.z + 6)) {                            // les ronds : une couleur par rangée, 5 ronds par rangée
    for (let c = 0; c < 4; c++) {
      begin(g);
      for (let j = 0; j < 5; j++) gpoly(g, circle(lat(DOTS.cx) - c * DOTS.step, z0 + DOTS.z + j * DOTS.step, DOTS.r, 10));
      paint(g, PANELS[c], 0.95);
    }
  }
}

// Le petit terrain de foot : les lignes blanches (les buts sont des objets : drawGoal)
function drawPitch(g, z0) {
  const P = PITCH, a = z0 + P.z0, b = z0 + P.z1, zc = (a + b) / 2, W = 0.1, xc = lat(P.cx), x0 = xc - P.hw, x1 = xc + P.hw;
  if (b - CAM < NEAR || a - CAM > PAD_FAR + 10) return;
  begin(g);
  hbar(g, x0, x1, a, W); gline(g, x1, a, x1, b, W); hbar(g, x0, x1, b, W); gline(g, x0, b, x0, a, W);
  hbar(g, x0, x1, zc, W); garc(g, xc, zc, 2.2, 0, TAU, 14, W);
  for (const [zb, d] of [[a, 1], [b, -1]]) {
    const zf = zb + d * 4;
    hbar(g, xc - 3.6, xc + 3.6, zf, W); gline(g, xc - 3.6, zb, xc - 3.6, zf, W); gline(g, xc + 3.6, zb, xc + 3.6, zf, W);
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

// ---------- Les ombres ----------
// Des aplats, comme l'ombrage des personnages (la tache douce au pied de chaque objet est déjà dans son image 3D). Toutes
// les ombres d'une tranche de distance en un seul chemin (elles ne s'additionnent pas là où elles se croisent), d'une
// seule couleur : 3 tranches, de plus en plus pâles au loin (un dégradé de brume, sur cette surface, coûtait 2 ms par
// image). Le soleil est devant : elles s'étirent vers la caméra, d'autant plus que le soleil est bas (le soir) ; la
// nuit, la lune en fait de plus pâles.
let SH_LEN = 1, SH_A = 0.25;
const SHAPES = [];
let NSH = 0;
function shadowLight() {
  const dusk = clamp(pal.dusk || 0, 0, 1), night = clamp(pal.night || 0, 0, 1);
  SH_LEN = (0.75 + 0.9 * dusk) * (1 - 0.3 * night);
  SH_A = (0.26 + 0.08 * dusk) * (1 - 0.45 * night);
}
// une ombre : un ovale de largeur w qui part du pied (x, z) et s'étire de len vers la caméra ; ou un rectangle
function shBlob(x, z, w, len) { const o = SHAPES[NSH] || (SHAPES[NSH] = {}); NSH++; o.t = 0; o.x = x; o.z = z; o.w = w; o.l = len; }
function shRect(x0, x1, z0, z1) { const o = SHAPES[NSH] || (SHAPES[NSH] = {}); NSH++; o.t = 1; o.x = x0; o.x1 = x1; o.z = z0; o.z1 = z1; }
function shadowOf(o, x, z) {                                     // l'ombre d'un objet du plan (x déjà écarté)
  YS.shadowed++;
  if (o.kind === 'school') { const L = 8 * SH_LEN; shRect(x - SCHOOL.hw, x + SCHOOL.hw, z - SCHOOL.hl - L, z + SCHOOL.hl); return; }
  if (o.kind === 'table') { shRect(x - 0.85, x + 0.85, z - 1.5 - 0.7 * SH_LEN, z + 1.5); return; }
  if (o.kind === 'goal') { const L = 1.6 * SH_LEN; shRect(x - 1.6, x + 1.6, z - L - 0.16, z - L + 0.12); shRect(x - 1.6, x + 1.6, z - 1.1 * (o.d > 0 ? 1 : -1) - 0.1, z + 0.1); return; }
  const m = S.decorSize ? S.decorSize(o.k) : null;
  const w = (m ? Math.max(m[0], m[2] * 0.7) : 1) * o.k2, h = (m ? m[1] : 1) * o.k2, dz = z - CAM;
  if (h > CAM_H && dz > 1) {                                     // un objet qui s'efface près du soleil : son ombre aussi
    const X = sx(x, dz), hw = w * 0.6 * Lt.F / dz;
    if (keepA(X - hw, sy(h, dz), X + hw, yAt(dz)) < 0.5) return;
  }
  if (o.k === 'hoop') { shBlob(x, z, 0.35, h * SH_LEN); shRect(x - 0.6, x + 0.6, z - h * 0.86 * SH_LEN - 0.2, z - h * 0.86 * SH_LEN + 0.2); return; }
  const thin = o.k.startsWith('treeT') ? 0.62 : o.k.startsWith('tree') ? 0.78 : 0.88;
  shBlob(x, z, w * thin, h * SH_LEN);
}
const SH_BANDS = [0, 22, 55, 1e9];
function drawShadows(g) {
  if (!NSH) return;
  for (let b = 0; b < 3; b++) {
    const lo = SH_BANDS[b], hi = SH_BANDS[b + 1];
    begin(g);
    for (let i = 0; i < NSH; i++) {
      const o = SHAPES[i], dz = (o.t === 1 ? (o.z + o.z1) / 2 : o.z - o.l / 2) - CAM;
      if (dz < lo || dz >= hi) continue;
      if (o.t === 1) gpoly(g, rect(o.x, o.z, o.x1, o.z1));
      else gpoly(g, circle(o.x, o.z - o.l / 2 + 0.15, o.w / 2, 10, o.l / 2 + 0.25));
    }
    if (!ADDED) continue;
    g.fillStyle = css(SHADOW_C, SH_A * 0.85 * (1 - gfog(Math.min(lo + hi, 2 * lo + 40) / 2)));
    g.fill();
  }
  YS.shadows = NSH;
}

// ---------- Les objets en 3D (images), et leur dessin d'avant en code ----------
// Les petits objets s'effacent plus tôt (au loin, ils ne font que quelques pixels) : moins de dessins
const SMALL = { bench: 0.68, planter: 0.68, cone: 0.55, ball: 0.5, ball2: 0.5, flowers: 0.4, bush: 0.75, bush_b: 0.75 };
const farOf = (k, far) => (SMALL[k] ? far * SMALL[k] : far);
function spr(k, xw, z, side, far, k2 = 1) {                     // l'objet k posé au sol en (xw m de côté, z)
  const dz = z - CAM;
  far = farOf(k, far);
  if (dz < 1.5 || dz > far) return false;
  const sc = Lt.F / dz, x = Lt.cx + xw * sc;
  if (x < -8 * sc * k2 || x > S.W + 8 * sc * k2) return false;
  const fog = ofog(dz, far), y = yAt(dz);
  YS.props++;
  if (!(S.decorSprite && S.decorSprite(k, x, y, sc, fog, side, k2)))
    drawYardProp(k, x, y, sc * k2, fog, Math.round(z * 7 + side));  // pas d'image (pas encore décodée, ou WebP illisible)
  return true;
}
function drawYardProp(k, x, y, sc, fog, seed) {
  const g = S.ctx, f = c => mix(c, pal.haze, fog), ol = fog < 0.6 && sc > 4;
  if (keepA(x - 2 * sc, y - 4 * sc, x + 2 * sc, y) < 1) return;   // le dessin d'avant non plus : rien près du soleil
  g.lineWidth = Math.max(1, 0.05 * sc); g.strokeStyle = css(INK, 1 - fog); g.lineJoin = 'round'; g.lineCap = 'round';
  if (k.startsWith('tree')) { drawProp(0.1, x, y, sc, fog, seed); return; }
  if (k === 'bench') {
    const w = 1.5 * sc, h = 0.45 * sc;
    g.fillStyle = f('#E0A060');
    rrp(g, x - w / 2, y - h - 0.12 * sc, w, 0.14 * sc, 0.05 * sc); g.fill(); if (ol) g.stroke();
    rrp(g, x - w / 2, y - h - 0.5 * sc, w, 0.14 * sc, 0.05 * sc); g.fill(); if (ol) g.stroke();
    g.fillStyle = f('#5B6478');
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
  if (k.startsWith('bush')) {
    g.fillStyle = f('#5DAE3F');
    g.beginPath(); g.ellipse(x, y - 0.4 * sc, 0.85 * sc, 0.42 * sc, 0, 0, TAU); g.fill(); if (ol) g.stroke();
    return;
  }
  if (k === 'hoop') {
    const h = 2.9 * sc;
    g.fillStyle = f('#5B6478'); rrp(g, x - 0.06 * sc, y - h, 0.12 * sc, h, 0.04 * sc); g.fill(); if (ol) g.stroke();
    g.fillStyle = f('#FFFFFF'); rrp(g, x - 0.55 * sc, y - h - 0.35 * sc, 1.1 * sc, 0.7 * sc, 0.06 * sc); g.fill(); if (ol) g.stroke();
    g.strokeStyle = f('#FF8C42'); g.lineWidth = Math.max(1.2, 0.07 * sc);
    g.beginPath(); g.ellipse(x, y - h + 0.28 * sc, 0.26 * sc, 0.07 * sc, 0, 0, TAU); g.stroke();
    return;
  }
  if (k === 'cone') {
    g.fillStyle = f('#FF8C42');
    g.beginPath(); g.moveTo(x - 0.22 * sc, y); g.lineTo(x, y - 0.55 * sc); g.lineTo(x + 0.22 * sc, y); g.closePath(); g.fill(); if (ol) g.stroke();
    g.fillStyle = f('#FFFFFF'); g.fillRect(x - 0.12 * sc, y - 0.3 * sc, 0.24 * sc, 0.08 * sc);
    return;
  }
  if (k === 'ball' || k === 'ball2') {
    const r = 0.22 * sc, by = y - r;
    g.fillStyle = f(k === 'ball' ? '#EF476F' : '#FFD166');
    g.beginPath(); g.arc(x, by, r, 0, TAU); g.fill(); if (ol) g.stroke();
  }
  // l'école, la structure de jeux, les fleurs : rien tant que leur image n'est pas prête
}

// ---------- Le préau ----------
// Un toit en pente (plus haut au fond : on voit ses tuiles d'en haut, la caméra est plus haute que sa pente), posé sur
// des poteaux en bois devant et sur le mur du fond ; sous le toit, l'ombre, des bancs et les dessins des enfants.
function preauGeo(z0) {
  const P = PREAU, xc = lat(P.cx);
  return { P, x0: xc + P.hw, x1: xc - P.hw, near: z0 + P.z0, za: Math.max(z0 + P.z0, CAM + 1.2), zb: z0 + P.z1 };
}
function preauShadow(z0, far) {                                   // l'ombre du toit, vers la caméra
  const q = preauGeo(z0);
  if (q.zb - CAM < 1.6 || q.za - CAM > far * 0.85) return;
  YS.shadowed++;
  const L = 2.7 * SH_LEN;
  shRect(q.x1, q.x0 + q.P.eave, q.near - L, q.zb - L * 0.5);
}
function drawPreau(g, z0, far) {
  const q = preauGeo(z0), P = q.P, near = q.near, za = q.za, zb = q.zb, x0 = q.x0, x1 = q.x1;
  if (zb - CAM < 1.6 || za - CAM > far * 0.85) return;
  const dA = za - CAM, dB = zb - CAM, f = ofog((dA + dB) / 2, far), lw = Math.max(1, 0.04 * Lt.F / ((dA + dB) / 2));
  const t = P.t, xe = x0 + P.eave, he = P.h0 - P.eave * (P.h1 - P.h0) / (x0 - x1);
  // le soleil reste dégagé : tout le préau s'efface s'il s'en approche (le haut du toit, au fond, est le plus haut)
  const xs = [sx(x1, dA), sx(x1, dB), sx(xe, dA), sx(xe, dB)], ys = [sy(P.h1 + t, dA), sy(P.h1 + t, dB), sy(he + t, dA), sy(he + t, dB)];
  const ka = keepA(Math.min(...xs), Math.min(...ys), Math.max(...xs), Lt.hy);
  if (ka <= 0.01) return;
  const ga0 = g.globalAlpha; g.globalAlpha = ga0 * ka;
  // tout le préau est sous l'horizon ; au loin, son bout touche presque l'horizon : on coupe là le lissage de ses traits
  g.save(); g.beginPath(); g.rect(-50, Lt.hy, S.W + 100, S.H); g.clip();
  const poly = pts => { g.beginPath(); for (let i = 0; i < pts.length; i += 3) { const X = sx(pts[i], pts[i + 2]), Y = sy(pts[i + 1], pts[i + 2]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.closePath(); };
  const fill = (c, ink) => { g.fillStyle = col(c, f); g.fill(); if (ink) { g.strokeStyle = css(INK, 1 - f); g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); } };
  // le mur du fond (crème, soubassement plus foncé) et les dessins des enfants
  poly([x1, 0, dA, x1, 0, dB, x1, P.h1, dB, x1, P.h1, dA]); fill(WALL);
  poly([x1, 0, dA, x1, 0, dB, x1, 0.6, dB, x1, 0.6, dA]); fill(WALL_LOW);
  for (let i = 0; i < 8; i++) {
    const a = near + 0.7 + i * 2.2 - CAM, b = a + 1.4;
    if (a < 1.2 || b > dB) continue;
    poly([x1, 0.95, a, x1, 0.95, b, x1, 1.75 + (i % 2) * 0.15, b, x1, 1.75 + (i % 2) * 0.15, a]); fill(PANELS[(i * 3) % 4]);
  }
  // les bancs, du fond vers l'avant
  for (const bz of [12.5, 7.5, 2.5]) spr('bench', x1 + 1.3, near + bz, -1, far);
  // les poteaux, tous les 4,5 m sur le devant
  for (let zp = P.z1; zp >= P.z0 - 0.01; zp -= 4.5) {
    const dz = z0 + zp - CAM;
    if (dz < 1.2) continue;
    const w = 0.14 * Lt.F / dz, x = sx(x0, dz), top = sy(P.h0, dz);
    g.beginPath(); g.rect(x - w, top, 2 * w, yAt(dz) - top); fill(WOOD, true);
  }
  // le toit (il dépasse un peu devant les poteaux) : le dessus en tuiles et ses rangées, la bordure de devant, et le
  // côté (s'il n'est pas coupé)
  poly([xe, he + t, dA, xe, he + t, dB, x1, P.h1 + t, dB, x1, P.h1 + t, dA]); fill(ROOF, true);
  g.beginPath();
  for (const u of [0.2, 0.4, 0.6, 0.8]) {
    const x = xe + (x1 - xe) * u, h = he + (P.h1 - he) * u + t;
    g.moveTo(sx(x, dA), sy(h, dA)); g.lineTo(sx(x, dB), sy(h, dB));
  }
  g.strokeStyle = col(ROOF_EDGE, f); g.lineWidth = lw; g.stroke();
  poly([xe, he, dA, xe, he, dB, xe, he + t, dB, xe, he + t, dA]); fill(ROOF_EDGE, true);
  if (near >= za) { poly([xe, he, dA, xe, he + t, dA, x1, P.h1 + t, dA, x1, P.h1, dA]); fill(ROOF_EDGE, true); }
  g.restore(); g.globalAlpha = ga0;
  YS.preau++;
  return true;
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
  return true;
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
  return true;
}

// ---------- L'horizon (dessiné avec le ciel, avant le soleil : js/render/sky.js) ----------
// Trois plans de fond, de plus en plus pâles vers le loin : les collines ; la ville (immeubles, toits, un clocher) ; des
// maisons et des arbres. Placés par angle (comme à l'infini) : en paysage on en voit plus. Puis une brume couleur du bas
// du ciel, posée sur l'horizon. Le tout est dessiné dans un calque, qu'on efface en douceur autour du soleil (son
// disque, ses rayons et la marge : rien n'y reste), puis posé sur le ciel.
const SKY = [[], [], []];
(function buildSkyline() {
  let seed = 101;
  const rnd = () => hash(seed++ * 2.31 + 0.11);
  for (let a = -1.35; a < 1.35;) {                                 // les collines : de larges bosses
    const w = 0.22 + rnd() * 0.3; SKY[0].push({ t: 'hill', a0: a, a1: a + w, h: 0.028 + rnd() * 0.03 }); a += w * 0.7;
  }
  for (let a = -1.3; a < 1.3;) {                                   // la ville
    const w = 0.03 + rnd() * 0.05, r = rnd();
    if (r < 0.08) SKY[1].push({ t: 'tower', a0: a, a1: a + 0.018, h: 0.07 + rnd() * 0.02 });
    else if (r < 0.75) SKY[1].push({ t: 'block', a0: a, a1: a + w, h: 0.022 + rnd() * 0.045, win: rnd() });
    else SKY[1].push({ t: 'roof', a0: a, a1: a + w, h: 0.02 + rnd() * 0.02 });
    a += w * (0.85 + rnd() * 0.5);
  }
  for (let a = -1.25; a < 1.25;) {                                 // les maisons et les arbres, plus près
    const w = 0.035 + rnd() * 0.045, r = rnd();
    if (r < 0.55) SKY[2].push({ t: 'house', a0: a, a1: a + w, h: 0.014 + rnd() * 0.014, ch: rnd() < 0.4 });
    else SKY[2].push({ t: 'tuft', a0: a, a1: a + w * 0.8, h: 0.016 + rnd() * 0.018 });
    a += w * (0.9 + rnd() * 0.6);
  }
})();
let HZ = null;                                                     // le calque : { c (canvas), g, w, h, d, key }
function drawYardHorizon() {
  if (!isYard()) return;
  const F = Lt.F, hy = Lt.hy, cx = Lt.cx, sky = pal.skyBot, K = keepOut(), D = S.DPR || 1;
  const top = Math.floor(hy - F * 0.13), H = Math.ceil(hy + 2) - top, W = S.W;
  if (!HZ || HZ.w !== W || HZ.h !== H || HZ.d !== D) {
    const c = HZ ? HZ.c : document.createElement('canvas');
    c.width = Math.ceil(W * D); c.height = Math.ceil(H * D);
    HZ = { c, g: c.getContext('2d'), w: W, h: H, d: D, key: '' };
  }
  // gardé tant que rien ne change (la lumière, la place du soleil) : alors il suffit de le reposer
  TINT = S.decorTint ? S.decorTint() : [1, 1, 1];
  const key = TINT + '|' + sky + '|' + pal.hillFar + '|' + pal.tree + '|' + (pal.night || 0).toFixed(2) + '|' + K.x + '|' + K.y.toFixed(1) + '|' + K.r;
  if (key === HZ.key) { S.ctx.drawImage(HZ.c, 0, top, W, H); return; }
  HZ.key = key;
  const g = HZ.g;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, HZ.c.width, HZ.c.height);
  g.setTransform(D, 0, 0, D, 0, -top * D);                         // les mêmes coordonnées que l'écran
  const lit = c => { c = rgb(c); return [c[0] * TINT[0], c[1] * TINT[1], c[2] * TINT[2]]; };
  const X = a => cx + Math.tan(a) * F;
  // à l'écran, et pas tout entier dans la zone du soleil (là, il serait effacé de toute façon)
  const ok = (x0, x1, t) => x1 > -20 && x0 < W + 20 && Math.max(Math.hypot(x0 - K.x, t - K.y), Math.hypot(x1 - K.x, t - K.y), Math.hypot(x0 - K.x, hy - K.y), Math.hypot(x1 - K.x, hy - K.y)) > K.r;
  const layers = [
    { list: SKY[0], c: mixA(pal.hillFar, sky, 0.5) },
    { list: SKY[1], c: mixA(mixA(pal.hillFar, lit('#8C86A8'), 0.55), sky, 0.42) },
    { list: SKY[2], c: mixA(lit('#B45E50'), sky, 0.34), c2: mixA(mixA(pal.tree || [93, 182, 96], lit('#5DAE3F'), 0.5), sky, 0.34) }
  ];
  const night = clamp(((pal.night || 0) - 0.4) / 0.4, 0, 1);
  let n = 0;
  for (let li = 0; li < 3; li++) {
    const L = layers[li], tufts = [];
    g.beginPath();
    for (const o of L.list) {
      const x0 = X(o.a0), x1 = X(o.a1), h = o.h * F, t = hy - h * (o.t === 'tower' ? 1.25 : o.t === 'tuft' ? 1.15 : o.t === 'hill' ? 0.9 : 1);
      if (!ok(x0, x1, t)) continue;
      n++;
      if (o.t === 'hill') { const m = (x0 + x1) / 2, w = (x1 - x0) / 2; g.moveTo(x0, hy + 1); g.quadraticCurveTo(m - w * 0.2, hy - h * 1.8, x1, hy + 1); g.closePath(); }
      else if (o.t === 'block') g.rect(x0, hy - h, x1 - x0, h + 1);
      else if (o.t === 'roof' || o.t === 'house') {
        const w = x1 - x0, wall = h * 0.55;
        g.moveTo(x0, hy + 1); g.lineTo(x0, hy - wall); g.lineTo(x0 + w * 0.5, hy - h); g.lineTo(x1, hy - wall); g.lineTo(x1, hy + 1); g.closePath();
        if (o.ch) g.rect(x0 + w * 0.68, hy - h * 0.98, w * 0.1, h * 0.3);
      } else if (o.t === 'tower') {                               // le clocher : la tour et sa flèche
        const w = x1 - x0, tw = hy - h * 0.72;
        g.rect(x0, tw, w, h * 0.72 + 1);
        g.moveTo(x0 - w * 0.12, tw); g.lineTo(x0 + w * 0.5, hy - h * 1.25); g.lineTo(x1 + w * 0.12, tw); g.closePath();
      } else if (o.t === 'tuft') tufts.push([x0, x1, h]);
    }
    g.fillStyle = css(L.c); g.fill();
    if (tufts.length) {
      g.beginPath();
      for (const [x0, x1, h] of tufts) { const r = (x1 - x0) / 2; g.moveTo(x1, hy - h * 0.55); g.ellipse((x0 + x1) / 2, hy - h * 0.55, r, h * 0.6, 0, 0, TAU); }
      g.fillStyle = css(L.c2); g.fill();
    }
    if (li === 1 && night > 0.02) {                               // la nuit : quelques fenêtres allumées en ville
      g.fillStyle = css('#FFD98A', 0.75 * night);
      for (const o of L.list) {
        if (o.t !== 'block' || o.win < 0.35) continue;
        const x0 = X(o.a0), x1 = X(o.a1), h = o.h * F;
        if (!ok(x0, x1, hy - h)) continue;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if (hash(o.a0 * 91 + i * 7 + j) < o.win) g.fillRect(x0 + (x1 - x0) * (0.2 + i * 0.27), hy - h * (0.75 - j * 0.35), Math.max(1, (x1 - x0) * 0.1), Math.max(1, h * 0.1));
      }
    }
  }
  // la brume couleur du ciel, posée sur l'horizon
  const bh = F * 0.05, gr = g.createLinearGradient(0, hy - bh, 0, hy + 1);
  gr.addColorStop(0, css(sky, 0)); gr.addColorStop(1, css(sky, 0.8));
  g.fillStyle = gr; g.fillRect(-40, hy - bh, W + 80, bh + 2);
  // le soleil reste dégagé : le calque est effacé dans sa zone (rien), puis de moins en moins sur la marge
  g.globalCompositeOperation = 'destination-out';
  const er = g.createRadialGradient(K.x, K.y, K.r, K.x, K.y, K.r + K.ramp);
  er.addColorStop(0, 'rgba(0,0,0,1)'); er.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = er; g.fillRect(-40, top, W + 80, H);
  g.globalCompositeOperation = 'source-over';
  S.ctx.drawImage(HZ.c, 0, top, W, H);
  YS.skyline = n;
}

// ---------- Toute la cour ----------
// Ce qui a été dessiné à la dernière image (pour les tests) : objets du plan dessinés, combien sans ombre (toujours 0)…
const YS = { court: 0, preau: 0, props: 0, shadows: 0, shadowed: 0, objs: 0, noShadow: 0, skyline: 0 };
const SHADOWED = new Set();                                      // les objets (et leur période) qui ont leur ombre
const PER = [];
function drawPlayground(camZ) {
  const g = S.ctx, far = DIST * S.Q.decor;
  CAM = camZ; YS.court = YS.preau = YS.props = YS.shadows = YS.shadowed = YS.objs = YS.noShadow = 0; SHADOWED.clear();
  DETAIL = S.Q.level || 0;
  SL = clamp((Lt.R / Lt.F) / 0.13, 1, 1.6);
  TINT = S.decorTint ? S.decorTint() : [1, 1, 1];
  const gk = Lt.hy + '|' + Lt.F + '|' + S.tiltPx + '|' + pal.haze + '|' + TINT + '|' + GRASS;   // les dégradés du sol : à refaire ?
  if (gk !== GKEY) { GKEY = gk; GRAD.clear(); }
  keepOut(); shadowLight();
  const p0 = Math.max(0, Math.floor((camZ - YARD * 0.5) / YARD)), p1 = Math.floor((camZ + FAR) / YARD);
  PER.length = 0; for (let p = p1; p >= p0; p--) PER.push(p * YARD);
  // 1. le sol : l'herbe et la bordure, les détails du bitume, les terrains et les coins, les bases des arbres, les marelles
  drawGrass(g);
  drawAsphalt(g, PER);
  for (const z0 of PER) { drawCourt(g, z0); drawPitch(g, z0); drawPads(g, z0); }
  drawGames(g, PER);
  drawBases(g, PER);
  const h0 = Math.ceil((camZ - 10) / HOP_EVERY), h1 = Math.floor((camZ + 70) / HOP_EVERY);   // la 1re : juste après le départ
  for (let k = h1; k >= Math.max(0, h0); k--) drawHopscotch(g, k ? k * HOP_EVERY + hash(k * 9.1) * 6 : 5);
  // 2. les ombres de tout ce qui est debout (un seul dessin)
  NSH = 0;
  for (const L of [OUT, YD, IN]) for (const z0 of PER) for (const o of L) {
    const z = o.z + z0, dz = z - camZ;
    if (o.first && z0 > 0) continue;
    if (o.kind === 'preau') { preauShadow(z0, far); SHADOWED.add(o.id * 64 + z0 / YARD); continue; }
    if (dz < 0.5 || dz > farOf(o.k, far)) continue;
    shadowOf(o, lat(o.x), z); SHADOWED.add(o.id * 64 + z0 / YARD);
  }
  drawShadows(g);
  // 3. les objets : l'herbe, la cour, près du chemin ; chaque bande du loin vers le près
  S.decorKeep = keepA;
  for (const L of [OUT, YD, IN]) for (const z0 of PER) for (let i = L.length - 1; i >= 0; i--) {
    const o = L[i], z = o.z + z0;
    if (o.first && z0 > 0) continue;
    let drawn;
    if (o.kind === 'preau') drawn = drawPreau(g, z0, far);
    else if (o.kind === 'goal') drawn = drawGoal(g, lat(o.x), z, o.d, far);
    else if (o.kind === 'table') drawn = drawTable(g, lat(o.x), z, far);
    else drawn = spr(o.k, lat(o.x), z, o.x < 0 ? -1 : 1, far, o.k2);
    if (drawn) { YS.objs++; if (!SHADOWED.has(o.id * 64 + z0 / YARD)) YS.noShadow++; }
  }
  S.decorKeep = null;
}

Object.assign(S, { tintPlayground, drawPlayground, drawYardHorizon, groundFog,
  Yard: { YARD, COURT, SCHOOL, PREAU, PLAY, GARDEN, CURB, IN, YD, OUT, keepA, keepOut, sl: () => SL, drawn: YS } });
})(window.Soleil);
