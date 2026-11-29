// tools/export_levels.js — Copie les mondes et les niveaux (levels/*.js) en JSON pour la version Godot.
// Lance : node tools/export_levels.js   →   godot/data/levels.json
// Les niveaux restent écrits à UN seul endroit (levels/*.js) : on relance ce script après chaque changement.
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
const out = {
  note: 'Fabriqué par tools/export_levels.js à partir de levels/*.js : ne pas modifier à la main.',
  sunTraps: S.SUN_TRAPS,
  worlds: S.WORLDS.map(w => Object.assign({}, w, { levels: w.levels.map(lv => JSON.parse(JSON.stringify(lv))) }))
};
const dest = path.join(root, 'godot', 'data', 'levels.json');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out, null, 1));
console.log(`${out.worlds.reduce((n, w) => n + w.levels.length, 0)} niveaux → ${path.relative(root, dest)}`);
