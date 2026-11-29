// tools/export_i18n.js — Copie les textes du jeu (les 6 langues) en JSON pour la version Godot.
// Lance : node tools/export_i18n.js   →   godot/data/i18n.json
// Les textes restent écrits à UN seul endroit (js/core/i18n*.js, js/core/lang/*.js, levels/*.js) :
// on relance ce script après chaque changement. Les textes « à trous » deviennent des modèles : {p} = un prénom,
// {n} = un nombre, {m} = des mètres. Ceux qui dépendent du nombre (1er, 2e…) sont copiés pour chaque nombre.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const FILES = ['js/core/config.js', 'js/core/i18n.js', 'js/core/i18n-levels.js', 'js/core/lang/es.js', 'js/core/lang/pt.js',
  'js/core/lang/de.js', 'js/core/lang/it.js', 'js/game/content.js', 'js/core/i18n-apply.js', 'js/core/rng.js',
  'js/game/physics.js', 'js/game/chant.js', 'js/game/rivals.js', 'js/game/match.js',
  'levels/worlds.js', 'levels/world1.js', 'levels/world2.js', 'levels/world3.js', 'levels/world4.js'];
const box = { console, Math, Date, JSON, Object, Array, Number, String, Set, Map, RegExp,
  location: { search: '?lang=fr' }, navigator: { languages: ['fr'], language: 'fr' },
  localStorage: { getItem: () => null, setItem: () => {} },
  document: { documentElement: {}, title: '', getElementById: () => null } };
box.window = box;
vm.createContext(box);
for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), box, { filename: f });
const S = box.Soleil;

// Les textes simples dont la version Godot a besoin (étape 1 : le niveau 1-1 ; on en ajoutera à chaque étape)
const KEYS = ['ouf', 'oops', 'letGo', 'holdWord', 'go', 'trapped', 'notTrapped', 'heh', 'haha', 'hmm', 'caught', 'trapTitle',
  'winTitle', 'you', 'notIn', 'nextBtn', 'retryBtn', 'mapBtn', 'goalDone', 'tapStart', 'keyStart', 'title1', 'title2', 'langLbl',
  'oopsSun', 'failTap', 'keyRetry', 'quickStart', 'failWhyRunning', 'decimal', 'spaceKey'];
const N = 8;                                       // jusqu'à 8 coureurs dans un niveau
const range = n => Array.from({ length: n }, (_, i) => i + 1);

const out = {
  note: 'Fabriqué par tools/export_i18n.js à partir de js/core/i18n*.js, js/core/lang/*.js et levels/*.js : ne pas modifier à la main.',
  langs: S.LANGS,
  ui: {}, chant: {}, levels: {}, worlds: {}
};
for (const { code } of S.LANGS) {
  S.applyLang(code);
  const L = S.L, tr = S.tr, ui = {};
  for (const k of KEYS) {
    if (typeof L[k] !== 'string') throw new Error(`${code}: texte manquant « ${k} »`);
    ui[k] = L[k];
  }
  ui.levelN = L.levelN('{n}');
  ui.rivalBurnt = L.rivalBurnt('{p}');
  ui.rivalBack = L.rivalBack('{p}');
  ui.toGo = L.toGo('{m}');
  ui.trapSub = L.trapSub(false);
  ui.failAlmost = L.failAlmost('{m}');
  ui.late = L.late('{s}');
  ui.early = L.early('{s}');
  ui.rivalDone = range(N).map(n => L.rivalDone('{p}', n));          // [1er, 2e, …]
  ui.passed = range(N).map(n => L.passed(n));                          // ▲ 2e (la flèche est dessinée à part)
  ui.passedBy = range(N).map(n => L.passedBy(n));
  ui.posOf = range(N).map(n => range(N).map(t => L.posOf(n, t)));   // posOf[place-1][total-1]
  out.ui[code] = ui;
  const c = L.chant;
  out.chant[code] = { sun: c.sun, moon: c.moon, hop: c.hop, traps: c.traps.slice(), moonTraps: c.moonTraps.slice() };
  for (const w of S.WORLDS) {
    (out.worlds[w.id] = out.worlds[w.id] || {})[code] = tr(w.name);
    for (const lv of w.levels) {
      const goal = g => (g ? L.goal(g, ((lv.rivals || []).find(r => r.id === g.who) || {}).name || '') : '');
      (out.levels[lv.id] = out.levels[lv.id] || {})[code] = {
        name: tr(lv.name), tip: tr(lv.tip), goal: goal(lv.goal), challenge: goal(lv.challenge),
        hints: (lv.hints || []).map(h => (h.text ? tr(h.text) : ''))
      };
    }
  }
}
// Les mots pièges doivent garder le même nombre dans toutes les langues : le même essai tire le même mot (par sa place)
for (const { code } of S.LANGS) {
  if (out.chant[code].traps.length !== out.chant.fr.traps.length) throw new Error(`${code} : ${out.chant[code].traps.length} mots pièges`);
}
const dest = path.join(root, 'godot', 'data', 'i18n.json');
fs.writeFileSync(dest, JSON.stringify(out, null, 1));
console.log(`${S.LANGS.length} langues, ${Object.keys(out.levels).length} niveaux → ${path.relative(root, dest)}`);
