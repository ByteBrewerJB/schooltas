// Knikkerbaan – browserkant: de kaart met opdrachten, het bouwbord en het bewaren van eigen banen.
// natuur.js rekent uit hoe de knikker rolt, teken.js en bos.js tekenen, levels.js heeft de opdrachten.
// Adressen: #3 = opdracht 3, #bouw = nieuwe eigen baan, #baan=<id> = een bewaarde baan, leeg = de kaart.
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STIL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SOORTEN = ['plank', 'bocht', 'veer', 'lus', 'molen', 'wind', 'bel'];
const DRAAIBAAR = { bocht: 225, veer: -90, wind: 0 };       // waar het draairondje zit, in graden vanaf h
const DRAAIVER = { bocht: 88, veer: 92, wind: 104 };
const MAX_STUKKEN = 60, MAX_KNIKKERS = 8, LANGST = 340, KORTST = 70;
const kopie = x => JSON.parse(JSON.stringify(x));
const klem = (v, a, b) => Math.max(a, Math.min(b, v));

let O = null;      // overzicht van de server: sterren, welke opdracht open is, eigen banen
let V = null;      // het bord dat nu open is (null op de kaart)
let K = { s: 1, ox: 0, oy: 0 }; // schaal en plek van het speelveld op het scherm
const onthouden = {}; // wat je bij een opdracht had neergelegd, zolang de pagina open is

async function api(method, url, body, extra) {
  let r;
  // Na een kwart minuut zonder antwoord geven we het op: dan is er wel wifi, maar geen internet.
  try { r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined, ...extra }); } catch { throw new Error(tr('knikker.fout.internet')); }
  let j = {}; try { j = await r.json(); } catch { }
  if (r.status === 401) { location.href = '../'; throw new Error('401'); }
  if (!r.ok) { const e = new Error(j.error || tr('knikker.fout.algemeen')); e.status = r.status; throw e; }
  return j;
}

/* ---------- bovenbalk, meldingen, achtergrond ---------- */
$('#verlopen').innerHTML = Teken.verlopen;
$('#naarSchool').insertAdjacentHTML('afterbegin', Schooltas.icoon('home'));
$('#naarKaart').insertAdjacentHTML('afterbegin', Schooltas.icoon('back'));
$('#pilSterren').insertAdjacentHTML('afterbegin', Schooltas.icoon('star'));
$('#naarKaart').onclick = () => { location.hash = ''; };
function geluidKnop() { const k = $('#knopGeluid'); k.innerHTML = Schooltas.icoon(Geluid.aan ? 'volume' : 'mute'); k.setAttribute('aria-pressed', Geluid.aan); }
$('#knopGeluid').onclick = () => { Geluid.wissel(); geluidKnop(); Geluid.klik(); };
geluidKnop();
let meldTimer = null;
function meld(tekst) { const m = $('#melding'); m.textContent = tekst; m.classList.remove('hidden'); clearTimeout(meldTimer); meldTimer = setTimeout(() => m.classList.add('hidden'), 3500); }
function balk(titel) {
  $('#titel').textContent = titel;
  $('#aantalSterren').textContent = O.totaal;
  $('#wie').textContent = (O.avatar ? O.avatar + ' ' : '') + O.naam;
  $('#meekijken').classList.toggle('hidden', !O.meekijken);
  $('#naarSchool').classList.toggle('hidden', !!V); $('#naarKaart').classList.toggle('hidden', !V);
}
let bosNu = '';
function zetBos(naam) { if (naam === bosNu) return; bosNu = naam; $('#bos').innerHTML = Bos.maak(naam, STIL); document.body.dataset.wereld = naam; }
const wereldVan = id => ['dag', 'avond', 'nacht'][Math.floor((id - 1) / 5)] || 'dag';

// Past het speelveld (1000 x 800) in het scherm, met ruimte voor de doos en de bever. Het bos loopt overal door.
function meet() {
  const m = $('#scherm').getBoundingClientRect(), W = m.width, H = m.height;
  const staat = W / H < 1.22, laag = H < 430;
  document.body.dataset.stand = staat ? 'staat' : 'ligt';
  let s, ox, oy;
  if (V && staat) {
    const onder = $('.onder') ? $('.onder').offsetHeight + 6 : 190;
    s = Math.min((W - 8) / Natuur.B, (H - onder - 6) / Natuur.H);
    ox = (W - s * Natuur.B) / 2; oy = Math.max(4, (H - onder - s * Natuur.H) * .5);
  } else {
    s = Math.min((W - (V ? 250 : 0)) / Natuur.B, (H - 4) / Natuur.H);
    const over = W - s * Natuur.B, links = V ? klem(over * .4, laag && V.vrij ? 112 : laag ? 96 : 100, 230) : over / 2; // laag en vrij: twee rijtjes onderdelen
    ox = links; oy = H - s * Natuur.H;
    document.body.style.setProperty('--links', Math.max(0, links - 14) + 'px');
    document.body.style.setProperty('--rechts', Math.max(0, over - links - 14) + 'px');
  }
  K = { s, ox, oy, W, H };
  $('#bos').setAttribute('viewBox', `${-ox / s} ${-(oy + m.top) / s} ${innerWidth / s} ${innerHeight / s}`);
  if (!V) return;
  $('#veld').setAttribute('viewBox', `${-ox / s} ${-oy / s} ${W / s} ${H / s}`);
  const c = $('#vonken'), p = Math.min(1.5, devicePixelRatio || 1);
  c.width = W * p; c.height = H * p;
  c.getContext('2d').setTransform(s * p, 0, 0, s * p, ox * p, oy * p);
  teken();
}

/* ---------- de kaart ---------- */
// De opdrachten liggen als knikkers op één lange baan van linksboven naar rechtsonder.
const RIJEN = [{ van: [70, 132], tot: [880, 172] }, { van: [900, 318], tot: [110, 358] }, { van: [84, 504], tot: [905, 544] }];
function kaartTekening() {
  const D = Teken, recht = r => `M${r.van.join(' ')}L${r.tot.join(' ')}`;
  const delen = [D.blok('M880 172A73 73 0 0 1 900 318', D.TURKOOIS), D.blok('M110 358A73 73 0 0 0 84 504', D.TURKOOIS), ...RIJEN.map(r => D.blok(recht(r), D.HOUT))];
  const palen = [[250, 146], [720, 170], [250, 356], [720, 332], [250, 516], [720, 538]].map(([x, y]) => D.lijn(`M${x} ${y}V602`, 13) + D.lijn(`M${x} ${y}V602`, 7, '#c58d58')).join('');
  return `<svg viewBox="0 0 1000 610" aria-hidden="true"><g opacity=".92">${palen}</g>${delen.map(d => d.achter).join('')}${delen.map(d => d.voor).join('')}</svg>`;
}
const sterRij = n => `<span class="sr">${[0, 1, 2].map(i => `<svg viewBox="-14 -14 28 28" aria-hidden="true"><path d="${Teken.ster5(0, 0, 12.5, 6.2)}" class="${i < n ? 'vol' : ''}"/></svg>`).join('')}</span>`;

function kaart() {
  sluitBord();
  zetBos(wereldVan(O.open));
  const bal = l => {
    const rij = Math.floor((l.id - 1) / 5), i = (l.id - 1) % 5, r = RIJEN[rij], t = [.13, .315, .5, .685, .87][i];
    const x = r.van[0] + (r.tot[0] - r.van[0]) * t, y = r.van[1] + (r.tot[1] - r.van[1]) * t - 47;
    const n = O.sterren[l.id], dicht = l.id > O.open, naam = tr('knikker.opdracht.' + l.id + '.naam');
    const label = dicht ? tr('knikker.kaart.dicht', { nr: l.id }) : tr('knikker.kaart.level', { nr: l.id, naam, sterren: n || 0 });
    return `<button class="bal${dicht ? ' dicht' : ''}${l.id === O.open && n === undefined ? ' nu' : ''}" data-op="${l.id}" style="left:${x / 10}%;top:${y / 6.1}%;--c:${Teken.KNIKKERS[(l.id - 1) % 6][0]}" aria-label="${esc(label)}" title="${esc(label)}">
      <span class="glas">${dicht ? Schooltas.icoon('lock') : `<b>${l.id}</b>`}</span>${n === undefined ? '' : sterRij(n)}</button>`;
  };
  const banen = O.banen.map(b => `<div class="baan"><button class="open" data-baan="${b.id}" aria-label="${esc(tr('knikker.kaart.open', { naam: b.naam }))}">${Teken.bordje(b)}<span>${esc(b.naam)}</span></button>
    <button class="wegknop" data-weg="${b.id}" aria-label="${esc(tr('knikker.kaart.weg', { naam: b.naam }))}">✕</button></div>`).join('');
  document.body.dataset.scherm = 'kaart';
  $('#scherm').innerHTML = `<div class="kaart">
    <section class="opdrachten" aria-label="${esc(tr('knikker.kaart.opdrachten'))}"><h1>${esc(tr('knikker.kaart.opdrachten'))}</h1>
      <div class="route">${kaartTekening()}${Levels.map(bal).join('')}</div></section>
    <section class="zelf"><h2>${esc(tr('knikker.kaart.bouwen'))}</h2>
      <button class="nieuw" id="nieuw"><svg viewBox="-92 -166 262 176" aria-hidden="true">${Teken.stuk({ s: 'lus', x: 104, y: -92 }).replace(/^/, '<g transform="translate(46 -46) scale(.6)">') + '</g>'}${Teken.bever('kijk')}</svg><span class="knop groen">${Schooltas.icoon('plus')} ${esc(tr('knikker.kaart.nieuw'))}</span></button>
      ${banen ? `<h3>${esc(tr('knikker.kaart.mijn'))}</h3><div class="banen">${banen}</div>` : `<p>${esc(tr('knikker.kaart.bouwUitleg'))}</p>`}</section></div>`;
  $('#nieuw').onclick = () => { Geluid.klik(); location.hash = 'bouw'; };
  document.querySelectorAll('[data-op]').forEach(k => { k.onclick = () => {
    const id = +k.dataset.op;
    if (id > O.open) { Geluid.tik(200); meld(tr('knikker.kaart.eerst', { nr: O.open })); if (!STIL) k.animate([{ transform: 'translate(-50%,-50%) rotate(-7deg)' }, { transform: 'translate(-50%,-50%) rotate(7deg)' }, { transform: 'translate(-50%,-50%)' }], 240); return; }
    Geluid.klik(); location.hash = id;
  }; });
  document.querySelectorAll('[data-baan]').forEach(k => { k.onclick = () => { Geluid.klik(); location.hash = 'baan=' + k.dataset.baan; }; });
  document.querySelectorAll('[data-weg]').forEach(k => { k.onclick = () => vraagWeg(O.banen.find(b => b.id === k.dataset.weg)); });
  balk(tr('knikker.app.titel')); meet();
}

function venster(html, klas = '') {
  const d = document.createElement('div'); d.className = 'waas ' + klas; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.innerHTML = `<div class="kaartje">${html}</div>`; document.body.append(d);
  const terug = document.activeElement; (d.querySelector('[data-eerst]') || d.querySelector('button')).focus({ preventScroll: true });
  d.sluit = () => { d.remove(); if (terug && terug.isConnected) terug.focus({ preventScroll: true }); };
  d.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const k = [...d.querySelectorAll('button')], i = k.indexOf(document.activeElement); e.preventDefault(); k[(i + (e.shiftKey ? k.length - 1 : 1)) % k.length].focus(); });
  return d;
}
function vraagWeg(b) {
  if (!b) return;
  const d = venster(`<h2>${esc(tr('knikker.weg.vraag', { naam: b.naam }))}</h2><div class="klein">${Teken.bordje(b)}</div><div class="knoppen"><button class="knop groen" data-eerst data-nee>${esc(tr('knikker.weg.nee'))}</button><button class="knop rood" data-ja>${esc(tr('knikker.weg.ja'))}</button></div>`);
  d.querySelector('[data-nee]').onclick = d.sluit;
  d.onkeydown = e => { if (e.key === 'Escape') d.sluit(); };
  d.querySelector('[data-ja]').onclick = async () => {
    d.sluit(); const wachtte = wachtrij.vergeet(b.id);
    try { neemOver(await api('DELETE', 'api/banen/' + b.id)); Geluid.weg(); kaart(); } catch (e) { meld(e.message); if (wachtte) wachtrij.baan(b.id, wachtte); }
  };
}

/* ---------- knoppen op het bord ---------- */
// Vlak na het slepen maakt een aanraakscherm van een tik soms geen klik: dan moet een kind twee keer drukken.
// Daarom reageren deze knoppen meteen op het loslaten van de vinger. Een muis en het toetsenbord geven een gewone klik.
// De klik die de browser na zo'n tik nog stuurt, telt nergens: er kan intussen een andere knop onder de vinger staan.
let net = -1e9;
function opTik(k, doe) {
  let neer = null;
  k.addEventListener('pointerdown', e => { neer = e.pointerType === 'mouse' ? null : e.pointerId; });
  k.addEventListener('pointercancel', () => { neer = null; });
  k.addEventListener('pointerup', e => { if (neer !== e.pointerId) return; neer = null; if (k.disabled || !boven(k, e)) return; net = performance.now(); doe(); });
  k.addEventListener('click', () => { if (performance.now() - net > 700) doe(); });
}

/* ---------- een bord openen ---------- */
const alles = () => [...V.vast, ...V.stukken];
const over = soort => (V.vrij ? (V.stukken.length < MAX_STUKKEN ? Infinity : 0) : (V.level.doos[soort] || 0) - V.stukken.filter(s => s.s === soort).length);

function openBord(v) {
  sluitBord();
  V = { vast: [], stukken: [], sterren: [], sel: null, sleep: null, rit: null, ballen: [], spoor: [], terug: [], missers: 0, hint: 0, volgnr: 0, inEmmer: 0, stand: 'kijk', ...v };
  zetBos(V.vrij ? 'dag' : wereldVan(V.level.id));
  document.body.dataset.scherm = 'bord';
  const knop = (id, icoon, tekst, klas = '') => `<button class="rondje ${klas}" id="${id}" aria-label="${esc(tekst)}" title="${esc(tekst)}">${icoon}</button>`;
  const soorten = V.vrij ? SOORTEN : SOORTEN.filter(s => V.level.doos[s]);
  $('#scherm').innerHTML = `<div class="spel${V.vrij ? ' vrij' : ''}">
    <svg id="veld" tabindex="0" role="application" aria-label="${esc(tr('knikker.bouw.bord'))}"><g id="lAchter"></g><g id="lSpoor"></g><g id="lStaart"></g><g id="lBal"></g><g id="lVoor"></g><g id="lSter"></g><g id="lHint"></g><g id="lGreep"></g></svg>
    <canvas id="vonken" aria-hidden="true"></canvas>
    <div class="onder">
      <div class="doos" id="doos" role="group" aria-label="${esc(tr('knikker.bouw.doos'))}">${soorten.map(s => `<button class="pak" data-pak="${s}">${Teken.icoon(s)}<b></b></button>`).join('')}</div>
      <div class="zij">
        ${V.vrij ? `<input id="naam" maxlength="40" value="${esc(V.naam)}" aria-label="${esc(tr('knikker.bouw.naam'))}">` : ''}
        <div class="praat"><p id="ballon" aria-live="polite"></p><button class="lees" id="lees" aria-label="${esc(tr('knikker.bouw.lees'))}" title="${esc(tr('knikker.bouw.lees'))}">${Schooltas.icoon('volume')}</button></div>
        <div class="bever" id="bever"></div>
        <div class="acties"><div class="hulp">${knop('hint', Schooltas.icoon('bulb'), tr('knikker.bouw.hint'), 'geel hidden')}${knop('terug', Schooltas.icoon('undo'), tr('knikker.bouw.terug'))}${knop('leeg', '🧹', tr('knikker.bouw.leeg'))}</div>
        ${V.vrij ? `<button class="knop rood stop hidden" id="stop">${esc(tr('knikker.bouw.stop'))}</button>` : ''}<button class="knop groen los" id="los"></button></div>
      </div></div></div>`;
  opTik($('#los'), losKnop); opTik($('#hint'), geefHint); opTik($('#terug'), zetTerug); opTik($('#leeg'), maakLeeg);
  if (V.vrij) { opTik($('#stop'), stopRit); $('#naam').onchange = $('#naam').oninput = () => { V.naam = $('#naam').value; bewaarStraks(); }; }
  opTik($('#lees'), () => { if (Spraak.bezig()) Spraak.stop(); else Spraak.zeg($('#ballon').textContent, { rate: .9 }); });
  const veld = $('#veld');
  veld.addEventListener('pointerdown', pakVeld); veld.addEventListener('keydown', toets);
  document.querySelectorAll('[data-pak]').forEach(k => { k.addEventListener('pointerdown', e => pakDoos(e, k.dataset.pak)); k.addEventListener('click', e => { if (e.detail === 0) legNeer(k.dataset.pak); }); });
  zegt(V.vrij ? tr('knikker.bouw.tip') : tr('knikker.opdracht.' + V.level.id + '.tip'));
  balk(V.vrij ? tr('knikker.kaart.bouwen') : V.level.id + '. ' + tr('knikker.opdracht.' + V.level.id + '.naam'));
  meet(); knoppen();
}
function openLevel(l) {
  openBord({ vrij: false, level: l, vast: (l.vast || []).map(s => ({ ...s, vast: true })), start: l.start, emmer: l.emmer, sterren: l.sterren, stukken: kopie(onthouden[l.id] || []) });
}
function openBaan(b) {
  let nr = O.banen.length + 1;
  while (O.banen.some(x => x.naam === tr('knikker.bouw.baan', { nr }))) nr++;
  const id = b ? b.id : 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  openBord({ vrij: true, id, naam: b ? b.naam : tr('knikker.bouw.baan', { nr }), start: b ? { ...b.start } : { x: 200, y: 80 }, emmer: b ? { ...b.emmer } : { x: 760, y: Natuur.GROND }, stukken: b ? kopie(b.stukken) : [] });
}
function sluitBord() {
  if (!V) return;
  if (V.vrij) bewaarNu(); else onthouden[V.level.id] = kopie(V.stukken);
  Spraak.stop(); Geluid.rol(0); clearTimeout(V.klok); V.sleep = null; V = null; vonken = [];
  document.querySelectorAll('.waas').forEach(w => w.remove());
}

/* ---------- bewaren (gaat vanzelf) ---------- */
const wachtrij = Bewaren.maak({
  stuurBaan: (id, baan) => api('PUT', 'api/banen/' + id, baan),
  stuurSterren: (id, sterren) => api('POST', 'api/opdracht', { id, sterren }, { keepalive: true }).then(neemOver),
  geweigerd: e => meld(e.message),
  weg: () => meld(tr('knikker.bewaren.straks')),
  terug: () => meld(tr('knikker.bewaren.gelukt')),
  aantal: Levels.length,
});
function neemOver(j) { O = wachtrij.over({ ...O, ...j }); $('#aantalSterren').textContent = O.totaal; }

let bewaarTimer = null;
function bewaarStraks() { if (!V || !V.vrij || O.meekijken) return; V.vuil = true; clearTimeout(bewaarTimer); bewaarTimer = setTimeout(bewaarNu, 700); }
function bewaarNu() {
  clearTimeout(bewaarTimer);
  if (!V || !V.vrij || !V.vuil || O.meekijken || (!V.stukken.length && !O.banen.some(b => b.id === V.id))) return;
  V.vuil = false;
  const { id, start, emmer } = V, baan = kopie({ naam: V.naam.trim() || tr('knikker.bouw.baan', { nr: 1 }), start, emmer, stukken: V.stukken });
  O = Bewaren.metBaan(O, id, baan); // de kaart klopt meteen
  wachtrij.baan(id, baan);
}
function bewaarLevel(id, n) {
  O = Bewaren.metSterren(O, id, n, Levels.length); $('#aantalSterren').textContent = O.totaal;
  if (!O.meekijken) wachtrij.sterren(id, n);
}
addEventListener('online', wachtrij.stuur);
// Gaat de pagina dicht, dan nog snel de banen versturen; keepalive mag dat ook als de pagina al weg is.
addEventListener('pagehide', () => { bewaarNu(); for (const [id, baan] of wachtrij.wachtend()) api('PUT', 'api/banen/' + id, baan, { keepalive: true, signal: undefined }).catch(() => {}); });

/* ---------- tekenen ---------- */
function teken() {
  if (!V) return;
  const delen = alles().map(Teken.deel), sel = V.sel, laag = k => delen.map((d, i) => `<g data-nr="${i}">${d[k]}</g>`).join('');
  const { start, emmer } = V;
  const gloed = typeof sel === 'number' && V.stukken[sel] ? Teken.gloed(V.stukken[sel]) : '';
  $('#lAchter').innerHTML = (sel === 'start' ? `<rect x="${start.x - 40}" y="${start.y - 66}" width="80" height="104" rx="18" fill="#ffe14d"/>` : '') + (sel === 'emmer' ? `<ellipse cx="${emmer.x}" cy="${emmer.y - 60}" rx="92" ry="92" fill="#ffe14d" opacity=".8"/>` : '')
    + Teken.startAchter(start.x, start.y) + Teken.emmerAchter(emmer.x, emmer.y) + gloed + laag('achter');
  $('#lVoor').innerHTML = laag('voor') + Teken.startVoor(start.x, start.y) + Teken.emmerVoor(emmer.x, emmer.y) + (V.inEmmer ? `<g class="teller"><circle cx="${emmer.x}" cy="${emmer.y - 40}" r="26" fill="#fff" stroke="${Teken.INK}" stroke-width="3.5"/><text x="${emmer.x}" y="${emmer.y - 29}">${V.inEmmer}</text></g>` : '');
  $('#lSter').innerHTML = V.sterren.map((p, i) => (V.rit && V.rit.gehad.has(i) ? '' : Teken.ster(p[0], p[1], i))).join('');
  $('#lHint').innerHTML = V.rit ? '' : hintTekening();
  $('#lSpoor').innerHTML = V.rit && !V.vrij ? '' : V.spoor.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i % 2 ? 4 : 5.5}"/>`).join('');
  tekenGrepen(); tekenBallen(true);
}
let tekenStraks = 0;
const tekenGauw = () => { if (!tekenStraks) tekenStraks = requestAnimationFrame(() => { tekenStraks = 0; teken(); }); };

function hintTekening() {
  if (V.vrij || !V.hint) return '';
  return V.level.oplossing.slice(0, V.hint).map(Teken.hint).join('');
}

// De rondjes om aan te draaien of een plank te rekken, en het kruisje om iets weg te doen.
function grepen() {
  if (typeof V.sel !== 'number' || !V.stukken[V.sel]) return [];
  const s = V.stukken[V.sel], uit = [], r = Natuur.rad;
  let weg;
  if (s.s === 'plank') {
    uit.push({ wat: 'eind1', x: s.x1, y: s.y1 }, { wat: 'eind2', x: s.x2, y: s.y2 });
    const mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2, l = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1; let nx = -(s.y2 - s.y1) / l, ny = (s.x2 - s.x1) / l;
    if (ny < 0) { nx = -nx; ny = -ny; }
    weg = [mx + nx * 58, my + ny * 58, mx - nx * 58, my - ny * 58];
  } else {
    const ver = DRAAIVER[s.s];
    if (ver) { const a = r(s.h + DRAAIBAAR[s.s]); uit.push({ wat: 'draai', x: s.x + ver * Math.cos(a), y: s.y + ver * Math.sin(a) }); weg = s.s === 'veer' ? [s.x - 92 * Math.cos(a), s.y - 92 * Math.sin(a), s.x + 100 * Math.cos(r(s.h)), s.y + 100 * Math.sin(r(s.h))] : [s.x - 76 * Math.cos(a), s.y - 76 * Math.sin(a), s.x + 76 * Math.sin(a), s.y - 76 * Math.cos(a)]; }
    else { const d = s.s === 'lus' ? 152 : s.s === 'molen' ? 102 : 72; weg = [s.x, s.y + d, s.x, s.y - d]; }
  }
  const past = (x, y) => x > 20 && x < 980 && y > 24 && y < 780;
  uit.push(past(weg[0], weg[1]) || !past(weg[2], weg[3]) ? { wat: 'weg', x: klem(weg[0], 24, 976), y: klem(weg[1], 24, 776) } : { wat: 'weg', x: weg[2], y: weg[3] });
  return uit;
}
const greepMaat = () => klem(17 / K.s, 18, 44);
function tekenGrepen() {
  const m = greepMaat(), s = V.stukken[V.sel];
  $('#lGreep').innerHTML = (V.sleep && V.sleep.wat === 'stuk' && V.sleep.bewogen) || (V.rit && !V.vrij) ? '' : grepen().map(g => {
    const stok = g.wat === 'draai' ? `<path d="M${s.x} ${s.y}L${g.x} ${g.y}" stroke="#fff" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>` : '';
    const teken = g.wat === 'weg' ? '<path d="M-7 -7L7 7M7 -7L-7 7" stroke-width="4.5"/>' : g.wat === 'draai' ? '<path d="M8 -4A9 9 0 1 0 8 5M10 -11V-3H2" stroke-width="3.6"/>' : '<path d="M0 -10V10M-5 -6L0 -11L5 -6M-5 6L0 11L5 6" stroke-width="3.4"/>';
    return `${stok}<g transform="translate(${g.x} ${g.y}) scale(${m / 18})" class="greep ${g.wat}"><circle r="17"/>${teken}</g>`;
  }).join('');
}

/* ---------- de bever en de knoppen ---------- */
function zegt(tekst, stand = 'kijk') {
  $('#ballon').textContent = tekst;
  if (V.stand !== stand || !$('#bever').firstChild) { V.stand = stand; $('#bever').innerHTML = `<svg viewBox="-78 -164 156 170" aria-hidden="true">${Teken.bever(stand)}</svg>`; }
}
function kijkNaar(x, y) {
  const ogen = document.querySelectorAll('#bever .oog'); if (!ogen.length) return;
  const b = $('#bever').getBoundingClientRect(), m = $('#scherm').getBoundingClientRect();
  const dx = x * K.s + K.ox + m.left - b.left - b.width / 2, dy = y * K.s + K.oy + m.top - b.top - b.height * .38, l = Math.hypot(dx, dy) || 1;
  ogen.forEach(o => o.setAttribute('transform', `translate(${3.6 * dx / l} ${3.6 * dy / l})`));
}
function knoppen() {
  if (!V) return;
  document.querySelectorAll('[data-pak]').forEach(k => {
    const s = k.dataset.pak, n = over(s), naam = tr('knikker.stuk.' + s);
    k.disabled = n <= 0; k.querySelector('b').textContent = n === Infinity ? '' : n > 0 ? n : '';
    const label = n === Infinity ? naam : tr('knikker.bouw.over', { naam, aantal: Math.max(0, n) }); k.setAttribute('aria-label', label); k.title = label;
  });
  const loopt = !!V.rit, nog = V.vrij && loopt;
  $('#los').innerHTML = loopt && !V.vrij ? esc(tr('knikker.bouw.stop')) : Schooltas.icoon('play') + esc(tr(nog ? 'knikker.bouw.nog' : 'knikker.bouw.los'));
  $('#los').classList.toggle('rood', loopt && !V.vrij); $('#los').classList.toggle('groen', !loopt || V.vrij);
  $('#los').classList.toggle('lonk', !loopt && !V.vrij && V.stukken.length > 0 && Object.keys(V.level.doos).every(s => over(s) <= 0));
  if (V.vrij) $('#stop').classList.toggle('hidden', !loopt);
  $('.spel').classList.toggle('rolt', loopt);
  $('#terug').disabled = !V.terug.length; $('#leeg').disabled = !V.stukken.length;
  $('#hint').classList.toggle('hidden', V.vrij || !V.missers);
}
function geefHint() {
  stopRit(); V.hint = Math.min(V.level.oplossing.length, V.hint + 1); Geluid.ster(0);
  zegt(tr('knikker.hint')); teken();
}

/* ---------- bouwen ---------- */
const stand = () => ({ stukken: kopie(V.stukken), start: { ...V.start }, emmer: { ...V.emmer } });
function onthoud(oud) { V.terug.push(oud || stand()); if (V.terug.length > 40) V.terug.shift(); }
function veranderd() {
  if (V.rit) { if (V.vrij) nieuweRit(); else stopRit(); }
  knoppen(); bewaarStraks(); tekenGauw();
}
function zetTerug() { const t = V.terug.pop(); if (!t) return; Object.assign(V, t); V.sel = null; Geluid.pak(); veranderd(); }
function maakLeeg() { if (!V.stukken.length) return; onthoud(); V.stukken = []; V.sel = null; V.spoor = []; Geluid.weg(); veranderd(); }

function maakStuk(soort, x, y) {
  if (soort === 'plank') return { s: soort, x1: x - 130, y1: y - 40, x2: x + 130, y2: y + 40 };
  const s = { s: soort, x, y };
  if (soort === 'bocht') s.h = 90; if (soort === 'veer') s.h = 0; if (soort === 'wind') s.h = -90;
  if (soort === 'bel') s.k = V.stukken.filter(q => q.s === 'bel').length % 6;
  return s;
}
const midden = s => (s.s === 'plank' ? { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 } : { x: s.x, y: s.y });
function schuif(s, dx, dy) { if (s.s === 'plank') { s.x1 += dx; s.y1 += dy; s.x2 += dx; s.y2 += dy; } else { s.x += dx; s.y += dy; } }
function zetOp(s, x, y) { const m = midden(s); schuif(s, klem(x, 20, 980) - m.x, klem(y, 30, 752) - m.y); }
// Dicht bij het eind van een ander stuk? Dan klikt het vast, zodat er geen kiertje blijft.
function klikVast(s, alleen) {
  const eigen = Natuur.punten(s), ander = alles().filter(q => q !== s).flatMap(Natuur.punten); let best = null;
  eigen.forEach((p, i) => { if (alleen !== undefined && i !== alleen) return; for (const q of ander) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 20 && (!best || d < best.d)) best = { d, dx: q[0] - p[0], dy: q[1] - p[1] }; } });
  return best;
}
const rond = s => { for (const k of ['x', 'y', 'x1', 'y1', 'x2', 'y2']) if (k in s) s[k] = Math.round(s[k] * 10) / 10; };

const wereld = e => { const m = $('#scherm').getBoundingClientRect(); return { x: (e.clientX - m.left - K.ox) / K.s, y: (e.clientY - m.top - K.oy) / K.s }; };
function legNeer(soort) {
  if (over(soort) <= 0) return;
  if (V.rit && !V.vrij) stopRit();
  onthoud(); const n = V.stukken.length, s = maakStuk(soort, 440 + (n * 70) % 210, 330 + (n * 50) % 160);
  V.stukken.push(s); V.sel = V.stukken.length - 1; Geluid.leg(); tipBij(s); veranderd();
}
// In de eerste opdrachten en bij vrij bouwen vertelt de bever hoe je iets draait; daarna komt de tip van de opdracht terug.
const tipLevel = () => { if (!V.vrij) zegt(tr('knikker.opdracht.' + V.level.id + '.tip')); };
function tipBij(s) { if (V.vrij || (V.level.id <= 6 && V.stukken.length === 1)) { if (s.s === 'plank') zegt(tr('knikker.bouw.tipPlank')); else if (s.s === 'bel') zegt(tr('knikker.bouw.tipBel')); else if (DRAAIVER[s.s]) zegt(tr('knikker.bouw.tipGrepen')); } }

function volg(e, los) {
  // De vinger of muis volgen tot hij loslaat, ook buiten het bord.
  const id = e.pointerId;
  const beweeg = ev => { if (ev.pointerId === id && V && V.sleep) sleepNaar(ev); };
  const op = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', beweeg); removeEventListener('pointerup', op); removeEventListener('pointercancel', op); if (V && V.sleep) los(ev); };
  addEventListener('pointermove', beweeg); addEventListener('pointerup', op); addEventListener('pointercancel', op);
}
function pakDoos(e, soort) {
  if (e.button > 0 || over(soort) <= 0 || V.sleep) return;
  e.preventDefault();
  const x0 = e.clientX, y0 = e.clientY;
  V.sleep = { wat: 'doos', soort, x0, y0, vinger: e.pointerType === 'touch', bewogen: false };
  volg(e, ev => {
    const sl = V.sleep; V.sleep = null;
    if (sl.wat === 'doos') { if (ev.type !== 'pointercancel') legNeer(soort); return; }
    laatVallen(ev, sl);
  });
}
function pakVeld(e) {
  if (e.button > 0 || V.sleep || document.querySelector('.waas')) return;
  e.preventDefault(); $('#veld').dataset.muis = 1; $('#veld').focus({ preventScroll: true });
  const p = wereld(e), m = greepMaat() * 1.35;
  if (V.rit && !V.vrij) { if (V.klaar) return; stopRit(); }
  const g = grepen().map(q => ({ ...q, d: Math.hypot(q.x - p.x, q.y - p.y) })).filter(q => q.d < m).sort((a, b) => a.d - b.d)[0];
  if (g && g.wat === 'weg') { doeWeg(V.sel); return; }
  if (g) { V.sleep = { wat: g.wat, i: V.sel, dx: g.x - p.x, dy: g.y - p.y, oud: stand(), bewogen: false }; volg(e, laatLosGreep); return; }
  const ruim = Math.max(16, 20 / K.s); let best = null;
  V.stukken.forEach((s, i) => { const d = Natuur.afstand(s, p.x, p.y) - (i === V.sel ? 6 : 0); if (d < ruim && (!best || d <= best.d)) best = { i, d }; });
  if (!best && V.vrij) {
    if (Math.abs(p.x - V.start.x) < 40 && p.y > V.start.y - 70 && p.y < V.start.y + 50) best = { i: 'start' };
    else if (Math.abs(p.x - V.emmer.x) < 72 && p.y > V.emmer.y - 130 && p.y < V.emmer.y + 14) best = { i: 'emmer' };
  }
  if (!best) { if (V.sel !== null) { V.sel = null; teken(); } return; }
  const al = best.i === V.sel; V.sel = best.i;
  const c = best.i === 'start' ? V.start : best.i === 'emmer' ? V.emmer : midden(V.stukken[best.i]);
  V.sleep = { wat: typeof best.i === 'number' ? 'stuk' : best.i, i: best.i, dx: c.x - p.x, dy: c.y - p.y, oud: stand(), al, x0: e.clientX, y0: e.clientY, bewogen: false };
  Geluid.pak(); teken(); volg(e, ev => { const sl = V.sleep; V.sleep = null; laatVallen(ev, sl); });
}
function sleepNaar(e) {
  const sl = V.sleep, p = wereld(e);
  if (!sl.bewogen && sl.x0 !== undefined) { if (Math.hypot(e.clientX - sl.x0, e.clientY - sl.y0) < 7) return; }
  sl.bewogen = true;
  if (sl.wat === 'doos') {
    if (V.rit && !V.vrij) stopRit();
    sl.oud = stand(); sl.nieuw = true; sl.wat = 'stuk'; sl.dx = 0; sl.dy = sl.vinger ? -46 / K.s : 0;
    V.stukken.push(maakStuk(sl.soort, p.x, p.y)); V.sel = sl.i = V.stukken.length - 1; Geluid.pak(); knoppen();
  }
  if (sl.wat === 'start') { V.start = { x: Math.round(klem(p.x + sl.dx, 50, 950)), y: Math.round(klem(p.y + sl.dy, 70, 480)) }; } else if (sl.wat === 'emmer') { V.emmer = { x: Math.round(klem(p.x + sl.dx, 80, 920)), y: Natuur.GROND }; } else {
    const s = V.stukken[sl.i];
    if (sl.wat === 'stuk') {
      zetOp(s, p.x + sl.dx, p.y + sl.dy);
      const v = klikVast(s); if (v) schuif(s, v.dx, v.dy);
      klikGeluid(sl, v);
      $('#doos').classList.toggle('gooi', boven($('#doos'), e));
    } else if (sl.wat === 'draai') {
      const a = Math.atan2(p.y + sl.dy - s.y, p.x + sl.dx - s.x) * 180 / Math.PI - DRAAIBAAR[s.s];
      let h = Math.round(a / 5) * 5; h = ((h + 180) % 360 + 360) % 360 - 180;
      if (h !== s.h) s.h = h;
    } else {
      const [ex, ey, vx, vy] = sl.wat === 'eind1' ? ['x1', 'y1', s.x2, s.y2] : ['x2', 'y2', s.x1, s.y1];
      const x = klem(p.x + sl.dx, 0, 1000), y = klem(p.y + sl.dy, 20, 764), l = Math.hypot(x - vx, y - vy) || 1, n = klem(l, KORTST, LANGST);
      s[ex] = vx + (x - vx) / l * n; s[ey] = vy + (y - vy) / l * n;
      const v = klikVast(s, sl.wat === 'eind1' ? 0 : 1);
      if (v && Math.hypot(s[ex] + v.dx - vx, s[ey] + v.dy - vy) >= KORTST) { s[ex] += v.dx; s[ey] += v.dy; }
      klikGeluid(sl, v);
    }
    rond(s);
  }
  if (V.rit) nieuweRit();
  tekenGauw();
}
function klikGeluid(sl, v) { if (v && !sl.vast) Geluid.klik(); sl.vast = !!v; }
const boven = (el, e) => { const r = el.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
function laatLosGreep() { const sl = V.sleep; V.sleep = null; if (sl.bewogen) { onthoud(sl.oud); Geluid.leg(); tipLevel(); veranderd(); } else teken(); }
function laatVallen(e, sl) {
  $('#doos').classList.remove('gooi');
  if (!sl.bewogen) {
    const s = V.stukken[sl.i];
    if (s && s.s === 'bel') { if (sl.al) { onthoud(sl.oud); s.k = ((s.k || 0) + 1) % 6; veranderd(); } Geluid.bel(s.k || 0); }
    teken(); return;
  }
  // terug in de doos of helemaal buiten het bord: weg ermee
  if (sl.wat === 'stuk' && (boven($('#doos'), e) || e.type === 'pointercancel' && sl.nieuw)) { V.stukken.splice(sl.i, 1); V.sel = null; if (!sl.nieuw) onthoud(sl.oud); Geluid.weg(); veranderd(); return; }
  onthoud(sl.oud); Geluid.leg(); if (sl.nieuw) tipBij(V.stukken[sl.i]); veranderd();
}
function doeWeg(i) { const m = midden(V.stukken[i]); onthoud(); V.stukken.splice(i, 1); V.sel = null; pof(m.x, m.y, '#fff'); Geluid.weg(); veranderd(); }

function toets(e) {
  delete $('#veld').dataset.muis;
  if (e.ctrlKey || e.metaKey) { if (e.key.toLowerCase() === 'z') { e.preventDefault(); zetTerug(); } return; }
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); losKnop(); return; }
  const s = typeof V.sel === 'number' && V.stukken[V.sel]; if (!s) return;
  const st = e.shiftKey ? 2 : 10, pijl = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  if (pijl) { onthoud(); const m = midden(s); zetOp(s, m.x + pijl[0], m.y + pijl[1]); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); doeWeg(V.sel); return; } else if (e.key === 'Escape') { V.sel = null; teken(); return; } // i18n-ok: namen van toetsen
  else if (e.key.toLowerCase() === 'r') {
    onthoud();
    if ('h' in s) s.h = (s.h + 195) % 360 - 180;
    else if (s.s === 'plank') { const m = midden(s), c = Math.cos(Math.PI / 12), z = Math.sin(Math.PI / 12); for (const [a, b] of [['x1', 'y1'], ['x2', 'y2']]) { const dx = s[a] - m.x, dy = s[b] - m.y; s[a] = m.x + dx * c - dy * z; s[b] = m.y + dx * z + dy * c; } rond(s); }
  } else return;
  e.preventDefault(); veranderd();
}

/* ---------- de rit ---------- */
function gebeurt(wat, g) {
  const deel = (k, n) => (n === undefined ? [] : [...document.querySelectorAll(`#lAchter [data-nr="${n}"] ${k}, #lVoor [data-nr="${n}"] ${k}`)]);
  if (wat === 'tik') { Geluid.tik(g.hard, g.glas); if (g.hard > 260) spat(g.x, g.y, 3 + g.hard / 160, '#fff'); }
  if (wat === 'veer') { Geluid.veer(); spat(g.x, g.y, 9, '#ffa9bf'); deel('.doek', g.nr).forEach(d => d.animate([{ transform: 'none' }, { transform: `translate(${d.style.getPropertyValue('--nx')},${d.style.getPropertyValue('--ny')})`, offset: .15 }, { transform: `translate(calc(-.6*${d.style.getPropertyValue('--nx')}),calc(-.6*${d.style.getPropertyValue('--ny')}))`, offset: .45 }, { transform: 'none' }], 420)); }
  if (wat === 'bel') { Geluid.bel(g.k); const s = alles()[g.nr]; if (s) spat(s.x, s.y, 7, Teken.TONEN[g.k]); deel('.klok', g.nr).forEach(d => d.animate([0, 20, -16, 11, -6, 0].map(a => ({ transform: `rotate(${a}deg)` })), 800)); }
  if (wat === 'molen') Geluid.molen();
  if (wat === 'lus') Geluid.lus();
  if (wat === 'ster') { const p = V.sterren[g.nr]; Geluid.ster(V.rit.gehad.size - 1); spat(p[0], p[1], 16, '#ffd23f', 'ster'); const el = document.querySelector(`[data-ster="${g.nr}"]`); if (el) el.remove(); }
  if (wat === 'emmer') raak(g.bal);
}
function nieuweRit() {
  const oud = V.rit;
  V.rit = Natuur.rit({ stukken: alles(), emmer: V.emmer, sterren: V.sterren }, gebeurt);
  if (oud) { V.rit.ballen.push(...oud.ballen); for (const m of V.rit.molens) { const w = oud.molens.find(q => q.x === m.x && q.y === m.y); if (w) Object.assign(m, { hoek: w.hoek, w: w.w }); } }
}
function losKnop() {
  if (!V || document.querySelector('.waas')) return;
  if (V.rit && !V.vrij) { if (!V.klaar) stopRit(); return; }
  if (!V.vrij && !V.stukken.length) { zegt(tr('knikker.mis.leeg'), 'oei'); Geluid.oei(); if (!STIL) $('#doos').animate([{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }], 700); return; }
  Spraak.stop();
  if (!V.rit) { nieuweRit(); V.rest = 0; V.vorig = 0; V.spoor = []; V.inEmmer = 0; }
  if (V.rit.ballen.length >= MAX_KNIKKERS) return;
  const b = V.rit.laatLos(V.start.x, V.start.y);
  Object.assign(b, { soort: V.vrij ? V.volgnr++ % 6 : (V.level.id - 1) % 6, staart: [], stil: 0, opGras: 0, na: 0 });
  if (V.rit.ballen.length > 1) b.vx = (V.volgnr % 3 - 1) * 6;
  if (!V.vrij) { V.sel = null; zegt($('#ballon').textContent); }
  V.klaar = false; Geluid.start(); teken(); knoppen(); draai();
}
function stopRit() { if (!V || !V.rit) return; clearTimeout(V.klok); V.rit = null; V.klaar = false; Geluid.rol(0); teken(); knoppen(); }

let loopt = false, vonken = [];
function draai() { if (loopt) return; loopt = true; let voor = performance.now(); const beeld = nu => { const dt = Math.min(.05, (nu - voor) / 1000); voor = nu; if (V && (V.rit || vonken.length)) { try { if (V.rit) rijd(dt); tekenVonken(dt); } catch (e) { console.error(e); stopRit(); } requestAnimationFrame(beeld); } else { loopt = false; if (V) tekenVonken(0); } }; requestAnimationFrame(beeld); }

function rijd(dt) {
  const r = V.rit; V.rest += dt;
  while (V.rest >= Natuur.DT) { V.rest -= Natuur.DT; r.stap(); if (V.rit !== r) return; }
  let rolt = 0;
  for (const b of [...r.ballen]) {
    const snel = Math.hypot(b.vx, b.vy);
    if (r.tijd - b.raakt < .03) rolt = Math.max(rolt, snel);
    b.staart.push([b.x, b.y]); if (b.staart.length > 16) b.staart.shift();
    b.stil = snel < 9 ? b.stil + dt : 0; b.opGras = b.gras ? b.opGras + dt : 0;
    if (!V.vrij && !b.klaar) { const l = V.spoor[V.spoor.length - 1]; if (!l || Math.hypot(b.x - l[0], b.y - l[1]) > 24) V.spoor.push([Teken.f(b.x), Teken.f(b.y)]); }
    if (V.vrij) {
      if (b.klaar) b.na += dt;
      if (b.na > .9 || b.stil > 1.6 || b.opGras > 1.4) { r.ballen.splice(r.ballen.indexOf(b), 1); pof(b.x, b.y, Teken.KNIKKERS[b.soort][0]); if (b.klaar) { V.inEmmer++; teken(); } }
    } else if (!b.klaar && (b.stil > 1.1 || b.opGras > 1.2 || r.tijd > 40)) { mis(b); return; }
  }
  Geluid.rol(rolt);
  if (V.vrij && !r.ballen.length) { stopRit(); return; }
  tekenBallen(); if (r.ballen[0]) { const b = r.ballen[r.ballen.length - 1]; kijkNaar(b.x, b.y); }
  for (const m of r.molens) document.querySelectorAll(`#lAchter [data-nr="${m.nr}"] .rad, #lVoor [data-nr="${m.nr}"] .rad`).forEach(e => e.setAttribute('transform', `rotate(${Teken.f(m.hoek * 180 / Math.PI)})`));
}
// Een staart achter de knikker: breed bij de knikker, smal aan het eind.
function staart(p) {
  if (p.length < 3) return '';
  const l = [], r = [];
  p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, w = 14 * i / p.length; l.push(Teken.f(q[0] - dy / n * w) + ' ' + Teken.f(q[1] + dx / n * w)); r.unshift(Teken.f(q[0] + dy / n * w) + ' ' + Teken.f(q[1] - dx / n * w)); });
  return 'M' + l.concat(r).join('L') + 'Z';
}
function tekenBallen(opnieuw) {
  const ballen = V.rit ? V.rit.ballen : [], g = $('#lBal');
  if (opnieuw || g.childElementCount !== ballen.length + 1) {
    const wacht = V.rit && !V.vrij ? '' : Teken.knikker(V.start.x, V.start.y + 4, 0, V.vrij ? V.volgnr % 6 : (V.level.id - 1) % 6);
    g.innerHTML = `<g>${wacht}</g>` + ballen.map(b => Teken.knikker(b.x, b.y, b.hoek, b.soort)).join('');
    $('#lStaart').innerHTML = ballen.map(b => `<path fill="${Teken.KNIKKERS[b.soort][0]}" opacity=".42"/>`).join('');
  }
  const st = $('#lStaart').children;
  ballen.forEach((b, i) => {
    const el = g.children[i + 1]; if (!el) return;
    el.setAttribute('transform', `translate(${Teken.f(b.x)} ${Teken.f(b.y)})`); el.querySelector('.draai').setAttribute('transform', `rotate(${Teken.f(b.hoek * 180 / Math.PI)})`);
    if (st[i]) st[i].setAttribute('d', staart(b.staart));
  });
}
function mis(b) {
  pof(b.x, b.y, Teken.KNIKKERS[b.soort][0]); Geluid.oei(); V.missers++;
  stopRit(); zegt(tr('knikker.mis.' + ((V.missers - 1) % 3 + 1)), 'oei');
  if (V.missers >= 2 && V.hint < V.level.oplossing.length && !STIL) $('#hint').animate([{ transform: 'none' }, { transform: 'scale(1.25) rotate(-8deg)' }, { transform: 'scale(1.25) rotate(8deg)' }, { transform: 'none' }], 700);
  const bord = V; V.klok = setTimeout(() => { if (V === bord && !V.rit && V.stand === 'oei') zegt($('#ballon').textContent); }, 2600); // de bever kijkt weer vrolijk
}
function raak(b) {
  Geluid.emmer(); spat(V.emmer.x, V.emmer.y - 100, 22, Teken.KNIKKERS[b.soort][0]); confetti(V.emmer.x, V.emmer.y - 110, V.vrij ? 14 : 60);
  if (V.vrij) { Geluid.ster(b.soort % 3); return; }
  V.klaar = true; const n = V.rit.gehad.size, bord = V;
  zegt(tr('knikker.klaar.' + n), 'blij'); Geluid.feest();
  bewaarLevel(V.level.id, n);
  V.klok = setTimeout(() => { if (V === bord) uitslag(n); }, 1300);
}
function uitslag(n) {
  stopRit();
  const id = V.level.id, laatste = id >= Levels.length;
  const ster = i => `<svg viewBox="-30 -30 60 60" class="${i < n ? 'vol' : ''}" style="animation-delay:${.15 + i * .18}s" aria-hidden="true"><path d="${Teken.ster5(0, 0, 27, 13.5)}"/></svg>`;
  const d = venster(`<div class="bever"><svg viewBox="-78 -164 156 170" aria-hidden="true">${Teken.bever('blij')}</svg></div><h2>${esc(tr('knikker.klaar.' + n))}</h2><div class="sterren">${[0, 1, 2].map(ster).join('')}</div>
    ${laatste ? `<p>${esc(tr('knikker.klaar.alles'))}</p>` : n < 3 ? `<p>${esc(tr('knikker.klaar.meer'))}</p>` : ''}
    <div class="knoppen"><button class="knop" data-nog>${Schooltas.icoon('undo')} ${esc(tr('knikker.klaar.nogeens'))}</button><button class="knop groen" data-eerst data-verder>${esc(laatste ? tr('knikker.kaart.bouwen') : tr('knikker.klaar.volgende'))} ${Schooltas.icoon('next')}</button></div>`, 'uitslag');
  d.querySelector('[data-nog]').onclick = () => { d.sluit(); tipLevel(); };
  d.querySelector('[data-verder]').onclick = () => { d.sluit(); Geluid.klik(); location.hash = laatste ? 'bouw' : id + 1; };
}

/* ---------- vonken, wolkjes en confetti ---------- */
function spat(x, y, n, kleur, vorm = 'stip') { if (STIL) return; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 60 + Math.random() * 230; vonken.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 500, t: 0, duur: .35 + Math.random() * .4, r: 2.5 + Math.random() * 4, kleur, vorm, a }); } draai(); }
function pof(x, y, kleur) { if (STIL) return; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; vonken.push({ x, y, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, g: 0, t: 0, duur: .45, r: 9, kleur: i % 2 ? kleur : '#fff', vorm: 'stip', a }); } draai(); }
function confetti(x, y, n) { if (STIL) return; for (let i = 0; i < n; i++) vonken.push({ x, y, vx: (Math.random() - .5) * 620, vy: -260 - Math.random() * 560, g: 760, t: 0, duur: 1.3 + Math.random() * .9, r: 6 + Math.random() * 5, kleur: Teken.TONEN[i % 6], vorm: i % 5 ? 'papier' : 'ster', a: Math.random() * 6 }); draai(); }
const STERPAD = new Path2D(Teken.ster5(0, 0, 1.5, .7));
function tekenVonken(dt) {
  const c = $('#vonken'); if (!c) return; const x = c.getContext('2d');
  x.clearRect(-K.ox / K.s - 5, -K.oy / K.s - 5, K.W / K.s + 10, K.H / K.s + 10);
  vonken = vonken.filter(v => (v.t += dt) < v.duur);
  for (const v of vonken) {
    v.vy += v.g * dt; v.vx *= 1 - 1.2 * dt; v.x += v.vx * dt; v.y += v.vy * dt;
    const rest = 1 - v.t / v.duur; x.save(); x.globalAlpha = Math.min(1, rest * 1.6); x.fillStyle = v.kleur; x.translate(v.x, v.y);
    if (v.vorm === 'stip') { x.beginPath(); x.arc(0, 0, v.r * (.4 + .6 * rest), 0, 7); x.fill(); } else { x.rotate(v.a + v.t * 7); if (v.vorm === 'ster') { x.scale(v.r, v.r); x.fill(STERPAD); } else { x.scale(1, Math.cos(v.t * 9 + v.a)); x.fillRect(-v.r * .8, -v.r * .5, v.r * 1.6, v.r); } }
    x.restore();
  }
}

/* ---------- waar zijn we? ---------- */
function route() {
  const h = location.hash.slice(1), nr = +h, baan = h.startsWith('baan=') && O.banen.find(b => b.id === h.slice(5));
  const l = Levels.find(q => q.id === nr);
  if (l && nr <= O.open) openLevel(l);
  else if (h === 'bouw') openBaan(null);
  else if (baan) openBaan(baan);
  else kaart();
}
addEventListener('hashchange', route);
addEventListener('resize', () => { if (O) meet(); });
(async () => { try { O = await api('GET', 'api/overzicht'); route(); } catch (e) { meld(e.message); } })();
