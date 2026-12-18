/* js/modes/daily.js — Le jour : les missions du jour (les mêmes pour tout le monde aujourd’hui) et la série.
   v3.2 : le défi du jour (un seul essai par jour) a été retiré ; le nom du fichier est resté. */
(function (S) {
'use strict';
const { MISSIONS, hash, store } = S;   // déjà chargés

/* ---------- 6. Le jour : mêmes missions pour tout le monde aujourd'hui ---------- */
const NOW = new Date();
const DAY = Math.max(1, Math.round((Date.UTC(NOW.getFullYear(), NOW.getMonth(), NOW.getDate()) - Date.UTC(2026, 10, 18)) / 864e5) + 1);
const SEED = Math.imul(DAY, 2654435761) >>> 0;
const todayMissions = [0, 1, 2].map(t => { const list = MISSIONS.filter(m => m.tier === t); return list[Math.floor(hash(DAY * 9.17 + t * 3.3) * list.length)]; });
S.mstate = store.get('mstate', null);
if (!S.mstate || S.mstate.day !== DAY) S.mstate = { day: DAY, done: {}, runs: 0, total: 0, bestStat: {} };
const saveMissions = () => store.set('mstate', S.mstate);
const missionsDone = () => todayMissions.filter(m => S.mstate.done[m.id]).length;
const streakAlive = () => (S.streak.last >= DAY - 1 ? S.streak.n : 0);

function todayNumber() {                           // numéro du jour (change à minuit, heure locale) : nouvelles missions
  const n = new Date();
  return Math.max(1, Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2026, 10, 18)) / 864e5) + 1);
}

Object.assign(S, { NOW, DAY, SEED, todayMissions, saveMissions, missionsDone, streakAlive, todayNumber });
})(window.Soleil);
