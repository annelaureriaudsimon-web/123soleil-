/* js/audio/theme.js — v3.3 : « Soleil en récré », LA musique du jeu. Composée pour lui, en 8-bit, et jouée par le code
   comme les musiques des boss : aucun fichier à télécharger. Ici : la partition et le petit synthé qui la joue ;
   js/audio/music.js (Music.theme) décide QUAND elle joue. tools/music/render.py en fait un MP3 pour l'écouter.
   124 battements par minute, en do majeur : 32 mesures (≈ 62 s) qui tournent en boucle sans à-coup.
   Les instruments : la mélodie en carré « 25 % » (le son des vieilles consoles), des arpèges en carré fin, la basse en
   triangle, une batterie au bruit blanc et une clochette toutes les 4 mesures.
   Le plan : A, le thème qui sautille, deux fois, et la mélodie dit « 1, 2, 3… » ; B, sur la pointe des pieds… et la
   musique se FIGE deux fois, comme les joueurs quand le soleil se retourne ; un roulement de caisse claire ; A.
   v3.4 : une VERSION PAR MONDE (STYLES, plus bas) : la même mélodie, les mêmes accords et les mêmes moments, avec
   d'autres instruments, un autre tempo et une autre tonalité. La cour : celle d'origine ; le parc : flûte, guitare,
   percussions en bois et oiseaux ; la plage : steel drum, accords reggae, vagues ; la montagne : boîte à musique, nappes,
   grelots de traîneau. Musique originale, faite pour ce jeu. */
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

// ---------- v3.4 : une version par monde ----------
// key : la tonalité, en demi-tons à partir de do ; gain : pour qu'elles sonnent toutes aussi fort (mesuré, tools/music) ;
// swing : les croches « balancées » (le contretemps arrive un peu plus tard).
const STYLES = {
  cour:  { title: 'Soleil en récré',   world: 1, bpm: 124, key: 0,  gain: 1 },
  parc:  { title: 'Soleil au parc',    world: 2, bpm: 116, key: 2,  gain: 1.09, swing: 0.22 },
  plage: { title: 'Soleil à la plage', world: 3, bpm: 104, key: -5, gain: 0.72 },
  neige: { title: 'Soleil des neiges', world: 4, bpm: 112, key: 5,  gain: 1.26 },
};
const styleOf = world => Object.keys(STYLES).find(k => STYLES[k].world === world) || 'cour';
const sixOf = style => 60 / (STYLES[style] || STYLES.cour).bpm / 4;   // la durée d'un pas dans une version (s)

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

// Un « orchestre » branché sur `out`, dans la version `style` (la cour par défaut) : step(i, t) joue le pas i
// (0 … STEPS - 1) de la partition à l'instant t ; SIX : la durée d'un pas dans cette version.
function make(ctx, out, style) {
  const ST = STYLES[style] || STYLES.cour, six = sixOf(style), tr = Math.pow(2, ST.key / 12), K = kit(ctx);
  const comp = ctx.createDynamicsCompressor();       // un peu de « colle », et jamais de saturation
  comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.15;
  comp.connect(out);
  const input = ctx.createGain(); input.gain.value = ST.gain; input.connect(comp);   // le volume de la version, avant le compresseur
  const bus = (v, pan) => {
    const g = ctx.createGain(); g.gain.value = v;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(input); }
    else g.connect(input);
    return g;
  };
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
    let src = o;
    if (opt.lp) {                                    // un filtre qui se ferme : une corde pincée
      const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 0.8;
      fl.frequency.setValueAtTime(opt.lp, t); if (opt.lpTo) fl.frequency.exponentialRampToValueAtTime(opt.lpTo, t + d);
      o.connect(fl); src = fl;
    }
    src.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(dest, t, d, v, type, f, q, swell) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = K.nb; fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q;
    if (swell) {                                     // une vague : monte doucement, puis redescend
      s.loop = true; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + d * swell);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    } else { g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); }
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, (t * 7.31) % 0.8); s.stop(t + d + 0.02);
  }
  const fold = (f, lo) => { while (f < lo) f *= 2; while (f >= lo * 2) f /= 2; return f; };   // ramène une note entre lo et 2 × lo
  const tones = (ch, lo) => ch.map(n => fold(hz(n + '4') * tr, lo));                    // les notes d'un accord, dans ce registre
  const low = (n, lo) => fold(hz(n + '3') * tr, lo);                                     // une note de basse

  // La cour : la version d'origine (v3.3), note pour note.
  function cour() {
    const lead = bus(0.21, 0.08), arp = bus(0.075, -0.32), bass = bus(0.34, 0), drums = bus(0.3, 0), bell = bus(0.05, 0.3);
    const kick = (t, v = 1) => tone(drums, 'sine', 150, t, 0.13, 0.9 * v, { slide: 42, a: 0.002, s: 0.6, r: 0.08 });
    const snare = (t, v = 1) => { noise(drums, t, 0.13, 0.42 * v, 'bandpass', 1900, 0.7); tone(drums, 'triangle', 190, t, 0.06, 0.35 * v, { slide: 120, a: 0.002, s: 0.5 }); };
    const hat = (t, v = 1) => noise(drums, t, 0.028, 0.16 * v, 'highpass', 7500);
    return {
      lead(f, len, t, cap) { tone(lead, K.sq25, f, t, Math.min(cap, len * six * (len <= 1 ? 0.7 : 0.9)), 1, { vib: true }); },
      bar(b, t, ch, sneak) { if (!sneak && b % 4 === 0) tone(bell, 'sine', hz(ch[0] + 6), t, 0.6, 1, { a: 0.003, s: 0.25, r: 0.4 }); },   // la clochette
      step(b, s, t, ch, sneak) {
        // arpège en doubles croches (monte, redescend), discret ; sur la pointe des pieds : seulement les contretemps
        if (!sneak || s % 4 === 2) tone(arp, K.sq12, hz(ch[ORDER[s % 4]] + (s % 8 < 4 ? 5 : 6)), t, six * 0.8, sneak ? 0.8 : 1, { s: 0.4, r: 0.02 });
        // basse : fondamentale puis octave, en croches (sur la pointe des pieds : des noires piquées)
        if (s % 2 === 0 && (!sneak || s % 4 === 0)) {
          const root = ch[0], o = NAMES[root] >= NAMES.F ? 2 : 3;
          tone(bass, 'triangle', hz(root + (s % 4 === 0 ? o : o + 1)), t, six * (sneak ? 1.1 : 1.7), 1, { s: 0.85, r: 0.03 });
        }
        if (sneak) { if (s === 0) kick(t, 0.7); if (s % 2 === 0) hat(t, 0.6); if (s === 8) snare(t, 0.45); return; }
        if (s === 0 || s === 8 || (s === 10 && b % 2 === 1)) kick(t);
        if (s === 4 || s === 12) snare(t);
        if (s % 2 === 0) hat(t, s % 4 === 0 ? 1 : 0.7); else if (b % 4 === 3) hat(t, 0.4);
        if (b === BUILD && s >= 8) snare(t, 0.35 + (s - 8) * 0.08);   // le roulement qui relance le thème
      }
    };
  }
  // Le parc : une flûte, une guitare en arpèges, des percussions en bois, des oiseaux ; ça se balance un peu (swing).
  function parc() {
    const lead = bus(0.2, 0.05), pluck = bus(0.1, -0.3), bass = bus(0.42, 0), drums = bus(0.31, 0), birds = bus(0.035, 0.4);
    const kick = (t, v = 1) => tone(drums, 'sine', 120, t, 0.12, 0.6 * v, { slide: 45, a: 0.002, s: 0.5, r: 0.07 });
    const block = (t, v = 1) => {                    // un « toc » de bois
      tone(drums, 'sine', 1150, t, 0.05, 0.5 * v, { a: 0.001, s: 0.2, r: 0.04 }); tone(drums, 'sine', 1750, t, 0.035, 0.25 * v, { a: 0.001, s: 0.2, r: 0.03 });
    };
    const shaker = (t, v = 1) => noise(drums, t, 0.045, 0.11 * v, 'highpass', 6000);
    return {
      lead(f, len, t, cap) {                         // une flûte : douce à l'attaque, avec un petit souffle
        tone(lead, 'triangle', f, t, Math.min(cap, len * six * (len <= 1 ? 0.75 : 0.94)), 1, { a: 0.03, s: 0.85, r: 0.05, vib: true });
        noise(lead, t, 0.05, 0.18, 'bandpass', 2400, 1.4);
      },
      bar(b, t, ch, sneak) {                         // des oiseaux, toutes les 4 mesures
        if (sneak || b % 4 !== 2) return;
        [0, 0.09, 0.18].forEach((k, j) => tone(birds, 'sine', 2600 + j * 180, t + k, 0.07, 1, { slide: 3500 + j * 200, a: 0.005, s: 0.5, r: 0.03 }));
        [0.55, 0.64].forEach(k => tone(birds, 'sine', 3300, t + k, 0.08, 0.8, { slide: 2500, a: 0.005, s: 0.5, r: 0.03 }));
      },
      step(b, s, t, ch, sneak) {
        if (s % 2 === 0 && (!sneak || s % 4 === 0))   // la guitare : l'accord égrené en croches
          tone(pluck, 'sawtooth', tones(ch, 220)[ORDER[(s >> 1) % 4]], t, six * 1.8, sneak ? 0.7 : 1, { a: 0.003, s: 0.25, r: 0.08, lp: 3200, lpTo: 700 });
        if (s % 4 === 0 && (!sneak || s % 8 === 0)) { // la basse marche : fondamentale, quinte, octave, quinte
          const r = low(ch[0], 65);
          tone(bass, 'triangle', [r, r * 1.5, r * 2, r * 1.5][s >> 2], t, six * (sneak ? 1.4 : 2.6), 1, { s: 0.7, r: 0.04 });
        }
        if (sneak) { if (s === 4 || s === 12) block(t, 0.5); if (s % 2 === 0) shaker(t, 0.6); return; }
        if (s === 0 || s === 8) kick(t);
        if (s === 4 || s === 12) block(t);
        if (s % 2 === 0) shaker(t, s % 4 === 2 ? 1 : 0.6);
        if (b === BUILD && s >= 8) block(t, 0.4 + (s - 8) * 0.08);   // le roulement, en bois
      }
    };
  }
  // La plage : un steel drum, des accords reggae à contretemps, une basse ronde, la batterie « one drop », des vagues.
  function plage() {
    const lead = bus(0.2, 0.05), skank = bus(0.07, -0.25), bass = bus(0.54, 0), drums = bus(0.38, 0), sea = bus(0.06, 0);
    const pan = (f, t, d, v) => {                    // le steel drum : la note, son octave et une petite étincelle
      tone(lead, 'sine', f, t, d, v, { a: 0.004, s: 0.32, r: 0.12 }); tone(lead, 'sine', f * 2, t, d * 0.6, 0.38 * v, { a: 0.003, s: 0.2, r: 0.08 });
      tone(lead, 'sine', f * 3, t, 0.12, 0.1 * v, { a: 0.002, s: 0.1, r: 0.05 });
    };
    const kick = (t, v = 1) => tone(drums, 'sine', 110, t, 0.14, 0.85 * v, { slide: 45, a: 0.002, s: 0.6, r: 0.08 });
    const rim = (t, v = 1) => { noise(drums, t, 0.03, 0.45 * v, 'bandpass', 2600, 3); tone(drums, 'triangle', 900, t, 0.025, 0.25 * v, { a: 0.001, s: 0.3, r: 0.015 }); };
    const hat = (t, v = 1, open = false) => noise(drums, t, open ? 0.12 : 0.03, 0.14 * v, 'highpass', 7000);
    const shake = (t, v = 1) => noise(drums, t, 0.03, 0.05 * v, 'highpass', 8000);
    const tom = (t, f, v = 1) => tone(drums, 'sine', f, t, 0.16, 0.6 * v, { slide: f * 0.7, a: 0.002, s: 0.5, r: 0.08 });
    return {
      lead(f, len, t, cap) {
        const d = Math.min(cap, len * six * (len <= 1 ? 0.8 : 0.95));
        pan(f, t, d, 1);
        if (len >= 4 && d > 2.5 * six) pan(f, t + 2 * six, d - 2 * six, 0.55);   // les notes longues « roulent », comme au steel drum
      },
      bar(b, t, ch, sneak) { if (!sneak && b % 8 === 0) noise(sea, t, 2.6, 1, 'lowpass', 900, 0.7, 0.4); },     // une vague, toutes les 8 mesures
      step(b, s, t, ch, sneak) {
        if (s % 4 === 2 && (!sneak || s === 6 || s === 14))   // les accords reggae, à contretemps
          tones(ch, 262).forEach(f => tone(skank, K.sq25, f, t, 0.09, sneak ? 0.6 : 1, { a: 0.003, s: 0.3, r: 0.04 }));
        const r = low(ch[0], 70), B = sneak ? { 0: [r, 2], 8: [r, 2] }
          : { 0: [r, 3.5], 6: [low(ch[2], 70), 1.5], 8: [r, 2.5], 12: [low(ch[1], 70), 1.5], 14: [low(ch[2], 70), 1.5] };
        if (B[s]) tone(bass, 'triangle', B[s][0], t, B[s][1] * six, 1, { s: 0.9, r: 0.04 });
        if (sneak) { if (s === 8) rim(t, 0.5); if (s % 2 === 1) shake(t, 0.6); return; }
        if (s === 8) { kick(t); rim(t); }          // « one drop » : la batterie tombe sur le 3e temps
        if (s % 2 === 0) hat(t, s % 4 === 2 ? 1 : 0.6, s === 14);
        else shake(t);
        if (b === BUILD && s >= 8 && s % 2 === 0) tom(t, 230 - (s - 8) * 12, 0.6 + (s - 8) * 0.05);   // le roulement, aux toms
      }
    };
  }
  // La montagne : une boîte à musique, des nappes douces, des grelots de traîneau, un carillon toutes les 4 mesures.
  function neige() {
    const lead = bus(0.2, 0.05), pad = bus(0.02, -0.2), bass = bus(0.5, 0), bells = bus(0.38, 0.1), glock = bus(0.025, 0.35);
    const box = (f, t, d, v) => {                    // la boîte à musique : une note qui sonne et s'éteint, avec son octave
      tone(lead, 'sine', f, t, d, v, { a: 0.002, s: 0.25, r: 0.3 }); tone(lead, 'sine', f * 2, t, d * 0.7, 0.22 * v, { a: 0.002, s: 0.12, r: 0.2 });
    };
    const kick = (t, v = 1) => tone(bells, 'sine', 100, t, 0.14, 0.32 * v, { slide: 40, a: 0.002, s: 0.5, r: 0.08 });   // douce
    const jingle = (t, v = 1) => {                   // les grelots du traîneau
      noise(bells, t, 0.06, 0.14 * v, 'highpass', 7000); noise(bells, t + 0.013, 0.05, 0.1 * v, 'highpass', 8500);
      tone(bells, 'sine', 5200, t, 0.04, 0.04 * v, { a: 0.001, s: 0.3, r: 0.02 });
    };
    const brush = (t, v = 1) => noise(bells, t, 0.12, 0.18 * v, 'bandpass', 2500, 0.8);
    return {
      lead(f, len, t, cap) { box(f, t, Math.min(cap, Math.max(0.3, len * six * 1.4)), 1); },
      bar(b, t, ch, sneak) {                         // le carillon : l'accord qui scintille, tout en haut
        if (sneak || b % 4 !== 0) return;
        const T = tones(ch, 1047).sort((x, y) => x - y);
        [...T, T[0] * 2].forEach((f, j) => tone(glock, 'sine', f, t + j * 0.06, 0.5, 1, { a: 0.002, s: 0.2, r: 0.3 }));
      },
      step(b, s, t, ch, sneak) {
        if (s === 0 || (s === 8 && !sneak))          // les nappes : l'accord tenu, qui arrive doucement
          tones(ch, 220).forEach(f => tone(pad, 'triangle', f, t, 7.8 * six, sneak ? 0.6 : 1, { a: 0.18, s: 0.9, r: 0.3 }));
        if (s % 8 === 0 && (!sneak || s === 0)) tone(bass, 'triangle', low(s === 0 ? ch[0] : ch[2], 65), t, 3 * six, 1, { s: 0.8, r: 0.06 });
        if (sneak) { if (s % 4 === 0) jingle(t, 0.5); if (s === 8) brush(t, 0.5); return; }
        if (s === 0 || s === 8) kick(t);
        if (s === 4 || s === 12) brush(t);
        if (s % 2 === 0) jingle(t, s % 4 === 0 ? 1 : 0.6);
        if (b === BUILD && s >= 8) jingle(t, 0.4 + (s - 8) * 0.1);   // le roulement, aux grelots
      }
    };
  }

  const P = style === 'parc' ? parc() : style === 'plage' ? plage() : style === 'neige' ? neige() : cour();
  function step(i, t) {
    i = ((i % STEPS) + STEPS) % STEPS;
    const b = i >> 4, s = i & 15, m = MEL[i], sneak = SNEAK.has(b), frozen = FREEZE.has(b);
    if (ST.swing && (s & 3) === 2) t += ST.swing * six;   // le contretemps balancé
    if (m) P.lead(m[0] * tr, m[1], t, frozen && s < 12 ? (12 - s) * six : Infinity);   // une mesure figée : tout s'arrête net
    const c = CHORDS[b], ch = CH[Array.isArray(c) ? c[s < 8 ? 0 : 1] : c];
    if (s === 0) P.bar(b, t, ch, sneak);
    if (frozen && s >= 12) return;                   // figée : plus rien sur le dernier temps
    P.step(b, s, t, ch, sneak);
  }
  return { step, SIX: six, STEPS, style: STYLES[style] ? style : 'cour', title: ST.title };
}

S.Song = { title: 'Soleil en récré', BPM, SIX, BARS, STEPS, make, melody: MELODY, chords: CHORDS, chordNames: Object.keys(CH),
  freeze: [...FREEZE], styles: STYLES, styleOf, sixOf };
})(window.Soleil || (window.Soleil = {}));
