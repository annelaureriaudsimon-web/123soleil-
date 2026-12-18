/* js/audio/theme.js — v3.3 : « Soleil en récré », LA musique du jeu. Composée pour lui, en 8-bit, et jouée par le code
   comme les musiques des boss : aucun fichier à télécharger. Ici : la partition et le petit synthé qui la joue ;
   js/audio/music.js (Music.theme) décide QUAND elle joue. tools/music/render.py en fait un MP3 pour l'écouter.
   124 battements par minute, en do majeur : 32 mesures (≈ 62 s) qui tournent en boucle sans à-coup.
   Les instruments : la mélodie en carré « 25 % » (le son des vieilles consoles), des arpèges en carré fin, la basse en
   triangle, une batterie au bruit blanc et une clochette toutes les 4 mesures.
   Le plan : A, le thème qui sautille, deux fois, et la mélodie dit « 1, 2, 3… » ; B, sur la pointe des pieds… et la
   musique se FIGE deux fois, comme les joueurs quand le soleil se retourne ; un roulement de caisse claire ; A.
   Musique originale, faite pour ce jeu. */
(function (S) {
'use strict';
const BPM = 124, SIX = 60 / BPM / 4;                 // une double croche = un « pas » (16 par mesure)

// ---------- Les notes ----------
const NAMES = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const HZ = {};
const hz = n => HZ[n] || (HZ[n] = (m => 440 * Math.pow(2, (NAMES[m[1]] + (+m[2] + 1) * 12 - 69) / 12))(/^([A-G]#?)(\d)$/.exec(n)));

// ---------- La mélodie : [note, durée en pas], mesure par mesure ; 'r' = silence ----------
const A = [
  [['E5', 2], ['G5', 2], ['E5', 2], ['C5', 2], ['D5', 2], ['E5', 2], ['G5', 4]],
  [['A5', 4], ['G5', 2], ['E5', 2], ['C5', 4], ['r', 2], ['E5', 2]],
  [['F5', 2], ['F5', 2], ['A5', 2], ['F5', 2], ['E5', 2], ['D5', 2], ['C5', 4]],
  [['D5', 2], ['E5', 2], ['D5', 2], ['B4', 2], ['G4', 4], ['r', 4]],
  [['E5', 2], ['G5', 2], ['E5', 2], ['C5', 2], ['D5', 2], ['E5', 2], ['G5', 2], ['C6', 2]],
  [['B5', 2], ['A5', 2], ['G5', 2], ['E5', 2], ['A5', 4], ['G5', 4]],
  [['F5', 2], ['E5', 2], ['D5', 2], ['F5', 2], ['E5', 2], ['D5', 2], ['B4', 2], ['G4', 2]],
];
const END_A = [['C5', 4], ['r', 2], ['G4', 2], ['C5', 2], ['E5', 2], ['G5', 4]];
const END_A2 = [['F5', 2], ['E5', 2], ['D5', 2], ['C5', 2], ['B4', 2], ['C5', 2], ['D5', 4]];
const ONE_TWO_THREE = [['C5', 4], ['r', 4], ['E5', 2], ['E5', 2], ['E5', 2], ['r', 2]];      // « 1, 2, 3… » avant B
const tip = (a, b, c, end) => [[a, 1], ['r', 1], [b, 1], ['r', 1], [c, 1], ['r', 1], [b, 1], ['r', 1], ...end];
const B = [
  tip('A4', 'C5', 'E5', [['A4', 1], ['r', 1], ['C5', 1], ['r', 1], ['E5', 2], ['r', 2]]),
  tip('A4', 'C5', 'E5', [['D5', 1], ['r', 1], ['E5', 1], ['r', 1], ['r', 4]]),          // … et ça se fige
  tip('F4', 'A4', 'C5', [['F4', 1], ['r', 1], ['A4', 1], ['r', 1], ['C5', 2], ['r', 2]]),
  tip('F4', 'A4', 'C5', [['B4', 1], ['r', 1], ['C5', 1], ['r', 1], ['r', 4]]),          // … figée
  [['D5', 2], ['F5', 2], ['A5', 2], ['F5', 2], ['D5', 2], ['F5', 2], ['A5', 4]],
  [['G#5', 2], ['F5', 2], ['E5', 2], ['D5', 2], ['B4', 2], ['D5', 2], ['E5', 4]],
  [['A5', 2], ['E5', 2], ['C5', 2], ['A4', 2], ['C5', 2], ['E5', 2], ['A5', 4]],
  [['G5', 2], ['F5', 2], ['E5', 2], ['D5', 2], ['D5', 1], ['D5', 1], ['D5', 1], ['D5', 1], ['G5', 4]],
];
const LAST = [['C5', 4], ['G4', 2], ['E4', 2], ['C4', 4], ['r', 4]];                       // finit sur un silence : la boucle
const MELODY = [...A, END_A, ...A.slice(0, 6), END_A2, ONE_TWO_THREE, ...B, ...A, LAST];

// ---------- Les accords : un par mesure, ou deux (une par demi-mesure) ----------
const CH = { C: ['C', 'E', 'G'], Am: ['A', 'C', 'E'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], Dm: ['D', 'F', 'A'], E: ['E', 'G#', 'B'] };
const AC = ['C', 'Am', 'F', 'G', 'C', 'Am', ['Dm', 'G'], 'C'];
const CHORDS = [...AC, ...AC, 'Am', 'Am', 'F', 'F', 'Dm', 'E', 'Am', 'G', ...AC];
const SNEAK = new Set([16, 17, 18, 19]);             // mesures (comptées à partir de 0) sur la pointe des pieds
const FREEZE = new Set([17, 19]);                    // … qui se figent sur leur dernier temps
const BUILD = 23;                                    // la mesure du roulement qui relance le thème
const BARS = MELODY.length, STEPS = BARS * 16, ORDER = [0, 1, 2, 1];
const MEL = new Array(STEPS).fill(null);             // la mélodie rangée par pas : [fréquence, durée en pas]
{ let k = 0; MELODY.forEach(bar => bar.forEach(([n, len]) => { if (n !== 'r') MEL[k] = [hz(n), len]; k += len; })); }

// ---------- Le synthé ----------
function pulseWave(ctx, duty) {                      // carré « étroit » (25 %, 12,5 %) : sa série de Fourier, sans grésillement
  const n = 40, re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty);
  return ctx.createPeriodicWave(re, im);
}
const kits = new WeakMap();                          // par contexte audio : les formes d'onde et le bruit, faits une fois
function kit(ctx) {
  let k = kits.get(ctx);
  if (!k) {
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = nb.getChannelData(0);
    let a = 0x9e3779b9;                              // un bruit blanc toujours le même (pour que le MP3 de tools/music le soit aussi)
    for (let i = 0; i < nd.length; i++) {
      a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; nd[i] = ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1;
    }
    k = { sq25: pulseWave(ctx, 0.25), sq12: pulseWave(ctx, 0.125), nb };
    kits.set(ctx, k);
  }
  return k;
}

// Un « orchestre » branché sur `out` : step(i, t) joue le pas i (0 … STEPS - 1) de la partition à l'instant t.
function make(ctx, out) {
  const K = kit(ctx);
  const comp = ctx.createDynamicsCompressor();       // un peu de « colle », et jamais de saturation
  comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.15;
  comp.connect(out);
  const bus = (v, pan) => {
    const g = ctx.createGain(); g.gain.value = v;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(comp); }
    else g.connect(comp);
    return g;
  };
  const lead = bus(0.21, 0.08), arp = bus(0.075, -0.32), bass = bus(0.34, 0), drums = bus(0.3, 0), bell = bus(0.05, 0.3);
  function tone(dest, wave, f, t, d, v, opt = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (typeof wave === 'string') o.type = wave; else o.setPeriodicWave(wave);
    o.frequency.setValueAtTime(f, t);
    if (opt.vib && d > 0.25) {                       // un petit vibrato qui arrive sur les notes longues
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + d * 0.9);
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.05);
    }
    if (opt.slide) o.frequency.exponentialRampToValueAtTime(opt.slide, t + d);
    const a = opt.a || 0.006, rel = opt.r || 0.03, sus = Math.max(0.0001, v * (opt.s == null ? 0.72 : opt.s));
    const dec = t + a + Math.min(0.09, d * 0.5), hold = Math.max(dec, t + d - rel);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(sus, dec); g.gain.setValueAtTime(sus, hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(t, d, v, type, f, q) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = K.nb; fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl); fl.connect(g); g.connect(drums); s.start(t, (t * 7.31) % 0.8); s.stop(t + d + 0.02);
  }
  const kick = (t, v = 1) => tone(drums, 'sine', 150, t, 0.13, 0.9 * v, { slide: 42, a: 0.002, s: 0.6, r: 0.08 });
  const snare = (t, v = 1) => { noise(t, 0.13, 0.42 * v, 'bandpass', 1900, 0.7); tone(drums, 'triangle', 190, t, 0.06, 0.35 * v, { slide: 120, a: 0.002, s: 0.5 }); };
  const hat = (t, v = 1) => noise(t, 0.028, 0.16 * v, 'highpass', 7500);
  function step(i, t) {
    i = ((i % STEPS) + STEPS) % STEPS;
    const b = i >> 4, s = i & 15, m = MEL[i], sneak = SNEAK.has(b);
    if (m) tone(lead, K.sq25, m[0], t, m[1] * SIX * (m[1] <= 1 ? 0.7 : 0.9), 1, { vib: true });
    const c = CHORDS[b], ch = CH[Array.isArray(c) ? c[s < 8 ? 0 : 1] : c];
    if (s === 0 && !sneak && b % 4 === 0) tone(bell, 'sine', hz(ch[0] + 6), t, 0.6, 1, { a: 0.003, s: 0.25, r: 0.4 });   // la clochette
    if (FREEZE.has(b) && s >= 12) return;            // figée : plus rien sur le dernier temps
    // arpège en doubles croches (monte, redescend), discret ; sur la pointe des pieds : seulement les contretemps
    if (!sneak || s % 4 === 2) tone(arp, K.sq12, hz(ch[ORDER[s % 4]] + (s % 8 < 4 ? 5 : 6)), t, SIX * 0.8, sneak ? 0.8 : 1, { s: 0.4, r: 0.02 });
    // basse : fondamentale puis octave, en croches (sur la pointe des pieds : des noires piquées)
    if (s % 2 === 0 && (!sneak || s % 4 === 0)) {
      const root = ch[0], low = NAMES[root] >= NAMES.F ? 2 : 3;
      tone(bass, 'triangle', hz(root + (s % 4 === 0 ? low : low + 1)), t, SIX * (sneak ? 1.1 : 1.7), 1, { s: 0.85, r: 0.03 });
    }
    // batterie
    if (sneak) { if (s === 0) kick(t, 0.7); if (s % 2 === 0) hat(t, 0.6); if (s === 8) snare(t, 0.45); return; }
    if (s === 0 || s === 8 || (s === 10 && b % 2 === 1)) kick(t);
    if (s === 4 || s === 12) snare(t);
    if (s % 2 === 0) hat(t, s % 4 === 0 ? 1 : 0.7); else if (b % 4 === 3) hat(t, 0.4);
    if (b === BUILD && s >= 8) snare(t, 0.35 + (s - 8) * 0.08);   // le roulement qui relance le thème
  }
  return { step };
}

S.Song = { title: 'Soleil en récré', BPM, SIX, BARS, STEPS, make, melody: MELODY, chords: CHORDS, chordNames: Object.keys(CH), freeze: [...FREEZE] };
})(window.Soleil || (window.Soleil = {}));
