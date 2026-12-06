// Stripmaker – de kijker: een strip groot op het scherm, vakje voor vakje of blad voor blad, met muziek
// en geluidjes. Dezelfde code draait in de app (knop ▶️ Bekijken) en in de losse HTML die met de mail
// meegaat (export.js). Daarom gebruikt dit bestand niets van app.js: alleen MUSIC en SFX (als ze er zijn).
//
// Kijker.open(data, opties)
//   data   = { title, author, music, assets: { id: url }, pages: [{ W, H, svg, sounds: [..], panels: [{ r: {x,y,w,h}, sounds: [..] }] }] }
//            In svg staat "asset:<id>" waar een plaatje hoort; dat wordt hier vervangen door assets[id].
//   opties = { mode: 'vakjes' | 'blad', onClose: functie of null (null = geen sluitknop), fullscreen: true/false,
//              muted, sfxOff }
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
.kijker .vimg svg { width: 100%; height: 100%; display: block; filter: drop-shadow(0 10px 30px rgba(0,0,0,.5)); }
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
.kijker .vlabel { color: #fff; font-family: var(--lees, 'Andika', system-ui, sans-serif); font-size: 22px; min-width: 170px; text-align: center; }
@media (max-width: 700px) {
  .kijker .vbar { gap: 6px; padding: 6px 8px; justify-content: center; }
  .kijker .vspacer { flex-basis: 100%; height: 0; }
  .kijker .vbtn { font-size: 22px; padding: 6px 16px; min-height: 46px; }
  .kijker .vbtn.small { font-size: 14px; padding: 6px 10px; min-height: 40px; }
  .kijker .vlabel { font-size: 18px; min-width: 120px; }
  .kijker .vt3 { font-size: 16px; margin-top: 24px; }
}`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f = n => Math.round(n * 10) / 10;
  const geluid = () => window.SFX && window.MUSIC;

  let root = null, $ = null, v = null; // v = de kijker die nu open is

  function maak() {
    if (root) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'kijker dicht';
    root.innerHTML = `<div class="vslide" data-k="slide"></div>
      <div class="vbar">
        <button class="vbtn" data-v="prev" data-k="prev">◀</button>
        <span class="vlabel" data-k="label"></span>
        <button class="vbtn" data-v="next" data-k="next">▶</button>
        <span class="vspacer"></span>
        <button class="vbtn small" data-v="sfx" data-k="sfx"></button>
        <button class="vbtn small" data-v="mute" data-k="mute"></button>
        <button class="vbtn small" data-v="mode" data-k="mode"></button>
        <button class="vbtn small" data-v="fs" data-k="fs">${esc(T('grootScherm'))}</button>
        <button class="vbtn small" data-v="close" data-k="close">${esc(T('sluiten'))}</button>
      </div>`;
    document.body.appendChild(root);
    $ = k => root.querySelector(`[data-k="${k}"]`);
    root.addEventListener('click', e => {
      if (!v) return;
      const b = e.target.closest('button'); if (!b) { const x = e.clientX / window.innerWidth; go(x < 0.3 ? -1 : 1); return; }
      const a = b.dataset.v;
      if (a === 'prev') go(-1); else if (a === 'next') go(1);
      else if (a === 'close') close();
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
    v.i = n; v.dir = d; render();
  }
  const pageSvg = pi => { // de svg van een blad, met de plaatjes erin
    const p = v.data.pages[pi];
    if (p._svg == null) p._svg = p.svg.replace(/(href=")asset:([A-Za-z0-9_-]+)"/g, (m, a, id) => a + esc(v.data.assets[id] || '') + '"');
    return p._svg;
  };

  function render() {
    const d = v.data, s = v.slides[v.i], box = $('slide');
    let h = '';
    if (s.kind === 'title') h = `<div class="vtitle"><div class="vt1">${esc(d.title || T('mijnStrip'))}</div>${d.author ? `<div class="vt2">${esc(T('door', { auteur: d.author }))}</div>` : ''}<div class="vt3">${esc(T('begin'))}</div></div>`;
    else if (s.kind === 'end') h = `<div class="vtitle"><div class="vt1">${esc(T('einde'))}</div><div class="vt2">🎉 👏 🎉</div><div class="vt3"><button class="vbtn" data-v="again">${esc(T('nogEenKeer'))}</button>${v.onClose ? ` <button class="vbtn" data-v="close">${esc(T('terugNaarMaken'))}</button>` : ''}</div></div>`;
    else {
      const page = d.pages[s.pi], W = page.W, H = page.H;
      const vb = s.kind === 'panel' ? `${f(s.r.x - 6)} ${f(s.r.y - 6)} ${f(s.r.w + 12)} ${f(s.r.h + 12)}` : `0 0 ${W} ${H}`;
      const svg = pageSvg(s.pi).replace(/viewBox="[^"]*" width="[^"]*" height="[^"]*"/, `viewBox="${vb}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"`);
      const vw = s.kind === 'panel' ? s.r.w + 12 : W, vh = s.kind === 'panel' ? s.r.h + 12 : H;
      const cs = getComputedStyle(box), px = n => parseFloat(cs[n]) || 0;
      const aw = (box.clientWidth - px('paddingLeft') - px('paddingRight')) * 0.98, ah = (box.clientHeight - px('paddingTop') - px('paddingBottom')) * 0.98, k = Math.min(aw / vw, ah / vh);
      h = `<div class="vimg" style="width:${Math.floor(vw * k)}px;height:${Math.floor(vh * k)}px">${svg}</div>`;
    }
    box.innerHTML = h;
    box.classList.remove('in-l', 'in-r'); if (v.dir) { void box.offsetWidth; box.classList.add(v.dir < 0 ? 'in-l' : 'in-r'); }
    const total = v.slides.length - 2, cur = Math.min(Math.max(v.i, 0), total);
    $('label').textContent = s.kind === 'panel' ? T('vakje', { nr: cur, totaal: total }) : s.kind === 'page' ? T('blad', { nr: s.pi + 1, totaal: d.pages.length }) : T(s.kind === 'title' ? 'labelBegin' : 'labelEinde');
    $('prev').disabled = v.i === 0; $('next').disabled = v.i === v.slides.length - 1;
    $('mute').textContent = T(v.muted ? 'muziekAan' : 'muziekUit'); $('mute').style.display = d.music && geluid() ? '' : 'none';
    $('sfx').textContent = T(v.sfxOff ? 'geluidjesAan' : 'geluidjesUit'); $('sfx').style.display = geluid() ? '' : 'none';
    $('mode').textContent = T(v.mode === 'vakjes' ? 'heleBlad' : 'vakjeVoorVakje');
    $('close').style.display = v.onClose ? '' : 'none';
    $('fs').style.display = !v.onClose && document.fullscreenEnabled ? '' : 'none';
    $('fs').textContent = T(document.fullscreenElement ? 'kleinScherm' : 'grootScherm');
    sounds(s);
  }

  function open(data, o = {}) {
    maak();
    v = { data, mode: o.mode || 'vakjes', i: 0, dir: 1, onClose: o.onClose || null, muted: !!o.muted, sfxOff: !!o.sfxOff, lastSnd: -1 };
    v.slides = slides(v.mode);
    root.classList.remove('dicht');
    if (o.fullscreen && root.requestFullscreen) root.requestFullscreen().catch(() => { });
    music();
    render();
  }
  function close() {
    if (!v) return; const k = v; v = null;
    if (geluid()) { MUSIC.stop(); SFX.stop(); }
    root.classList.add('dicht');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
    if (k.onClose) k.onClose({ muted: k.muted, sfxOff: k.sfxOff });
  }

  window.Kijker = { open, close, isOpen: () => !!v };
})();
