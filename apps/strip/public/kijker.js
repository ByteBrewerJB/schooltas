// Stripmaker – de kijker: een strip groot op het scherm, vakje voor vakje of blad voor blad, met muziek
// en geluidjes. Dezelfde code draait in de app (knop ▶️ Bekijken) en in de losse HTML die met de mail
// meegaat. Daarom gebruikt dit bestand niets van app.js: alleen MUSIC, SFX en Spraak (als ze er zijn).
//
// Kijker.open(data, opties)
//   data   = { title, author, music, assets: { id: url }, pages: [{ W, H, svg, sounds: [..], panels: [{ r: {x,y,w,h}, sounds: [..], n, beurten, acties }] }] }
//            In svg staat "asset:<id>" waar een plaatje hoort; dat wordt hier vervangen door assets[id].
//            n = het nummer van het vakje in de svg (data-panel); beurten = de wolkjes en knalwoorden in
//            leesvolgorde (ANIM.beurten in anim.js). acties = [{ id, wanneer: 'nu' | 'na' | wolkje-id, duur }]
//            met duur in seconden (0 = doorlopend). Een ouder filmpje zonder deze velden werkt ook.
//   opties = { mode: 'vakjes' | 'blad', onClose: functie of null (null = geen sluitknop), fullscreen: true/false,
//              muted, sfxOff, speel, lees, rustig, meteen, startVak: { pi, n }, alleenVak }
//
// Afspelen (de gele knop): de strip loopt vanzelf. In een vakje komen de wolkjes één voor één, in
// leesvolgorde, en de computer leest ze voor: iedereen met een eigen stem. Zonder afspelen blijft het zoals
// het was: alles staat er meteen en je tikt zelf verder. meteen = direct beginnen (in de app, want daar is
// al op een knop gedrukt); in het losse filmpje wacht het begin op de eerste tik, anders mag er geen geluid.
'use strict';
(function () {
  // Teksten via start/i18n.js (in de app, en ingebakken in het losse filmpje); zonder i18n de sleutel zelf.
  const T = (k, vars) => (window.tr ? window.tr('strip.kijker.' + k, vars) : k);
  const CSS = `
.kijker { position: fixed; inset: 0; z-index: 80; background: #1b1530; display: flex; flex-direction: column; user-select: none; -webkit-user-select: none; font-family: var(--lees, 'Andika', system-ui, sans-serif); }
.kijker.dicht { display: none; }
.kijker .vslide { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 2vh 2vw; cursor: pointer; }
.kijker .vslide.in-r { animation: kvin-r .35s ease-out; }
.kijker .vslide.in-l { animation: kvin-l .35s ease-out; }
@keyframes kvin-r { from { opacity: 0; transform: translateX(60px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes kvin-l { from { opacity: 0; transform: translateX(-60px) scale(.97); } to { opacity: 1; transform: none; } }
.kijker .vimg { width: 100%; height: 100%; flex: none; }
.kijker .vimg > svg { width: 100%; height: 100%; display: block; filter: drop-shadow(0 10px 30px rgba(0,0,0,.5)); }
.kijker .vslide.pauze [data-actie], .kijker .vslide.pauze [data-actie] * { animation-play-state: paused !important; }
.kijker .vtitle { text-align: center; color: #fff; font-family: var(--kop, 'Comic Neue', 'Andika', system-ui, sans-serif); padding: 0 12px; }
.kijker .vt1 { font-size: clamp(40px, 8vw, 110px); font-weight: bold; text-shadow: 5px 5px 0 #7b61ff; overflow-wrap: anywhere; }
.kijker .vt2 { font-size: clamp(22px, 3.5vw, 44px); margin-top: 10px; color: #ffd23f; }
.kijker .vt3 { font-size: 20px; margin-top: 40px; opacity: .85; }
.kijker .vbar { display: flex; align-items: center; gap: 12px; padding: 10px 16px; background: rgba(255,255,255,.06); flex-wrap: wrap; }
.kijker .vspacer { flex: 1; }
.kijker .vbtn { border: 0; border-radius: 14px; background: #7b61ff; color: #fff; font: inherit; font-size: 26px; font-weight: 800; padding: 8px 22px; min-height: 52px; cursor: pointer; }
.kijker .vbtn.small { font-size: 17px; background: rgba(255,255,255,.15); }
.kijker .vbtn:disabled { opacity: .3; }
.kijker .vbtn:hover:not(:disabled) { filter: brightness(1.15); }
.kijker .vbtn.geel { background: #ffd23f; color: #2b2536; min-width: 150px; }
.kijker .vinst { position: absolute; right: 16px; bottom: 84px; z-index: 2; width: min(320px, calc(100vw - 24px)); background: #2f2948; border-radius: 18px; padding: 10px; display: flex; flex-direction: column; gap: 6px; box-shadow: 0 10px 34px rgba(0,0,0,.5); }
.kijker .vinst.dicht { display: none; }
.kijker .vrij { display: flex; align-items: center; justify-content: space-between; gap: 10px; border: 0; border-radius: 12px; background: rgba(255,255,255,.07); color: #fff; font: inherit; font-size: 18px; font-weight: 700; min-height: 52px; padding: 6px 12px; cursor: pointer; text-align: left; }
.kijker .vrij:hover { background: rgba(255,255,255,.14); }
.kijker .vrij b { flex: none; border-radius: 999px; padding: 4px 14px; font-size: 15px; background: #6b6585; }
.kijker .vrij b.aan { background: #2ecc71; }
/* afspelen: een wolkje wacht (kw), komt tevoorschijn (kt) en wordt voorgelezen (ks); wie praat wipt mee (kp) */
.kijker .item.kw > .bw { opacity: 0; }
.kijker .item.kt > .bw { animation: kpop .38s cubic-bezier(.2,1.5,.5,1); }
.kijker .item.ks > .bw > path, .kijker .item.ks > .bw > ellipse, .kijker .item.ks > .bw > rect, .kijker .item.ks > .bw > circle[stroke] { stroke: #ff8c42; }
.kijker .item.ks > .bw { animation: klees .7s ease-in-out infinite alternate; }
@keyframes klees { to { transform: scale(1.045); } }
.kijker .item.kp > .bw { animation: kpraat .26s ease-in-out infinite alternate; }
@keyframes kpop { from { opacity: 0; transform: scale(.2); } }
@keyframes kpraat { to { transform: translateY(-3px) scale(1.03); } }
@media (prefers-reduced-motion: reduce) { .kijker .item.kt > .bw, .kijker .item.kp > .bw, .kijker .item.ks > .bw { animation: none; } }
.kijker .vlabel { color: #fff; font-family: var(--lees, 'Andika', system-ui, sans-serif); font-size: 22px; min-width: 170px; text-align: center; }
@media (max-width: 700px) {
  .kijker .vbar { gap: 6px; padding: 6px 8px; justify-content: center; }
  .kijker .vspacer { flex-basis: 100%; height: 0; }
  .kijker .vbtn { font-size: 22px; padding: 6px 16px; min-height: 46px; }
  .kijker .vbtn.small { font-size: 14px; padding: 6px 10px; min-height: 40px; }
  .kijker .vlabel { font-size: 18px; min-width: 120px; }
  .kijker .vbtn.geel { min-width: 120px; }
  .kijker .vt3 { font-size: 16px; margin-top: 24px; }
  .kijker .vinst { right: 12px; bottom: 120px; }
  .kijker.proef .vlabel { min-width: 0; font-size: 16px; }
  .kijker.proef .vbtn.geel { font-size: 17px; }
  .kijker.proef .vbtn.small { min-height: 44px; }
}
@media (min-width: 470px) and (max-width: 700px) {
  .kijker.proef .vspacer { display: none; }
  .kijker.proef .vinst { bottom: 64px; }
}`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f = n => Math.round(n * 10) / 10;
  const geluid = () => window.SFX && window.MUSIC;

  let root = null, $ = null, v = null; // v = de kijker die nu open is

  function maak() {
    if (root) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    if (window.ANIM) ANIM.stijl(); // de opmaak van de bewegingen die het kind koos
    root = document.createElement('div'); root.className = 'kijker dicht';
    root.innerHTML = `<div class="vslide" data-k="slide"></div>
      <div class="vbar">
        <button class="vbtn" data-v="prev" data-k="prev">◀</button>
        <span class="vlabel" data-k="label"></span>
        <button class="vbtn" data-v="next" data-k="next">▶</button>
        <button class="vbtn geel" data-v="speel" data-k="speel"></button>
        <span class="vspacer"></span>
        <button class="vbtn small" data-v="inst" data-k="inst" aria-expanded="false">${esc(T('instellingen'))}</button>
        <button class="vbtn small" data-v="close" data-k="close">${esc(T('sluiten'))}</button>
      </div>
      <div class="vinst dicht" data-k="paneel">${['lees', 'sfx', 'mute', 'tempo', 'mode', 'fs'].map(k => `<button class="vrij" data-v="${k}" data-k="${k}"><span></span><b></b></button>`).join('')}</div>`;
    document.body.appendChild(root);
    $ = k => root.querySelector(`[data-k="${k}"]`);
    root.addEventListener('click', e => {
      if (!v) return;
      const b = e.target.closest('button'), paneel = $('paneel');
      // Instellingen open: een tik ernaast doet hem alleen dicht
      if (!paneel.classList.contains('dicht') && !e.target.closest('.vinst') && (!b || b.dataset.v !== 'inst')) { instellingen(false); return; }
      if (!b) { const x = e.clientX / window.innerWidth; go(x < 0.3 ? -1 : 1); return; }
      const a = b.dataset.v;
      if (a === 'inst') { instellingen(paneel.classList.contains('dicht')); return; }
      if (a === 'prev') go(-1); else if (a === 'next') go(1);
      else if (a === 'close') close();
      else if (a === 'speel') {
        v.speel = !v.speel; v.meteen = true; v.dir = 0;
        if (v.speel && v.i === v.slides.length - 1) { v.i = 0; v.lastSnd = -1; music(); }
        if (!v.speel) {
          // Handmatig bladeren: toon meteen alle tekst, maar laat de hond
          // staan waar hij nu is. Opnieuw afspelen begint weer bij de start.
          stopReeks(); pas(); $('slide').classList.add('pauze');
        }
        render(v.speel);
      }
      else if (a === 'lees') { v.lees = !v.lees; v.dir = 0; render(v.speel); }
      else if (a === 'tempo') { v.rustig = !v.rustig; v.dir = 0; render(); }
      else if (a === 'sfx') { v.sfxOff = !v.sfxOff; v.dir = 0; v.lastSnd = -1; render(); }
      else if (a === 'mute') { v.muted = !v.muted; music(); v.dir = 0; render(); }
      else if (a === 'again') { v.i = 0; v.dir = -1; music(); render(); }
      else if (a === 'fs') { if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); else root.requestFullscreen().catch(() => { }); }
      else if (a === 'mode') { v.mode = v.mode === 'vakjes' ? 'blad' : 'vakjes'; v.slides = slides(v.mode); v.i = Math.min(1, v.slides.length - 1); render(); }
    });
    let sx = null;
    root.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', e => { if (sx == null || !v) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) { e.preventDefault(); go(dx < 0 ? 1 : -1); } });
    window.addEventListener('keydown', e => {
      if (!v) return;
      if ([' ', 'Enter'].includes(e.key) && root.contains(e.target) && e.target.closest('button')) return;
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); go(1); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); go(-1); }
      else if (e.key === 'Escape' && v.onClose) { e.stopImmediatePropagation(); close(); }
    }, true);
    document.addEventListener('fullscreenchange', () => {
      if (!v) return;
      // In de app: uit volledig scherm gaan = de kijker dicht. In de losse HTML blijft hij open.
      if (!document.fullscreenElement && v.fs && v.onClose) return close();
      v.fs = !!document.fullscreenElement; v.dir = 0; render();
    });
    window.addEventListener('resize', () => { if (v) { clearTimeout(maak.rt); maak.rt = setTimeout(() => { if (v) { v.dir = 0; render(); } }, 150); } });
  }

  function instellingen(open) { $('paneel').classList.toggle('dicht', !open); $('inst').setAttribute('aria-expanded', String(!!open)); }
  function slides(mode) {
    const out = [{ kind: 'title' }];
    v.data.pages.forEach((page, pi) => {
      if (mode === 'blad') { out.push({ kind: 'page', pi }); return; }
      page.panels.forEach((p, j) => out.push({ kind: 'panel', pi, j, r: p.r }));
    });
    out.push({ kind: 'end' });
    return out;
  }

  function sounds(s) {
    if (!geluid()) return;
    if (v.sfxOff) { SFX.stop(); return; }
    if (v.dir === 0 && v.lastSnd === v.i) return; // alleen opnieuw getekend, niet verder gegaan
    v.lastSnd = v.i;
    const page = v.data.pages[s.pi];
    if (s.kind === 'panel') return SFX.playList(page.panels[s.j].sounds || [], 0.45);
    if (s.kind === 'page') { // hele blad: één achtergrondgeluid en de geluidjes van alle vakjes na elkaar
      const all = (page.sounds || []).filter(id => SFX.get(id));
      const amb = all.filter(id => SFX.get(id).amb).slice(0, 1), shots = all.filter(id => !SFX.get(id).amb).slice(0, 6);
      return SFX.playList(amb.concat(shots), 0.6);
    }
    if (s.kind === 'end') return SFX.playList(['juichen'], 0.3);
    SFX.stop();
  }
  function music() { if (!geluid()) return; if (v.data.music && !v.muted) MUSIC.play(v.data.music); else MUSIC.stop(); }
  function go(d) {
    if (!v) return; const n = v.i + d;
    if (n < 0 || n >= v.slides.length) return;
    v.i = n; v.dir = d; v.meteen = true; render();
  }
  const pageSvg = pi => { // de svg van een blad, met de plaatjes erin
    const p = v.data.pages[pi];
    if (p._svg == null) p._svg = p.svg.replace(/(href=")asset:([A-Za-z0-9_-]+)"/g, (m, a, id) => a + esc(v.data.assets[id] || '') + '"');
    return p._svg;
  };

  function render(opnieuw = false) {
    const d = v.data, s = v.slides[v.i], box = $('slide');
    const nieuw = opnieuw || v.reeksDia !== s;
    // De knoppen bepalen hoeveel hoogte er overblijft voor de tekening.
    knoppen(d, s);
    let h;
    if (s.kind === 'title') h = `<div class="vtitle"><div class="vt1">${esc(d.title || T('mijnStrip'))}</div>${d.author ? `<div class="vt2">${esc(T('door', { auteur: d.author }))}</div>` : ''}<div class="vt3">${esc(T('begin'))}</div></div>`;
    else if (s.kind === 'end') h = `<div class="vtitle"><div class="vt1">${esc(T('einde'))}</div><div class="vt2">🎉 👏 🎉</div><div class="vt3"><button class="vbtn" data-v="again">${esc(T('nogEenKeer'))}</button>${v.onClose ? ` <button class="vbtn" data-v="close">${esc(T('terugNaarMaken'))}</button>` : ''}</div></div>`;
    else {
      const page = d.pages[s.pi], W = page.W, H = page.H;
      const vb = s.kind === 'panel' ? `${f(s.r.x - 6)} ${f(s.r.y - 6)} ${f(s.r.w + 12)} ${f(s.r.h + 12)}` : `0 0 ${W} ${H}`;
      const vw = s.kind === 'panel' ? s.r.w + 12 : W, vh = s.kind === 'panel' ? s.r.h + 12 : H;
      const cs = getComputedStyle(box), px = n => parseFloat(cs[n]) || 0;
      const aw = (box.clientWidth - px('paddingLeft') - px('paddingRight')) * 0.98, ah = (box.clientHeight - px('paddingTop') - px('paddingBottom')) * 0.98, k = Math.min(aw / vw, ah / vh);
      const maat = `width:${Math.floor(vw * k)}px;height:${Math.floor(vh * k)}px`;
      if (nieuw) {
        const svg = pageSvg(s.pi).replace(/viewBox="[^"]*" width="[^"]*" height="[^"]*"/, `viewBox="${vb}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"`);
        h = `<div class="vimg" style="${maat}">${svg}</div>`;
      } else box.querySelector('.vimg').style.cssText = maat;
    }
    // Bij draaien van de tablet of aanpassen van de instellingen blijft de tekening
    // staan. Nieuwe SVG-elementen zouden een lopende beweging opnieuw starten.
    if (nieuw) { box.innerHTML = h; start(); }
    box.classList.remove('in-l', 'in-r'); if (v.dir) { void box.offsetWidth; box.classList.add(v.dir < 0 ? 'in-l' : 'in-r'); }
    sounds(s);
  }
  function knoppen(d, s) {
    if (v.alleenVak) $('label').textContent = window.tr ? tr('strip.editor.vak', { nr: v.alleenVak.n + 1 }) : '';
    else if (s.kind === 'panel') $('label').textContent = T('vakje', { nr: v.i, totaal: v.slides.length - 2 });
    else if (s.kind === 'page') $('label').textContent = T('blad', { nr: s.pi + 1, totaal: d.pages.length });
    else $('label').textContent = T(s.kind === 'title' ? 'labelBegin' : 'labelEinde');
    $('prev').disabled = v.i === 0; $('next').disabled = v.i === v.slides.length - 1;
    $('prev').style.display = $('next').style.display = v.alleenVak ? 'none' : '';
    $('speel').textContent = T(v.speel ? 'pauze' : v.alleenVak ? 'nogEenKeer' : 'speelAf');
    // Instellingen: elke regel zegt wat het is, met een pilletje aan of uit (hoe het nú staat)
    const rij = (k, label, aan, zicht) => { const b = $(k); b.style.display = zicht ? '' : 'none'; b.querySelector('span').textContent = T(label); const p = b.querySelector('b'); p.textContent = T(aan ? 'aan' : 'uit'); p.classList.toggle('aan', !!aan); b.setAttribute('aria-pressed', String(!!aan)); };
    rij('lees', 'voorlezen', v.lees, spraak());
    rij('sfx', 'geluidjes', !v.sfxOff, geluid());
    rij('mute', 'muziek', !v.muted, d.music && geluid());
    rij('tempo', 'rustig', v.rustig, true);
    rij('mode', 'heleBlad', v.mode === 'blad', !v.alleenVak);
    rij('fs', 'grootScherm', !!document.fullscreenElement, !v.onClose && document.fullscreenEnabled);
    $('close').style.display = v.onClose ? '' : 'none';
  }

  /* ---------- afspelen: wolkjes op hun beurt, met voorlezen ---------- */
  // Voorlezen gaat via start/spraak.js (Spraak), dat om de valkuilen van tablets heen werkt. Zit die er niet
  // (een heel oud filmpje), dan lichten de wolkjes alleen op.
  const spraak = () => !!(window.Spraak && Spraak.kan);
  let beurt = 0; // telt op bij elke nieuwe dia: wat nog liep, stopt dan
  const schoon = t => String(t == null ? '' : t).replace(/\p{Extended_Pictographic}|\u{FE0F}|\u{200D}|…/gu, ' ').replace(/\s+/g, ' ').trim();
  const leesduur = t => 900 + schoon(t).length * 75;
  // Wachten, maar niet langer dan de dia er is. Geeft false als er intussen iets anders aan de beurt is.
  function wacht(ms, mijn, vasteTijd = false) {
    return new Promise(klaar => {
      const tot = performance.now() + ms * (!vasteTijd && v && v.rustig ? 1.4 : 1);
      const iv = setInterval(() => {
        if (mijn !== beurt || !v) { clearInterval(iv); klaar(false); } else if (performance.now() >= tot) { clearInterval(iv); klaar(true); }
      }, 40);
    });
  }
  // Leest een tekst voor. Kan dat niet (geen spraak, of voorlezen staat uit), dan wacht hij zo lang als lezen duurt.
  function zeg(tekst, stem, mijn) {
    const t = schoon(tekst), duur = leesduur(t); if (!t) return wacht(300, mijn);
    if (geluid() && v.data.music && !v.muted) MUSIC.duck(duur / 1000);
    if (!v.lees || !spraak()) return wacht(duur, mijn);
    return new Promise(klaar => {
      let af = false; const t0 = performance.now(), s = stem || {};
      const einde = ok => { if (af) return; af = true; clearInterval(iv); klaar(ok && mijn === beurt && !!v); };
      const iv = setInterval(() => { if (mijn !== beurt || !v) { Spraak.stop(); einde(false); } }, 100);
      // Was het wel heel snel klaar? Dan klonk er niets (geen stem op dit apparaat): geef toch de tijd om te lezen.
      const klaarMetLezen = () => { const dt = performance.now() - t0; if (dt < duur * 0.45) wacht(duur - dt, mijn).then(einde); else einde(true); };
      const bezig = Spraak.zeg(t, { pitch: Math.max(0.1, Math.min(2, s.hoog || 1)), rate: (s.snel || 1) * (v.rustig ? 0.75 : 0.92), volume: s.zacht, klaar: klaarMetLezen });
      if (!bezig) klaarMetLezen();
    });
  }
  function vakkenNu() {
    const s = v.slides[v.i]; if (!s || (s.kind !== 'panel' && s.kind !== 'page')) return [];
    const ps = v.data.pages[s.pi].panels;
    return s.kind === 'panel' ? [ps[s.j]] : ps;
  }
  // De beurten van de dia die nu te zien is: [{ n: vakje in de svg, b: beurt }]
  const beurtenNu = () => vakkenNu().flatMap(p => (p.beurten || []).map(b => ({ n: p.n, b })));
  const sleutel = (n, id) => n + '|' + id;

  // De bewegingen lopen naast het voorlezen. Elk vak heeft zijn eigen volgorde,
  // ook als je naar een heel blad kijkt. Een verdwenen wolkje betekent 'meteen'.
  function actiesNu(mijn) {
    const bijWolk = new Map(), lopend = [];
    for (const p of vakkenNu()) {
      if (!p.acties?.length) continue;
      const vak = $('slide').querySelector(`[data-panel="${p.n}"]`); if (!vak) continue;
      const elementen = new Map(Array.from(vak.querySelectorAll('[data-actie]'), el => [el.dataset.actie, el]));
      const wolken = new Set((p.beurten || []).map(b => b.id));
      const nu = [], na = [];
      for (const a of p.acties) {
        const el = elementen.get(a.id); if (!el) continue;
        const startActie = async () => {
          if (!v || beurt !== mijn) return;
          el.classList.remove('wacht');
          el.classList.add('speelt');
          // Een doorlopende beweging krijgt even de tijd voor de volgende
          // begint, maar blijft daarna bewegen. Een route stopt op het doel.
          if (!(a.duur > 0)) { await wacht(1500, mijn); return; }
          if (await wacht(a.duur * 1000, mijn, true)) el.classList.add('aangekomen');
        };
        if (a.wanneer === 'na') na.push(startActie);
        else if (wolken.has(a.wanneer)) {
          const k = sleutel(p.n, a.wanneer);
          if (!bijWolk.has(k)) bijWolk.set(k, []);
          bijWolk.get(k).push(startActie);
        } else nu.push(startActie);
      }
      async function volgorde() {
        if (nu.length) await Promise.all(nu.map(doe => doe()));
        else if (na.length) await wacht(1500, mijn);
        for (const doe of na) {
          if (!v || beurt !== mijn) return;
          await doe();
        }
      }
      lopend.push(volgorde());
    }
    return { bijWolk, lopend };
  }
  // Zet in de tekening wat de reeks nu wil: wat nog wacht, wat net kwam, wat wordt voorgelezen en wie er praat.
  function pas() {
    if (!v) return; const box = $('slide'), r = v.reeks;
    for (const x of beurtenNu()) {
      const el = box.querySelector(`[data-panel="${x.n}"] .item[data-id="${x.b.id}"]`); if (!el) continue;
      const k = sleutel(x.n, x.b.id);
      el.classList.toggle('kw', !!r && r.verberg && !r.getoond.has(k));
      el.classList.toggle('kt', !!r && r.nieuw === k);
      el.classList.toggle('ks', !!r && r.leest === k);
    }
    box.querySelectorAll('.item.kp').forEach(el => el.classList.remove('kp'));
    if (r && r.praat) { const [n, id] = r.praat.split('|'), el = box.querySelector(`[data-panel="${n}"] .item[data-id="${id}"]`); if (el) el.classList.add('kp'); }
  }
  function stopReeks() {
    beurt++;
    if (spraak()) Spraak.stop();
    v.reeks = null;
  }
  // Zonder automatisch afspelen blijft alle tekst zichtbaar. Bewegingen bij een
  // wolkje volgen wel de leesvolgorde, zonder de stem of automatisch doorbladeren.
  function start() {
    stopReeks();
    $('slide').classList.remove('pauze');
    v.reeksDia = v.slides[v.i];
    speel(beurt, v.reeksDia).catch(() => { });
  }
  async function speel(mijn, s) {
    if (s.kind === 'end') return;
    if (s.kind === 'title') {
      if (!v.speel || !v.meteen) return; // het losse filmpje wacht op de eerste tik
      if (!await wacht(500, mijn)) return;
      if (!await zeg([v.data.title || T('mijnStrip'), v.data.author ? T('door', { auteur: v.data.author }) : ''].filter(Boolean).join('. '), null, mijn)) return;
      if (!await wacht(700, mijn)) return;
    } else {
      const { bijWolk, lopend } = actiesNu(mijn);
      if (!v.speel && !bijWolk.size) return;
      const lijst = beurtenNu();
      v.reeks = { verberg: v.speel && s.kind === 'panel', getoond: new Set(), nieuw: null, leest: null, praat: null }; pas();
      if (!await wacht(lijst.length ? 900 : 600, mijn)) return;
      for (const x of lijst) {
        const k = sleutel(x.n, x.b.id), r = v.reeks;
        for (const doe of bijWolk.get(k) || []) lopend.push(doe());
        if (!v.speel) {
          if (bijWolk.has(k)) { r.leest = k; pas(); }
          if (!await wacht(leesduur(x.b.tekst), mijn)) return;
          if (r.leest) { r.leest = null; pas(); }
          continue;
        }
        r.getoond.add(k); r.nieuw = k; pas();
        if (x.b.soort === 'tekst') { if (!await wacht(1100, mijn)) return; continue; }
        if (!await wacht(250, mijn)) return;
        r.leest = k; r.praat = x.b.wie ? sleutel(x.n, x.b.wie) : null; pas();
        const ok = await zeg(x.b.tekst, x.b.stem, mijn);
        if (mijn !== beurt || !v) return;
        r.leest = r.praat = r.nieuw = null; pas();
        if (!ok || !await wacht(400, mijn)) return;
      }
      if (!v.speel) return;
      // Respecteer de normale leestijd én geef de laatste beweging tijd om te landen.
      const uitbewegen = Promise.all(lopend).then(() => wacht(250, mijn));
      await Promise.all([wacht(lijst.length ? 1600 : 3200, mijn), uitbewegen]);
    }
    if (mijn !== beurt || !v || !v.speel) return;
    if (v.alleenVak) {
      v.speel = false; v.dir = 0;
      if (geluid()) { MUSIC.stop(); SFX.stop(); }
      render();
    } else if (v.i < v.slides.length - 1) go(1);
  }

  function open(data, o = {}) {
    maak();
    v = { data, mode: o.mode || 'vakjes', i: 0, dir: 1, onClose: o.onClose || null, muted: !!o.muted, sfxOff: !!o.sfxOff, lastSnd: -1,
      speel: !!o.speel, lees: o.lees !== false, rustig: !!o.rustig, meteen: !!o.meteen, reeks: null, reeksDia: -1 };
    if (o.startVak && o.alleenVak) v.mode = 'vakjes';
    v.slides = slides(v.mode);
    if (o.startVak) {
      const { pi, n } = o.startVak;
      const i = v.slides.findIndex(s => s.pi === pi && (s.kind === 'page' || (s.kind === 'panel' && data.pages[pi].panels[s.j].n === n)));
      if (i >= 0) {
        if (o.alleenVak) { v.alleenVak = { n }; v.slides = [v.slides[i]]; }
        else v.i = i;
      }
    }
    root.classList.toggle('proef', !!v.alleenVak);
    root.classList.remove('dicht');
    if (o.fullscreen && root.requestFullscreen) root.requestFullscreen().catch(() => { });
    music();
    render();
  }
  function close() {
    if (!v) return; const k = v; v = null;
    beurt++; if (spraak()) Spraak.stop();
    if (geluid()) { MUSIC.stop(); SFX.stop(); }
    root.classList.add('dicht');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
    if (k.onClose) k.onClose({ muted: k.muted, sfxOff: k.sfxOff, speel: k.speel, lees: k.lees, rustig: k.rustig });
  }

  window.Kijker = { open, close, isOpen: () => !!v };
})();
