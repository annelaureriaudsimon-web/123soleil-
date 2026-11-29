// tools/godot_trace.js — Le déroulé exact de quelques essais (moteur web), pour vérifier la version Godot.
// Lance : node tools/godot_trace.js  →  écrit godot/tests/trace_web.json
// godot/tests/trace.gd fait la même chose avec le moteur Godot ; tools/tests/test_godot.py compare les deux.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const FILES = ['js/core/config.js', 'js/core/rng.js', 'js/game/content.js', 'js/game/physics.js', 'js/game/chant.js',
  'js/game/rivals.js', 'js/game/match.js', 'levels/worlds.js', 'levels/world1.js', 'levels/world2.js', 'levels/world3.js',
  'levels/world4.js'];
const box = { console, Math, Date, JSON, Object, Array, Number, String, Set, Map };
box.window = box;
vm.createContext(box);
for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), box, { filename: f });
const S = box.Soleil;
// Les essais comparés : les niveaux du monde 1 sans tentation (étape 1). Les tentations (recomptage du 1-4, fausse alerte
// du 1-7, boss du 1-8) arrivent avec l'étape 2 : on ajoutera alors leurs essais ici.
const RUNS = [['w1-1', 1, 'expert'], ['w1-1', 2, 'moyen'], ['w1-1', 3, 'debutant'], ['w1-2', 1, 'moyen'], ['w1-3', 4, 'expert'],
  ['w1-5', 2, 'moyen'], ['w1-6', 1, 'expert'], ['w1-6', 3, 'patient']];
const r6 = x => Math.round(x * 1e6) / 1e6;
function trace(id, attempt, brain) {
  const m = S.Match.create(S.levelById(id), attempt, { playerBrain: brain });
  const lines = [];
  for (let i = 0; i < 60 * 120 && !m.result; i++) {
    m.out = [];
    S.Match.step(m, 1 / 60, false);
    for (const e of m.out) {
      const x = [e.type, r6(e.t)];
      if (e.type === 'word') x.push(e.ev.kind, e.ev.text);
      if (e.r) x.push(e.r.id);
      lines.push(x.join('|'));
    }
    if (i % 30 === 0) lines.push(['pos', r6(m.t), r6(m.player.z), ...m.rivals.map(r => r6(r.z))].join('|'));
  }
  lines.push(['result', JSON.stringify(m.result && { win: m.result.win, place: m.result.place, why: m.result.why || '' })].join('|'));
  return { id, attempt, brain, lines };
}
const out = RUNS.map(r => trace(...r));
fs.writeFileSync(path.join(root, 'godot', 'tests', 'trace_web.json'), JSON.stringify(out));
console.log(out.map(o => `${o.id}#${o.attempt} ${o.brain} : ${o.lines.length} lignes, ${o.lines[o.lines.length - 1]}`).join('\n'));
