// "Wat is er nieuw?" – gedeeld door het startscherm en de apps (<script src="../nieuws.js">).
// Nieuws.koppel({ knoppen, magTonen, opNieuweVersie }) haalt het nieuws op, zet een rood stipje op de
// knoppen als er iets ongeziens is, en laat een kind (geen meekijkende ouder) de kaart vanzelf zien
// zodra magTonen() dat toestaat. Daarna kijkt het af en toe opnieuw (en als het tabblad weer in beeld
// komt), zodat nieuws na een deploy ook verschijnt zonder opnieuw in te loggen.
'use strict';
(function () {
  const BASIS = new URL('.', document.currentScript ? document.currentScript.src : location.href).href;
  const ELKE = 3 * 60 * 1000;          // zo vaak opnieuw kijken (ms)
  const NIET_VAKER = 20 * 1000;        // bij focus/zichtbaar: niet vaker dan dit
  const T = (k, v) => (window.tr ? window.tr('school.nieuws.' + k, v) : k);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const css = `
.nws-stip { position: relative; }
.nws-stip::after { content: ''; position: absolute; top: 4px; right: 4px; width: 12px; height: 12px; border-radius: 50%; background: #ff4d5e; border: 2px solid #fff; pointer-events: none; }
.nws-overlay { position: fixed; inset: 0; background: rgba(43,37,54,.55); display: flex; align-items: center; justify-content: center; padding: 12px; z-index: 1000; font-family: var(--lees, 'Andika', system-ui, sans-serif); color: #2b2536; }
.nws-kaart { background: #fff; border-radius: 28px; padding: 18px 22px 0; width: min(620px, 100%); max-height: 92vh; overflow: auto; text-align: left; box-shadow: 0 12px 40px rgba(0,0,0,.3); }
.nws-kaart h2 { text-align: center; margin: 4px 0 14px; font-size: 28px; font-family: var(--kop, 'Comic Neue', 'Andika', system-ui, sans-serif); }
.nws-bericht { display: flex; gap: 14px; align-items: flex-start; background: #f6f3ff; border-radius: 18px; padding: 12px 14px; margin-bottom: 10px; }
.nws-bericht.nieuw { background: #fff6d6; }
.nws-bericht .nws-emoji { font-size: 44px; line-height: 1; }
.nws-bericht b { font-size: 22px; }
.nws-bericht p { margin: 4px 0 0; font-size: 19px; line-height: 1.4; }
.nws-knoppen { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; position: sticky; bottom: 0; background: #fff; padding: 10px 0 16px; }
.nws-knop { border: 0; border-radius: 18px; padding: 14px 24px; font: inherit; font-size: 22px; font-weight: 700; background: #7b61ff; color: #fff; cursor: pointer; }
.nws-knop.geel { background: #ffd23f; color: #2b2536; }
@media (max-width: 600px) { .nws-bericht b { font-size: 19px; } .nws-bericht p { font-size: 17px; } .nws-knop { font-size: 19px; padding: 12px 18px; } }`;
  const stijl = document.createElement('style'); stijl.textContent = css; document.head.appendChild(stijl);

  /* ---------- voorlezen ---------- */
  const spraak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const zonderEmoji = t => t.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  // Stem in de taal van de gebruiker (bcp47 uit de taal, bijvoorbeeld nl-NL): eerst precies, dan alleen de taal.
  const stemTaal = () => (window.I18N && I18N.bcp47) || 'nl-NL';
  const stem = () => {
    const vs = speechSynthesis.getVoices(), b = stemTaal().toLowerCase().replace('_', '-'), kort = b.split('-')[0];
    return vs.find(v => v.lang.toLowerCase().replace('_', '-') === b) || vs.find(v => v.lang.toLowerCase().split(/[-_]/)[0] === kort) || null;
  };
  if (spraak) speechSynthesis.getVoices(); // Chrome laadt de stemmen pas na de eerste vraag
  function voorlezen(tekst, knop) {
    if (!spraak) return;
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
    const u = new SpeechSynthesisUtterance(zonderEmoji(tekst));
    u.lang = stemTaal(); const v = stem(); if (v) u.voice = v; // geen stem in deze taal? dan kiest de browser zelf
    u.rate = 0.85; u.pitch = 1.05;
    if (knop) { knop.textContent = T('stop'); u.onend = u.onerror = () => { knop.textContent = T('voorlezen'); }; }
    speechSynthesis.speak(u);
  }

  /* ---------- toestand ---------- */
  let opts = null, laatste = null, versie = null, timer = null, bezig = false, laatstGekeken = 0, open = false;
  const knoppen = () => (opts && opts.knoppen ? [].concat(typeof opts.knoppen === 'function' ? opts.knoppen() : opts.knoppen) : []).filter(Boolean);
  const zetStip = n => knoppen().forEach(k => k.classList.toggle('nws-stip', n > 0));

  async function haal() {
    const r = await fetch(BASIS + 'api/nieuws', { cache: 'no-store' });
    if (!r.ok) throw new Error('nieuws ' + r.status);
    return r.json();
  }

  // Opnieuw kijken; toont de kaart vanzelf als het mag en er iets ongeziens is.
  async function kijk() {
    if (!opts || bezig) return;
    bezig = true; laatstGekeken = Date.now();
    try {
      const d = await haal();
      laatste = d;
      if (versie && d.versie && d.versie !== versie && opts.opNieuweVersie) { if (opts.opNieuweVersie(d.versie) === true) return; }
      if (d.versie) versie = d.versie;
      const ongezien = (d.berichten || []).filter(b => !b.gezien);
      zetStip(ongezien.length);
      const kind = d.rol === 'kind' && !d.meekijken;
      if (kind && ongezien.length && !open && (!opts.magTonen || opts.magTonen())) toon(ongezien.slice(0, 3), ongezien.length);
    } catch { /* uitgelogd of server even weg: later opnieuw */ }
    finally { bezig = false; }
  }

  function toon(tonen, aantalOngezien) {
    open = true;
    const ov = document.createElement('div');
    ov.className = 'nws-overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    const voorleesTekst = tonen.map(b => `${b.titel}. ${b.tekst}`).join(' ... ');
    ov.innerHTML = `<div class="nws-kaart">
      <h2>${esc(T('titel'))}</h2>
      ${tonen.length ? tonen.map(b => `<div class="nws-bericht${b.gezien ? '' : ' nieuw'}"><span class="nws-emoji">${esc(b.emoji)}</span><div><b>${esc(b.titel)}</b><p>${esc(b.tekst)}</p></div></div>`).join('') : `<p>${esc(T('leeg'))}</p>`}
      <div class="nws-knoppen">
        ${spraak && tonen.length ? `<button class="nws-knop geel" data-lees>${esc(T('voorlezen'))}</button>` : ''}
        <button class="nws-knop" data-ok>${esc(T('leuk'))}</button>
      </div></div>`;
    document.body.appendChild(ov);
    const dicht = async () => {
      if (!open) return;
      open = false;
      if (spraak) speechSynthesis.cancel();
      ov.remove();
      const ids = tonen.filter(b => !b.gezien).map(b => b.id);
      zetStip(aantalOngezien - ids.length);
      if (ids.length) { try { await fetch(BASIS + 'api/nieuws/gezien', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) }); } catch { } }
    };
    ov.querySelector('[data-ok]').onclick = dicht;
    ov.onclick = e => { if (e.target === ov) dicht(); };
    const lees = ov.querySelector('[data-lees]'); if (lees) lees.onclick = () => voorlezen(voorleesTekst, lees);
    ov.querySelector('[data-ok]').focus();
  }

  // Via een knop: de laatste 5 berichten, ook als ze al gezien zijn.
  async function knop() {
    if (open) return;
    let d; try { d = await haal(); } catch { return; }
    laatste = d;
    const lijst = d.berichten || [];
    toon(lijst.slice(0, 5), lijst.filter(b => !b.gezien).length);
  }

  const wakker = () => { if (document.visibilityState === 'visible' && Date.now() - laatstGekeken > NIET_VAKER) kijk(); };
  document.addEventListener('visibilitychange', wakker);
  window.addEventListener('focus', wakker);

  window.Nieuws = {
    // knoppen: element(en) of functie die ze geeft (krijgen het rode stipje);
    // magTonen(): mag de kaart nu vanzelf verschijnen? (bijv. niet midden in het tekenen);
    // opNieuweVersie(v): er staat een nieuwe versie live; geef true terug als je zelf ververst.
    koppel(o) { opts = o || {}; clearInterval(timer); timer = setInterval(kijk, ELKE); return kijk(); },
    stop() { opts = null; clearInterval(timer); timer = null; zetStip(0); },
    kijk, knop, voorlezen,
    get open() { return open; },
  };
})();
