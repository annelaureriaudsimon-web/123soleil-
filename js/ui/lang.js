/* js/ui/lang.js — Choisir la langue depuis l'accueil.
   Le jeu démarre tout seul dans la langue de l'appareil (js/core/i18n.js, pickLang) ; on peut en changer ici.
   v3.2 : des drapeaux, avec le nom de la langue écrit dessous (dans sa propre langue). Ils sont dessinés en SVG dans le
   code : les drapeaux en emoji ne s'affichent pas sous Windows (on y voit « FR », « GB »…). Portugais : le Brésil (les
   textes sont en portugais du Brésil) ; anglais : le Royaume-Uni. */
(function (S) {
'use strict';
const { L, LANGS, $, esc, Sound } = S;   // déjà chargés

// Les drapeaux, tous au format 3:2 (un drapeau plus allongé est recadré au centre)
const FLAG_SVG = {
  fr: '<path fill="#0055A4" d="M0 0h10v20H0z"/><path fill="#fff" d="M10 0h10v20H10z"/><path fill="#EF4135" d="M20 0h10v20H20z"/>',
  it: '<path fill="#009246" d="M0 0h10v20H0z"/><path fill="#fff" d="M10 0h10v20H10z"/><path fill="#CE2B37" d="M20 0h10v20H20z"/>',
  de: '<path fill="#000" d="M0 0h30v6.67H0z"/><path fill="#DD0000" d="M0 6.67h30v6.67H0z"/><path fill="#FFCE00" d="M0 13.33h30V20H0z"/>',
  es: '<path fill="#AA151B" d="M0 0h30v20H0z"/><path fill="#F1BF00" d="M0 5h30v10H0z"/>',
  en: '<clipPath id="t"><path d="M15 10h15v10zv10H0zH0V0zV0h15z"/></clipPath><path fill="#012169" d="M0 0h30v20H0z"/>'
    + '<path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/>'
    + '<path d="M0 0l30 20M30 0L0 20" clip-path="url(#t)" stroke="#C8102E" stroke-width="2.4"/>'
    + '<path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6.6"/><path d="M15 0v20M0 10h30" stroke="#C8102E" stroke-width="4"/>',
  pt: '<clipPath id="b"><circle cx="15" cy="10" r="4.6"/></clipPath><path fill="#009C3B" d="M0 0h30v20H0z"/>'
    + '<path fill="#FFDF00" d="M15 2.2 27.6 10 15 17.8 2.4 10z"/><circle fill="#002776" cx="15" cy="10" r="4.6"/>'
    + '<path d="M9.6 8.9q5.6-1.7 11 1.6" fill="none" stroke="#fff" stroke-width=".9" clip-path="url(#b)"/>'
};
const flagSrc = code => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice">${FLAG_SVG[code] || ''}</svg>`);
const flagImg = (code, cls) => `<img class="${cls}" src="${flagSrc(code)}" alt="" draggable="false">`;
const nameOf = code => (LANGS.find(l => l.code === code) || {}).name || code;

const btn = $('langBtn'), card = $('langCard');
function syncLangBtn() {                           // seulement sur l'accueil (en jeu, on ne change pas de langue)
  btn.classList.toggle('hide', S.state !== 'title' || !!S.booting);
  if (btn.dataset.lang !== S.LANG) { btn.innerHTML = flagImg(S.LANG, 'flag'); btn.dataset.lang = S.LANG; }   // le drapeau de la langue
  const label = `${L.langLbl} : ${nameOf(S.LANG)}`;
  btn.setAttribute('aria-label', label); btn.title = label;
}
function openLang() {
  $('lTitle').textContent = L.langLbl;
  $('lList').innerHTML = LANGS.map(l => `<button class="btn lflag ${l.code === S.LANG ? 'c-green' : 'c-white'}" type="button" data-lang="${l.code}"`
    + ` lang="${l.code}" aria-pressed="${l.code === S.LANG}">${flagImg(l.code, 'flag')}<span>${esc(l.name)}</span></button>`).join('');
  card.classList.remove('hide');
  const cur = card.querySelector(`[data-lang="${S.LANG}"]`); if (cur) cur.focus();
}
const closeLang = () => card.classList.add('hide');
const langOpen = () => !card.classList.contains('hide');
btn.addEventListener('click', e => { e.stopPropagation(); Sound.unlock(); btn.blur(); openLang(); });
btn.addEventListener('pointerdown', e => e.stopPropagation());
card.addEventListener('pointerdown', e => e.stopPropagation());
card.addEventListener('click', e => {
  e.stopPropagation();
  const b = e.target.closest ? e.target.closest('[data-lang]') : null;
  if (b) S.setLang(b.dataset.lang);
  else if (e.target.closest && e.target.closest('.lcard')) return;   // un clic dans la carte, à côté des boutons
  closeLang(); syncLangBtn();
});
document.addEventListener('keydown', e => { if (langOpen() && e.code === 'Escape') { e.stopPropagation(); e.preventDefault(); closeLang(); } }, true);

Object.assign(S, { syncLangBtn, openLang, closeLang, langOpen, flagSrc });
})(window.Soleil);
