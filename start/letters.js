// Lettertypes van School – gedeeld door het startscherm en de apps (<script src="../letters.js">).
// Alle letters staan zelf op de server (start/fonts/, OFL-licentie) en werken dus ook zonder internet.
// - Leesletter (Andika) is de standaard: gemaakt voor kinderen die leren lezen (a en g zoals je ze schrijft).
// - Ieder kind kan zijn letter kiezen (🔤 op het startscherm); ouders kunnen het per kind instellen.
// Zet --lees (de leestekst) en --kop (koppen) op <html>. De keuze komt van /api/instellingen en wordt
// in localStorage onthouden, zodat de pagina meteen met de goede letter begint.
'use strict';
(function () {
  const BASIS = new URL('.', document.currentScript ? document.currentScript.src : location.href).href;
  const FONTS = BASIS + 'fonts/';
  // Namen, uitleg en de voorbeeldzin staan in locales/<taal>.json onder school.letters (start/i18n.js).
  const T = (k, v) => (window.tr ? window.tr('school.letters.' + k, v) : k);
  const LIJST = [
    { id: 'andika', familie: 'Andika', bestanden: [['Andika-Regular.woff2', '400'], ['Andika-Bold.woff2', '700']] },
    { id: 'comic', familie: 'Comic Neue', bestanden: [['ComicNeue-Regular.woff2', '400'], ['ComicNeue-Bold.woff2', '700']] },
    { id: 'schrijf', familie: 'Playpen Sans', bestanden: [['PlaypenSans.woff2', '100 800']] },
    { id: 'lexend', familie: 'Lexend', bestanden: [['Lexend.woff2', '100 900']] },
  ];
  for (const l of LIJST) Object.defineProperties(l, { naam: { get: () => T(l.id + '.naam'), enumerable: true }, uitleg: { get: () => T(l.id + '.uitleg'), enumerable: true } });
  const STANDAARD = 'andika';
  const KOP = 'comic';
  const vind = id => LIJST.find(l => l.id === id) || LIJST[0];
  const stack = id => `'${vind(id).familie}', system-ui, sans-serif`;
  const fontFace = (l, url) => l.bestanden.map(([b, w], i) => `@font-face { font-family: '${l.familie}'; src: url(${url ? url[i] : FONTS + b}) format('woff2'); font-weight: ${w}; font-style: normal; font-display: swap; }`).join('\n');

  const css = LIJST.map(l => fontFace(l)).join('\n') + `
:root { --lees: ${stack(STANDAARD)}; --kop: 'Comic Neue', ${stack(STANDAARD)}; }
.ltr-overlay { position: fixed; inset: 0; background: rgba(43,37,54,.55); display: flex; align-items: center; justify-content: center; padding: 12px; z-index: 1000; color: #2b2536; }
.ltr-kaart { background: #fff; border-radius: 28px; padding: 18px 20px; width: min(560px, 100%); max-height: 92vh; overflow: auto; box-shadow: 0 12px 40px rgba(0,0,0,.3); font-family: var(--lees); }
.ltr-kaart h2 { text-align: center; margin: 2px 0 12px; font-family: var(--kop); font-size: 28px; }
.ltr-keuze { display: block; width: 100%; text-align: left; border: 3px solid #e3dcef; background: #fff; border-radius: 18px; padding: 10px 16px; margin-bottom: 10px; cursor: pointer; color: inherit; }
.ltr-keuze.sel { border-color: #2b2536; background: #fff4b8; }
.ltr-keuze b { display: block; font-size: 15px; opacity: .7; font-family: system-ui, sans-serif; }
.ltr-keuze span { display: block; font-size: 26px; line-height: 1.35; }
.ltr-knoppen { display: flex; justify-content: center; margin-top: 6px; }
.ltr-ok { border: 0; border-radius: 18px; padding: 12px 26px; font: inherit; font-size: 20px; font-weight: 700; background: #7b61ff; color: #fff; cursor: pointer; }`;
  const stijl = document.createElement('style'); stijl.textContent = css; document.head.appendChild(stijl);

  let huidig = STANDAARD;
  function zet(id) {
    huidig = vind(id).id;
    document.documentElement.style.setProperty('--lees', stack(huidig));
    document.documentElement.dataset.letters = huidig;
    try { localStorage.setItem('school-letters', huidig); } catch { }
    window.dispatchEvent(new CustomEvent('letters', { detail: huidig }));
  }
  // Wacht tot een letter echt geladen is (nodig voor het meten van tekst in de strip).
  const laad = id => { const l = vind(id); return Promise.all(['400', '700'].map(w => document.fonts.load(`${w} 20px '${l.familie}'`))).catch(() => { }); };

  // @font-face met de letters ingebakken (data-URL's), voor plaatjes van een strip en het losse filmpje.
  const dataCache = new Map();
  const alsData = b => {
    if (!dataCache.has(b)) dataCache.set(b, fetch(FONTS + b).then(r => { if (!r.ok) throw new Error(b); return r.blob(); })
      .then(blob => new Promise((ok, fout) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = fout; fr.readAsDataURL(blob); })));
    return dataCache.get(b);
  };
  async function ingebakken(ids) {
    const uniek = [...new Set(ids.map(i => vind(i).id))];
    const delen = await Promise.all(uniek.map(async id => { const l = vind(id); return fontFace(l, await Promise.all(l.bestanden.map(([b]) => alsData(b)))); }));
    return delen.join('\n');
  }

  // Keuzevenster. opties: { huidig, titel, opKies(id) } ; opKies mag een Promise teruggeven.
  function kiezer({ huidig: nu = huidig, titel = T('kies'), opKies } = {}) {
    let keuze = nu;
    const ov = document.createElement('div'); ov.className = 'ltr-overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    const teken = () => {
      ov.innerHTML = `<div class="ltr-kaart"><h2>${titel}</h2>
        ${LIJST.map(l => `<button class="ltr-keuze${l.id === keuze ? ' sel' : ''}" data-l="${l.id}"><b>${l.naam} · ${l.uitleg}</b><span style="font-family:${stack(l.id).replace(/"/g, '')}">${T('voorbeeld')}</span></button>`).join('')}
        <div class="ltr-knoppen"><button class="ltr-ok" data-ok>${T('klaar')}</button></div></div>`;
    };
    teken(); document.body.appendChild(ov);
    return new Promise(klaar => {
      const dicht = () => { ov.remove(); klaar(keuze); };
      ov.onclick = async e => {
        if (e.target === ov || e.target.closest('[data-ok]')) return dicht();
        const b = e.target.closest('[data-l]'); if (!b) return;
        keuze = b.dataset.l; teken();
        if (opKies) { try { await opKies(keuze); } catch { } }
      };
    });
  }

  // Meteen beginnen met de onthouden letter, daarna de echte instelling van de server.
  try { const l = localStorage.getItem('school-letters'); if (l) zet(l); } catch { }
  async function vanServer() {
    try { const r = await fetch(BASIS + 'api/instellingen', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); if (j.letters) zet(j.letters); } } catch { }
  }
  // Het startscherm krijgt de leesletter al mee met /api/site, ook bij het inloggen.
  const klaar = document.currentScript?.hasAttribute('data-via-site') ? Promise.resolve() : vanServer();

  // Zelf kiezen (voor wie ingelogd is): bewaart op de server en zet de letter meteen.
  async function kiesZelf() {
    return kiezer({ opKies: async id => { zet(id); await fetch(BASIS + 'api/instellingen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ letters: id }) }); } });
  }

  window.Letters = { LIJST, STANDAARD, KOP, get VOORBEELD() { return T('voorbeeld'); }, vind, naam: id => vind(id).naam, stack, zet, laad, ingebakken, kiezer, kiesZelf, vanServer, klaar, get huidig() { return huidig; } };
})();
