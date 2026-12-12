// Raadsels – browserkant. Alle puzzels en antwoorden staan op de server (api.js); hier wordt alleen getekend,
// gesleept en een antwoord opgestuurd. Of het goed is, zegt de server.
'use strict';
const $ = s => document.querySelector(s);
const esc = Teken.esc;
let overzicht = null;   // werelden, sterren, lampjes
let huidig = null;      // de puzzel van nu (zoals de server hem gaf)
let bord = null;        // het bord van nu: { antwoord(), opnieuw(), hint(h) }
let bezig = false;      // wacht op de server

async function api(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch { }
  if (r.status === 401) { location.href = '../'; throw new Error('401'); }
  if (!r.ok) { const e = new Error(j.error || tr('raadsels.fout.algemeen')); e.status = r.status; e.wacht = j.wacht; e.hintOver = j.hintOver; throw e; }
  return j;
}

/* ---------- voorlezen, geluidjes, meldingen ---------- */
// via Spraak (../spraak.js): één plek die ook op tablets werkt
function spreek(t) { if (window.Spraak) Spraak.zeg(t, { rate: 0.9, pitch: 1 }); }
let audio = null;
function toon(noten, soort = 'sine') {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const nu = audio.currentTime;
    noten.forEach(([f, t, d], i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = soort; o.frequency.value = f; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, nu + t); g.gain.exponentialRampToValueAtTime(0.18, nu + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, nu + t + d);
      o.start(nu + t); o.stop(nu + t + d + 0.05);
    });
  } catch { }
}
const geluid = {
  goed: () => toon([[523, 0, .18], [659, .12, .18], [784, .24, .18], [1047, .36, .4]], 'triangle'),
  fout: () => toon([[220, 0, .25], [180, .18, .35]], 'sine'),
  klik: () => toon([[880, 0, .06]], 'square'),
  leg: () => toon([[440, 0, .08], [660, .05, .08]], 'triangle'),
};
let meldTimer = null;
function meld(tekst, soort = '') {
  const m = $('#melding');
  m.textContent = tekst; m.className = 'melding ' + soort;
  clearTimeout(meldTimer); meldTimer = setTimeout(() => m.classList.add('hidden'), 3500);
}

/* ---------- sterrenhemel ---------- */
(function sterrenhemel() {
  const h = $('#sterrenhemel'); let html = '';
  for (let i = 0; i < 70; i++) {
    const x = (Math.sin(i * 91.7) * .5 + .5) * 100, y = (Math.cos(i * 37.3) * .5 + .5) * 100, o = .2 + ((i * 7) % 10) / 14;
    html += `<i style="left:${x}vw;top:${y}vh;opacity:${o};animation-delay:${(i % 9) * .4}s"></i>`;
  }
  h.innerHTML = html;
})();

/* ---------- bovenbalk ---------- */
document.querySelectorAll('.top [data-icoon]').forEach(el => { el.innerHTML = Schooltas.icoon(el.dataset.icoon); });

function balk() {
  if (!overzicht) return;
  $('#aantalSterren').textContent = overzicht.sterren;
  $('#aantalLampjes').textContent = overzicht.lampjes;
  $('#wie').textContent = `${overzicht.avatar || ''} ${overzicht.naam || ''}`.trim();
  $('#meekijken').classList.toggle('hidden', !overzicht.meekijken);
}
const wereldNaam = id => tr('raadsels.wereld.' + id + '.naam');
const wereldPlaatje = id => id === 'uil' ? '../schooltas/uil.svg' : 'werelden/' + encodeURIComponent(id) + '.svg';
const sterrenRij = (n, max = 3) => '⭐'.repeat(n) + `<span class="uit">${'⭐'.repeat(Math.max(0, max - n))}</span>`;

/* ---------- scherm 1: de werelden ---------- */
function wereldKnop(w) {
  const sterren = w.levels.reduce((a, l) => a + l.sterren, 0);
  const totaal = w.levels.length, max = 3 * totaal;
  const klaar = w.levels.filter(l => l.sterren > 0).length;
  const uitleg = w.open ? tr('raadsels.werelden.voortgang', { klaar, totaal }) : tr('raadsels.werelden.openBij', { aantal: w.nodig });
  return `<button class="wereld ${w.open ? '' : 'slot'}" data-w="${esc(w.id)}" ${w.open ? '' : 'aria-disabled="true"'}>
    <span class="prenten" aria-hidden="true">
      <img alt="" src="${wereldPlaatje(w.id)}">
      <span class="badge">${w.open ? Schooltas.icoon('star') + sterren + '/' + max : Schooltas.icoon('lock')}</span>
    </span>
    <span class="nm">${esc(wereldNaam(w.id))}</span>
    <span class="info">${esc(uitleg)}</span>
    ${w.open ? `<span class="voorlezer">${esc(tr('raadsels.werelden.sterren', { aantal: sterren, max }))}</span>
      <span class="vg" aria-hidden="true">${w.levels.map(l => `<i class="${l.sterren ? 'v' : ''}"></i>`).join('')}</span>` : ''}
  </button>`;
}

async function werelden() {
  stopPuzzel();
  overzicht = await api('GET', 'api/overzicht');
  balk();
  $('#scherm').innerHTML = `<h1 class="kies">${esc(tr('raadsels.werelden.titel'))}</h1>
    <div class="werelden">${overzicht.werelden.map(wereldKnop).join('')}</div>`;
  $('#scherm').querySelectorAll('.wereld').forEach(b => b.onclick = () => {
    const w = overzicht.werelden.find(x => x.id === b.dataset.w);
    if (!w.open) { meld(tr('raadsels.werelden.slot', { aantal: w.nodig })); spreek(tr('raadsels.werelden.slot', { aantal: w.nodig })); return; }
    geluid.klik(); location.hash = w.id;
  });
}

/* ---------- scherm 2: de levels van een wereld ---------- */
function levelKnop(l) {
  const naam = tr('raadsels.levels.level', { nr: l.level });
  const score = l.sterren ? ', ' + tr('raadsels.werelden.sterren', { aantal: l.sterren, max: 3 }) : '';
  return `<button class="lvl ${l.open ? '' : 'dicht'} ${l.sterren ? 'klaar' : ''} ${l.bezig ? 'bezig' : ''}" data-l="${l.level}"
      ${l.open ? '' : 'aria-disabled="true"'} aria-label="${esc(naam + score)}">
      <span class="nr">${l.open ? l.level : Schooltas.icoon('lock')}</span>
      ${l.sterren ? `<span class="st">${Schooltas.icoon('star').repeat(l.sterren)}</span>` : ''}
    </button>`;
}

async function wereldScherm(id) {
  stopPuzzel();
  overzicht = await api('GET', 'api/overzicht');
  balk();
  const w = overzicht.werelden.find(x => x.id === id);
  if (!w || !w.open) { location.hash = ''; return; }
  const volgende = w.levels.find(l => l.open && !l.sterren);
  $('#scherm').innerHTML = `<div class="levels">
    <h1 class="kies">${esc(wereldNaam(w.id))}</h1>
    <p class="sub">${esc(tr('raadsels.wereld.' + w.id + '.uitleg'))}</p>
    <img alt="" src="${wereldPlaatje(w.id)}">
    <p class="volgende">${esc(volgende ? tr('raadsels.levels.verder', { nr: volgende.level }) : tr('raadsels.levels.allemaal'))}</p>
    <div class="pad">${w.levels.map(levelKnop).join('')}</div>
    <button class="knop klein" id="terug">${Schooltas.icoon('back')}${esc(tr('raadsels.knop.terug'))}</button>
  </div>`;
  $('#terug').onclick = () => { location.hash = ''; };
  $('#scherm').querySelectorAll('.lvl').forEach(b => b.onclick = () => {
    if (b.classList.contains('dicht')) { meld(tr('raadsels.levels.dicht')); return; }
    geluid.klik(); location.hash = `${id}/${b.dataset.l}`;
  });
}

/* ---------- scherm 3: een puzzel ---------- */
function stopPuzzel() { huidig = null; bord = null; clearTimeout(hintTimer); if (window.Spraak) Spraak.stop(); }

async function puzzelScherm(wereld, level) {
  overzicht = overzicht || await api('GET', 'api/overzicht');
  let p;
  try { p = await api('POST', 'api/start', { wereld, level }); }
  catch (e) { meld(e.message, 'fout'); location.hash = wereld; return; }
  toonPuzzel(p);
}

function opdrachtTekst(p) {
  const z = p.puzzel;
  if (p.soort === 'lucifers') return tr('raadsels.opdracht.lucifers', { aantal: z.zetten });
  if (p.soort === 'muntjes') return tr(z.stijl === 'kruis' ? 'raadsels.opdracht.kruisjes' : 'raadsels.opdracht.muntjes', { aantal: z.zetten });
  if (p.soort === 'rijtjes') return tr('raadsels.opdracht.rijtjes');
  if (p.soort === 'vreemd') return tr('raadsels.opdracht.vreemd');
  return z.tekst;
}

function toonPuzzel(p) {
  huidig = p;
  overzicht.lampjes = p.lampjes; balk();
  const w = overzicht.werelden.find(x => x.id === p.wereld);
  const uil = p.soort === 'uil';
  const sleep = p.soort === 'lucifers' || p.soort === 'muntjes';
  const opdracht = opdrachtTekst(p);
  $('#scherm').innerHTML = `
    <div class="stap"><button class="knop klein" id="terug">${esc(tr('raadsels.knop.levels'))}</button>
      <span>${esc(w.icoon)} <b>${esc(wereldNaam(w.id))}</b> · ${esc(tr('raadsels.levels.vanTien', { nr: p.level }))} ·
      <span class="sterren" id="sterrenNu" title="${esc(tr('raadsels.puzzel.sterrenNu'))}">${sterrenRij(p.sterrenNu)}</span></span></div>
    <section class="kaart ${uil ? 'uilkaart' : ''}">
      ${uil ? `<div class="uilrij"><div class="uilfiguur" aria-hidden="true">🦉</div><button class="bel" id="voorlees">🔊 ${esc(opdracht)}</button></div>`
            : `<div class="opdr"><button class="spk" id="voorlees" aria-label="${esc(tr('raadsels.knop.voorlezen'))}">🔊</button><span>${esc(opdracht)}</span></div>`}
      <div id="bord"></div>
      <div id="hints" class="hints"></div>
      <div class="voet">
        ${sleep ? `<button class="knop" id="opnieuw">${esc(tr('raadsels.knop.opnieuw'))}</button>` : ''}
        <button class="knop geel" id="hint"></button>
        <button class="knop groen groot" id="klaar">${esc(tr('raadsels.knop.klaar'))}</button>
      </div>
    </section>`;
  $('#terug').onclick = () => { location.hash = p.wereld; };
  $('#voorlees').onclick = () => spreek(opdracht + (p.puzzel.opties && p.soort !== 'rijtjes' && p.puzzel.opties[0].item.naam ? ' ' + p.puzzel.opties.map(o => o.item.naam).join(', ') + '?' : ''));
  const maak = { lucifers: lucifersBord, muntjes: muntjesBord }[p.soort] || keuzeBord;
  bord = maak(p.puzzel, $('#bord'), p);
  if (bord.opnieuw && $('#opnieuw')) $('#opnieuw').onclick = () => { bord.opnieuw(); geluid.klik(); };
  $('#klaar').onclick = stuurAntwoord;
  $('#hint').onclick = vraagHint;
  p.hints.forEach(h => toonHint(h, false));
  zetHintOver(p.hintOver);
}

// De hintknop: eerst zelf proberen. De server bepaalt wanneer een hint mag (na een foute poging of na even
// nadenken); hier tellen we alleen af zodat het kind ziet dat de uil nog even wacht.
let hintTimer = null, hintVanaf = 0;
function zetHintOver(tellen) { hintVanaf = Date.now() + (tellen || 0) * 1000; hintKnop(); }
const hintTellen = () => Math.max(0, Math.ceil((hintVanaf - Date.now()) / 1000));
function hintKnop() {
  clearTimeout(hintTimer);
  const k = $('#hint'); if (!k || !huidig) return;
  const op = huidig.hints.length >= huidig.maxHints, n = hintTellen(), leeg = overzicht.lampjes < 1;
  k.disabled = op || overzicht.meekijken;
  k.classList.toggle('slaapt', !op && (n > 0 || leeg));
  k.innerHTML = esc(op ? tr('raadsels.knop.geenHints') : leeg ? tr('raadsels.knop.lampjesOp') : n > 0 ? tr('raadsels.knop.hintStraks', { tellen: n }) : tr('raadsels.knop.hint'));
  if (!op && !leeg && n > 0) hintTimer = setTimeout(hintKnop, 1000);
}

function toonHint(h, nieuw = true) {
  const d = document.createElement('div');
  d.className = 'hint'; d.innerHTML = `💡 ${esc(h.tekst)}`;
  $('#hints').appendChild(d);
  if (bord && bord.hint) bord.hint(h);
  if (nieuw) spreek(h.tekst);
}

async function vraagHint() {
  if (bezig || !huidig) return;
  if (overzicht.lampjes < 1) { meld(tr('raadsels.fout.geenLampjes')); spreek(tr('raadsels.fout.geenLampjes')); return; }
  if (hintTellen() > 0) { meld(tr('raadsels.puzzel.eerstZelf')); spreek(tr('raadsels.puzzel.eerstZelf')); return; }
  bezig = true;
  try {
    const r = await api('POST', 'api/hint', { wereld: huidig.wereld, level: huidig.level });
    overzicht.lampjes = r.lampjes; balk();
    huidig.hints.push(r.hint);
    toonHint(r.hint);
    zetHintOver(r.hintOver);
  } catch (e) { if (e.hintOver) zetHintOver(e.hintOver); meld(e.message, 'fout'); }
  finally { bezig = false; }
}

async function stuurAntwoord() {
  if (bezig || !huidig || !bord) return;
  if (overzicht.meekijken) { meld(tr('raadsels.meekijken')); return; }
  const antwoord = bord.antwoord();
  if (antwoord == null) { meld(tr(huidig.puzzel.opties ? 'raadsels.puzzel.kiesEerst' : 'raadsels.puzzel.verlegEerst')); return; }
  bezig = true;
  const { wereld, level } = huidig;
  try {
    const r = await api('POST', 'api/antwoord', { wereld, level, antwoord });
    if (r.goed) { geluid.goed(); overzicht.lampjes = r.lampjes; overzicht.sterren = r.totaal; balk(); return succes(r); }
    geluid.fout();
    $('#bord').classList.remove('schud'); void $('#bord').offsetWidth; $('#bord').classList.add('schud');
    if (r.nieuw) {
      toonPuzzel(r.nieuw);
      meld(tr('raadsels.puzzel.nieuweVariant'), 'fout'); spreek(tr('raadsels.puzzel.nieuweVariant'));
    } else {
      huidig.fout = r.fout; huidig.sterrenNu = r.sterrenNu;
      $('#sterrenNu').innerHTML = sterrenRij(r.sterrenNu);
      if (bord.fout) bord.fout(antwoord);
      meld(tr('raadsels.puzzel.nietGoed'), 'fout'); spreek(tr('raadsels.puzzel.nietGoed'));
      zetHintOver(0);
    }
    if (r.wacht > 0) wachten(r.wacht);
  } catch (e) {
    if (e.status === 429 && e.wacht) wachten(e.wacht); else meld(e.message, 'fout');
  } finally { bezig = false; }
}

// Even wachten: na een paar keer fout op een rij (de server bepaalt hoe lang).
function wachten(tellen) {
  const o = $('#overlay');
  let n = tellen;
  const teken = () => { o.innerHTML = `<div class="dialoog wacht"><div class="groot-ic">🦉</div><h2>${esc(tr('raadsels.wacht.titel'))}</h2>
    <p>${esc(tr('raadsels.wacht.tekst'))}</p><div class="teller">${n}</div></div>`; };
  teken(); o.classList.remove('hidden');
  spreek(tr('raadsels.wacht.titel') + ' ' + tr('raadsels.wacht.tekst'));
  const t = setInterval(() => { n--; if (n <= 0) { clearInterval(t); o.classList.add('hidden'); o.innerHTML = ''; } else teken(); }, 1000);
}

function succes(r) {
  const o = $('#overlay');
  const confetti = Array.from({ length: 40 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${Object.values(Teken.KLEUR)[i % 6]};animation-delay:${(i % 10) * .08}s;animation-duration:${1.6 + (i % 5) * .3}s"></i>`).join('');
  o.innerHTML = `<div class="confetti" aria-hidden="true">${confetti}</div>
    <div class="dialoog succes"><div class="groot-ic">🎉</div><h2>${esc(tr('raadsels.succes.titel'))}</h2>
    <div class="grote-sterren">${sterrenRij(r.sterren)}</div>
    ${r.zelf ? `<p class="zelf">${esc(tr('raadsels.succes.zelf'))}</p>` : ''}
    ${r.lampjeErbij ? `<p class="lampje">${esc(tr('raadsels.succes.lampje'))}</p>` : ''}
    ${r.uitleg ? `<p class="uitleg">🦉 ${esc(r.uitleg)}</p>` : ''}
    <div class="voet">
      <button class="knop" id="naarLevels">${esc(tr('raadsels.knop.levels'))}</button>
      ${r.volgende ? `<button class="knop groen groot" id="volgende">${esc(tr('raadsels.knop.volgende'))}</button>` : ''}
    </div></div>`;
  o.classList.remove('hidden');
  spreek(tr('raadsels.succes.titel') + (r.zelf ? ' ' + tr('raadsels.succes.zelf') : '') + (r.uitleg ? ' ' + r.uitleg : ''));
  const dicht = () => { o.classList.add('hidden'); o.innerHTML = ''; };
  $('#naarLevels').onclick = () => { dicht(); location.hash = huidig ? huidig.wereld : ''; };
  if (r.volgende) $('#volgende').onclick = () => { dicht(); location.hash = `${r.volgende.wereld}/${r.volgende.level}`; };
}

/* ---------- slepen in een SVG ---------- */
function svgPunt(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}

/* ---------- bord: lucifers ---------- */
function lucifersBord(z, el) {
  const { plekken, vakken, breed } = Teken.lucPlekken(z.tokens);
  const start = new Set(z.aan);
  let aan = new Set(z.aan), gekozen = null, markeer = new Set();
  const midden = id => { const [x1, y1, x2, y2] = plekken[id]; return [(x1 + x2) / 2, (y1 + y2) / 2]; };
  const verlegd = s => [...s].filter(x => !start.has(x)).length;

  el.innerHTML = `<div class="tafel"><svg viewBox="-24 0 ${breed + 48} 175" class="lucsvg"></svg></div>
    <p class="teller" id="teller"></p>`;
  const svg = el.querySelector('svg');

  function teken() {
    let s = '';
    vakken.forEach((v, i) => { if (markeer.has(i)) s += `<rect x="${v.x - 16}" y="8" width="${v.w + 32}" height="158" rx="18" class="markeer"/>`; });
    vakken.forEach((v, i) => { if (v.t === '=') s += Teken.isgelijk(v.x); });
    for (const id of Object.keys(plekken)) if (!aan.has(id)) {
      const [x1, y1, x2, y2] = plekken[id];
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="leeg ${gekozen ? 'doel' : ''}"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="raak" data-leeg="${id}"/>`;
    }
    for (const id of aan) {
      const [x1, y1, x2, y2] = plekken[id];
      s += `<g class="stok ${gekozen === id ? 'gekozen' : ''}" data-stok="${id}">${Teken.lucifer(x1, y1, x2, y2)}<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="raak"/></g>`;
    }
    s += '<g id="zweef"></g>';
    svg.innerHTML = s;
    const n = z.zetten - verlegd(aan);
    el.querySelector('#teller').textContent = n > 0 ? tr('raadsels.lucifers.nog', { aantal: n }) : tr('raadsels.puzzel.tikKlaar');
  }
  function verleg(van, naar) {
    const nieuw = new Set(aan); nieuw.delete(van); nieuw.add(naar);
    if (verlegd(nieuw) > z.zetten) { meld(tr('raadsels.lucifers.teVeel', { aantal: z.zetten }), 'fout'); spreek(tr('raadsels.lucifers.teVeel', { aantal: z.zetten })); return false; }
    aan = nieuw; geluid.leg(); return true;
  }
  // Slepen of tikken: tik een lucifer en daarna een lege plek, of sleep hem erheen.
  let sleep = null;
  svg.addEventListener('pointerdown', e => {
    const st = e.target.closest('[data-stok]'), lg = e.target.closest('[data-leeg]');
    if (st) {
      sleep = { id: st.dataset.stok, x: e.clientX, y: e.clientY, beweegt: false };
      svg.setPointerCapture(e.pointerId); e.preventDefault();
    } else if (lg && gekozen) { verleg(gekozen, lg.dataset.leeg); gekozen = null; teken(); }
    else if (gekozen) { gekozen = null; teken(); }
  });
  svg.addEventListener('pointermove', e => {
    if (!sleep) return;
    if (!sleep.beweegt && Math.hypot(e.clientX - sleep.x, e.clientY - sleep.y) > 8) {
      sleep.beweegt = true; gekozen = sleep.id; teken();
      svg.querySelector(`[data-stok="${CSS.escape(sleep.id)}"]`).classList.add('weg');
    }
    if (sleep.beweegt) {
      const p = svgPunt(svg, e), [x1, y1, x2, y2] = plekken[sleep.id], [mx, my] = midden(sleep.id);
      svg.querySelector('#zweef').innerHTML = `<g transform="translate(${p.x - mx},${p.y - my})" class="zwevend">${Teken.lucifer(x1, y1, x2, y2)}</g>`;
    }
  });
  const los = e => {
    if (!sleep) return;
    const s = sleep; sleep = null;
    if (!s.beweegt) { gekozen = gekozen === s.id ? null : s.id; teken(); if (gekozen) geluid.klik(); return; }
    const p = svgPunt(svg, e);
    let best = null, afstand = 46;
    for (const id of Object.keys(plekken)) if (!aan.has(id)) { const [mx, my] = midden(id); const d = Math.hypot(p.x - mx, p.y - my); if (d < afstand) { afstand = d; best = id; } }
    if (best) verleg(s.id, best);
    gekozen = null; teken();
  };
  svg.addEventListener('pointerup', los);
  svg.addEventListener('pointercancel', () => { sleep = null; gekozen = null; teken(); });
  teken();
  return {
    antwoord: () => (verlegd(aan) ? [...aan] : null),
    opnieuw: () => { aan = new Set(z.aan); gekozen = null; teken(); },
    hint: h => { (h.markeer || []).forEach(i => markeer.add(i)); teken(); },
  };
}

/* ---------- bord: muntjes ---------- */
function muntjesBord(z, el) {
  const P = (x, y) => Teken.roosterPunt(z.rooster, x, y);
  const k = ([x, y]) => x + ',' + y;
  const startSet = new Set(z.start.map(k));
  let munten = z.start.map(p => p.slice()), gekozen = null, hintMunt = null, hintPlek = null;
  const plekken = [];
  for (let y = 0; y < z.veld.hoog; y++) for (let x = 0; x < z.veld.breed; x++) if (z.rooster !== 'hex' || (x + y) % 2 === 0) plekken.push([x, y]);
  const [bw, bh] = P(z.veld.breed - 1, z.veld.hoog - 1).map(v => v + 48);
  const verschoven = l => l.filter(p => !startSet.has(k(p))).length;

  // Het voorbeeld: de doelvorm, klein.
  const dmx = Math.max(...z.doel.map(p => P(...p)[0])) + 48, dmy = Math.max(...z.doel.map(p => P(...p)[1])) + 48;
  el.innerHTML = `<div class="muntenveld ${z.rooster !== 'hex' && z.veld.breed >= 9 ? 'lang' : ''}">
      <div class="laken"><svg viewBox="0 0 ${bw} ${bh}" class="muntsvg"></svg></div>
      <div class="voorbeeld"><b>${esc(tr('raadsels.muntjes.voorbeeld'))}</b>
        <svg viewBox="0 0 ${dmx} ${dmy}" class="doelsvg">${Teken.muntDefs}${z.doel.map(p => { const [x, y] = P(...p); return z.stijl === 'kruis' ? `<rect x="${x - 36}" y="${y - 36}" width="72" height="72" rx="15" class="doelmunt kruis"/>` : `<circle cx="${x}" cy="${y}" r="36" class="doelmunt"/>`; }).join('')}</svg>
        <p class="teller" id="teller"></p></div></div>`;
  const svg = el.querySelector('.muntsvg');
  function teken() {
    let s = Teken.muntDefs;
    for (const p of plekken) { const [x, y] = P(...p); s += `<circle cx="${x}" cy="${y}" r="7" class="stip ${gekozen != null ? 'doel' : ''}" data-plek="${k(p)}"/><circle cx="${x}" cy="${y}" r="40" class="raak" data-plek="${k(p)}"/>`; }
    if (hintPlek) { const [x, y] = P(...hintPlek); s += `<circle cx="${x}" cy="${y}" r="40" class="hintplek"/>`; }
    munten.forEach((m, i) => {
      const [x, y] = P(...m);
      const pulse = hintMunt && k(hintMunt) === k(m) ? 'pulse' : '';
      s += `<g data-munt="${i}" class="munt ${gekozen === i ? 'gekozen' : ''} ${pulse}">${Teken.munt(z.stijl, x, y)}</g>`;
    });
    s += '<g id="zweef"></g>';
    svg.innerHTML = s;
    const n = z.zetten - verschoven(munten);
    el.querySelector('#teller').textContent = n > 0 ? tr('raadsels.muntjes.nog', { aantal: n }) : tr('raadsels.puzzel.tikKlaar');
  }
  function verschuif(i, plek) {
    if (munten.some(m => k(m) === k(plek))) return false;
    const nieuw = munten.map((m, j) => (j === i ? plek.slice() : m));
    if (verschoven(nieuw) > z.zetten) { meld(tr('raadsels.muntjes.teVeel', { aantal: z.zetten }), 'fout'); spreek(tr('raadsels.muntjes.teVeel', { aantal: z.zetten })); return false; }
    munten = nieuw; geluid.leg(); return true;
  }
  let sleep = null;
  svg.addEventListener('pointerdown', e => {
    const m = e.target.closest('[data-munt]'), pl = e.target.closest('[data-plek]');
    if (m) { sleep = { i: +m.dataset.munt, x: e.clientX, y: e.clientY, beweegt: false }; svg.setPointerCapture(e.pointerId); e.preventDefault(); }
    else if (pl && gekozen != null) { verschuif(gekozen, pl.dataset.plek.split(',').map(Number)); gekozen = null; teken(); }
  });
  svg.addEventListener('pointermove', e => {
    if (!sleep) return;
    if (!sleep.beweegt && Math.hypot(e.clientX - sleep.x, e.clientY - sleep.y) > 8) { sleep.beweegt = true; gekozen = sleep.i; teken(); svg.querySelector(`[data-munt="${sleep.i}"]`).classList.add('weg'); }
    if (sleep.beweegt) { const p = svgPunt(svg, e); svg.querySelector('#zweef').innerHTML = `<g class="zwevend">${Teken.munt(z.stijl, p.x, p.y)}</g>`; }
  });
  svg.addEventListener('pointerup', e => {
    if (!sleep) return;
    const s = sleep; sleep = null;
    if (!s.beweegt) { gekozen = gekozen === s.i ? null : s.i; teken(); if (gekozen != null) geluid.klik(); return; }
    const p = svgPunt(svg, e);
    let best = null, afstand = 50;
    for (const pl of plekken) { const [x, y] = P(...pl); const d = Math.hypot(p.x - x, p.y - y); if (d < afstand) { afstand = d; best = pl; } }
    if (best) verschuif(s.i, best);
    gekozen = null; teken();
  });
  svg.addEventListener('pointercancel', () => { sleep = null; gekozen = null; teken(); });
  teken();
  return {
    antwoord: () => (verschoven(munten) ? munten.map(m => m.slice()) : null),
    opnieuw: () => { munten = z.start.map(p => p.slice()); gekozen = null; teken(); },
    hint: h => { if (h.muntje) hintMunt = h.muntje; if (h.plek) hintPlek = h.plek; teken(); },
  };
}

/* ---------- bord: kiezen (rijtjes, wie hoort er niet bij, de uil) ---------- */
function keuzeBord(z, el, p) {
  let gekozen = null; const fout = new Set(), weg = new Set();
  (p.hints || []).forEach(h => (h.weg || []).forEach(id => weg.add(id)));
  const optieHtml = o => `<button class="optie ${p.soort}" data-id="${o.id}" aria-label="${esc(naamVan(o.item))}">
      ${Teken.item(o.item, p.soort === 'uil' || p.soort === 'vreemd' ? 110 : 96)}${o.item.naam ? `<span class="label">${esc(o.item.naam)}</span>` : ''}</button>`;
  el.innerHTML = (p.soort === 'rijtjes'
    ? `<div class="rij">${z.rij.map(it => it ? `<div class="vak">${Teken.item(it, 80)}</div>` : '<div class="vak vraag" id="vraag">?</div>').join('')}</div>` : '')
    + `<div class="opties ${p.soort}">${z.opties.map(optieHtml).join('')}</div>`;
  function teken() {
    el.querySelectorAll('.optie').forEach(b => {
      const id = b.dataset.id;
      b.classList.toggle('gekozen', id === gekozen);
      b.classList.toggle('fout', fout.has(id));
      b.classList.toggle('weg', weg.has(id));
      b.disabled = fout.has(id) || weg.has(id);
    });
    const v = el.querySelector('#vraag');
    if (v) { const o = z.opties.find(x => x.id === gekozen); v.innerHTML = o ? Teken.item(o.item, 80) : '?'; v.classList.toggle('gevuld', !!o); }
  }
  el.querySelectorAll('.optie').forEach(b => {
    b.onclick = () => { gekozen = b.dataset.id; geluid.klik(); teken(); const o = z.opties.find(x => x.id === gekozen); if (o.item.naam) spreek(o.item.naam); };
  });
  teken();
  return {
    antwoord: () => gekozen,
    fout: id => { fout.add(id); gekozen = null; teken(); },
    hint: h => { (h.weg || []).forEach(id => { weg.add(id); if (gekozen === id) gekozen = null; }); teken(); },
  };
}
function naamVan(it) {
  if (it.naam) return it.naam;
  if (it.n != null) return String(it.n);
  if (it.s != null) return tr('raadsels.stippen', { aantal: it.s });
  return [it.k && tr('raadsels.kleur.' + it.k), it.v && tr('raadsels.vorm.' + it.v)].filter(Boolean).join(' ');
}

/* ---------- navigatie: #, #wereld, #wereld/level ---------- */
async function route() {
  const [w, l] = decodeURIComponent(location.hash.slice(1)).split('/');
  $('#overlay').classList.add('hidden');
  try {
    if (!w) await werelden();
    else if (!l) await wereldScherm(w);
    else await puzzelScherm(w, Number(l));
  } catch (e) { if (e.message !== '401') $('#scherm').innerHTML = `<p class="fouttekst">${esc(e.message)}</p>`; }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
route();
