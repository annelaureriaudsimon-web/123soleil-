/* js/render/characters.js — Le coureur et ses tenues (vu de dos), le fantôme.
   v2.7 : ombrage doux et reflets (cheveux, chaussures), petit balancement en courant, lumière du soleil bas
   (liseré doré sur le haut du corps, ombre longue vers nous ; la nuit, liseré froid de la Lune), et les étincelles
   qui tournent au-dessus de la tête quand on est grillé. Qualité haute : tout. Moyenne : reflets et liseré, sans
   les dégradés ni l'ombre longue. Basse : le dessin d'avant (render/quality.js). Rien ici ne change ce qui sert à jouer. */
(function (S) {
'use strict';
const { FONT, INK, SKIN, TAU, VMAX0, CAM_BACK, outfitById, OUTFITS, clamp, lerp, mix, hash, Lt, ghostZ, rrp, yAt, pal } = S;   // déjà chargés

// ---------- v2.7 : la lumière (calculée une fois par image, render/scene.js) ----------
// Le soleil est droit devant : le soir (et un peu le matin), il est bas, les ombres s'allongent vers nous
// et le haut des personnages s'allume d'un liseré doré. La nuit, la Lune fait pareil, en froid et plus discret.
const light = { k: 0, rim: 'rgba(255,205,130,', len: 0, sx: 0, sy: 0 };
function updateLight() {
  const warm = clamp(pal.dusk || 0, 0, 1), cool = clamp(((pal.night || 0) - 0.5) / 0.5, 0, 1) * 0.6;
  light.k = S.Q.level < 2 ? Math.max(warm, cool) : 0;
  light.rim = warm >= cool ? 'rgba(255,205,130,' : 'rgba(205,222,255,';
  light.len = warm * 1.25 + cool * 0.8;
  light.sx = Lt.cx; light.sy = Lt.sunY + (S.watcher ? S.watcher.offY : 0) + (S.sunSink || 0);
}

// Les dégradés d'ombrage sont en mètres (le dessin du coureur est mis à l'échelle) : on les crée une fois par contexte.
const SHADES = new WeakMap();
function shadesOf(g) {
  let sh = SHADES.get(g);
  if (sh) return sh;
  const side = g.createLinearGradient(-0.27, 0, 0.27, 0);          // le corps est rond : bords plus sombres, reflet à gauche
  side.addColorStop(0, 'rgba(30,16,60,0.28)'); side.addColorStop(0.2, 'rgba(30,16,60,0.06)');
  side.addColorStop(0.34, 'rgba(255,255,255,0.13)'); side.addColorStop(0.5, 'rgba(255,255,255,0)');
  side.addColorStop(0.78, 'rgba(30,16,60,0.06)'); side.addColorStop(1, 'rgba(30,16,60,0.3)');
  const sideDark = g.createLinearGradient(-0.27, 0, 0.27, 0);      // pareil sans reflet (le short)
  sideDark.addColorStop(0, 'rgba(30,16,60,0.26)'); sideDark.addColorStop(0.3, 'rgba(30,16,60,0)');
  sideDark.addColorStop(0.7, 'rgba(30,16,60,0)'); sideDark.addColorStop(1, 'rgba(30,16,60,0.28)');
  const limb = g.createLinearGradient(-0.075, 0, 0.075, 0);         // bras et jambes : ronds aussi
  limb.addColorStop(0, 'rgba(30,16,60,0.26)'); limb.addColorStop(0.32, 'rgba(30,16,60,0)'); limb.addColorStop(0.5, 'rgba(255,255,255,0.1)');
  limb.addColorStop(0.68, 'rgba(30,16,60,0)'); limb.addColorStop(1, 'rgba(30,16,60,0.3)');
  const low = g.createLinearGradient(0, -0.74, 0, -0.44);           // le bas du maillot, dans l'ombre
  low.addColorStop(0, 'rgba(30,16,60,0)'); low.addColorStop(1, 'rgba(30,16,60,0.2)');
  const head = g.createRadialGradient(-0.075, -0.085, 0.01, 0, 0, 0.225);   // la tête : reflet en haut à gauche, bord sombre
  head.addColorStop(0, 'rgba(255,255,255,0.28)'); head.addColorStop(0.42, 'rgba(255,255,255,0)');
  head.addColorStop(0.74, 'rgba(30,16,60,0)'); head.addColorStop(1, 'rgba(30,16,60,0.24)');
  const contact = g.createRadialGradient(0, 0, 0.02, 0, 0, 0.46);   // l'ombre au sol, douce
  contact.addColorStop(0, 'rgba(20,10,40,0.3)'); contact.addColorStop(0.6, 'rgba(20,10,40,0.16)'); contact.addColorStop(1, 'rgba(20,10,40,0)');
  sh = { side, sideDark, limb, low, head, contact };
  SHADES.set(g, sh);
  return sh;
}

// L'ombre longue du soir, vers nous (à l'opposé du soleil) : une lueur sombre étirée, aux bords doux.
// On est déjà placé aux pieds, à l'échelle (1 = 1 m).
function longShadow(g, x, y, k) {
  const dx = x - light.sx, dy = Math.max(6, y - light.sy), d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
  const len = light.len * (1 + 0.15 * Math.abs(ux)), w = 0.6;
  g.save(); g.rotate(Math.atan2(-ux, uy));
  S.sprite(g, 'glow', 0, len * 0.4, w, '#3A2A4E', 0.36 * k, 0, false, (len * 0.95 + 0.22) / w);
  g.restore();
}

// Grillé : trois petites étincelles qui tournent autour de la tête (en deux fois : celles de derrière avant le dessin du
// personnage, celles de devant après). (cx, cy) = centre de la ronde, s = pixels par mètre, k = 0…1.
function drawDizzy(g, cx, cy, s, k, back) {
  if (k <= 0.02 || s < 7) return;
  for (let i = 0; i < 3; i++) {
    const a = S.gtime * 4.2 + i * TAU / 3, sn = Math.sin(a);
    if ((sn < 0) !== back) continue;
    const px = cx + Math.cos(a) * s * 0.3, py = cy + sn * s * 0.08, sz = s * (0.3 + 0.07 * sn) * k;
    if (S.sprite(g, 'spark', px, py, sz, '#FFD166', 0.95 * k, 0)) S.sprite(g, 'spark', px, py, sz * 0.5, '#FFFFFF', k, 0);
    else { g.fillStyle = `rgba(255,209,102,${(0.95 * k).toFixed(3)})`; g.beginPath(); g.arc(px, py, sz * 0.12, 0, TAU); g.fill(); }
  }
}

/* ---------- 22. Dessin : le coureur et ses tenues (vu de dos) ---------- */
// g = contexte, (x, y) = pieds, s = pixels par mètre, P = pose, O = tenue, ghostMode = fantôme transparent
// P.lit : ce personnage reçoit la lumière du soir (le jeu : toi, les rivaux, le duo ; pas les menus)
function drawRunnerFig(g, x, y, s, P, O, ghostMode, bibText) {
  const sp = P.sp, ph = P.ph, st = P.st, tz = P.tz || 0, t = P.t || 0;
  const bob = Math.abs(Math.sin(ph)) * 0.06 * sp;
  const C = c => (ghostMode ? '#FFFFFF' : tz > 0 ? mix(c, '#2A2524', Math.min(1, tz)) : c);
  const lw = 0.04;
  const gloss = !ghostMode && s >= 9 && S.Q.level < 2;          // v2.7 : reflets et liseré (qualité haute et moyenne)
  const fancy = gloss && S.Q.level === 0;                        // v2.7 : ombrage en dégradés et ombre longue (qualité haute)
  const sh = fancy ? shadesOf(g) : null, lk = P.lit && gloss ? light.k : 0;
  g.save();
  g.translate(x, y); g.scale(s, s * (1 + (P.breathe || 0)));
  if (ghostMode) g.globalAlpha *= 0.45;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const ink = ghostMode ? 'rgba(43,45,66,0.55)' : INK;
  g.strokeStyle = ink; g.lineWidth = lw;
  if (fancy && lk > 0.02 && light.len > 0.05) longShadow(g, x, y, lk);
  if (sh) { g.fillStyle = sh.contact; g.beginPath(); g.ellipse(0, 0, 0.46, 0.12, 0, 0, TAU); g.fill(); }
  else if (!ghostMode) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(0, 0, 0.42, 0.1, 0, 0, TAU); g.fill(); }
  if (S.Chars3D && S.Chars3D.ok) {                   // v2.8 : le personnage en vraie 3D (render/chars3d.js), sur son ombre
    g.restore();
    if (S.Chars3D.draw(g, x, y, s, P, O, ghostMode, bibText)) return;
    g.save(); g.translate(x, y); g.scale(s, s * (1 + (P.breathe || 0)));   // raté : le dessin d'avant
    if (ghostMode) g.globalAlpha *= 0.45;
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = ink; g.lineWidth = lw;
  }
  if (sp > 0.05 && st < 0.5) g.rotate(Math.sin(ph) * 0.03 * sp * (1 - st * 2));   // v2.7 : il se balance d'un pied sur l'autre
  const hipY = -0.5 - bob, top = -1.02 - bob, hy = top - 0.17;
  for (const sd of [-1, 1]) {                        // jambes
    const lift = Math.max(0, Math.sin(ph + (sd > 0 ? 0 : Math.PI))) * 0.2 * sp;
    const lx = sd * (0.11 + st * 0.05 + (P.slide || 0) * 0.06), fy = -0.03 - lift;
    g.fillStyle = C(O.legs); rrp(g, lx - 0.075, hipY, 0.15, fy - hipY, 0.07); g.fill();
    if (O.hem || O.socks || O.top === 'track') {       // v2.9 : chevilles nues, chaussettes, bandes du survêt'
      g.save(); rrp(g, lx - 0.075, hipY, 0.15, fy - hipY, 0.07); g.clip();
      if (O.top === 'track') { g.fillStyle = C(O.trim || '#FFFFFF'); g.fillRect(lx + sd * 0.045 - 0.012, hipY, 0.024, fy - hipY); }
      if (O.hem) { g.fillStyle = C(SKIN); g.fillRect(lx - 0.08, fy - 0.16, 0.16, 0.17); }
      if (O.socks) { g.fillStyle = C('#FFFFFF'); const h = O.socks === 'high' ? 0.26 : 0.09; g.fillRect(lx - 0.08, fy - h, 0.16, h + 0.01); }
      g.restore();
    }
    if (sh) { g.save(); g.translate(lx, 0); g.fillStyle = sh.limb; rrp(g, -0.075, hipY, 0.15, fy - hipY, 0.07); g.fill(); g.restore(); rrp(g, lx - 0.075, hipY, 0.15, fy - hipY, 0.07); }
    g.stroke();
    g.fillStyle = C(O.shoes); g.beginPath(); g.ellipse(lx, fy, 0.11, 0.065, 0, 0, TAU); g.fill(); g.stroke();
    if (gloss) { g.fillStyle = `rgba(255,255,255,${(0.38 * (1 - 0.7 * Math.min(1, tz))).toFixed(3)})`; g.beginPath(); g.ellipse(lx - 0.028, fy - 0.026, 0.042, 0.016, 0, 0, TAU); g.fill(); }
  }
  for (const sd of [-1, 1]) {                        // bras (en l'air quand il se fige)
    const swing = Math.sin(ph + (sd > 0 ? Math.PI : 0));
    const ang = lerp(0.2 + Math.max(0, swing) * 0.55 * sp, 2.35, st) + (P.slide || 0) * 1.1 * (1 - st);
    g.save(); g.translate(sd * 0.22, top + 0.12); g.rotate(-sd * ang);
    g.fillStyle = C(O.sleeveC || O.jacket || O.body); rrp(g, -0.065, -0.02, 0.13, 0.44, 0.065); g.fill();
    if (O.top === 'track') { g.fillStyle = C(O.trim || '#FFFFFF'); g.fillRect(sd * 0.03 - 0.011, 0, 0.022, 0.4); }
    if (sh) { g.fillStyle = sh.limb; rrp(g, -0.065, -0.02, 0.13, 0.44, 0.065); g.fill(); }
    rrp(g, -0.065, -0.02, 0.13, 0.44, 0.065); g.stroke();
    if (O.wrist) { g.fillStyle = C(O.wrist); g.fillRect(-0.066, 0.3, 0.132, 0.07); }
    if (O.watch && sd < 0) { g.fillStyle = C('#FFD166'); g.fillRect(-0.066, 0.33, 0.132, 0.05); }
    g.fillStyle = C(O.hood ? O.body : SKIN); g.beginPath(); g.arc(0, 0.45, 0.075, 0, TAU); g.fill(); g.stroke();
    g.restore();
  }
  const bodyPath = () => rrp(g, -0.26, top, 0.52, -0.46 - bob - top, 0.17);
  g.fillStyle = C(O.jacket || O.body); bodyPath(); g.fill();
  const motif = O.stripe || O.dots || O.stripes || O.argyle || O.top === 'puffer';
  if (!motif && sh) {                                // v3.1 : sans motif, l'ombrage remplit directement la forme du haut
    g.save(); g.translate(0, -bob); rrp(g, -0.26, -1.02, 0.52, 0.56, 0.17);   // (= bodyPath, décalé comme les dégradés) :
    g.fillStyle = sh.side; g.fill(); g.fillStyle = sh.low; g.fill();          // la même image, sans « clip » (plus rapide)
    g.restore();
  } else if (motif || sh) {                          // motifs du haut (v2.7 : puis l'ombrage, par-dessus)
    g.save(); bodyPath(); g.clip();
    if (O.stripe) { g.fillStyle = C(O.stripe); g.fillRect(-0.3, top + 0.09, 0.6, 0.05); g.fillRect(-0.3, top + 0.17, 0.6, 0.025); }
    if (O.stripes) { g.fillStyle = C(O.stripes); for (let i = -3; i <= 3; i++) g.fillRect(i * 0.09 - 0.017, top - 0.1, 0.034, 0.8); }
    if (O.dots) { g.fillStyle = C(O.dots); for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-0.2 + (i % 3) * 0.2 + (i % 2) * 0.05, top + 0.08 + Math.floor(i / 3) * 0.17, 0.035, 0, TAU); g.fill(); } }
    if (O.argyle) {                                  // v2.9 : le pull à losanges (premier de la classe)
      g.fillStyle = C(O.argyle);
      for (let r = 0; r < 4; r++) for (let c = -2; c <= 2; c++) {
        if ((r + c) & 1) continue;
        const cx = c * 0.1, cy = top + 0.05 + r * 0.13;
        g.beginPath(); g.moveTo(cx, cy - 0.065); g.lineTo(cx + 0.05, cy); g.lineTo(cx, cy + 0.065); g.lineTo(cx - 0.05, cy); g.closePath(); g.fill();
      }
    }
    if (O.top === 'puffer') {                        // v2.9 : la doudoune matelassée
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.022;
      for (let i = 1; i <= 3; i++) { const yy = top + i * 0.13; g.beginPath(); g.moveTo(-0.3, yy); g.lineTo(0.3, yy); g.stroke(); }
      g.strokeStyle = ink; g.lineWidth = lw;
    }
    if (sh) { g.translate(0, -bob); g.fillStyle = sh.side; g.fillRect(-0.3, -1.1, 0.6, 0.7); g.fillStyle = sh.low; g.fillRect(-0.3, -1.1, 0.6, 0.7); }
    g.restore();
  }
  bodyPath(); g.stroke();
  if (lk > 0.02) {                                   // v2.7 : le liseré du soleil bas sur les épaules
    g.strokeStyle = light.rim + (0.85 * lk).toFixed(3) + ')'; g.lineWidth = 0.032;
    g.beginPath(); g.moveTo(-0.235, top + 0.11); g.quadraticCurveTo(-0.232, top + 0.022, -0.09, top + 0.02);
    g.lineTo(0.09, top + 0.02); g.quadraticCurveTo(0.232, top + 0.022, 0.235, top + 0.11); g.stroke();
    g.strokeStyle = ink; g.lineWidth = lw;
  }
  g.fillStyle = C(O.shorts); rrp(g, -0.25, -0.6 - bob, 0.5, 0.16, 0.06); g.fill();
  if (sh) { g.fillStyle = sh.sideDark; rrp(g, -0.25, -0.6 - bob, 0.5, 0.16, 0.06); g.fill(); }   // v3.1 : sans « clip », même image
  rrp(g, -0.25, -0.6 - bob, 0.5, 0.16, 0.06); g.stroke();
  if (O.stripes) { g.fillStyle = C(O.stripes); g.fillRect(-0.12, -0.6 - bob, 0.03, 0.16); g.fillRect(0.09, -0.6 - bob, 0.03, 0.16); }
  if ((O.belt && !O.jacket) || O.bag === 'fanny') { // v2.9 : la ceinture (cachée par une veste), la sangle de la banane
    g.fillStyle = C(O.belt ? O.shoes : mix(O.bagC || '#6D597A', '#000000', 0.18)); g.fillRect(-0.25, -0.62 - bob, 0.5, 0.045);
  }
  if (O.bag === 'backpack') {                        // v2.9 : le sac à dos (on le voit bien de dos)
    g.strokeStyle = C(mix(O.bagC || '#D1495B', '#000000', 0.18)); g.lineWidth = 0.035;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 0.1, top + 0.12); g.lineTo(sd * 0.15, top + 0.01); g.stroke(); }
    g.strokeStyle = ink; g.lineWidth = lw;
    g.fillStyle = C(O.bagC || '#D1495B'); rrp(g, -0.17, top + 0.1, 0.34, 0.36, 0.09); g.fill(); g.stroke();
    g.fillStyle = C(mix(O.bagC || '#D1495B', '#000000', 0.18)); rrp(g, -0.11, top + 0.28, 0.22, 0.14, 0.05); g.fill(); g.stroke();
  }
  if (O.top === 'hoodie') {                          // v2.9 : la capuche baissée dans le dos
    g.fillStyle = C(O.body); g.beginPath(); g.ellipse(0, top + 0.07, 0.17, 0.1, 0, 0, TAU); g.fill(); g.stroke();
  }
  if (O.bib) {                                       // dossard = numéro du défi du jour
    g.fillStyle = C('#FFFFFF'); g.lineWidth = lw * 0.7; rrp(g, -0.15, top + 0.14, 0.3, 0.22, 0.04); g.fill(); g.stroke(); g.lineWidth = lw;
    if (bibText && s > 14) {
      g.save(); g.scale(1 / s, 1 / s);
      g.fillStyle = C(INK); g.font = `900 ${0.16 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(bibText, 0, (top + 0.255) * s); g.restore();
    }
  }
  if (O.spikes) {                                    // épines du dino le long du dos
    g.fillStyle = C(O.spikes);
    for (let i = 0; i < 4; i++) { const yy = top + 0.06 + i * 0.12; g.beginPath(); g.moveTo(-0.065, yy + 0.1); g.lineTo(0, yy - 0.02); g.lineTo(0.065, yy + 0.1); g.closePath(); g.fill(); g.stroke(); }
  }
  if (O.cape) {                                      // cape qui flotte
    const fl = Math.sin(t * 9 + ph) * 0.05 * (0.3 + sp), spread = 0.05 + sp * 0.1;
    g.fillStyle = C(O.capeIn);
    g.beginPath(); g.moveTo(-0.22, top + 0.04); g.lineTo(0.22, top + 0.04); g.lineTo(0.33 + spread, -0.2 + fl); g.lineTo(-0.33 - spread, -0.2 - fl); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = C(O.cape);
    g.beginPath(); g.moveTo(-0.21, top + 0.03); g.lineTo(0.21, top + 0.03);
    g.quadraticCurveTo(0.27 + spread, -0.45, 0.28 + spread, -0.24 + fl);
    g.quadraticCurveTo(0.14, -0.16 - fl, 0, -0.24 + fl * 0.5);
    g.quadraticCurveTo(-0.14, -0.16 + fl, -0.28 - spread, -0.24 - fl);
    g.quadraticCurveTo(-0.27 - spread, -0.45, -0.21, top + 0.03);
    g.closePath(); g.fill(); g.stroke();
    if (O.ermine) {                                  // hermine du roi
      g.fillStyle = C('#FFFFFF'); rrp(g, -0.24, top + 0.0, 0.48, 0.09, 0.04); g.fill(); g.stroke();
      g.fillStyle = C(INK); for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(i * 0.09, top + 0.045, 0.012, 0, TAU); g.fill(); }
    }
  }
  if (O.tail) {                                      // queue du dino
    const sw = Math.sin(t * 6 + ph * 0.5) * 0.12 * (0.4 + sp);
    g.fillStyle = C(O.body);
    g.beginPath(); g.moveTo(-0.13, -0.55 - bob); g.quadraticCurveTo(-0.06 + sw, -0.26, sw * 1.6 - 0.035, -0.02);
    g.lineTo(sw * 1.6 + 0.05, -0.02); g.quadraticCurveTo(0.08 + sw, -0.26, 0.13, -0.55 - bob); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = C(O.spikes);
    for (let i = 0; i < 2; i++) { const u = 0.35 + i * 0.3, xx = lerp(0, sw * 1.6, u), yy = lerp(-0.55, -0.02, u); g.beginPath(); g.moveTo(xx - 0.04, yy); g.lineTo(xx, yy - 0.07); g.lineTo(xx + 0.04, yy); g.closePath(); g.fill(); g.stroke(); }
  }
  if (O.collar) {                                    // col de vampire
    g.fillStyle = C(O.capeIn);
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 0.1, top + 0.06); g.lineTo(sd * 0.36, top - 0.2); g.lineTo(sd * 0.25, top + 0.08); g.closePath(); g.fill(); g.stroke(); }
  }
  if (!O.hood) { g.fillStyle = C(SKIN); for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 0.205, hy + 0.03, 0.05, 0.07, 0, 0, TAU); g.fill(); g.stroke(); } }
  g.fillStyle = C(O.hair);                           // cheveux (en pétard quand il est grillé)
  g.beginPath();
  if (tz > 0.35 && !O.hood) {
    for (let i = 0; i <= 18; i++) {
      const a = i / 18 * TAU, rad = (i & 1 ? 0.2 : 0.31) + (hash(i) - 0.5) * 0.05;
      if (i === 0) g.moveTo(Math.cos(a) * rad, hy + Math.sin(a) * rad); else g.lineTo(Math.cos(a) * rad, hy + Math.sin(a) * rad);
    }
    g.closePath();
  } else g.arc(0, hy, 0.215, 0, TAU);
  g.fill();
  const spiky = tz > 0.35 && !O.hood;
  if (sh && !spiky) { g.save(); g.translate(0, hy); g.fillStyle = sh.head; g.beginPath(); g.arc(0, 0, 0.215, 0, TAU); g.fill(); g.restore(); g.beginPath(); g.arc(0, hy, 0.215, 0, TAU); }
  g.stroke();
  if (gloss && !spiky) {                             // v2.7 : le reflet des cheveux, et le liseré du soleil bas
    g.strokeStyle = 'rgba(255,255,255,0.42)'; g.lineWidth = 0.03;
    g.beginPath(); g.arc(0, hy, 0.145, Math.PI * 1.1, Math.PI * 1.38); g.stroke();
    if (lk > 0.02) { g.strokeStyle = light.rim + (0.85 * lk).toFixed(3) + ')'; g.lineWidth = 0.034; g.beginPath(); g.arc(0, hy, 0.19, Math.PI * 1.13, Math.PI * 1.87); g.stroke(); }
    g.strokeStyle = ink; g.lineWidth = lw;
  }
  if (O.hood) {                                      // capuche de dino
    g.fillStyle = C(O.spikes);
    for (let i = 0; i < 3; i++) { const yy = hy - 0.24 + i * 0.13; g.beginPath(); g.moveTo(-0.055, yy + 0.08); g.lineTo(0, yy - 0.03); g.lineTo(0.055, yy + 0.08); g.closePath(); g.fill(); g.stroke(); }
  } else if (!O.hat && !O.crown && tz <= 0.35) {      // l'épi (v2.7 : il rebondit quand il court)
    const fl = Math.sin(ph * 2 + 0.6) * 0.035 * sp;
    g.beginPath(); g.moveTo(-0.05, hy - 0.2); g.quadraticCurveTo(0.02 + fl, hy - 0.32 - Math.abs(fl), 0.1 + fl * 0.6, hy - 0.24); g.stroke();
  }
  if (O.hat === 'cap') {                             // casquette (vue de dos ; v2.9 : à l'envers, ou de côté)
    const visor = mix(O.hatC || '#FFD166', '#000000', 0.18);
    if (O.capTurn === 'side') { g.fillStyle = C(visor); g.beginPath(); g.ellipse(0.2, hy - 0.03, 0.13, 0.05, -0.25, 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = C(O.hatC);
    g.beginPath(); g.arc(0, hy - 0.01, 0.228, Math.PI * 1.03, Math.PI * 1.97); g.closePath(); g.fill(); g.stroke();
    if (O.capTurn === 'back') { g.fillStyle = C(visor); g.beginPath(); g.ellipse(0, hy + 0.01, 0.2, 0.06, 0, 0, TAU); g.fill(); g.stroke(); }
    else if (O.capTurn !== 'side') {
      g.fillStyle = C(O.hair); g.beginPath(); g.arc(0, hy - 0.035, 0.06, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = C('#E8B84A'); g.beginPath(); g.ellipse(0, hy + 0.01, 0.2, 0.06, 0, 0, TAU); g.fill(); g.stroke();
    }
  } else if (O.hat === 'beanie') {                   // v2.9 : le bonnet (doudoune)
    g.fillStyle = C(O.hatC);
    g.beginPath(); g.arc(0, hy - 0.02, 0.232, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); g.stroke();
    rrp(g, -0.235, hy - 0.06, 0.47, 0.075, 0.035); g.fill(); g.stroke();
  } else if (O.hat === 'band') {                     // bandeau de tennis
    g.save(); g.beginPath(); g.arc(0, hy, 0.215, 0, TAU); g.clip();
    g.fillStyle = C(O.hatC); g.fillRect(-0.25, hy - 0.08, 0.5, 0.075); g.restore();
    const fl = Math.sin(t * 10 + ph) * 0.03;
    g.fillStyle = C(O.hatC);
    g.beginPath(); g.moveTo(0.17, hy - 0.06); g.lineTo(0.34, hy - 0.02 + fl); g.lineTo(0.3, hy + 0.04 + fl); g.closePath(); g.fill(); g.stroke();
  } else if (O.hat === 'straw') {                    // chapeau de paille
    g.fillStyle = C(O.hatC);
    g.beginPath(); g.ellipse(0, hy - 0.05, 0.42, 0.1, 0, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, hy - 0.1, 0.2, 0.17, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = C(O.ribbon); g.fillRect(-0.2, hy - 0.13, 0.4, 0.045);
  } else if (O.hat === 'night') {                    // bonnet de nuit avec pompon
    g.fillStyle = C(O.hatC);
    g.beginPath(); g.moveTo(-0.225, hy - 0.02); g.quadraticCurveTo(-0.1, hy - 0.46, 0.22, hy - 0.4);
    g.quadraticCurveTo(0.4, hy - 0.36, 0.37, hy - 0.16); g.quadraticCurveTo(0.27, hy - 0.24, 0.225, hy - 0.02); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = C('#FFFFFF'); rrp(g, -0.235, hy - 0.07, 0.47, 0.08, 0.04); g.fill(); g.stroke();
    g.beginPath(); g.arc(0.37, hy - 0.14, 0.065, 0, TAU); g.fill(); g.stroke();
  }
  if (O.crown) {                                     // couronne du Roi du Soleil
    g.fillStyle = C('#FFD166');
    g.beginPath(); g.moveTo(-0.17, hy - 0.11); g.lineTo(-0.17, hy - 0.3); g.lineTo(-0.085, hy - 0.2); g.lineTo(0, hy - 0.34);
    g.lineTo(0.085, hy - 0.2); g.lineTo(0.17, hy - 0.3); g.lineTo(0.17, hy - 0.11); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = C('#E63946'); g.beginPath(); g.arc(0, hy - 0.16, 0.03, 0, TAU); g.fill();
  }
  g.restore();
}

function drawRunner() {
  const r = S.runner, x = Lt.cx + r.jx * Lt.s;
  const dz = (S.state === 'caught' || S.state === 'over' || S.lvCaught) ? clamp((r.toast - 0.3) / 0.4, 0, 1) : 0;   // grillé : ça tourne
  drawDizzy(S.ctx, x, Lt.yFeet - Lt.s * 1.47, Lt.s, dz, true);
  drawRunnerFig(S.ctx, x, Lt.yFeet, Lt.s,
    { sp: clamp(r.v / VMAX0, 0, 1), ph: r.phase, st: r.statue, tz: r.toast, t: S.gtime, slide: r.slide, lit: S.state !== 'title',
      breathe: S.state === 'title' ? Math.sin(S.gtime * 3) * 0.015 : 0,
      key: 'me', z: r.z, dz: CAM_BACK, yaw: S.runnerYaw || 0, win: !!S.runnerWin },   // v2.8 : pour la 3D (render/chars3d.js)
    outfitById(S.wornOutfit()), false, S.state === 'title' ? String(S.Onboard.contLevel().num) : '');   // v3.2 : sur l'accueil, le dossard
                                                                                                           // porte le numéro du prochain niveau
  drawDizzy(S.ctx, x, Lt.yFeet - Lt.s * 1.47, Lt.s, dz, false);
}

function ghostPos(camZ) {                            // où dessiner le fantôme (à droite du chemin)
  if (!(S.state === 'play' || S.state === 'caught') || !S.ghostAlive) return null;
  const gz = ghostZ(S.runT); if (gz === null) return null;
  const dz = gz - camZ; if (dz < 1.6 || dz > 100) return null;
  const sc = Lt.F / dz;
  return { gz, dz, x: Lt.cx + 0.62 * sc, y: yAt(dz), s: sc };
}
function drawGhost(gp) {
  const v = Math.max(0, (ghostZ(S.runT + 0.05) || gp.gz) - (ghostZ(Math.max(0, S.runT - 0.05)) || gp.gz)) / 0.1;
  S.ghostLast = gp;
  drawRunnerFig(S.ctx, gp.x, gp.y, gp.s, { sp: clamp(v / VMAX0, 0, 1), ph: gp.gz * 1.6, st: 0, t: S.gtime,
    key: 'ghost', z: gp.gz, lane: 0.62, dz: gp.dz }, OUTFITS[0], true);
}

Object.assign(S, { drawRunnerFig, drawRunner, ghostPos, drawGhost, updateLight, drawDizzy, light });
})(window.Soleil);
