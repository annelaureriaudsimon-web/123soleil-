/* js/render/effects.js — Particules, rayon qui grille, vignette.
   v2.7 : les particules sont dessinées avec les effets d'artiste de Kenney (render/sprites.js, CC0) :
   poussière et fumée en vraies bouffées, étincelles à 4 branches qui scintillent, traits de vitesse doux,
   confettis qui se retournent (et des confettis brillants), braises quand on est grillé, gerbe et lueur quand on gagne.
   Si une image n'est pas encore prête, ou en qualité basse (render/quality.js : ces images coûtent plus cher à
   dessiner qu'un rond), chaque effet garde son ancien dessin. Jamais d'anneau près du soleil :
   l'anneau vert, c'est le « ding » du vrai retour (render/tempt.js). */
(function (S) {
'use strict';
const { INK, TAU, clamp, css, lerp, mix, pal, Lt, safe, sprite } = S;   // déjà chargés

// ---------- Réglages ----------
const SMOKE = ['#5A5464', '#787082'];          // deux gris pour la fumée (le relief vient de l'image)
const EMBER = ['#FFB347', '#FF7A3D', '#FFD166'];
const WIN_COLS = ['#FFD166', '#FFFFFF', '#8CF5B5', '#4CC9F0'];
const rnd = (a, b) => a + Math.random() * (b - a);
const NO_ART = () => false;                    // qualité basse : pas d'images d'artiste (chaque effet garde son ancien dessin)

/* ---------- 19. Particules ---------- */
function addP(p) {                            // qualité basse (téléphone lent) : moins de particules (js/render/quality.js)
  const Q = S.Q;
  if (p.type === 'text') { S.particles.push(p); return; }   // v2.8 : un texte sert à jouer (« 🛷 Inès s’assoit · encore 2 ») : jamais retiré
  if (S.particles.length < Q.pmax && (Q.particles >= 1 || Math.random() < Q.particles)) S.particles.push(p);
}
function dust(n, spread) {
  for (let i = 0; i < n; i++) {
    const sd = Math.random() < 0.5 ? -1 : 1;
    addP({ type: 'dust', x: Lt.cx + sd * Lt.s * (0.08 + Math.random() * 0.15), y: Lt.yFeet - Lt.s * 0.02,
           vx: sd * Lt.s * (0.3 + Math.random() * spread), vy: Lt.s * (0.4 + Math.random() * 0.8), g: 0, drag: 3,
           size: Lt.s * (0.05 + Math.random() * 0.07), grow: Lt.s * 0.25, life: 0.45, max: 0.45, col: pal.path2,
           rot: Math.random() * TAU });   // rot : choisit une des 4 copies tournées de la bouffée (render/sprites.js)
  }
}
function splash(n) {                          // éclaboussures de boue (des gouttes rondes, avec un reflet)
  for (let i = 0; i < n; i++) {
    const sd = Math.random() < 0.5 ? -1 : 1;
    addP({ type: 'mud', x: Lt.cx + sd * Lt.s * 0.12, y: Lt.yFeet - Lt.s * 0.05, vx: sd * Lt.s * (0.4 + Math.random() * 1.2),
           vy: -Lt.s * (0.8 + Math.random() * 1.4), g: Lt.s * 7, drag: 1, size: Lt.s * (0.03 + Math.random() * 0.04), life: 0.5, max: 0.5, col: '#6B4423' });
  }
}
function iceSpark() {
  addP({ type: 'spark', x: Lt.cx + (Math.random() - 0.5) * Lt.s * 0.4, y: Lt.yFeet - Lt.s * 0.03, vx: (Math.random() - 0.5) * Lt.s * 1.5,
         vy: Lt.s * (0.2 + Math.random() * 0.5), g: 0, drag: 2, size: Lt.s * (0.02 + Math.random() * 0.03), life: 0.4, max: 0.4, col: '#FFFFFF',
         ph: Math.random() * TAU });
}
function speedLine() {                        // traits de vitesse quand on va très vite
  const sd = Math.random() < 0.5 ? -1 : 1;
  const x = Lt.cx + sd * S.W * (0.25 + Math.random() * 0.3), y = Lt.hy + (S.H - Lt.hy) * (0.15 + Math.random() * 0.7);
  const dx = x - Lt.cx, dy = y - Lt.hy, d = Math.hypot(dx, dy) || 1, sp = Lt.s * S.runner.v * 1.2;
  addP({ type: 'streak', x, y, vx: dx / d * sp, vy: dy / d * sp, g: 0, size: 1, life: 0.25, max: 0.25 });
}
function sweat() {
  const sd = Math.random() < 0.5 ? -1 : 1;
  addP({ type: 'sweat', x: Lt.cx + sd * Lt.s * 0.2, y: Lt.yFeet - Lt.s * 1.32, vx: sd * Lt.s * (0.5 + Math.random() * 0.4),
         vy: -Lt.s * (0.6 + Math.random() * 0.5), g: Lt.s * 6, size: Lt.s * 0.05, life: 0.6, max: 0.6 });
}
function smoke(n, big) { smokeAt(Lt.cx, Lt.yFeet - Lt.s * 0.9, Lt.s, n, big); }
function smokeAt(x, y, s, n, big) {
  for (let i = 0; i < n; i++) {
    addP({ type: 'smoke', x: x + (Math.random() - 0.5) * s * 0.6, y: y + (Math.random() - 0.5) * s * 0.6,
           vx: (Math.random() - 0.5) * s * 0.6, vy: -s * (0.5 + Math.random() * (big ? 1.4 : 0.6)), g: 0, drag: 1.2,
           size: s * (0.12 + Math.random() * 0.1), grow: s * 0.35, life: 1.3, max: 1.3,
           rot: Math.random() * TAU, col: SMOKE[i & 1] });
  }
  if (big) embers(Math.round(n * 0.7), x, y, s);   // v2.7 : grillé, des braises montent avec la fumée
}
function sparks(n, x, y, col) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, sp = Lt.s * (1 + Math.random() * 2);
    addP({ type: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: Lt.s * 2, drag: 2.5,
           size: Lt.s * (0.04 + Math.random() * 0.04), life: 0.5, max: 0.5, col, ph: Math.random() * TAU });
  }
}
function embers(n, x, y, s) {                 // v2.7 : des braises qui montent et clignotent (grillé)
  for (let i = 0; i < n; i++) {
    const life = rnd(0.6, 1.1);
    addP({ type: 'ember', x: x + (Math.random() - 0.5) * s * 0.5, y: y + (Math.random() - 0.5) * s * 0.4,
           vx: (Math.random() - 0.5) * s * 1.4, vy: -s * rnd(0.5, 1.6), g: -s * 0.4, drag: 1.6,
           size: s * rnd(0.025, 0.05), life, max: life, col: EMBER[i % EMBER.length], ph: Math.random() * TAU });
  }
}
function flashAt(x, y, size, col) {          // v2.7 : un éclair doux qui s'ouvre et s'efface
  addP({ type: 'flash', x, y, vx: 0, vy: 0, g: 0, size, life: 0.38, max: 0.38, col, rot: rnd(-0.4, 0.4) });
}
function glintAt(x, y, size, col, life) {     // v2.7 : un scintillement sur place (il grandit puis disparaît)
  addP({ type: 'glint', x, y, vx: 0, vy: -Lt.s * 0.12, g: 0, size, life, max: life, col });
}
function winBurst(x, y, s) {                  // v2.7 : gagné ! une lueur dorée, une gerbe d'étincelles, des scintillements
  addP({ type: 'glow', x, y, vx: 0, vy: 0, g: 0, size: s * 2.4, life: 0.7, max: 0.7, col: '#FFD98A' });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + rnd(-0.15, 0.15), sp = s * rnd(1.8, 3.4);
    addP({ type: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - s * 0.8, g: s * 2.6, drag: 2.2,
           size: s * rnd(0.05, 0.085), life: 0.9, max: 0.9, col: WIN_COLS[i % WIN_COLS.length], ph: Math.random() * TAU });
  }
  for (let i = 0; i < 7; i++) glintAt(x + rnd(-1, 1) * s * 0.9, y - rnd(0, 1.5) * s, s * rnd(0.35, 0.6), i & 1 ? '#FFFFFF' : '#FFE7A0', 0.45 + i * 0.1);
}
function confetti(n) {
  const cols = ['#FFD166', '#EF476F', '#06D6A0', '#118AB2', '#FFFFFF'];
  for (let i = 0; i < n; i++) {
    const col = cols[i % cols.length], glit = col === '#FFFFFF';   // v2.7 : les blancs deviennent des confettis brillants
    addP({ type: glit ? 'glit' : 'conf', x: Math.random() * S.W, y: -10 - Math.random() * S.H * 0.3, vx: (Math.random() - 0.5) * 80,
           vy: 80 + Math.random() * 160, g: 120, drag: 0.8, size: 5 + Math.random() * 6, rot: Math.random() * TAU,
           vr: (Math.random() - 0.5) * 12, life: 2.6, max: 2.6, col, col2: glit ? col : mix(col, '#2B2D42', 0.28), ph: Math.random() * TAU });
  }
}
function starPop(n) { popup(`+${n}`, S.W - 104 * S.uiZoom - safe.r - S.pillR, safe.t + 84 * S.uiZoom, '#FFD166', Math.min(Lt.U * 0.05, 24), 0.85); }
function popup(text, x, y, col, size, life = 1.1) {
  addP({ type: 'text', text, x, y, vx: 0, vy: -Lt.s * 0.5, g: 0, size, life, max: life, col });
}
function updateParticles(dt) {
  for (let i = S.particles.length - 1; i >= 0; i--) {
    const p = S.particles[i];
    p.life -= dt;
    if (p.life <= 0) { S.particles.splice(i, 1); continue; }
    p.vy += (p.g || 0) * dt;
    if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.grow) p.size += p.grow * dt;
    if (p.vr) p.rot += p.vr * dt;
  }
}

// Le point où le regard brûle : une lueur qui palpite (v2.7). Aussi pour les rivaux et le duo.
function beamHit(x, y, size, fade, moon) {
  if (fade <= 0.01 || S.Q.level >= 2) return;
  const pulse = 0.85 + 0.15 * Math.sin(S.gtime * 40);
  sprite(S.ctx, 'glow', x, y, size * 0.9 * pulse, moon ? '#9DB8FF' : '#FF9A4D', 0.45 * fade, 0, true);
  sprite(S.ctx, 'burst', x, y, size * 0.62 * pulse, moon ? '#E4ECFF' : '#FFE3A0', 0.6 * fade, S.gtime * 2.5, true);
}
function drawBeam() {                                // le regard qui grille
  if (!(S.state === 'caught' || S.state === 'over' || S.lvCaught) || S.caughtT > 0.9) return;
  const grow = clamp(S.caughtT / 0.3, 0, 1), fade = 1 - clamp((S.caughtT - 0.45) / 0.45, 0, 1);
  const R = Lt.R, cy = Lt.sunY + S.watcher.offY + S.sunSink, tx = Lt.cx, ty = Lt.yFeet - Lt.s * 0.75;
  const moon = S.watcher.type === 'moon';
  S.ctx.lineCap = 'round';
  for (const sd of [-1, 1]) {
    const ex = Lt.cx + sd * R * 0.36, ey = cy - R * 0.14, ix = lerp(ex, tx, grow), iy = lerp(ey, ty, grow);
    S.ctx.strokeStyle = moon ? `rgba(150,180,255,${0.5 * fade})` : `rgba(255,120,60,${0.45 * fade})`; S.ctx.lineWidth = Lt.s * 0.35;
    S.ctx.beginPath(); S.ctx.moveTo(ex, ey); S.ctx.lineTo(ix, iy); S.ctx.stroke();
    S.ctx.strokeStyle = `rgba(255,240,170,${0.9 * fade})`; S.ctx.lineWidth = Lt.s * 0.12;
    S.ctx.beginPath(); S.ctx.moveTo(ex, ey); S.ctx.lineTo(ix, iy); S.ctx.stroke();
  }
  if (grow >= 1) beamHit(tx, ty, Lt.s * 1.3, fade, moon);
}

// v3.6 : deux textes ne se chevauchent jamais (« PIÈGE ! », « PAS PIÉGÉ ! », « HÉ HÉ ! »…). Les bannières de l'image
// (render/hud.js : drawBanner) et les textes déjà dessinés prennent leur place (S.textBoxes) ; un texte qui tomberait
// dessus va juste au-dessus ou juste en dessous (le plus près), puis revient doucement à sa place quand elle se libère.
const textBoxes = [], lastText = [];               // lastText : les places de la dernière image (pour les tests)
function textY(p, sc) {
  if (p.tw === undefined) { S.ctx.font = `900 ${p.size}px ${S.FONT}`; p.tw = S.ctx.measureText(p.text).width + p.size * 0.3; p.offY = 0; }
  const hw = p.tw * sc / 2, hh = p.size * 0.62 * sc;
  const hit = y => textBoxes.some(b => p.x - hw < b.x1 && p.x + hw > b.x0 && y - hh < b.y1 && y + hh > b.y0);
  let y = p.y + p.offY * 0.85;                       // il revient vers sa place…
  if (hit(y)) {                                      // … sauf si elle est prise : la place libre la plus proche
    let best = null;
    for (const b of textBoxes) for (const c of [b.y0 - hh - 3, b.y1 + hh + 3]) {
      if (c - hh < 0 || c + hh > S.H || hit(c)) continue;
      if (best === null || Math.abs(c - y) < Math.abs(best - y)) best = c;
    }
    if (best !== null) y = best;
  }
  p.offY = y - p.y;
  textBoxes.push({ x0: p.x - hw, x1: p.x + hw, y0: y - hh, y1: y + hh, text: p.text });
  return y;
}
function drawParticles(textPass) {
  const g = S.ctx;
  const sprite = S.Q.level < 2 ? S.sprite : NO_ART;   // qualité basse : les anciens ronds, bien moins chers à dessiner
  for (const p of S.particles) {
    if ((p.type === 'text') !== textPass) continue;
    const a = clamp(p.life / p.max, 0, 1);
    switch (p.type) {
      case 'dust':
        if (!sprite(g, 'puff', p.x, p.y, p.size * 2.5, p.col, a * 0.9, p.rot)) { g.fillStyle = css(p.col, a * 0.7); g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill(); }
        break;
      case 'smoke':
        if (!sprite(g, 'smoke', p.x, p.y, p.size * 2.5, p.col, Math.min(1, a * 1.5) * 0.9, p.rot)) { g.fillStyle = `rgba(60,58,64,${(a * 0.5).toFixed(3)})`; g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill(); }
        break;
      case 'streak': {
        const len = Math.hypot(p.vx, p.vy) * 0.075 + 4;
        if (!sprite(g, 'trace', p.x - p.vx * 0.03, p.y - p.vy * 0.03, len, null, a * 0.75, Math.atan2(p.vy, p.vx) - Math.PI / 2)) {
          g.strokeStyle = `rgba(255,255,255,${(a * 0.5).toFixed(3)})`; g.lineWidth = 2; g.lineCap = 'round';
          g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06); g.stroke();
        }
        break;
      }
      case 'sweat':
        g.fillStyle = `rgba(130,205,255,${a.toFixed(3)})`; g.strokeStyle = INK; g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(p.x, p.y, p.size * 0.75, p.size, 0, 0, TAU); g.fill(); g.stroke();
        g.fillStyle = `rgba(255,255,255,${(0.8 * a).toFixed(3)})`; g.beginPath(); g.arc(p.x - p.size * 0.25, p.y - p.size * 0.35, p.size * 0.22, 0, TAU); g.fill();
        break;
      case 'mud':
        g.fillStyle = css(p.col, a); g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill();
        g.fillStyle = `rgba(255,236,210,${(0.45 * a).toFixed(3)})`; g.beginPath(); g.arc(p.x - p.size * 0.3, p.y - p.size * 0.35, p.size * 0.3, 0, TAU); g.fill();
        break;
      case 'spark': {
        const sz = p.size * 6.2 * (0.8 + 0.2 * Math.sin(p.life * 31 + (p.ph || 0)));
        if (sprite(g, 'spark', p.x, p.y, sz, p.col || '#FFF6B0', a, 0)) sprite(g, 'spark', p.x, p.y, sz * 0.45, '#FFFFFF', a, 0);
        else { g.fillStyle = css(p.col || '#FFF6B0', a); g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill(); }
        break;
      }
      case 'ember': {
        const fl = 0.55 + 0.45 * Math.sin(p.life * 46 + p.ph);
        if (sprite(g, 'glow', p.x, p.y, p.size * 4.2, p.col, a * fl, 0, true)) sprite(g, 'glow', p.x, p.y, p.size * 1.6, '#FFF4D0', a * fl, 0, true);
        else { g.fillStyle = css(p.col, a * fl); g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill(); }
        break;
      }
      case 'flash': {
        const k = 1 - a, sz = p.size * (0.55 + 0.65 * Math.sqrt(k));
        sprite(g, 'burst', p.x, p.y, sz, p.col, a, p.rot, true);
        break;
      }
      case 'glow':
        sprite(g, 'glow', p.x, p.y, p.size * (0.8 + 0.4 * (1 - a)), p.col, a * 0.6, 0, true);
        break;
      case 'glint': {
        const k = Math.sin(Math.PI * clamp(1 - a, 0, 1)), sz = p.size * k;
        if (sprite(g, 'twinkle', p.x, p.y, sz, p.col, 1, 0)) sprite(g, 'twinkle', p.x, p.y, sz * 0.45, '#FFFFFF', 1, 0);
        break;
      }
      case 'conf': {                                 // un petit papier qui se retourne en tombant
        const fl = Math.cos(p.rot * 1.6 + (p.ph || 0));
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.max(0.15, Math.abs(fl))); g.globalAlpha = Math.min(1, a * 2);
        g.fillStyle = fl < 0 && p.col2 ? p.col2 : p.col; g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); g.restore(); break;
      }
      case 'glit': {                                 // un confetti brillant (il scintille)
        const tw = 0.5 + 0.5 * Math.abs(Math.sin(p.life * 7 + (p.ph || 0)));
        if (!sprite(g, 'twinkle', p.x, p.y, p.size * 3.4 * tw, '#FFF6D6', Math.min(1, a * 2), 0)) {
          g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = Math.min(1, a * 2);
          g.fillStyle = p.col; g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); g.restore();
        }
        break;
      }
      case 'text': {
        const age = p.max - p.life, sc = 1 + 0.6 * Math.exp(-age * 12), y = textY(p, sc);
        g.save(); g.translate(p.x, y); g.scale(sc, sc);
        S.otextC(p.text, p.size, p.col, Math.min(1, a * 2.5)); g.restore(); break;
      }
    }
  }
  if (textPass) { lastText.length = 0; for (const b of textBoxes) lastText.push(b); textBoxes.length = 0; }
}

function drawVignette() {
  if (S.lookAmt > 0.01) {                              // bords rouges quand il regarde
    const pulse = 0.85 + 0.15 * Math.sin(S.gtime * 9);
    const g = S.ctx.createRadialGradient(S.W / 2, S.H * 0.55, Math.min(S.W, S.H) * 0.3, S.W / 2, S.H * 0.55, Math.hypot(S.W, S.H) * 0.6);
    g.addColorStop(0, 'rgba(255,40,90,0)');
    g.addColorStop(1, `rgba(255,40,90,${(0.34 * S.lookAmt * pulse).toFixed(3)})`);
    S.ctx.fillStyle = g; S.ctx.fillRect(-40, -40, S.W + 80, S.H + 80);
  }
  if (S.flash > 0.01) { S.ctx.fillStyle = `rgba(255,235,190,${(S.flash * 0.7).toFixed(3)})`; S.ctx.fillRect(-40, -40, S.W + 80, S.H + 80); }
}

Object.assign(S, { textBoxes, lastText, addP, dust, splash, iceSpark, speedLine, sweat, smoke, smokeAt, sparks, embers, flashAt, glintAt, winBurst, confetti, starPop,
  popup, updateParticles, beamHit, drawBeam, drawParticles, drawVignette });
})(window.Soleil);
