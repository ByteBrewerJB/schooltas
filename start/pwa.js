// School als app op het apparaat (PWA): meldt de service worker aan en vult het vak #appTip op de
// ouderschermen met een knop om School te installeren, of uitleg als dat in deze browser via het menu gaat.
'use strict';
window.Pwa = (() => {
  let vraag = null, gelukt = false; // vraag = de installatievraag van Chrome of Edge, bewaard voor onze knop
  const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  // Een iPad zegt dat hij een Mac is, maar een Mac heeft geen aanraakscherm.
  const isApple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);

  function soort() {
    if (gelukt) return 'gelukt';
    if (vraag) return 'metKnop';
    if (isApple) return 'apple';
    return window.isSecureContext ? 'menu' : 'https';
  }
  function toon() {
    const vak = document.querySelector('#appTip'); if (!vak) return;
    if (isApp()) { vak.innerHTML = ''; return; }
    const s = soort();
    vak.innerHTML = `<div class="apptip"><img src="icoon/schooltas.svg" alt=""><div><b>${esc(tr('school.installeren.titel', { titel: site.titel }))}</b>
      <p>${esc(tr('school.installeren.' + s))}</p></div>${s === 'metKnop' ? `<button class="knop klein" id="installeer">${esc(tr('school.installeren.knop'))}</button>` : ''}</div>`;
    if (s === 'metKnop') document.querySelector('#installeer').onclick = async () => { const v = vraag; vraag = null; await v.prompt(); await v.userChoice; toon(); };
  }

  // Chrome vraagt het anders zelf, ook aan een kind dat net wil inloggen.
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); vraag = e; toon(); });
  addEventListener('appinstalled', () => { vraag = null; gelukt = true; toon(); });
  // Werkt alleen via https (of op localhost); zonder service worker werkt School verder gewoon.
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  return { toon };
})();
