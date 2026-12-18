/* js/ui/settings.js — Le bouton son 🔊 (v3.2 : la voix du soleil a été retirée, et son bouton 🗣️ avec) */
(function (S) {
'use strict';
const { L, $, Sound, setIcon } = S;   // déjà chargés

const muteBtn = $('mute');
function refreshMute() {
  setIcon(muteBtn, Sound.muted ? 'soundOff' : 'soundOn');
  const label = Sound.muted ? L.unmute : L.mute;
  muteBtn.setAttribute('aria-label', label); muteBtn.title = label;
  $('locker').setAttribute('aria-label', L.locker); $('locker').title = L.locker;
  $('lock2').setAttribute('aria-label', L.locker); $('pClose').setAttribute('aria-label', L.close);
  $('homeBtn').setAttribute('aria-label', L.home); $('homeBtn').title = L.home;
}
function toggleMute() { Sound.unlock(); Sound.setMute(!Sound.muted); refreshMute(); }
muteBtn.addEventListener('click', e => { e.stopPropagation(); toggleMute(); muteBtn.blur(); });
muteBtn.addEventListener('pointerdown', e => e.stopPropagation());

Object.assign(S, { muteBtn, refreshMute, toggleMute });
})(window.Soleil);
