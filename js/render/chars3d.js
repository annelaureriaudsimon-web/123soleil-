/* js/render/chars3d.js — v2.8 : les personnages en vraie 3D, les mêmes que dans la version Godot.
   Le modèle (godot/blender/runner.py, allégé, js/render/chars3d-model.js) et sa physique souple (la traduction de
   godot/scripts/floppy.gd) : les bras, la tête, l'épi, les rubans, la cape, le bonnet et la queue partent sur leur
   lancée quand on démarre, qu'on s'arrête net ou qu'on fait la toupie, puis reviennent en tremblotant.
   three.js (licence MIT, js/vendor/three-lite.js) dessine chaque personnage dans un petit canvas WebGL hors de l'écran,
   puis on recopie l'image dans le canvas 2D du jeu, à l'endroit et à la taille du dessin d'avant
   (render/characters.js) : l'ordre de dessin, les ombres au sol, les étincelles, les prénoms et les bulles ne changent
   pas. Tous les morceaux d'un personnage forment UN seul maillage (2 dessins par personnage : la couleur et le contour).
   Le dessin d'avant reste là, en filet de sécurité : sans WebGL 2 (vieux appareils), sans vraie carte graphique
   (WebGL dessiné par le processeur), si le chargement rate, si l'appareil est trop lent (voir SLOW_MS), ou si ?chars=2d
   est dans l'adresse. ?chars=3d force la 3D (pour les essais).
   v3.1 : ce fichier, three.js et le modèle sont téléchargés APRÈS le démarrage (js/platform/later.js ; build Poki :
   game3d.js) : en attendant, le dessin d'avant.
   Rien ici ne change ce qui sert à jouer (ni hasard, ni temps de jeu : seulement l'image). */
(function (S) {
'use strict';
const { clamp, TAU, CAM_H } = S;   // déjà chargés
const T = window.SoleilTHREE;

// ---------- Réglages ----------
const VIEW_W = 2.6, VIEW_H = 2.8;     // le cadre filmé autour d'un personnage (m) : bras levés, chapeau, cape qui vole
const LOOK_Y = 0.85;                  // le point visé (m au-dessus des pieds)
const MAX_TILE = 1024;                // px : la plus grande image d'un personnage
const INK_M = 0.02;                   // épaisseur du contour noir (m), entre 1 et 4,5 pixels
const MAX_INST = 24;                  // personnages gardés en mémoire (les plus anciens sont oubliés)
const SLOW_MS = 9, SLOW_FOR = 2.5;    // appareil trop lent : déjà en qualité basse, et la 3D prend encore plus de 9 ms par
                                      // image pendant 2,5 s → on revient au dessin d'avant pour la partie (?chars=3d : jamais)
const STEP = 1 / 120, MAX_KICK = 3.0, MAX_WIND = 8.0;   // la physique souple (comme godot/scripts/floppy.gd)
const CHARCOAL = [0x2A / 255, 0x25 / 255, 0x24 / 255];  // grillé : tout tourne au charbon
const SHARE = { chest: 0.2, neck: 0.35, head: 0.45 };   // la tête tournée vers la caméra, répartie sur le cou
const LEG = 0.415;                    // de la hanche à la cheville (m) : des jambes plus longues soulèvent le corps
// L'atelier du personnage : quels morceaux le visage et la carrure déplacent (voir shapeMove)
const FACE_PART = { eyes_open: 1, eyes_x: 1, brows: 2, cheeks: 3, mouth_smile: 4, mouth_o: 4, teeth: 9, nose: 5, earsL: 6, earsR: 6,
  shirt: 7, collar: 7, bib: 7, stripe: 7, acc_spikes: 7, acc_ermine: 7, acc_collar: 7, acc_cape: 7,
  shorts: 8, shortlegL: 8, shortlegR: 8,
  // v3 — les tenues de « niais » à « sigma » : le crâne (14 : la mâchoire carrée), le nez romain (15), la fossette du
  // menton (17) ; les hauts suivent la carrure (7)
  skull: 14, nose_roman: 15, chin_cleft: 17,
  acc_collarflap: 7, acc_placket: 7, acc_zip: 7, acc_hoodie: 7, acc_jacket: 7, acc_puffer: 7, acc_suit: 7, acc_turtleneck: 7,
  acc_backpack: 7, acc_fanny: 7, acc_belt: 7, acc_goldchain: 7, tuck: 7 };

// La souplesse de chaque os : [fréquence (Hz), amortissement, poids (m/s²), élan, angle max (°), vent]
// (la même table que godot/scripts/character.gd)
const FLOPPY = {
  spine: [6.0, 0.45, 0, 0.2, 10], chest: [5.5, 0.4, 0, 0.25, 12], neck: [4.5, 0.32, 0, 0.3, 16], head: [3.4, 0.3, 0, 0.35, 22],
  'shoulder.L': [5.0, 0.4, 0, 0.15, 18], 'upperarm.L': [2.9, 0.26, 2, 0.4, 60], 'forearm.L': [2.6, 0.24, 2, 0.45, 70], 'hand.L': [2.4, 0.24, 1.5, 0.45, 60],
  'shoulder.R': [5.0, 0.4, 0, 0.15, 18], 'upperarm.R': [2.9, 0.26, 2, 0.4, 60], 'forearm.R': [2.6, 0.24, 2, 0.45, 70], 'hand.R': [2.4, 0.24, 1.5, 0.45, 60],
  'cowlick.1': [3.4, 0.28, 0, 0.5, 50], 'cowlick.2': [3.2, 0.26, 0, 0.5, 60],
  'ribbon.L.1': [1.6, 0.3, 4, 0.8, 80, 0.8], 'ribbon.L.2': [1.5, 0.28, 4, 0.8, 80, 0.9],
  'ribbon.R.1': [1.6, 0.3, 4, 0.8, 80, 0.8], 'ribbon.R.2': [1.5, 0.28, 4, 0.8, 80, 0.9],
  'nightcap.1': [3.4, 0.45, 3, 0.4, 25, 0.25], 'nightcap.2': [3.0, 0.42, 3, 0.45, 32, 0.3], 'nightcap.3': [2.7, 0.4, 3, 0.5, 40, 0.35],
  'cape.L.1': [2.2, 0.4, 4, 0.35, 35, 0.9], 'cape.L.2': [1.8, 0.36, 4, 0.45, 50, 1.0], 'cape.L.3': [1.6, 0.33, 4, 0.55, 55, 1.1],
  'cape.C.1': [2.2, 0.4, 4, 0.35, 35, 0.9], 'cape.C.2': [1.8, 0.36, 4, 0.45, 50, 1.0], 'cape.C.3': [1.6, 0.33, 4, 0.55, 55, 1.1],
  'cape.R.1': [2.2, 0.4, 4, 0.35, 35, 0.9], 'cape.R.2': [1.8, 0.36, 4, 0.45, 50, 1.0], 'cape.R.3': [1.6, 0.33, 4, 0.55, 55, 1.1],
  'tail.1': [2.8, 0.32, 2, 0.5, 30, 0.15], 'tail.2': [2.4, 0.3, 2, 0.6, 40, 0.25], 'tail.3': [2.1, 0.28, 2, 0.6, 50, 0.3]
};

// Les couleurs fixes (celles de la tenue viennent de l'objet tenue : body, shorts, legs, shoes, hair, hatC…)
const FIXED = { Sole: '#D5D9E6', Eye: '#FFFFFF', Pupil: '#2A2238', Shine: '#FFFFFF', Mouth: '#8C3046', Cheek: '#FF9BAE',
  Brow: '#3B2418', Bib: '#FFFFFF', Gold: '#FFD166', Gem: '#E63946', White: '#FFFFFF', Dot: '#2B2D42', Frame: '#17171F',
  Chrome: '#C9CED6' };
const SHADE = { Skin: [0.9, 0.74, 0.76], Eye: [0.88, 0.88, 0.96], Shine: [0.88, 0.88, 0.96], Pupil: [0.85, 0.85, 0.9],
  Mouth: [0.85, 0.85, 0.9], Brow: [0.85, 0.85, 0.9], Cheek: [0.85, 0.85, 0.9], Hair: [0.66, 0.56, 0.66] };
const SHINE = { Hair: 0.22, Gold: 0.35, Frame: 0.9, Chrome: 0.7 };   // (une tenue peut en changer : O.shine)
const NO_INK = ['Pupil', 'Mouth', 'Brow', 'Cheek', 'Shine'];     // les petits traits du visage : pas de contour

const nm = s => s.replace(/\s/g, '_').replace(/[\[\].:\/]/g, '');   // les noms tels que three.js les range
const rgb = hex => { const n = parseInt(String(hex).slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

// ---------- Les shaders (comme godot/shaders/cartoon.gdshader et ink.gdshader) ----------
const SKIN_VS = `
  #include <common>
  #include <skinning_pars_vertex>
  attribute float aMat;
  attribute float aPart;
  uniform vec4 partVis[32];   // montré ou caché, 4 morceaux par case
  // v2.8 — l'atelier du personnage : le visage et la carrure se règlent ici, avant le squelette (aFace dit quoi,
  // aPiv autour de quel point). 1 yeux, 2 sourcils, 3 joues, 4 bouche, 5 nez, 6 oreilles, 7 torse, 8 short.
  attribute float aFace;
  attribute vec3 aPiv;
  uniform vec4 faceA;   // yeux : taille, écart (rad, sur la courbe de la tête) ; sourcils : hauteur (m), taille
  uniform vec4 faceB;   // tailles : bouche, joues, nez, oreilles
  uniform vec2 bodyW;   // carrure : le torse, le short
  uniform vec3 headC;   // le centre de la tête
  // v3 — l'expression (de « niais » à « sigma ») : le regard (les pupilles glissent sur l'œil), la bouche (largeur,
  // hauteur, de travers), les dents de lapin (9 : elles suivent la bouche), les paupières (dans le fragment shader)
  uniform vec4 pupA;    // le regard : œil gauche (vers l'extérieur, vers le haut), œil droit (pareil), en mètres
  uniform vec4 mouthA;  // la bouche : largeur, hauteur, de travers (rad), décalage (m)
  uniform vec4 matIds;  // les numéros des matières Pupil et Shine
  uniform vec2 eyeHW;   // la demi-largeur et la demi-hauteur d'un œil
  // v3 — les traits « sigma », de 0 à 1 : la mâchoire carrée (14 : le crâne), le nez romain (15), les sourcils marqués,
  // la fossette du menton (17)
  uniform vec4 sigA;
  varying vec3 vLid;    // où on est dans l'œil (pour les paupières) ; z = 1 dans un œil
  float partOn() {
    int i = int(aPart + 0.5), c = i - (i / 4) * 4;
    vec4 v = partVis[i / 4];
    return c == 0 ? v.x : c == 1 ? v.y : c == 2 ? v.z : v.w;
  }
  // La mâchoire carrée : le bas du crâne, devant et sur les côtés, prend une forme plus « boîte » (exposant 4 au lieu
  // de 2,15). r : le point par rapport au centre de la tête ; w : de combien.
  const vec3 HEAD_R = vec3(0.285, 0.265, 0.265);
  uniform vec4 jawR;    // la forme de la mâchoire : ses demi-axes (largeur, hauteur, profondeur) et son exposant
  uniform vec2 jawY;    // où elle commence (en haut) et où elle est pleine (en bas), par rapport au centre de la tête
  float jawW(vec3 r) { return sigA.x * (1.0 - smoothstep(jawY.y, jawY.x, r.y)) * smoothstep(-0.17, 0.05, r.z); }
  vec3 jawMove(vec3 r, float w) {
    vec3 d = normalize(r), a = abs(d);
    float t1 = pow(pow(a.x / HEAD_R.x, 2.15) + pow(a.y / HEAD_R.y, 2.15) + pow(a.z / HEAD_R.z, 2.15), -1.0 / 2.15);
    float t2 = pow(pow(a.x / jawR.x, jawR.w) + pow(a.y / jawR.y, jawR.w) + pow(a.z / jawR.z, jawR.w), -1.0 / jawR.w);
    return d * (t2 - t1) * w;
  }
  vec3 shapeMove(vec3 p, inout vec3 n) {
    vLid = vec3(0.0, -9.0, 0.0);
    int f = int(aFace + 0.5);
    if (f == 0) return p;
    if (f == 14) {                                              // le crâne : la mâchoire carrée
      vec3 r = p - headC;
      float w = jawW(r);
      if (w <= 0.0) return p;
      vec3 q = p + jawMove(r, w), e = (q - headC) / jawR.xyz;
      n = normalize(mix(n, normalize(sign(e) * pow(abs(e), vec3(jawR.w - 1.0)) / jawR.xyz), w));
      return q;
    }
    vec3 k = vec3(1.0);
    float lift = 0.0, spin = 0.0, roll = 0.0, shift = 0.0;
    bool jaw = false;                                           // il suit la mâchoire (bouche, nez, joues, fossette)
    if (f == 1) {
      k = vec3(faceA.x); spin = faceA.y;
      float side = sign(aPiv.x - headC.x);
      vec3 r = p - aPiv;
      vLid = vec3(side * r.x / eyeHW.x, r.y / eyeHW.y, 1.0);
      if (abs(aMat - matIds.x) < 0.5 || abs(aMat - matIds.y) < 0.5) {
        vec2 o = side > 0.0 ? pupA.xy : pupA.zw;
        vec2 hn = normalize((aPiv - headC).xz);
        p += vec3(hn.y, 0.0, -hn.x) * (o.x * side) + vec3(0.0, o.y, 0.0);
      }
    }
    else if (f == 2) {                                          // sigma : plus épais, plus bas, l'intérieur qui descend
      k = vec3(faceA.w); spin = faceA.y; lift = faceA.z - 0.014 * sigA.z;
      k.x *= 1.0 + 0.2 * sigA.z; k.y *= 1.0 + 1.2 * sigA.z;
      roll = sign(aPiv.x - headC.x) * 0.4 * sigA.z;
    }
    else if (f == 3) { k = vec3(faceB.y); jaw = true; }
    else if (f == 4 || f == 9) {
      k = vec3(faceB.x * mouthA.x, faceB.x * (f == 9 ? mouthA.x : mouthA.y), faceB.x);
      roll = mouthA.z; shift = mouthA.w; jaw = true;
    }
    else if (f == 5) { k = vec3(faceB.z); jaw = true; }
    else if (f == 15) { k = vec3(faceB.z * mix(0.6, 1.0, sigA.y)); jaw = true; }
    else if (f == 17) { k = vec3(max(0.001, sigA.w)); jaw = true; }
    else if (f == 6) k = vec3(faceB.w);
    else if (f == 7) k = vec3(bodyW.x, 1.0, bodyW.x);
    else if (f == 8) k = vec3(bodyW.y, 1.0, bodyW.y);
    vec3 q = aPiv + (p - aPiv) * k;
    n = normalize(n / k);
    q.y += lift;
    if (roll != 0.0 || shift != 0.0) {                 // la bouche de travers, les sourcils froncés
      float c = cos(roll), s = sin(roll);
      vec2 d = q.xy - aPiv.xy;
      q.xy = aPiv.xy + vec2(d.x * c - d.y * s, d.x * s + d.y * c);
      q.x += shift;
      n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
    }
    if (spin != 0.0) {
      float a = spin * sign(aPiv.x - headC.x), c = cos(a), s = sin(a);
      vec2 d = q.xz - headC.xz;
      q.xz = headC.xz + vec2(d.x * c + d.y * s, -d.x * s + d.y * c);
      n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c);
    }
    if (jaw) { vec3 r = aPiv - headC; float w = jawW(r); if (w > 0.0) q += jawMove(r, w); }
    return q;
  }
`;
const SKIN_BODY = `
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <beginnormal_vertex>
  transformed = shapeMove(transformed, objectNormal);
  #include <skinnormal_vertex>
  #include <skinning_vertex>
`;
const BODY_VS = SKIN_VS + `
  uniform vec3 albedo[32];
  uniform vec3 shade[32];
  uniform float shine[32];
  uniform float toast;
  uniform vec3 charcoal;
  varying vec3 vN;
  varying vec3 vBody;
  varying vec3 vCol;
  varying vec3 vShade;
  varying float vShine;
  varying float vPat;
  uniform float patMat;
  uniform float sleeveMat;
  void main() {
    ${SKIN_BODY}
    int m = int(aMat + 0.5);
    vCol = mix(albedo[m], charcoal, toast);
    vShade = shade[m];
    vShine = shine[m] * (1.0 - toast);
    vPat = abs(aMat - patMat) < 0.5 || abs(aMat - sleeveMat) < 0.5 ? 1.0 : 0.0;   // le motif : le haut et ses manches
    vN = normalize(normalMatrix * objectNormal);
    vBody = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
    if (partOn() < 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);   // morceau caché : hors champ
  }`;
const BODY_FS = `
  uniform vec3 lightView;
  uniform int pattern;
  uniform vec3 patternColor;
  uniform float toast;
  uniform vec3 charcoal;
  uniform vec4 lidA;    // les paupières : fermées de 0 à 1, penchées (+ : l'air dur, − : l'air endormi), le trait
  uniform vec3 lidCol;  // leur couleur : la peau
  varying vec3 vLid;
  varying vec3 vN;
  varying vec3 vBody;
  varying vec3 vCol;
  varying vec3 vShade;
  varying float vShine;
  varying float vPat;
  void main() {
    vec3 n = normalize(vN);
    vec3 l = normalize(lightView);
    float lit = smoothstep(-0.36, -0.24, dot(n, l));
    vec3 base = vCol;
    if (vLid.z > 0.5 && lidA.x > 0.001) {             // v3 : la paupière couvre le haut de l'œil
      float edge = 1.0 - 2.0 * lidA.x + lidA.y * vLid.x;
      if (vLid.y > edge) base = mix(lidCol, charcoal, toast);
      else if (vLid.y > edge - lidA.z) base = mix(vec3(0.13, 0.10, 0.14), charcoal, toast);
    }
    if (vPat > 0.5 && pattern == 1) {                 // rayures verticales du pyjama
      float u = abs(fract(vBody.x / 0.09 + 0.5) - 0.5);
      base = mix(base, mix(patternColor, base, toast), smoothstep(0.13, 0.11, u));
    } else if (vPat > 0.5 && pattern == 2) {          // pois de la tenue paille
      vec3 q = vBody / 0.12;
      q.x += 0.5 * mod(floor(q.y) + floor(q.z), 2.0);
      base = mix(base, mix(patternColor, base, toast), smoothstep(0.27, 0.25, length(fract(q) - 0.5)));
    } else if (vPat > 0.5 && pattern == 3) {          // v3 : le pull à losanges (premier de la classe)
      vec2 q = vec2(vBody.x / 0.1, vBody.y / 0.13), r = vec2(q.x + q.y, q.x - q.y), e = abs(fract(r) - 0.5);
      if (mod(floor(r.x) + floor(r.y), 2.0) > 0.5) base = mix(patternColor, base, toast);
      if (min(e.x, e.y) < 0.045) base = mix(vec3(0.96, 0.93, 0.84), charcoal, toast);   // les fines lignes croisées
    }

    vec3 col = base * mix(vShade, vec3(1.0), lit);
    if (vShine > 0.0) {
      float s = pow(max(dot(n, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 40.0);
      col = mix(col, vec3(1.0), smoothstep(0.55, 0.6, s) * vShine);
    }
    gl_FragColor = vec4(col, 1.0);
  }`;
const INK_VS = SKIN_VS + `
  uniform float inkW[32];
  uniform float inkPx;
  uniform vec2 res;
  void main() {
    ${SKIN_BODY}
    float w = inkW[int(aMat + 0.5)];
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
    vec2 d = (normalMatrix * objectNormal).xy;
    float L = length(d);
    if (L > 1e-4) d /= L;
    clip.xy += d * inkPx * w * 2.0 / res * clip.w;
    gl_Position = clip;
    if (w <= 0.0 || partOn() < 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  }`;
const INK_FS = `
  uniform vec3 inkColor;
  void main() { gl_FragColor = vec4(inkColor, 1.0); }`;

// ---------- Le chargement (une fois) ----------
const C3 = { ready: false, loading: false, failed: false, soft: false, gpu: '', instances: new Map(), drawn: 0, acc: 0,
  frameMs: 0, last: 0, slowT: 0, force: false, cpu: 0, cpuN: 0 };

// Le temps que prend la 3D à chaque image (une image du jeu = un rafraîchissement, environ 16 ms)
function watch(now) {
  if (now - C3.last < 4) return;                                 // même image : on continue d'additionner
  if (C3.last) {
    C3.frameMs = C3.frameMs * 0.9 + C3.acc * 0.1;
    const dt = Math.min(0.1, (now - C3.last) / 1000);
    C3.slowT = S.Q && S.Q.level >= 2 && C3.frameMs > SLOW_MS ? C3.slowT + dt : 0;
    if (C3.slowT > SLOW_FOR && !C3.force) C3.failed = true;        // trop lent : le dessin d'avant (il est très rapide)
  }
  C3.acc = 0; C3.last = now;
}
let renderer = null, glCanvas = null, scene = null, cam = null, proto = null, geo = null;
let MATS = [], PARTS = [], clips = [], bindTop = null, BIB0 = null, BIB_INV = null, HEADC = [0, 1.2, 0];
let IDX = null, RANGES = [];                     // tous les triangles, et (début, nombre, morceau) pour chaque maillage
const GEOS = new Map();                           // les triangles de chaque tenue (ceux des morceaux qu'elle peut montrer)
const EYE_HW = [0.001, 0.001];
const ZC = { shirt: 0, shorts: 0 };

function wanted() {
  if (!T || !window.SoleilModel) return false;
  try {
    if (/[?&]chars=2d\b/.test(window.location.search)) return false;
    C3.force = /[?&]chars=3d\b/.test(window.location.search);    // pour les essais : la 3D même si l'appareil est lent
  } catch (e) { /* adresse illisible : on garde la 3D */ }
  return true;
}

function init() {
  if (!wanted()) { C3.failed = true; return; }
  try {
    glCanvas = document.createElement('canvas');
    glCanvas.width = 512; glCanvas.height = 512;
    renderer = new T.WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: true, premultipliedAlpha: true,
      preserveDrawingBuffer: true, powerPreference: 'default' });
    renderer.setPixelRatio(1);
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 0);
    glCanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); C3.ready = false; C3.failed = true; });
    // Sans vraie carte graphique (WebGL dessiné par le processeur : SwiftShader, llvmpipe…), la 3D serait très lente :
    // on garde alors le dessin d'avant, sans même charger le modèle (sauf ?chars=3d). C'est le cas des ordinateurs de
    // test sans écran.
    try {
      const gl = renderer.getContext();
      let name = String(gl.getParameter(gl.RENDERER) || '');
      if (/^webkit webgl$/i.test(name.trim())) {                   // nom caché (Chrome, Safari) : on demande le vrai
        const ext = gl.getExtension('WEBGL_debug_renderer_info');  // (Firefox donne déjà le vrai : pas d'avertissement)
        if (ext) name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || name);
      }
      C3.gpu = name;
      C3.soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    } catch (e) { /* nom inconnu : on garde la 3D */ }
  } catch (e) { C3.failed = true; return; }
  if (!C3.soft || C3.force) load();
}

// Le modèle, décodé une seule fois : au démarrage, ou quand on force la 3D (Soleil.Chars3D.force = true, pour les tests)
function load() {
  if (C3.loading || C3.failed || !renderer) return;
  C3.loading = true;
  try {
    scene = new T.Scene();
    cam = new T.OrthographicCamera(-VIEW_W / 2, VIEW_W / 2, VIEW_H / 2, -VIEW_H / 2, 0.1, 40);
    const raw = atob(window.SoleilModel), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const loader = new T.GLTFLoader();
    loader.setMeshoptDecoder(T.MeshoptDecoder);
    loader.parse(bytes.buffer, '', gltf => {
      try { prepare(gltf); C3.ready = true; if (S.redrawLocker) S.redrawLocker(); }
      catch (e) { C3.failed = true; C3.err = String(e && e.stack || e); }   // (l'erreur : pour les tests)
    }, () => { C3.failed = true; });
  } catch (e) { C3.failed = true; }
}

// Tous les morceaux en UN seul maillage : chaque sommet sait son matériau (aMat) et son morceau (aPart)
function prepare(gltf) {
  proto = gltf.scene;
  proto.updateMatrixWorld(true);
  clips = gltf.animations;
  const parts = [], mats = [];
  let skel = null;
  proto.traverse(o => {
    if (!o.isSkinnedMesh) return;
    let p = o, part = '';
    while (p && p !== proto) { if (p.name && !p.isBone && !/^(Coureur|Armature)$/.test(p.name)) part = p.name; p = p.parent; }
    parts.push({ mesh: o, part: part || o.name, mat: (o.material && o.material.name) || '' });
    skel = skel || o.skeleton;
  });
  for (const p of parts) { if (!PARTS.includes(p.part)) PARTS.push(p.part); if (!mats.includes(p.mat)) mats.push(p.mat); }
  MATS = mats;
  let nv = 0, ni = 0;
  for (const p of parts) { nv += p.mesh.geometry.attributes.position.count; ni += p.mesh.geometry.index ? p.mesh.geometry.index.count : p.mesh.geometry.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
  const am = new Float32Array(nv), ap = new Float32Array(nv), idx = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni);
  const v = new T.Vector3(), nmat = new T.Matrix4();
  let ov = 0, oi = 0;
  for (const p of parts) {
    const g = p.mesh.geometry, A = g.attributes, bm = p.mesh.bindMatrix;
    nmat.copy(bm).invert().transpose();
    const mi = MATS.indexOf(p.mat), pi = PARTS.indexOf(p.part);
    for (let i = 0; i < A.position.count; i++) {
      v.fromBufferAttribute(A.position, i).applyMatrix4(bm); pos.set([v.x, v.y, v.z], (ov + i) * 3);
      v.fromBufferAttribute(A.normal, i).applyMatrix4(nmat).normalize(); nor.set([v.x, v.y, v.z], (ov + i) * 3);
      for (let k = 0; k < 4; k++) {
        si[(ov + i) * 4 + k] = A.skinIndex.getComponent(i, k);
        sw[(ov + i) * 4 + k] = A.skinWeight.getComponent(i, k);
      }
      am[ov + i] = mi; ap[ov + i] = pi;
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) idx[oi + k] = g.index.getX(k) + ov;
    else for (let k = 0; k < A.position.count; k++) idx[oi + k] = k + ov;
    RANGES.push([oi, g.index ? g.index.count : A.position.count, pi]);
    ov += A.position.count; oi += g.index ? g.index.count : A.position.count;
  }
  // gltfpack range les positions en nombres entiers (de 0 à 16383) et cache la mise à l'échelle dans les os. On revient
  // aux mètres (debout, les pieds à 0, de face vers +z) : les réglages en mètres (le motif des tenues, le regard, la
  // bouche, la mâchoire…) tombent alors juste (le motif était sinon des milliers de fois trop serré). Le dessin ne change pas.
  const D = new T.Matrix4().multiplyMatrices(skel.bones[0].matrixWorld, skel.boneInverses[0]);
  const Di = D.clone().invert(), DiT = Di.clone().transpose();   // (les normales : l'inverse transposée)
  for (let i = 0; i < nv; i++) {
    v.fromArray(pos, i * 3).applyMatrix4(D).toArray(pos, i * 3);
    v.fromArray(nor, i * 3).transformDirection(DiT).toArray(nor, i * 3);
  }
  for (const m of skel.boneInverses) m.multiply(Di);
  geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
  geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  geo.setAttribute('aMat', new T.BufferAttribute(am, 1));
  geo.setAttribute('aPart', new T.BufferAttribute(ap, 1));
  const shp = shapeData(pos, ap, am, nv);
  geo.setAttribute('aFace', new T.BufferAttribute(shp.face, 1));
  geo.setAttribute('aPiv', new T.BufferAttribute(shp.piv, 3));
  geo.setIndex(new T.BufferAttribute(idx, 1));
  IDX = idx;
  C3.tris = ni / 3; C3.verts = nv;                 // pour info (les tests l'affichent)
  bindTop = skel;
  if (MATS.length > 32 || PARTS.length > 128) throw new Error('trop de morceaux');
  // le milieu du dossard (dans le dos), repéré dans l'os de la colonne : il suit le dos qui se plie
  const bi = PARTS.indexOf('bib'), bone = skel.bones.findIndex(b => b.name === 'spine');
  if (bi >= 0 && bone >= 0) {
    const c = new T.Vector3(); let n = 0;
    for (let i = 0; i < nv; i++) if (ap[i] === bi) { c.x += pos[i * 3]; c.y += pos[i * 3 + 1]; c.z += pos[i * 3 + 2]; n++; }
    if (n) { BIB0 = c.divideScalar(n); BIB_INV = skel.boneInverses[bone]; }
  }
}

// Le code de chaque sommet (aFace) et son centre (aPiv) : chaque œil, sourcil et joue autour de son propre centre, la
// bouche, le nez et les oreilles autour du leur, le torse et le short autour de l'axe du corps
function shapeData(pos, ap, am, nv) {
  const face = new Float32Array(nv), piv = new Float32Array(nv * 3), sum = new Map();
  const mean = key => { const m = sum.get(key); return m ? [m[0] / m[3], m[1] / m[3], m[2] / m[3]] : [0, 0, 0]; };
  const add = (key, i) => { let m = sum.get(key); if (!m) sum.set(key, m = [0, 0, 0, 0]);
    m[0] += pos[i * 3]; m[1] += pos[i * 3 + 1]; m[2] += pos[i * 3 + 2]; m[3]++; };
  const skull = PARTS.indexOf('skull');
  for (let i = 0; i < nv; i++) if (ap[i] === skull) add('skull', i);
  HEADC = mean('skull');
  const keyOf = i => {                                            // les yeux, sourcils et joues : un centre par côté
    const part = PARTS[ap[i]], f = FACE_PART[part] || 0;
    return f <= 3 ? part + (pos[i * 3] > HEADC[0] ? ':g' : ':d') : part;
  };
  for (let i = 0; i < nv; i++) {
    const part = PARTS[ap[i]];
    face[i] = FACE_PART[part] || 0;
    if (face[i] && (face[i] < 7 || face[i] === 17)) add(keyOf(i), i);
    else if (part === 'shirt' || part === 'shorts') add(part, i);       // l'axe du corps : le milieu du t-shirt, du short
  }
  ZC.shirt = mean('shirt')[2]; ZC.shorts = mean('shorts')[2];
  for (let i = 0; i < nv; i++) {
    if (!face[i]) continue;
    if (face[i] === 7 || face[i] === 8) piv.set([0, pos[i * 3 + 1], face[i] === 7 ? ZC.shirt : ZC.shorts], i * 3);
    else if (face[i] === 9) piv.set(mean('mouth_smile'), i * 3);       // les dents tournent avec le sourire
    else if (face[i] === 15) piv.set(mean('nose'), i * 3);             // le nez romain grandit depuis le nez rond
    else if (face[i] === 14) continue;                                 // (le crâne : pas de centre)
    else piv.set(mean(keyOf(i)), i * 3);
  }
  // la taille d'un œil (pour les paupières) : le blanc de l'œil, autour de son centre
  const eo = PARTS.indexOf('eyes_open'), white = MATS.indexOf('Eye');
  for (let i = 0; i < nv; i++) if (ap[i] === eo && am[i] === white) {
    const c = mean(keyOf(i));
    EYE_HW[0] = Math.max(EYE_HW[0], Math.abs(pos[i * 3] - c[0])); EYE_HW[1] = Math.max(EYE_HW[1], Math.abs(pos[i * 3 + 1] - c[1]));
  }
  return { face, piv };
}

// ---------- Un personnage ----------
function newInstance() {
  const root = T.skeletonClone(proto);
  let skeleton = null;
  const dead = [];
  root.traverse(o => { if (o.isSkinnedMesh) { skeleton = skeleton || o.skeleton; dead.push(o); } });
  dead.forEach(o => o.parent.remove(o));
  const U = () => ({
    partVis: { value: new Float32Array(128).fill(1) },
    faceA: { value: { x: 1, y: 0, z: 0, w: 1 } }, faceB: { value: { x: 1, y: 1, z: 1, w: 1 } },
    bodyW: { value: { x: 1, y: 1 } }, headC: { value: new T.Vector3(...HEADC) },
    pupA: { value: { x: 0, y: 0, z: 0, w: 0 } }, mouthA: { value: { x: 1, y: 1, z: 0, w: 0 } },
    matIds: { value: { x: MATS.indexOf('Pupil'), y: MATS.indexOf('Shine'), z: 0, w: 0 } },
    eyeHW: { value: { x: EYE_HW[0], y: EYE_HW[1] } }, lidA: { value: { x: 0, y: 0, z: 0.16, w: 0 } },
    lidCol: { value: new T.Vector3(1, 0.8, 0.7) },
    sigA: { value: { x: 0, y: 0, z: 0, w: 0 } },
    jawR: { value: { x: JAW[0], y: JAW[1], z: JAW[2], w: JAW[3] } }, jawY: { value: { x: JAW[4], y: JAW[5] } }
  });
  const body = new T.ShaderMaterial({
    uniforms: Object.assign(U(), {
      albedo: { value: Array.from({ length: 32 }, () => new T.Vector3(1, 1, 1)) },
      shade: { value: Array.from({ length: 32 }, () => new T.Vector3(0.7, 0.62, 0.82)) },
      shine: { value: new Float32Array(32) },
      toast: { value: 0 }, charcoal: { value: new T.Vector3(...CHARCOAL) },
      lightView: { value: new T.Vector3(-0.45, 0.55, 0.7) },
      pattern: { value: 0 }, patternColor: { value: new T.Vector3(1, 1, 1) }, patMat: { value: MATS.indexOf('Shirt') },
      sleeveMat: { value: MATS.indexOf('Sleeve') }
    }),
    vertexShader: BODY_VS, fragmentShader: BODY_FS, side: T.FrontSide
  });
  const ink = new T.ShaderMaterial({
    uniforms: Object.assign(U(), {
      inkW: { value: new Float32Array(32).fill(1) }, inkPx: { value: 2 }, res: { value: { x: 512, y: 512 } },
      inkColor: { value: new T.Vector3(0.13, 0.10, 0.14) }
    }),
    vertexShader: INK_VS, fragmentShader: INK_FS, side: T.BackSide
  });
  for (const k of ['partVis', 'faceA', 'faceB', 'bodyW', 'pupA', 'mouthA', 'matIds', 'eyeHW', 'lidA', 'sigA', 'jawR', 'jawY']) ink.uniforms[k] = body.uniforms[k];   // pareil pour le contour
  MATS.forEach((m, i) => { ink.uniforms.inkW.value[i] = NO_INK.includes(m) ? 0 : m === 'Eye' ? 0.6 : 1; });
  const mesh = new T.SkinnedMesh(geo, body), line = new T.SkinnedMesh(geo, ink);
  for (const o of [mesh, line]) { o.frustumCulled = false; root.add(o); o.bind(skeleton, new T.Matrix4()); }
  const mixer = new T.AnimationMixer(root), act = {};
  for (const c of clips) { const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); act[c.name] = { a, w: 0, t: 0, dur: c.duration }; }
  if (act.idle) act.idle.w = 1;
  const bones = {}, anim = [];
  root.traverse(o => { if (o.isBone) { bones[o.name] = o; anim.push({ b: o, p: new T.Vector3(), q: new T.Quaternion(), s: new T.Vector3() }); } });
  const inst = { root, mesh, line, body, ink, mixer, act, bones, anim, snap: false, skeleton, key: '', outfit: null, t: -1,
    used: 0, fl: null, face: '', yaw: 0 };
  return inst;
}

function dispose(inst) {
  try { inst.body.dispose(); inst.ink.dispose(); inst.skeleton.dispose(); inst.mixer.stopAllAction(); } catch (e) { /* rien à libérer */ }
}

function vis(inst, part, on) {
  const i = PARTS.indexOf(part);
  if (i >= 0) inst.body.uniforms.partVis.value[i] = on ? 1 : 0;
}

// La tenue : couleurs (par matériau) et morceaux montrés (comme godot/scripts/character.gd)
function applyOutfit(inst, O, ghost) {
  const u = inst.body.uniforms, hood = !!O.hood;
  const color = m => {
    if (ghost) return '#FFFFFF';
    switch (m) {
      case 'Skin': return O.skin || S.SKIN;
      case 'Shirt': return O.body; case 'Shorts': return O.shorts; case 'Legs': return O.legs; case 'Shoes': return O.shoes;
      case 'Hair': return O.hair; case 'Stripe': return O.trim || O.stripe || O.body;
      case 'AccA': return O.hatC || O.bagC || O.wrist || '#FFD166';
      case 'AccB': { const c = rgb(O.hatC || O.bagC || '#E8B84A'); return c.map(x => x * 0.82); }
      case 'Sleeve': return O.sleeveC || O.body; case 'Jacket': return O.jacket || '#1C1C22';
      case 'Hand': return hood ? O.body : O.skin || S.SKIN;
      case 'Pupil': return O.eyes || FIXED.Pupil; case 'Brow': return O.browC || FIXED.Brow;
      case 'Cheek': return O.cheekC || FIXED.Cheek;
      case 'Cape': return O.cape || '#16161F'; case 'CapeIn': return O.capeIn || '#C1121F';
      case 'Spike': return O.spikes || '#F4A261'; case 'Ribbon': return O.ribbon || '#E63946';
    }
    return FIXED[m] || '#FFFFFF';
  };
  MATS.forEach((m, i) => {
    const c = color(m), v = Array.isArray(c) ? c : rgb(c);
    u.albedo.value[i].set(v[0], v[1], v[2]);
    const skinLike = m === 'Skin' || (m === 'Hand' && !hood);
    const sh = ghost ? [0.84, 0.88, 0.96] : SHADE[skinLike ? 'Skin' : m] || [0.7, 0.62, 0.82];
    u.shade.value[i].set(sh[0], sh[1], sh[2]);
    u.shine.value[i] = ghost ? 0 : O.shine && typeof O.shine[m] === 'number' ? O.shine[m] : SHINE[m] || 0;
  });
  u.pattern.value = ghost ? 0 : O.stripes ? 1 : O.dots ? 2 : O.argyle ? 3 : 0;
  const pc = rgb(O.stripes || O.dots || O.argyle || '#FFFFFF');
  u.patternColor.value.set(pc[0], pc[1], pc[2]);
  inst.ink.uniforms.inkColor.value.set(...(ghost ? [0.55, 0.58, 0.68] : [0.13, 0.10, 0.14]));
  const F = O.face || {}, SH = O.shape || {}, w = num(SH.build, 1);   // l'atelier du personnage (rien : comme avant)
  Object.assign(u.faceA.value, { x: num(F.eye, 1), y: num(F.gap, 0), z: num(F.browY, 0), w: num(F.brow, 1) });
  const E = exprOf(O);                                          // l'expression (rien : le visage d'avant)
  Object.assign(u.faceB.value, { x: num(F.mouth, 1), y: num(F.cheek, 1) * (E ? 1 - 0.6 * E.jaw : 1), z: num(F.nose, 1), w: num(F.ear, 1) });
  Object.assign(u.bodyW.value, { x: w, y: 1 + (w - 1) * 0.6 });
  inst.root.position.y = 0;
  Object.assign(u.pupA.value, E ? { x: E.pupL[0], y: E.pupL[1], z: E.pupR[0], w: E.pupR[1] } : { x: 0, y: 0, z: 0, w: 0 });
  Object.assign(u.mouthA.value, E ? { x: E.mouth[0], y: E.mouth[1], z: E.mouth[2], w: E.mouth[3] } : { x: 1, y: 1, z: 0, w: 0 });
  u.lidCol.value.set(...rgb(ghost ? '#FFFFFF' : O.skin || S.SKIN));
  Object.assign(u.sigA.value, E ? { x: E.jaw, y: E.nose, z: E.brow, w: E.cleft } : { x: 0, y: 0, z: 0, w: 0 });
  inst.expr = E;
  inst.outfit = O; inst.ghost = ghost;
  inst.spiky = null;
  outfitGeometry(inst);
  inst.fl = makeFloppy(inst, O);
}

// Ne dessiner que les triangles des morceaux que la tenue peut montrer (le modèle contient toutes les tenues : sans
// ça, la carte graphique calculerait aussi les morceaux cachés). On essaie chaque état (grillé ou pas, chaque visage) ;
// les tenues pareilles partagent leurs triangles.
function outfitGeometry(inst) {
  const pv = inst.body.uniforms.partVis.value, on = new Uint8Array(PARTS.length);
  for (const sp of [false, true]) {
    inst.spiky = null; accessories(inst, sp);
    for (const f of ['normal', 'happy', 'scared', 'dizzy']) {
      inst.face = ''; setFace(inst, f);
      for (let i = 0; i < PARTS.length; i++) if (pv[i] > 0.5) on[i] = 1;
    }
  }
  inst.spiky = null; inst.face = '';
  const key = on.join('');
  let g = GEOS.get(key);
  if (!g) {
    let n = 0;
    for (const [, c, pi] of RANGES) if (on[pi]) n += c;
    const idx = new IDX.constructor(n);
    n = 0;
    for (const [o, c, pi] of RANGES) if (on[pi]) { idx.set(IDX.subarray(o, o + c), n); n += c; }
    g = new T.BufferGeometry();
    for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, a);   // les mêmes sommets (envoyés une fois)
    g.setIndex(new T.BufferAttribute(idx, 1));
    if (GEOS.size > 24) { for (const [k, old] of GEOS) { if (![...C3.instances.values()].some(i => i.mesh.geometry === old)) { old.dispose(); GEOS.delete(k); } } }
    GEOS.set(key, g);
  }
  inst.mesh.geometry = g; inst.line.geometry = g;
  inst.tris = g.index.count / 3;
}

function accessories(inst, spiky) {
  if (inst.spiky === spiky) return;
  inst.spiky = spiky;
  const O = inst.outfit, hat = O.hat || '', hood = !!O.hood, F = O.face || {}, E = inst.expr;
  const long = O.sleeves ? O.sleeves === 'long' : !!(O.cape || O.hood || O.stripes);
  const style = O.hairStyle || '', sp = spiky || style === 'spiky', bald = style === 'none', slick = style === 'slick';
  const top = O.top || '', shoe = O.shoeType || 'sneakers', coat = top === 'leather' || top === 'puffer' || top === 'suit';
  const capTurn = O.capTurn || '';                              // v3 : la casquette à l'endroit, à l'envers, de côté
  vis(inst, 'acc_cap', !spiky && hat === 'cap' && !capTurn); vis(inst, 'acc_band', !spiky && hat === 'band');
  vis(inst, 'acc_cap_back', !spiky && hat === 'cap' && capTurn === 'back'); vis(inst, 'acc_cap_side', !spiky && hat === 'cap' && capTurn === 'side');
  vis(inst, 'acc_straw', !spiky && hat === 'straw');
  for (const n of ['acc_night', 'nightcone', 'pompom']) vis(inst, n, !spiky && hat === 'night');
  vis(inst, 'acc_crown', !spiky && !!O.crown);
  vis(inst, 'acc_hood', hood); vis(inst, 'acc_spikes', !!O.spikes); vis(inst, 'acc_tail', !!O.tail);
  vis(inst, 'acc_cape', !!O.cape); vis(inst, 'acc_collar', !!O.collar); vis(inst, 'acc_ermine', !!O.ermine);
  vis(inst, 'acc_wristL', !!O.wrist); vis(inst, 'acc_wristR', !!O.wrist);
  vis(inst, 'longsleeveL', long); vis(inst, 'longsleeveR', long);
  vis(inst, 'longsleeve_shortL', O.sleeves === 'tooShort'); vis(inst, 'longsleeve_shortR', O.sleeves === 'tooShort');
  vis(inst, 'stripe', !!O.stripe); vis(inst, 'bib', !!O.bib);
  vis(inst, 'hair_spiky', sp && !hood && !bald); vis(inst, 'hair', !sp && !hood && !bald && !slick);
  vis(inst, 'hair_slick', !sp && !hood && slick); vis(inst, 'acc_beanie', !spiky && hat === 'beanie');
  // v3 — les tenues de « niais » à « sigma » : sous une veste, les manches courtes du t-shirt sont cachées
  vis(inst, 'sleeveL', !coat); vis(inst, 'sleeveR', !coat);
  vis(inst, 'shoesL', shoe === 'sneakers'); vis(inst, 'shoesR', shoe === 'sneakers');
  for (const k of ['sandals', 'hightops', 'boots', 'dress']) vis(inst, k, shoe === k);
  vis(inst, 'socks', O.socks === 'high'); vis(inst, 'socks_low', O.socks === 'low');
  vis(inst, 'ankles', !!O.hem); vis(inst, 'tuck', !!O.tuck);
  vis(inst, 'acc_collarflap', top === 'polo' || top === 'sweater'); vis(inst, 'acc_placket', top === 'polo');
  vis(inst, 'acc_zip', top === 'track'); vis(inst, 'acc_track', top === 'track'); vis(inst, 'acc_hoodie', top === 'hoodie');
  vis(inst, 'acc_jacket', top === 'leather'); vis(inst, 'acc_puffer', top === 'puffer'); vis(inst, 'acc_puffsleeves', top === 'puffer');
  vis(inst, 'acc_suit', top === 'suit'); vis(inst, 'acc_turtleneck', top === 'suit');
  vis(inst, 'acc_backpack', O.bag === 'backpack'); vis(inst, 'acc_fanny', O.bag === 'fanny');
  vis(inst, 'acc_belt', !!O.belt); vis(inst, 'acc_cargo', !!O.cargo); vis(inst, 'acc_glasses', !!O.glasses);
  vis(inst, 'acc_chain', O.chain === 'silver'); vis(inst, 'acc_goldchain', O.chain === 'gold'); vis(inst, 'acc_watch', !!O.watch);
  const nose = E ? E.nose : 0;                                  // le nez rond devient un nez romain
  vis(inst, 'nose', nose < 0.15); vis(inst, 'nose_roman', nose >= 0.15); vis(inst, 'chin_cleft', !!E && E.cleft > 0.05);
  vis(inst, 'earsL', !hood); vis(inst, 'earsR', !hood);
  vis(inst, 'cowlick', hasCowlick(O) && !sp);
  vis(inst, 'brows', F.browOn !== false); vis(inst, 'cheeks', F.cheekOn !== false && !(E && E.jaw > 0.75));
  inst.face = '';                                               // les dents et les paupières : refaites par setFace
}
const hasCowlick = O => (!O.hat || O.hat === 'band') && !O.crown && !O.hood && O.cowlick !== false && O.hairStyle !== 'none' && O.hairStyle !== 'slick';
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

// v3 — L'expression d'une tenue : O.mood va de 0 (« niais », une tête à baffe : les yeux mi-clos d'un air content de
// lui, qui louchent un peu, un grand sourire de travers, les dents de lapin, la tête penchée) à 1 (« sigma » : les
// yeux plissés d'un air dur, le regard en coin, la bouche droite à peine en coin, le menton levé ; et les traits marqués :
// la mâchoire carrée, le nez romain, les sourcils épais et froncés, la fossette du menton, qui grandissent à partir de
// 0,2). O.expr remplace une partie de ces réglages. Sans O.mood ni O.expr : le visage d'avant.
// la mâchoire carrée : demi-axes (m), exposant (2,15 : la tête ronde d'avant ; plus grand : plus carré), et la hauteur
// où elle commence et où elle est pleine (m, par rapport au centre de la tête)
const JAW = [0.295, 0.262, 0.285, 5.5, 0.015, -0.115];
const NIAIS = { lid: 0.3, tilt: -0.35, pupL: [0.010, 0.009], pupR: [-0.007, -0.008], mouth: [1.25, 1.12, 0.12, 0.004], roll: 0.13, pitch: 0 };
const SIGMA = { lid: 0.52, tilt: 0.55, pupL: [0.013, 0], pupR: [-0.013, 0], mouth: [0.85, 0.25, 0.16, 0.006], roll: -0.03, pitch: 0.1 };
function exprOf(O) {
  if (O.mood == null && !O.expr) return null;
  const t = Math.max(0, Math.min(1, num(O.mood, 0))), L = (a, b) => a + (b - a) * t, L2 = (a, b) => a.map((x, i) => L(x, b[i]));
  const g = Math.max(0, Math.min(1, (t - 0.2) / 0.8));
  return Object.assign({ lid: L(NIAIS.lid, SIGMA.lid), tilt: L(NIAIS.tilt, SIGMA.tilt), pupL: L2(NIAIS.pupL, SIGMA.pupL),
    pupR: L2(NIAIS.pupR, SIGMA.pupR), mouth: L2(NIAIS.mouth, SIGMA.mouth), teeth: t < 0.45, roll: L(NIAIS.roll, SIGMA.roll),
    pitch: L(NIAIS.pitch, SIGMA.pitch), jaw: g, nose: g, brow: g, cleft: Math.max(0, (g - 0.5) / 0.5) }, O.expr);
}

function setFace(inst, f) {
  if (inst.face === f) return;
  inst.face = f;
  vis(inst, 'eyes_open', f !== 'dizzy'); vis(inst, 'eyes_x', f === 'dizzy');
  vis(inst, 'mouth_smile', f === 'normal' || f === 'happy'); vis(inst, 'mouth_o', f === 'scared' || f === 'dizzy');
  const E = inst.expr, calm = f === 'normal' || f === 'happy';  // de peur, les yeux s'ouvrent grand
  vis(inst, 'teeth', !!(E && E.teeth) && calm);
  Object.assign(inst.body.uniforms.lidA.value, { x: E && calm ? E.lid : 0, y: E ? E.tilt : 0 });
}

// ---------- La physique souple (godot/scripts/floppy.gd) ----------
function makeFloppy(inst, O) {
  const list = [];
  inst.root.traverse(o => {                                      // des parents vers les enfants
    if (!o.isBone) return;
    const key = Object.keys(FLOPPY).find(k => nm(k) === o.name);
    if (!key) return;
    if ((key.startsWith('ribbon') && O.hat !== 'band') || (key.startsWith('cowlick') && !hasCowlick(O))
      || (key.startsWith('nightcap') && O.hat !== 'night') || (key.startsWith('cape') && !O.cape) || (key.startsWith('tail') && !O.tail)) return;
    const kid = o.children.find(c => c.isBone);
    list.push({ b: o, c: FLOPPY[key], L: Math.max(0.03, kid ? kid.position.length() : 0.08),
      p: new T.Vector3(), v: new T.Vector3(), tp: new T.Vector3() });
  });
  return { list, ready: false, rprev: new T.Vector3(), rvel: new T.Vector3() };
}

const _v = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), _t = new T.Vector3(), _vt = new T.Vector3();
const _kick = new T.Vector3(), _rv = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion();
const _m = new T.Matrix4(), _w = new T.Vector3(), _g = new T.Vector3(), _tt = new T.Vector3(), _root = new T.Vector3();
const _wr = new T.Quaternion();
function floppyStep(inst, dt, R) {
  const F = inst.fl;
  if (!F) return;
  _kick.set(0, 0, 0);
  if (F.ready && dt > 0) {
    if (R.distanceTo(F.rprev) > 2) F.ready = false;               // téléporté : on repart de la pose animée
    else { _rv.copy(R).sub(F.rprev).divideScalar(dt); _kick.copy(_rv).sub(F.rvel); if (_kick.length() > MAX_KICK) _kick.setLength(MAX_KICK); F.rvel.copy(_rv); }
  }
  F.rprev.copy(R);
  if (!F.ready) F.rvel.set(0, 0, 0);
  _w.set(F.rvel.x, 0, F.rvel.z);
  if (_w.length() > MAX_WIND) _w.setLength(MAX_WIND);
  for (const s of F.list) {
    const b = s.b;
    b.updateMatrixWorld(true);                                   // l'os tel que l'animation le veut (sous son parent déjà souple)
    _a.setFromMatrixPosition(b.matrixWorld);                     // la base
    _b.setFromMatrixColumn(b.matrixWorld, 1).normalize();       // la direction animée (l'axe Y de l'os)
    _t.copy(_a).addScaledVector(_b, s.L);                        // la cible
    if (!F.ready || dt <= 0) {
      if (!F.ready) { s.p.copy(_t); s.v.set(0, 0, 0); s.tp.copy(_t); }
      applyBone(s, _a, _b, s.p);
      continue;
    }
    const [f, z, grav, elan, , wind] = s.c, w = TAU * f;
    _vt.copy(_t).sub(s.tp).divideScalar(dt);
    s.v.addScaledVector(_kick, -elan);
    _g.set(0, -grav, 0);
    if (wind) _g.addScaledVector(_w, -wind);
    let left = dt;
    while (left > 1e-6) {
      const h = Math.min(STEP, left);
      _tt.copy(s.tp).lerp(_t, 1 - (left - h) / dt);
      // v += (w² (tt − p) + 2 z w (vt − v) + g) h
      _v.copy(_tt).sub(s.p).multiplyScalar(w * w).addScaledVector(_vt, 2 * z * w).addScaledVector(s.v, -2 * z * w).add(_g);
      s.v.addScaledVector(_v, h);
      s.p.addScaledVector(s.v, h);
      left -= h;
    }
    if (!Number.isFinite(s.p.x + s.p.y + s.p.z + s.v.x + s.v.y + s.v.z)) { s.p.copy(_t); s.v.copy(_vt); }
    s.tp.copy(_t);
    applyBone(s, _a, _b, s.p);
  }
  F.ready = dt > 0 || F.ready;
}

// Tourner l'os de sa direction animée vers sa direction simulée (sans dépasser l'angle max)
const _to = new T.Vector3(), _axis = new T.Vector3();
function applyBone(s, base, from, p) {
  _to.copy(p).sub(base);
  if (_to.lengthSq() < 1e-10) return;
  _to.normalize();
  _axis.crossVectors(from, _to);
  const sn = _axis.length();
  if (sn < 1e-6) return;
  const ang = Math.min(Math.atan2(sn, from.dot(_to)), s.c[4] * Math.PI / 180);
  _q.setFromAxisAngle(_axis.divideScalar(sn), ang);              // la rotation, dans le monde
  const b = s.b;
  b.parent.matrixWorld.decompose(_v, _q2, _g);                   // _q2 : la rotation du parent dans le monde
  _m.extractRotation(b.matrixWorld);
  _wr.setFromRotationMatrix(_m);                                 // l'os animé, dans le monde
  _wr.premultiply(_q);                                           // … tourné vers la direction simulée
  b.quaternion.copy(_q2.invert().multiply(_wr));
  b.updateMatrixWorld(true);
}

// ---------- La pose : quelle animation, à quel moment, quelle tête ----------
function pose(inst, P, dt, now) {
  const tz = P.tz || 0, sp = P.sp || 0, st = P.st || 0;
  const want = P.win ? 'win' : tz > 0.05 && sp < 0.3 ? 'caught' : (st > 0.5 || (P.slide || 0) > 0.35) ? 'freeze'
    : sp > 0.05 || tz > 0.05 ? 'run' : 'idle';
  const rate = want === 'freeze' ? 1 / 0.08 : 1 / 0.12;
  let tot = 0;
  for (const [n, A] of Object.entries(inst.act)) {
    const goal = n === want ? 1 : 0;
    A.w = dt > 0 ? A.w + (goal - A.w) * Math.min(1, dt * rate) : (inst.t < 0 ? goal : A.w);
    tot += A.w;
  }
  for (const [n, A] of Object.entries(inst.act)) {
    if (n === 'run') A.t = (((P.ph || 0) % TAU) + TAU) % TAU / TAU * A.dur;   // les jambes suivent la foulée du jeu
    else A.t = (A.t + dt) % A.dur;
    A.a.time = A.t;
    A.a.setEffectiveWeight(tot > 0 ? A.w / tot : 0);
  }
  // Le mélangeur d'animations ne réécrit un os que si sa valeur a changé depuis l'image d'avant : on remet donc chaque
  // os à la sortie de l'animation précédente avant de mélanger, puis on garde la nouvelle sortie. Sinon, ce qu'on
  // ajoute par-dessus (la tête tournée, la physique souple, la forme du corps) s'additionnerait d'une image à l'autre : à
  // l'arrêt, au bout de quelques secondes, la tête tournait de plus en plus et la cape, la queue ou l'épi ne revenaient
  // plus en place.
  if (inst.snap) for (const a of inst.anim) { a.b.position.copy(a.p); a.b.quaternion.copy(a.q); a.b.scale.copy(a.s); }
  inst.mixer.update(0);
  for (const a of inst.anim) { a.p.copy(a.b.position); a.q.copy(a.b.quaternion); a.s.copy(a.b.scale); }
  inst.snap = true;
  if (inst.outfit && inst.outfit.shape) shapeBones(inst, inst.outfit.shape);
  setFace(inst, tz > 0.3 ? 'dizzy' : P.win ? 'happy' : st > 0.5 ? 'scared' : 'normal');
  accessories(inst, tz > 0.35);
  inst.body.uniforms.toast.value = clamp(tz, 0, 1) * 0.85;
  // la tête tournée vers la caméra (de trois quarts) et un peu levée vers le soleil
  const turn = P.turn || 0;
  if (turn) for (const [n, k] of Object.entries(SHARE)) {
    const b = inst.bones[n]; if (!b) continue;
    b.quaternion.multiply(_q.setFromAxisAngle(_v.set(0, 1, 0), turn * k));
  }
  if (P.look && inst.bones.head) inst.bones.head.quaternion.multiply(_q.setFromAxisAngle(_v.set(1, 0, 0), -P.look));
  const E = inst.expr, hb = inst.bones.head;                    // v3 : la tête penchée (niais), le menton levé (sigma)
  if (E && hb) {
    if (E.roll) hb.quaternion.multiply(_q.setFromAxisAngle(_v.set(0, 0, 1), E.roll));
    if (E.pitch) hb.quaternion.multiply(_q.setFromAxisAngle(_v.set(1, 0, 0), -E.pitch));
  }
  inst.root.rotation.y = P.yaw || 0;
  inst.root.updateMatrixWorld(true);
}

// La forme du corps (l'atelier du personnage), refaite à chaque image après l'animation : la tête plus grosse, les bras
// et les jambes plus longs (on écarte les jointures, sans étirer les mains ni les pieds), les épaules et les hanches
// suivent la carrure, et le corps est soulevé pour garder les pieds au sol.
function shapeBones(inst, SH) {
  const B = inst.bones, size = num(SH.size, 1), head = num(SH.head, 1), w = num(SH.build, 1);
  const arms = num(SH.arms, 1), legs = num(SH.legs, 1);
  if (B.head && head !== 1) B.head.scale.multiplyScalar(head);
  for (const s of ['L', 'R']) {
    if (arms !== 1) { if (B['forearm' + s]) B['forearm' + s].position.multiplyScalar(arms); if (B['hand' + s]) B['hand' + s].position.multiplyScalar(arms); }
    if (legs !== 1) { if (B['shin' + s]) B['shin' + s].position.multiplyScalar(legs); if (B['foot' + s]) B['foot' + s].position.multiplyScalar(legs); }
    if (w !== 1) {
      if (B['upperarm' + s]) B['upperarm' + s].position.multiplyScalar(1 + (w - 1) * 1.25);   // l'épaule suit le torse
      if (B['thigh' + s]) B['thigh' + s].position.x *= 1 + (w - 1) * 0.6;                     // la hanche suit le short
    }
  }
  // la taille : par l'os des hanches (pas par la racine : le contour noir ne suivait plus au-delà de 1,05)
  if (B.hips && size !== 1) { B.hips.scale.multiplyScalar(size); B.hips.position.multiplyScalar(size); }
  inst.root.position.y = (legs - 1) * LEG * size;
}

// ---------- Dessiner un personnage dans le canvas 2D ----------
// Comme S.drawRunnerFig : (x, y) = les pieds, s = pixels par mètre. P en plus : key (qui c'est, pour garder sa
// physique d'une image à l'autre), z et lane (où il est sur la piste), view ('back' : de dos, comme le jeu ;
// 'front' : de face, casier et carte), dz (sa distance à la caméra), yaw (la toupie), win (il fête).
function draw(g, x, y, s, P, O, ghostMode, bibText) {
  if (!S.Chars3D.ok || !O) return false;
  const t0 = performance.now();
  watch(t0);
  try {
    const key = (P.key || 'x') + (ghostMode ? ':g' : '');
    let inst = C3.instances.get(key);
    if (!inst) {
      if (C3.instances.size >= MAX_INST) {                       // on oublie le plus ancien
        let old = null; for (const [k, i] of C3.instances) if (!old || i.used < old[1].used) old = [k, i];
        if (old) { C3.instances.delete(old[0]); dispose(old[1]); }
      }
      inst = newInstance(); C3.instances.set(key, inst);
    }
    inst.used = ++C3.drawn;
    if (inst.outfit !== O || inst.ghost !== !!ghostMode) applyOutfit(inst, O, !!ghostMode);
    const now = P.t > 0 ? P.t : (P.t === 0 ? 0 : performance.now() / 1000);
    const dt = inst.t < 0 ? 0 : clamp(now - inst.t, 0, 0.05);
    const front = P.view === 'front';
    pose(inst, Object.assign({ turn: front ? 0 : P.turn != null ? P.turn : -0.85, look: front ? 0 : 0.12 }, P), dt, now);
    floppyStep(inst, dt, _root.set(P.rootX != null ? P.rootX : -(P.lane || 0), 0, P.z || 0));   // rootX : l'atelier
    inst.t = now;
    C3.cpu += performance.now() - t0; C3.cpuN++;                // le temps des poses et de la physique (pour les tests)
    if (C3.dry) return true;                                     // pour les tests : tout sauf le dessin (la carte graphique)
    const ok = render(g, x, y, s, P, inst, front, ghostMode, bibText);
    C3.acc += performance.now() - t0;
    return ok;
  } catch (e) {
    C3.failed = true;                                            // une seule erreur : on revient au dessin d'avant
    return false;
  }
}

const _cpos = new T.Vector3(), _look = new T.Vector3(0, LOOK_Y, 0), _feet = new T.Vector3();
function render(g, x, y, s, P, inst, front, ghostMode, bibText) {
  // la caméra : de dos, d'où la voit la caméra du jeu (hauteur CAM_H, distance dz, décalée de son couloir) ; de face (menus)
  if (front) _cpos.set(1.1, LOOK_Y + 0.55, 3.2);
  else _cpos.set(P.lane || 0, CAM_H - LOOK_Y, -(P.dz || 5));
  cam.position.copy(_cpos.setLength(12)).add(_look);
  cam.up.set(0, 1, 0);
  cam.lookAt(_look);
  cam.updateMatrixWorld(true);
  // la taille de l'image : les pixels réels du canvas 2D (avec sa mise à l'échelle), plafonnée
  const m = g.getTransform(), k = Math.hypot(m.a, m.b) || 1;
  let ppm = s * k * (S.Q && S.Q.level >= 2 ? 0.75 : 1);
  ppm = Math.min(ppm, (C3.maxTile || MAX_TILE) / VIEW_H);
  const tw = Math.max(8, Math.ceil(VIEW_W * ppm)), th = Math.max(8, Math.ceil(VIEW_H * ppm));
  if (tw > glCanvas.width || th > glCanvas.height) {
    renderer.setSize(Math.max(glCanvas.width, Math.min(2048, tw + 64)), Math.max(glCanvas.height, Math.min(2048, th + 64)), false);
  }
  const H = glCanvas.height;
  inst.ink.uniforms.inkPx.value = clamp(INK_M * ppm, 1, 4.5) * (ppm < 14 ? 0 : 1);
  const res = inst.ink.uniforms.res.value; res.x = tw; res.y = th;
  scene.add(inst.root);
  renderer.setViewport(0, 0, tw, th);
  renderer.setScissor(0, 0, tw, th);
  renderer.setScissorTest(true);
  renderer.clear(true, true, false);
  renderer.render(scene, cam);
  scene.remove(inst.root);
  // où tombent les pieds dans l'image : on les pose sur (x, y)
  _feet.set(0, 0, 0).project(cam);
  const fu = (_feet.x + 1) / 2, fv = (1 - _feet.y) / 2;
  const dw = VIEW_W * s, dh = VIEW_H * s * (1 + (P.breathe || 0));
  g.save();
  if (ghostMode) g.globalAlpha *= 0.5;
  g.drawImage(glCanvas, 0, H - th, tw, th, x - fu * dw, y - fv * dh, dw, dh);
  g.restore();
  if (bibText && !front && !ghostMode && s > 14 && inst.outfit.bib && !inst.outfit.cape && Math.cos(P.yaw || 0) > 0.3) drawBib(g, x, y, s, fu, fv, dw, dh, inst, bibText);
  return true;
}

// Le numéro du défi du jour sur le dossard (dans le dos) : écrit en 2D, à l'endroit où le dossard est dessiné
function drawBib(g, x, y, s, fu, fv, dw, dh, inst, text) {
  const b = inst.bones.spine; if (!b || !BIB0) return;
  const w = num((inst.outfit.shape || {}).build, 1);
  _v.set(BIB0.x * w, BIB0.y, ZC.shirt + (BIB0.z - ZC.shirt) * w)    // le milieu du dossard, sur le dos (et sa carrure)
    .applyMatrix4(BIB_INV).applyMatrix4(b.matrixWorld).project(cam);
  const px = x - fu * dw + (_v.x + 1) / 2 * dw, py = y - fv * dh + (1 - _v.y) / 2 * dh;
  g.save();
  g.font = `900 ${Math.max(7, 0.13 * s)}px ${S.FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = S.INK; g.fillText(text, px, py);
  g.restore();
}

// ok : la 3D est prête (sinon, le dessin d'avant) ; off = true : le dessin d'avant (comparaisons) ;
// dry = true (tests, sur un ordinateur sans carte graphique) : poses et physique calculées, rien de dessiné.
// force = true : la 3D même sans vraie carte graphique (comme ?chars=3d, pour les tests).
S.Chars3D = {
  get ok() { return C3.ready && !C3.failed && !C3.off && (!C3.soft || C3.force); }, draw, init, C3,
  set off(v) { C3.off = !!v; }, get off() { return !!C3.off; },
  set dry(v) { C3.dry = !!v; }, get dry() { return !!C3.dry; },
  set force(v) { C3.force = !!v; if (C3.force) load(); }, get force() { return C3.force; }
};
init();
})(window.Soleil);
