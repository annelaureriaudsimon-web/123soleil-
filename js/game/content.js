/* js/game/content.js — Contenus : mots pièges, rangs, médailles, missions, tenues */
(function (S) {
'use strict';
const { PHASE_LEN, SKIN } = S;   // déjà chargés

/* ---------- 3. Contenus : mots pièges, rangs, médailles, missions, tenues ---------- */
// Les mots du chant dépendent de la langue (TXT.xx.chant, js/core/i18n.js et js/core/lang/*.js) : ces listes sont
// re-remplies sur place par js/core/i18n-apply.js. Ici, le français : c'est ce qu'utilise tools/simulate.js (pas de textes).
const SUN_TRAPS = ['SOLDES !', 'SOUPE !', 'SODA !', 'SOMBRERO !', 'SOFA !', 'SOURIS !', 'SORBET !', 'SOLO !', 'SOUCOUPE !', 'SOLDAT !', 'SORCIÈRE !', 'SOMMET !'];
const MOON_TRAPS = ['LUGE !', 'LUTIN !', 'LUXE !', 'LUNETTES !', 'LUMIÈRE !'];
const CHANT_FR = { pre: 'SO', sun: 'SOLEIL !', moon: 'LUNE !', hop: 'HOP !' };
const chantW = () => (S.L && S.L.chant) || CHANT_FR;   // « SOLEIL ! », « LUNE ! », « HOP ! » dans la langue du joueur (pre : le début commun des mots pièges, jamais affiché)
const RANKS = [              // seuils en fractions de phase (avec PHASE_LEN = 60 : 0, 18, 48, 90, 150, 240 m)
  { min: 0, e: '🐌', fr: 'Escargot', en: 'Snail' },
  { min: PHASE_LEN * 0.3, e: '🐢', fr: 'Tortue', en: 'Turtle' },
  { min: PHASE_LEN * 0.8, e: '🐇', fr: 'Lapin', en: 'Rabbit' },
  { min: PHASE_LEN * 1.5, e: '🗿', fr: 'Statue', en: 'Statue' },
  { min: PHASE_LEN * 2.5, e: '🥷', fr: 'Ninja', en: 'Ninja' },
  { min: PHASE_LEN * 4, e: '😎', fr: 'Maître du Soleil', en: 'Sun Master' }
];
const MEDALS = [             // un boss au début de chaque phase
  { id: 'midi', e: '🥉', at: PHASE_LEN, fr: 'Boss de Midi', en: 'Noon Boss' },
  { id: 'soir', e: '🥈', at: 2 * PHASE_LEN, fr: 'Boss du Soir', en: 'Evening Boss' },
  { id: 'nuit', e: '🥇', at: 3 * PHASE_LEN, fr: 'Boss de la Nuit', en: 'Night Boss' },
  { id: 'aube', e: '🏆', at: 4 * PHASE_LEN, fr: 'Boss de l’Aube', en: 'Dawn Boss' }
];
const M_HALF = PHASE_LEN / 2, M_TOTAL = 5 * PHASE_LEN;   // distances des missions, calculées depuis PHASE_LEN
const MISSIONS = [   // tier 0 = facile, 1 = moyen, 2 = dur ; une de chaque par jour
  { id: 'dist50', tier: 0, stat: 'dist', goal: M_HALF, reward: 5, fr: `Atteins ${M_HALF} m`, en: `Reach ${M_HALF} m` },
  { id: 'looks5', tier: 0, stat: 'looks', goal: 5, reward: 5, fr: 'Survis à 5 regards dans une partie', en: 'Survive 5 looks in one run' },
  { id: 'sprint', tier: 0, stat: 'sprint', goal: 30, reward: 5, fr: 'Cours 30 m sans t’arrêter', en: 'Run 30 m without stopping' },
  { id: 'runs', tier: 0, stat: 'runs', goal: 5, reward: 5, daily: true, fr: 'Joue 5 parties', en: 'Play 5 runs' },
  { id: 'ouf1', tier: 0, stat: 'oufs', goal: 1, reward: 6, fr: 'Fais un OUF (arrête-toi au dernier moment)', en: 'Get a PHEW (stop at the last moment)' },
  { id: 'midi', tier: 1, stat: 'dist', goal: PHASE_LEN, reward: 8, fr: `Atteins midi (${PHASE_LEN} m)`, en: `Reach noon (${PHASE_LEN} m)` },
  { id: 'ouf3', tier: 1, stat: 'oufs', goal: 3, reward: 8, fr: 'Fais 3 OUF dans une partie', en: 'Get 3 PHEWs in one run' },
  { id: 'mud2', tier: 1, stat: 'mud', goal: 2, reward: 8, fr: 'Traverse 2 flaques de boue', en: 'Cross 2 mud puddles' },
  { id: 'trap2', tier: 1, stat: 'traps', goal: 2, reward: 8, fr: 'Ne tombe pas dans 2 mots pièges', en: 'Don’t fall for 2 trap words' },
  { id: 'boss1', tier: 1, stat: 'bosses', goal: 1, reward: 8, fr: 'Bats un boss', en: 'Beat a boss' },
  { id: 'total', tier: 1, stat: 'total', goal: M_TOTAL, reward: 6, daily: true, fr: `Cours ${M_TOTAL} m au total aujourd’hui`, en: `Run ${M_TOTAL} m in total today` },
  { id: 'star3', tier: 1, stat: 'catches', goal: 3, reward: 10, fr: 'Attrape 3 étoiles dans une partie', en: 'Catch 3 stars in one run' },
  { id: 'soir', tier: 2, stat: 'dist', goal: 2 * PHASE_LEN, reward: 12, fr: `Atteins le soir (${2 * PHASE_LEN} m)`, en: `Reach the evening (${2 * PHASE_LEN} m)` },
  { id: 'lune', tier: 2, stat: 'dist', goal: 3 * PHASE_LEN, reward: 15, fr: `Vois la Lune (${3 * PHASE_LEN} m)`, en: `See the Moon (${3 * PHASE_LEN} m)` },
  { id: 'hop', tier: 2, stat: 'hops', goal: 1, reward: 12, fr: 'Résiste à un faux dos', en: 'Survive a fake turn' },
  { id: 'combo3', tier: 2, stat: 'combo', goal: 3, reward: 15, fr: 'Fais un combo ×3', en: 'Get a ×3 combo' },
  { id: 'ice2', tier: 2, stat: 'ice', goal: 2, reward: 15, fr: 'Traverse 2 plaques de verglas', en: 'Cross 2 ice patches' },
  { id: 'boss2', tier: 2, stat: 'bosses', goal: 2, reward: 15, fr: 'Bats 2 boss dans une partie', en: 'Beat 2 bosses in one run' },
  { id: 'bigstar', tier: 2, stat: 'big', goal: 1, reward: 12, fr: 'Attrape une grosse étoile', en: 'Catch a big star' },
  { id: 'slope2', tier: 2, stat: 'slope', goal: 2, reward: 12, fr: 'Traverse 2 descentes', en: 'Cross 2 slopes' }
];
// v2.9 — les tenues, de « niais » à « sigma » : plus une tenue coûte d'étoiles, plus il a l'air sigma (mood, de 0 à 1 :
// le visage, voir render/chars3d.js). Celles à 10, 20 et 35 étoiles sont « bof », les suivantes de vraies tenues stylées.
// top : le haut (polo, pull, veste de survêt', sweat à capuche, blouson de cuir, doudoune, costume) ; jacket : sa couleur ;
// sleeves : long (manches longues), tooShort (trop courtes), puffer (de la doudoune) ; socks : high (montantes), low ;
// hem : le pantalon trop court (on voit les chevilles) ; tuck : le haut rentré ; shoeType : sneakers (par défaut),
// sandals, hightops (montantes), boots, dress (de ville) ; hat : cap (capTurn : back, side) ou beanie ; bag : fanny
// (banane) ou backpack (sac à dos), de la couleur bagC ; trim : les cols, cordons, bandes et fermetures ; shine : ce
// qui brille (par matière).
const OUTFITS = [    // toutes les tenues se voient de dos (et donc sur les captures)
  { id: 'classic', price: 0, fr: 'Classique', en: 'Classic', body: '#EF476F', shorts: '#3A3F66', legs: '#2B2D42', shoes: '#FFFFFF', hair: '#5B3A29', bib: true, mood: 0 },
  { id: 'sandals', price: 10, fr: 'Chaussettes-sandales', en: 'Socks & sandals', body: '#9CC5A1', top: 'polo', tuck: true, shorts: '#D8C7A0', legs: SKIN,
    socks: 'high', shoeType: 'sandals', shoes: '#7A5230', hair: '#6B4A33', bag: 'fanny', bagC: '#6D597A', mood: 1 / 7 },
  { id: 'nerd', price: 20, fr: 'Premier de la classe', en: 'Teacher’s pet', body: '#C9A227', argyle: '#7B4B2A', top: 'sweater', trim: '#FFFFFF',
    sleeves: 'long', shorts: '#6B6457', legs: '#6B6457', hem: true, socks: 'low', shoeType: 'dress', shoes: '#6F4E37', hair: '#3B2A1E', glasses: true,
    bag: 'backpack', bagC: '#D1495B', face: { eye: 1.1 }, mood: 2 / 7 },
  { id: 'tracksuit', price: 35, fr: 'Survêt’ trop petit', en: 'Shrunken tracksuit', body: '#2E5EAA', top: 'track', trim: '#FFFFFF', sleeves: 'tooShort',
    shorts: '#2E5EAA', legs: '#2E5EAA', hem: true, socks: 'low', shoes: '#FFFFFF', hat: 'cap', capTurn: 'side', hatC: '#FFFFFF', hair: '#5B3A29',
    shine: { Shirt: 0.45, Sleeve: 0.45, Legs: 0.4, Shorts: 0.4 }, mood: 3 / 7 },
  { id: 'street', price: 50, fr: 'Streetwear', en: 'Streetwear', body: '#5C6770', top: 'hoodie', trim: '#F1F1F1', sleeves: 'long', shorts: '#4A5240',
    legs: '#4A5240', cargo: true, shoeType: 'hightops', shoes: '#EDEDED', hat: 'cap', capTurn: 'back', hatC: '#1B1B1F', hair: '#2B1B12', mood: 4 / 7 },
  { id: 'leather', price: 80, fr: 'Blouson cuir', en: 'Leather jacket', body: '#FFFFFF', top: 'leather', jacket: '#1C1C22', sleeves: 'long',
    sleeveC: '#1C1C22', tuck: true, belt: true, shorts: '#3B5B8C', legs: '#3B5B8C', shoeType: 'boots', shoes: '#5A3A22', chain: 'silver',
    hair: '#1A1210', shine: { Jacket: 0.55, Sleeve: 0.55, Shoes: 0.3 }, mood: 5 / 7 },
  { id: 'puffer', price: 120, fr: 'Doudoune', en: 'Puffer jacket', body: '#1E1E24', top: 'puffer', jacket: '#26262E', sleeves: 'puffer', shorts: '#2B2D42',
    legs: '#2B2D42', shoeType: 'hightops', shoes: '#F1F1F1', hat: 'beanie', hatC: '#C8553D', chain: 'gold', hair: '#2B1B12', shine: { Jacket: 0.5 },
    mood: 6 / 7 },
  { id: 'boss', price: 200, fr: 'Le Boss', en: 'The Boss', body: '#0E0E12', top: 'suit', jacket: '#25262E', sleeves: 'tooShort', sleeveC: '#25262E',
    shorts: '#25262E', legs: '#25262E', shoeType: 'dress', shoes: '#0F0F12', watch: true, hair: '#141010', hairStyle: 'slick',
    shine: { Shoes: 0.6, Hair: 0.55, Jacket: 0.12, Sleeve: 0.12 }, mood: 1 }
];
// v2.9 : les anciennes tenues (casier et rivaux) → celle qui avait le même prix
const OLD_OUTFITS = { cap: 'sandals', tennis: 'nerd', straw: 'tracksuit', pyjama: 'street', vampire: 'leather', dino: 'puffer', king: 'boss' };
const outfitById = id => OUTFITS.find(o => o.id === (OLD_OUTFITS[id] || id)) || OUTFITS[0];

Object.assign(S, { SUN_TRAPS, MOON_TRAPS, chantW, RANKS, MEDALS, M_HALF, M_TOTAL, MISSIONS, OUTFITS, OLD_OUTFITS, outfitById });
})(window.Soleil);
