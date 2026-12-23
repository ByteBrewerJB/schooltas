// Knikkerbaan – browserkant: de kaart met opdrachten, het bouwbord en het bewaren van eigen banen.
// natuur.js rekent uit hoe de knikker rolt, teken.js en bos.js tekenen, levels.js heeft de opdrachten.
// Opdracht 16 en verder zijn fase 2, de Werkplaats: daar komen werk.js, werkteken.js, werkplaats.js en werkbord.js bij.
// Opdracht 31 en verder zijn fase 3, de ruimte (ruimte.js, ruimteteken.js, heelal.js, ruimtebord.js) met de maanbasis (basis.js).
// Opdracht 51 en verder zijn fase 4, het Vulkaaneiland (eiland.js, eilandteken.js, eilanddecor.js, eilandlevels.js, eilandbord.js,
// eilandschermen.js). Dat gaat open bij 75 sterren in totaal.
// V.werk = dit bord hoort bij de Werkplaats, de ruimte of het eiland; V.wereld = in welke ruimtewereld je bent; V.eiland = 1 (gewoon
// bord) of 2 (het grote bord, met een camera); V.los = vrij bouwen in het bos, waar de knikkers blijven komen.
// Adressen: #3 = opdracht 3, #bouw = nieuwe eigen baan, #machine = nieuwe machine, #ruimte = nieuwe ruimtemachine, #eiland en
// #reus = nieuwe machine op het eiland (gewoon en groot bord), #basis = de maanbasis, #brug, #boek en #draak = de schermen van het
// eiland, #baan=<id> = bewaard werk, leeg = de kaart.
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
let fase = 0;      // welke kaart je ziet: 1 = het bos, 2 = de Werkplaats, 3 = de ruimte, 4 = het eiland
let K = { s: 1, ox: 0, oy: 0 }; // schaal en plek van het speelveld op het scherm
const onthouden = {}, missers = {}; // wat je bij een opdracht had neergelegd (en hoe vaak het misging), zolang de pagina open is

const veld = () => (V && V.eiland ? EILANDVELD[V.eiland] : (V ? V.werk : fase > 1) ? Werk : Natuur);
const magOp = id => id <= (id > FASE3 ? O.openEiland : O.open); // is deze opdracht al open?
const doek = () => (V && V.werk ? WerkTeken : Teken);
const bever = stand => ((V ? V.wereld : fase === 3) ? RuimteTeken : doek()).bever(stand);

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
$('#verlopen').innerHTML = Teken.verlopen + WerkTeken.verlopen;
$('#naarSchool').insertAdjacentHTML('afterbegin', Schooltas.icoon('home'));
$('#naarKaart').insertAdjacentHTML('afterbegin', Schooltas.icoon('back'));
$('#pilSterren').insertAdjacentHTML('afterbegin', Schooltas.icoon('star'));
$('#naarKaart').onclick = () => { location.hash = document.body.dataset.scherm === 'boek' ? boekVan : ''; };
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
  const ergens = !!V || document.body.dataset.scherm !== 'kaart'; $('#naarSchool').classList.toggle('hidden', ergens); $('#naarKaart').classList.toggle('hidden', !ergens);
}
let bosNu = '';
function zetBos(naam) { if (naam === bosNu) return; bosNu = naam; const heelal = Heelal.WERELD[naam] || naam === 'basis' || naam === 'kaart', eiland = naam === 'vulkaan' || naam.startsWith('grot-'); $('#bos').innerHTML = eiland ? eilandDecor(naam) : heelal ? Heelal.maak(naam, STIL) : Werkplaats.KAMER[naam] ? Werkplaats.maak(naam, STIL) : Bos.maak(naam, STIL); document.body.dataset.wereld = naam; document.body.classList.toggle('ruimte', !!heelal); document.body.classList.toggle('vulkaan', eiland); }
const wereldVan = id => (id > FASE1 ? kamerVan(id) : ['dag', 'avond', 'nacht'][Math.floor((id - 1) / 5)] || 'dag');

// Past het speelveld (1000 x 800) in het scherm, met ruimte voor de doos en de bever. Het bos loopt overal door.
function meet() {
  const m = $('#scherm').getBoundingClientRect(), W = m.width, H = m.height;
  const werk = V && V.werk, laag = H < 430, B = veld().B, HO = veld().H;
  // De Werkplaats heeft een groot veld. Daar staan de knoppen op de plek waar het bord het grootst kan zijn: ernaast of eronder.
  const RAND = 84, LAT = 46, smal = !(V && (V.wereld || V.eiland)) ? (V && V.vrij ? 262 : 240) : V.vrij ? klem(W * .27, 262, 340) : klem(W * .235, 240, 300), naast = Math.min((W - smal) / (B + RAND), (H - 4) / (HO + LAT)), eronder = Math.min((W - 8) / (B + RAND), (H - (W > 900 ? (V && (V.vrij || V.eiland) ? 172 : 104) : 178)) / (HO + LAT));
  const staat = werk ? eronder > naast : W / H < 1.22;
  document.body.dataset.stand = staat ? 'staat' : 'ligt';
  document.body.classList.toggle('breed', !!werk && staat && W > 900);
  let s, ox, oy, vak = null;
  if (werk) {
    const onder = staat ? $('.onder').offsetHeight + 8 : 0;
    s = staat ? Math.min((W - 8) / (B + RAND), (H - onder - 4) / (HO + LAT)) : naast;
    const over = W - s * (B + RAND), links = staat ? over / 2 : klem(over * .42, V.vrij ? 112 : 92, V.vrij ? 236 : 210);
    ox = links + s * RAND / 2; oy = s * 42 + Math.max(0, H - onder - 4 - s * (HO + LAT)) * (staat ? .4 : .5);
    document.body.style.setProperty('--onder', onder + 'px');
    vak = staat ? [W, H - onder - 4] : [W - over, H]; // zoveel plek is er voor het bord
    document.body.style.setProperty('--links', Math.max(0, links - 14) + 'px');
    document.body.style.setProperty('--rechts', Math.max(0, over - links - 14) + 'px');
  } else if (V && staat) {
    const onder = $('.onder') ? $('.onder').offsetHeight + 6 : 190;
    s = Math.min((W - 8) / Natuur.B, (H - onder - 6) / Natuur.H);
    ox = (W - s * Natuur.B) / 2; oy = Math.max(4, (H - onder - s * Natuur.H) * .5);
  } else {
    const F = veld();
    s = Math.min((W - (V ? 250 : 0)) / F.B, (H - 4) / F.H);
    const over = W - s * F.B, links = V ? klem(over * .4, laag && V.vrij ? 112 : laag ? 96 : 100, 230) : over / 2; // laag en vrij: twee rijtjes onderdelen
    ox = links; oy = H - s * F.H;
    document.body.style.setProperty('--links', Math.max(0, links - 14) + 'px');
    document.body.style.setProperty('--rechts', Math.max(0, over - links - 14) + 'px');
  }
  if (!V && document.body.dataset.wereld === 'vulkaan') { s = Math.max(innerWidth / 1600, innerHeight / 1000); ox = (W - s * 1600) / 2; oy = innerHeight - m.top - s * 1000; } else if (!V && fase === 3) { s = Math.max(W / 2300, H / 1500); ox = (W - s * Werk.B) / 2; oy = H * (document.body.dataset.scherm === 'basis' ? .4 : .5) - s * Werk.GROND * (document.body.dataset.scherm === 'basis' ? 1 : .5); }
  if (V) { const c = $('#vonken'), p = Math.min(1.5, devicePixelRatio || 1); c.width = W * p; c.height = H * p; }
  if (groot()) { V.basis = { s, W, H, top: m.top, R: { x: ox + s * B / 2 - vak[0] / 2, y: oy + s * HO / 2 - vak[1] / 2, b: vak[0], h: vak[1] } }; camera(); } else { K = { s, ox, oy, W, H, top: m.top }; zetBeeld(); }
  if (V) teken();
}
// Zet alles op de plek die in K staat: de grot of het bos erachter, het bord, en de vonken ervoor.
function zetBeeld() {
  const { s, ox, oy, W, H, top } = K, p = Math.min(1.5, devicePixelRatio || 1);
  $('#bos').setAttribute('viewBox', `${-ox / s} ${-(oy + top) / s} ${innerWidth / s} ${innerHeight / s}`);
  if (!V) return;
  $('#veld').setAttribute('viewBox', `${-ox / s} ${-oy / s} ${W / s} ${H / s}`);
  $('#vonken').getContext('2d').setTransform(s * p, 0, 0, s * p, ox * p, oy * p);
}

/* ---------- de kaart ---------- */
// De opdrachten liggen als knikkers op één lange baan van linksboven naar rechtsonder.
const RIJEN = [{ van: [70, 132], tot: [880, 172] }, { van: [900, 318], tot: [110, 358] }, { van: [84, 504], tot: [905, 544] }];
function kaartTekening() {
  if (fase === 4) return eilandKaart();
  if (fase === 3) return sterrenKaart();
  if (fase === 2) return werkKaart();
  const D = Teken, recht = r => `M${r.van.join(' ')}L${r.tot.join(' ')}`;
  const delen = [D.blok('M880 172A73 73 0 0 1 900 318', D.TURKOOIS), D.blok('M110 358A73 73 0 0 0 84 504', D.TURKOOIS), ...RIJEN.map(r => D.blok(recht(r), D.HOUT))];
  const palen = [[250, 146], [720, 170], [250, 356], [720, 332], [250, 516], [720, 538]].map(([x, y]) => D.lijn(`M${x} ${y}V602`, 13) + D.lijn(`M${x} ${y}V602`, 7, '#c58d58')).join('');
  return `<svg viewBox="0 0 1000 610" aria-hidden="true"><g opacity=".92">${palen}</g>${delen.map(d => d.achter).join('')}${delen.map(d => d.voor).join('')}</svg>`;
}
// De kaart van de Werkplaats: dezelfde baan, maar dan van staal, met tandwielen erachter.
function werkKaart() {
  const D = Teken, wiel = (x, y, r, n, c, d) => Werkplaats.tandwiel(x, y, r, n, c, d, STIL, .4, `stroke="${D.INK}" stroke-width="4" stroke-linejoin="round"`);
  const delen = [D.blok('M880 172A73 73 0 0 1 900 318', D.GEEL), D.blok('M110 358A73 73 0 0 0 84 504', D.GEEL), ...RIJEN.map(r => D.blok(`M${r.van.join(' ')}L${r.tot.join(' ')}`, D.STEEN))];
  const palen = [300, 700].map(x => D.lijn(`M${x} 150V602`, 20) + D.lijn(`M${x} 150V602`, 13, '#e08a4a') + D.lijn(`M${x - 3} 156V596`, 3, '#ffc08a')).join('');
  return `<svg viewBox="0 0 1000 610" aria-hidden="true"><g opacity=".5">${wiel(500, 250, 92, 12, '#ffc23c', 40)}${wiel(618, 330, 54, 9, '#8b95bf', -30)}${wiel(180, 442, 70, 10, '#8b95bf', 34)}${wiel(820, 440, 76, 11, '#d9964a', -38)}</g>${palen}${delen.map(d => d.achter).join('')}${delen.map(d => d.voor).join('')}</svg>`;
}
const sterRij = n => `<span class="sr">${[0, 1, 2].map(i => `<svg viewBox="-14 -14 28 28" aria-hidden="true"><path d="${Teken.ster5(0, 0, 12.5, 6.2)}" class="${i < n ? 'vol' : ''}"/></svg>`).join('')}</span>`;

const bordje = b => (b.eiland ? WerkTeken.bordje(b, eilandBordje(b.eiland)) : b.wereld ? WerkTeken.bordje(b, [...Heelal.WERELD[b.wereld].bord, Heelal.WERELD[b.wereld].grond[0]]) : (b.werk ? WerkTeken : Teken).bordje(b));
const baanFase = b => (b.eiland ? 4 : b.wereld ? 3 : b.werk ? 2 : 1);
function kaart() {
  sluitBord(); Basis.sluit();
  const mag = nr => (nr === 4 ? O.openEiland > 0 : O.open > faseBegin(nr)); // zijn de Werkplaats, de ruimte en het eiland al open?
  if (!fase || !mag(fase)) fase = mag(4) && deelTel() ? 4 : mag(3) ? 3 : mag(2) ? 2 : 1;
  const van = faseBegin(fase), dezeFase = Levels.filter(l => faseVan(l.id) === fase), T = k => tr({ 1: 'knikker.kaart', 2: 'knikker.werk', 3: 'knikker.ruimte', 4: 'knikker.eiland' }[fase] + '.' + k);
  zetBos(fase === 4 ? 'vulkaan' : fase === 3 ? 'kaart' : wereldVan(Math.min(faseEind(fase), O.open)));
  const bal = l => {
    const rij = Math.floor((l.id - van - 1) / 5), i = (l.id - 1) % 5, r = RIJEN[rij % 3], t = [.13, .315, .5, .685, .87][i];
    const plek = fase === 4 ? eilandPlek(l) : fase === 3 ? ruimtePlek(l) : `left:${(r.van[0] + (r.tot[0] - r.van[0]) * t) / 10}%;top:${(r.van[1] + (r.tot[1] - r.van[1]) * t - 47) / 6.1}%`;
    const n = O.sterren[l.id], dicht = !magOp(l.id), nu = l.id === (fase === 4 ? O.openEiland : O.open) && n === undefined, naam = tr('knikker.opdracht.' + l.id + '.naam');
    const label = dicht ? tr('knikker.kaart.dicht', { nr: l.id }) : tr('knikker.kaart.level', { nr: l.id, naam, sterren: n || 0 });
    return `<button class="bal${dicht ? ' dicht' : ''}${nu ? ' nu' : ''}" data-op="${l.id}" style="${plek};--c:${Teken.KNIKKERS[(l.id - 1) % 6][0]}" aria-label="${esc(label)}" title="${esc(label)}">
      <span class="glas">${dicht ? Schooltas.icoon('lock') : fase === 4 && n !== undefined ? EilandDecor.deelIcoon(l.id - FASE3 - 1) : fase === 3 && n !== undefined ? vriendPlaatje(vriendVan(l.id), n === 3) : `<b>${l.id}</b>`}</span>${n === undefined ? '' : sterRij(n)}</button>`;
  };
  const tab = nr => { const vol = Levels.filter(l => faseVan(l.id) === nr), n = vol.reduce((a, l) => a + (O.sterren[l.id] || 0), 0), dicht = !mag(nr);
    return `<button class="fase${dicht ? ' dicht' : ''}" data-fase="${nr}" aria-pressed="${fase === nr}">${dicht ? Schooltas.icoon('lock') : ['🌳', '🔧', '🚀', '🌋'][nr - 1]} <span>${esc(tr('knikker.fase.' + nr))}</span><small>${!dicht ? `${n}/${vol.length * 3}` : nr === 4 ? esc(tr('knikker.fase.nog', { aantal: Bewaren.BRUG - O.totaal })) : ''}</small></button>`; }; // i18n-ok
  const banen = O.banen.filter(b => baanFase(b) === fase).map(b => `<div class="baan"><button class="open" data-baan="${b.id}" aria-label="${esc(tr('knikker.kaart.open', { naam: b.naam }))}">${bordje(b)}<span>${esc(b.naam)}</span></button>
    <button class="wegknop" data-weg="${b.id}" aria-label="${esc(tr('knikker.kaart.weg', { naam: b.naam }))}">✕</button></div>`).join('');
  document.body.dataset.scherm = 'kaart';
  $('#scherm').innerHTML = `<div class="kaart">
    <section class="opdrachten" aria-label="${esc(tr('knikker.kaart.opdrachten'))}"><div class="kop"><h1>${esc(tr('knikker.kaart.opdrachten'))}</h1><div class="fases">${tab(1)}${tab(2)}${tab(3)}${tab(4)}</div></div>
      ${fase === 4 ? '<div class="routebak">' : ''}<div class="route${['', '', ' heelal', ' vulkaanroute'][fase - 1]}">${kaartTekening()}${dezeFase.map(bal).join('')}</div>${fase === 4 ? '</div>' : ''}</section>
    <section class="zelf">${fase === 4 ? draakKnop() : ''}${fase === 3 ? `<button class="naarbasis" id="naarBasis"><svg viewBox="-230 -214 460 236" aria-hidden="true">${Heelal.koepel}${O.open > FASE2 + 1 ? `<g transform="translate(-34 -8) scale(1.05)">${RuimteTeken.vriend(0)}</g>` : ''}</svg><span class="knop geel">${esc(tr('knikker.basis.titel'))}</span></button>` : ''}<h2>${esc(T('bouwen'))}</h2>
      <button class="nieuw" id="nieuw"><svg viewBox="-92 -166 262 176" aria-hidden="true"><g transform="translate(46 -46) scale(.6)">${fase === 4 ? EilandDecor.los('ketel', { x: 104, y: -16 }) : fase === 3 ? WerkTeken.stuk({ s: 'ufo', x: 104, y: -60, f: 1 }) : fase === 2 ? WerkTeken.stuk({ s: 'raket', x: 104, y: 58, k: 1 }) : Teken.stuk({ s: 'lus', x: 104, y: -92 })}</g>${(fase === 3 ? RuimteTeken : fase === 2 ? WerkTeken : Teken).bever('kijk')}</svg><span class="knop groen">${Schooltas.icoon('plus')} ${esc(T('nieuw'))}</span></button>${fase === 4 ? `<button class="knop reus" id="reus">${Schooltas.icoon('plus')} ${esc(T('groot'))}</button>` : ''}
      ${banen ? `<h3>${esc(T('mijn'))}</h3><div class="banen">${banen}</div>` : `<p>${esc(T('bouwUitleg'))}</p>`}</section></div>`;
  $('#nieuw').onclick = () => { Geluid.klik(); location.hash = ['bouw', 'machine', 'ruimte', 'eiland'][fase - 1]; };
  if (fase === 4) eilandKaartKnoppen();
  if (fase === 3) {
    $('#naarBasis').onclick = () => { Geluid.klik(); location.hash = 'basis'; };
    document.querySelectorAll('.planeet').forEach(k => { k.onclick = () => { const t = tr('knikker.ruimte.wereld.' + k.dataset.wereld + '.uitleg'); Geluid.poort(); meld(t); Spraak.zeg(t, { rate: .9 }); }; });
  }
  document.querySelectorAll('[data-fase]').forEach(k => { k.onclick = () => {
    const nr = +k.dataset.fase;
    if (nr === 4 && nr !== fase && (!mag(nr) || (!deelTel() && !brugGezien))) { Geluid.klik(); location.hash = 'brug'; return; } // de eerste keer loop je over de brug
    if (!mag(nr)) { Geluid.tik(200); meld(tr(nr === 3 ? 'knikker.fase.eerst3' : 'knikker.fase.eerst', { aantal: FASE1 })); return; }
    if (nr !== fase) { Geluid.klik(); fase = nr; kaart(); $(`[data-fase="${nr}"]`).focus({ preventScroll: true }); }
  }; });
  document.querySelectorAll('[data-op]').forEach(k => { k.onclick = () => {
    const id = +k.dataset.op;
    if (!magOp(id)) { Geluid.tik(200); meld(tr('knikker.kaart.eerst', { nr: id > FASE3 ? O.openEiland : O.open })); if (!STIL) k.animate([{ transform: 'translate(-50%,-50%) rotate(-7deg)' }, { transform: 'translate(-50%,-50%) rotate(7deg)' }, { transform: 'translate(-50%,-50%)' }], 240); return; }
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
  const d = venster(`<h2>${esc(tr('knikker.weg.vraag', { naam: b.naam }))}</h2><div class="klein">${bordje(b)}</div><div class="knoppen"><button class="knop groen" data-eerst data-nee>${esc(tr('knikker.weg.nee'))}</button><button class="knop rood" data-ja>${esc(tr('knikker.weg.ja'))}</button></div>`);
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
const telBallen = st => st.filter(s => s.s === 'bal' || (s.s === 'ijs' && s.b)).length; // in een ijsblok kan er ook een zitten
const over = soort => (V.vrij ? (V.stukken.length < MAX_STUKKEN && !(Werk.BAL[soort] && telBallen(V.stukken) >= MAX_BALLEN) ? Infinity : 0) : (V.level.doos[soort] || 0) - V.stukken.filter(s => sleutel(s) === soort).length);
// Welke onderdelen liggen er in de doos? Bij Zelf uitvinden zijn het er zoveel dat ze in laatjes zitten.
const inDoos = () => (V.vrij ? (V.werk ? laatjes()[V.la] : SOORTEN) : Object.keys(V.level.doos));
const laatjes = () => (V.eiland ? EILANDDOOS : V.wereld ? RUIMTEDOOS : WERKDOOS);
function vulDoos() {
  const rij = V.vrij && V.werk ? `<div class="laatjes">${Object.keys(laatjes()).map(l => `<button class="la" data-la="${l}" aria-pressed="${l === V.la}" aria-label="${esc(tr('knikker.werk.la.' + l))}" title="${esc(tr('knikker.werk.la.' + l))}">${WerkTeken.icoon((V.eiland ? EILANDLA : LAICOON)[l])}</button>`).join('')}</div>` : '';
  $('#doos').innerHTML = rij + inDoos().map(s => `<button class="pak" data-pak="${s}">${(V.werk ? doosIcoon : Teken.icoon)(s, V.level && V.level.maak && V.level.maak[s])}<b></b></button>`).join('');
  document.querySelectorAll('[data-pak]').forEach(k => { k.addEventListener('pointerdown', e => pakDoos(e, k.dataset.pak)); k.addEventListener('click', e => { if (e.detail === 0) legNeer(k.dataset.pak); }); });
  document.querySelectorAll('[data-la]').forEach(k => { k.onclick = () => { V.la = k.dataset.la; Geluid.pak(); vulDoos(); knoppen(); $(`[data-la="${V.la}"]`).focus({ preventScroll: true }); }; });
}

function openBord(v) {
  sluitBord();
  V = { vast: [], stukken: [], sterren: [], sel: null, sleep: null, rit: null, ballen: [], spoor: [], terug: [], missers: 0, hint: 0, volgnr: 0, inEmmer: 0, stand: 'kijk', la: 'rollen', gezien: new Set(), kijk: { x: 0, y: 0, w: 0 }, nieuws: [], volg: true, ...v };
  V.los = V.vrij && !V.werk; fase = baanFase(V);
  zetBos(V.eiland ? `grot-${V.grot}-${V.eiland}` : V.wereld || (V.vrij ? (V.werk ? 'atelier' : 'dag') : V.level.kamer || wereldVan(V.level.id)));
  document.body.classList.toggle('werk', !!V.werk);
  document.body.dataset.scherm = 'bord';
  document.body.classList.toggle('reus', groot());
  const knop = (id, icoon, tekst, klas = '') => `<button class="rondje ${klas}" id="${id}" aria-label="${esc(tekst)}" title="${esc(tekst)}">${icoon}</button>`;
  $('#scherm').innerHTML = `<div class="spel${V.vrij ? ' vrij' : ''}${groot() ? ' reuzenbord' : ''}">
    <svg id="veld" tabindex="0" role="application" aria-label="${esc(tr('knikker.bouw.bord'))}"><g id="lAchter"></g>${V.eiland ? '<g id="lWater"></g>' : ''}<g id="lSpoor"></g><g id="lStaart"></g>${V.wereld ? '<g id="lLicht"></g>' : ''}<g id="lBal"></g><g id="lVoor"></g><g id="lSter"></g><g id="lHint"></g><g id="lGreep"></g>${V.wereld || V.eiland ? '<g id="lRoep"></g>' : ''}</svg>
    <canvas id="vonken" aria-hidden="true"></canvas>
    <div class="onder">
      <div class="doos${V.eiland && !V.vrij ? ' n' + Object.keys(V.level.doos).length : ''}" id="doos" role="group" aria-label="${esc(tr('knikker.bouw.doos'))}"></div>
      <div class="zij">
        ${V.vrij ? `<input id="naam" maxlength="40" value="${esc(V.naam)}" aria-label="${esc(tr('knikker.bouw.naam'))}">` : ''}
        <div class="praat"><p id="ballon" aria-live="polite"></p><button class="lees" id="lees" aria-label="${esc(tr('knikker.bouw.lees'))}" title="${esc(tr('knikker.bouw.lees'))}">${Schooltas.icoon('volume')}</button></div>
        ${V.werk && !V.vrij ? `<div class="doelen" role="img" aria-label="${esc(tr('knikker.werk.doelen'))}">${werkDoelen()}</div>` : ''}
        ${groot() ? miniHtml() : ''}<div class="bever" id="bever"></div>
        <div class="acties"><div class="hulp">${knop('hint', Schooltas.icoon('bulb'), tr('knikker.bouw.hint'), 'geel hidden')}${knop('terug', Schooltas.icoon('undo'), tr('knikker.bouw.terug'))}${knop('leeg', '🧹', tr('knikker.bouw.leeg'))}${V.wereld || V.eiland ? knop('traag', '🐢', tr('knikker.ruimte.traag'), 'traag') : ''}${V.eiland ? knop('boek', BOEKICOON, tr('knikker.boek.titel'), 'boekknop') : ''}${groot() ? knop('volg', '🎥', tr('knikker.eiland.volg')) + knop('heel', '🔍', tr('knikker.eiland.dichtbij')) : ''}${V.wereld && V.vrij ? knop('wereld', wereldIcoon(V.wereld), tr('knikker.ruimte.anders')) + knop('verras', '🎲', tr('knikker.ruimte.verras.knop')) : ''}</div>
        ${V.los ? `<button class="knop rood stop hidden" id="stop">${esc(tr('knikker.bouw.stop'))}</button>` : ''}<button class="knop groen los" id="los"></button></div>
      </div></div></div>`;
  opTik($('#los'), losKnop); opTik($('#hint'), geefHint); opTik($('#terug'), zetTerug); opTik($('#leeg'), maakLeeg);
  if (V.los) opTik($('#stop'), stopRit);
  if (V.eiland) { opTik($('#boek'), naarBoek); boekStip(); opTik($('#traag'), zetTraag); $('#traag').setAttribute('aria-pressed', traag); }
  if (groot()) { opTik($('#volg'), () => { V.volg = V.wilVolgen = !V.volg; volgKnop(); Geluid.klik(); }); opTik($('#heel'), wisselHeel); volgKnop(); miniLuister(); kijkLuister($('#veld')); }
  if (V.wereld) { opTik($('#traag'), zetTraag); $('#traag').setAttribute('aria-pressed', traag); if (V.vrij) { opTik($('#wereld'), kiesWereld); opTik($('#verras'), verrasMij); } }
  if (V.vrij) { $('#naam').onchange = $('#naam').oninput = () => { V.naam = $('#naam').value; bewaarStraks(); }; }
  opTik($('#lees'), () => { if (Spraak.bezig()) Spraak.stop(); else Spraak.zeg($('#ballon').textContent, { rate: .9 }); });
  const veld = $('#veld');
  veld.addEventListener('pointerdown', pakVeld); veld.addEventListener('keydown', toets);
  vulDoos();
  zegt(V.vrij ? tr(V.eiland ? 'knikker.eiland.tip' : V.wereld ? 'knikker.ruimte.tip' : V.werk ? 'knikker.werk.tip' : 'knikker.bouw.tip') : tr('knikker.opdracht.' + V.level.id + '.tip'));
  balk(V.vrij ? tr(V.eiland ? 'knikker.eiland.bouwen' : V.wereld ? 'knikker.ruimte.bouwen' : V.werk ? 'knikker.werk.bouwen' : 'knikker.kaart.bouwen') : V.level.id + '. ' + tr('knikker.opdracht.' + V.level.id + '.naam'));
  meet(); knoppen(); if (groot()) legReusUit();
}
function openLevel(l) {
  openBord({ vrij: false, werk: !!l.werk, wereld: l.wereld, eiland: l.eiland, grot: l.grot, ...missers[l.id], level: l, vast: (l.vast || []).map(s => ({ ...s, vast: true })), start: l.start, emmer: l.emmer, sterren: l.sterren, stukken: kopie(onthouden[l.id] || []) });
}
function openBaan(b, werk, wereld, eiland) {
  let nr = O.banen.filter(x => baanFase(x) === baanFase({ werk, wereld, eiland })).length + 1; const nieuw = eiland ? 'knikker.eiland.machine' : wereld ? 'knikker.ruimte.machine' : werk ? 'knikker.werk.machine' : 'knikker.bouw.baan';
  while (O.banen.some(x => x.naam === tr(nieuw, { nr }))) nr++;
  const id = b ? b.id : 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  if (werk) { openBord({ vrij: true, werk, wereld, eiland, grot: eiland === 2 ? 'nest' : 'smelt', la: eiland ? 'water' : wereld ? 'ruimte' : 'rollen', id, naam: b ? b.naam : tr(nieuw, { nr }), stukken: b ? kopie(b.stukken) : [] }); return; }
  openBord({ vrij: true, id, naam: b ? b.naam : tr(nieuw, { nr }), start: b ? { ...b.start } : { x: 200, y: 80 }, emmer: b ? { ...b.emmer } : { x: 760, y: Natuur.GROND }, stukken: b ? kopie(b.stukken) : [] });
}
function sluitBord() {
  if (!V) return;
  if (V.vrij) bewaarNu(); else { onthouden[V.level.id] = kopie(V.stukken); if (V.eiland) missers[V.level.id] = { missers: V.missers, hint: V.hint }; }
  Spraak.stop(); Geluid.rol(0); clearTimeout(V.klok); V.sleep = null; V = null; vonken = []; document.body.classList.remove('werk', 'breed', 'reus');
  document.querySelectorAll('.waas').forEach(w => w.remove());
}

/* ---------- bewaren (gaat vanzelf) ---------- */
const wachtrij = Bewaren.maak({
  stuurBaan: (id, baan) => api('PUT', 'api/banen/' + id, baan),
  stuurSterren: (id, sterren) => api('POST', 'api/opdracht', { id, sterren }, { keepalive: true }).then(neemOver),
  stuurOntdekt: ontdekt => api('POST', 'api/ontdekt', { ontdekt }),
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
  const { id, start, emmer } = V, naam = V.naam.trim() || tr(V.eiland ? 'knikker.eiland.machine' : V.wereld ? 'knikker.ruimte.machine' : V.werk ? 'knikker.werk.machine' : 'knikker.bouw.baan', { nr: 1 });
  const baan = kopie(V.werk ? { naam, werk: true, ...(V.wereld ? { wereld: V.wereld } : {}), ...(V.eiland ? { eiland: V.eiland } : {}), stukken: V.stukken } : { naam, start, emmer, stukken: V.stukken });
  O = Bewaren.metBaan(O, id, baan); // de kaart klopt meteen
  wachtrij.baan(id, baan);
}
function bewaarLevel(id, n) {
  if (V.totaalVoor === undefined) V.totaalVoor = O.totaal; // om te zien of de brug nu af is
  O = Bewaren.metSterren(O, id, n, Levels.length); $('#aantalSterren').textContent = O.totaal;
  if (!O.meekijken) wachtrij.sterren(id, n);
}
addEventListener('online', wachtrij.stuur);
// Gaat de pagina dicht, dan nog snel de banen versturen; keepalive mag dat ook als de pagina al weg is.
addEventListener('pagehide', () => { bewaarNu(); for (const [id, baan] of wachtrij.wachtend()) api('PUT', 'api/banen/' + id, baan, { keepalive: true, signal: undefined }).catch(() => {}); });

/* ---------- tekenen ---------- */
function teken() {
  if (!V) return;
  if (V.werk) werkTeken(); else tekenBos();
  $('#lSter').innerHTML = V.sterren.map((p, i) => (V.rit && V.rit.gehad.has(i) ? '' : Teken.ster(p[0], p[1], i))).join('');
  $('#lHint').innerHTML = V.rit ? '' : hintTekening();
  $('#lSpoor').innerHTML = V.rit && !V.los ? '' : V.spoor.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i % 2 ? 4 : 5.5}"/>`).join('');
  tekenGrepen(); tekenBallen(true);
}
function tekenBos() {
  const delen = alles().map(Teken.deel), sel = V.sel, laag = k => delen.map((d, i) => `<g data-nr="${i}">${d[k]}</g>`).join('');
  const { start, emmer } = V;
  const gloed = typeof sel === 'number' && V.stukken[sel] ? Teken.gloed(V.stukken[sel]) : '';
  $('#lAchter').innerHTML = (sel === 'start' ? `<rect x="${start.x - 40}" y="${start.y - 66}" width="80" height="104" rx="18" fill="#ffe14d"/>` : '') + (sel === 'emmer' ? `<ellipse cx="${emmer.x}" cy="${emmer.y - 60}" rx="92" ry="92" fill="#ffe14d" opacity=".8"/>` : '')
    + Teken.startAchter(start.x, start.y) + Teken.emmerAchter(emmer.x, emmer.y) + gloed + laag('achter');
  $('#lVoor').innerHTML = laag('voor') + Teken.startVoor(start.x, start.y) + Teken.emmerVoor(emmer.x, emmer.y) + (V.inEmmer ? `<g class="teller"><circle cx="${emmer.x}" cy="${emmer.y - 40}" r="26" fill="#fff" stroke="${Teken.INK}" stroke-width="3.5"/><text x="${emmer.x}" y="${emmer.y - 29}">${V.inEmmer}</text></g>` : '');
}
let tekenStraks = 0;
const tekenGauw = () => { if (!tekenStraks) tekenStraks = requestAnimationFrame(() => { tekenStraks = 0; teken(); }); };

function hintTekening() {
  if (V.eiland) return plekTekening();
  if (V.vrij || !V.hint) return '';
  return V.level.oplossing.slice(0, V.hint).map(doek().hint).join('');
}

// De rondjes om aan te draaien of een plank te rekken, en het kruisje om iets weg te doen.
function grepen() {
  if (typeof V.sel !== 'number' || !V.stukken[V.sel]) return [];
  const s = V.stukken[V.sel], uit = [], r = Natuur.rad, F = veld();
  if (V.werk && s.s !== 'plank') return werkGrepen(s);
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
  const past = (x, y) => x > 20 && x < F.B - 20 && y > 24 && y < F.H - 20;
  uit.push(past(weg[0], weg[1]) || !past(weg[2], weg[3]) ? { wat: 'weg', x: klem(weg[0], 24, F.B - 24), y: klem(weg[1], 24, F.H - 24) } : { wat: 'weg', x: weg[2], y: weg[3] });
  return uit;
}
const greepMaat = () => klem(17 / K.s, 18, V.werk ? 56 : 44);
function tekenGrepen() {
  const m = greepMaat(), s = V.stukken[V.sel];
  $('#lGreep').innerHTML = (V.sleep && V.sleep.wat === 'stuk' && V.sleep.bewogen) || (V.rit && !V.los) ? '' : grepen().map(g => {
    const stok = g.wat === 'draai' ? `<path d="M${s.x} ${s.y}L${g.x} ${g.y}" stroke="#fff" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>` : '';
    const teken = g.wat === 'stand' ? standTeken(s) : g.wat === 'spiegel' ? '<path d="M-10 0H10M-6 -5L-11 0L-6 5M6 -5L11 0L6 5" stroke-width="3.4"/>' : g.wat === 'kleur' ? (s.k === undefined ? '<path d="M-7 0H7M0 -7V7" stroke-width="3" opacity=".45"/>' : `<circle r="12.5" style="fill:${WerkTeken.KLEUREN[s.k].c};stroke-width:2"/>${WerkTeken.merk(s.k, 0, 0, 6)}`) : g.wat === 'weg' ? '<path d="M-7 -7L7 7M7 -7L-7 7" stroke-width="4.5"/>' : g.wat === 'draai' ? '<path d="M8 -4A9 9 0 1 0 8 5M10 -11V-3H2" stroke-width="3.6"/>' : '<path d="M0 -10V10M-5 -6L0 -11L5 -6M-5 6L0 11L5 6" stroke-width="3.4"/>';
    return `${stok}<g transform="translate(${g.x} ${g.y}) scale(${m / 18})" class="greep ${g.wat}"><circle r="17"/>${teken}</g>`;
  }).join('');
}

/* ---------- de bever en de knoppen ---------- */
function zegt(tekst, stand = 'kijk') {
  $('#ballon').textContent = tekst;
  if (V.stand !== stand || !$('#bever').firstChild) { V.stand = stand; $('#bever').innerHTML = `<svg viewBox="-78 -164 156 170" aria-hidden="true">${bever(stand)}</svg>`; }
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
    const s = k.dataset.pak, n = over(s), naam = naamVan(s);
    k.disabled = n <= 0; k.querySelector('b').textContent = n === Infinity ? '' : n > 0 ? n : '';
    const label = n === Infinity ? naam : tr('knikker.bouw.over', { naam, aantal: Math.max(0, n) }); k.setAttribute('aria-label', label); k.title = label;
  });
  const loopt = !!V.rit, nog = V.los && loopt;
  $('#los').innerHTML = loopt && !V.los ? esc(tr('knikker.bouw.stop')) : Schooltas.icoon('play') + esc(tr(nog ? 'knikker.bouw.nog' : 'knikker.bouw.los'));
  $('#los').classList.toggle('rood', loopt && !V.los); $('#los').classList.toggle('groen', !loopt || V.los);
  $('#los').classList.toggle('lonk', !loopt && !V.vrij && V.stukken.length > 0 && Object.keys(V.level.doos).every(s => over(s) <= 0));
  if (V.los) $('#stop').classList.toggle('hidden', !loopt);
  $('.spel').classList.toggle('rolt', loopt);
  $('#terug').disabled = !V.terug.length; $('#leeg').disabled = !V.stukken.length;
  $('#hint').classList.toggle('hidden', V.vrij || V.missers < (V.eiland ? 2 : 1)); // op het eiland komt het lampje pas na twee keer missen
}
function geefHint() {
  if (V.eiland) { eilandHint(); return; }
  stopRit(); V.hint = Math.min(V.level.oplossing.length, V.hint + 1); Geluid.ster(0);
  zegt(tr(V.werk ? 'knikker.werk.hint' : 'knikker.hint')); teken();
}

/* ---------- bouwen ---------- */
const stand = () => ({ stukken: kopie(V.stukken), start: { ...V.start }, emmer: { ...V.emmer }, wereld: V.wereld });
function onthoud(oud) { V.terug.push(oud || stand()); if (V.terug.length > 40) V.terug.shift(); }
function veranderd() {
  if (V.rit) { if (V.los) nieuweRit(); else stopRit(); }
  knoppen(); bewaarStraks(); tekenGauw();
}
function zetTerug() { const t = V.terug.pop(); if (!t) return; const w = V.wereld; Object.assign(V, t); if (w !== V.wereld) naarWereld(V.wereld); V.sel = null; Geluid.pak(); veranderd(); }
function maakLeeg() { if (!V.stukken.length) return; onthoud(); V.stukken = []; V.sel = null; V.spoor = []; Geluid.weg(); veranderd(); }

function maakStuk(soort, x, y) {
  if (V.werk) return werkStuk(soort, x, y);
  if (soort === 'plank') return { s: soort, x1: x - 130, y1: y - 40, x2: x + 130, y2: y + 40 };
  const s = { s: soort, x, y };
  if (soort === 'bocht') s.h = 90; if (soort === 'veer') s.h = 0; if (soort === 'wind') s.h = -90;
  if (soort === 'bel') s.k = V.stukken.filter(q => q.s === 'bel').length % 6;
  return s;
}
const midden = s => (s.s === 'plank' ? { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 } : { x: s.x, y: s.y });
function schuif(s, dx, dy) { if (s.s === 'plank') { s.x1 += dx; s.y1 += dy; s.x2 += dx; s.y2 += dy; } else { s.x += dx; s.y += dy; } }
function zetOp(s, x, y) {
  const m = midden(s), F = veld(); x = klem(x, 20, F.B - 20); y = klem(y, 30, F.GROND - (V.werk ? 0 : 12));
  if (V.werk) { x = Math.round(x / 10) * 10; y = Math.round(y / 10) * 10; } // het werkbord heeft gaatjes: zo staat iets makkelijk recht
  schuif(s, x - m.x, y - m.y);
}
// Dicht bij het eind van een ander stuk? Dan klikt het vast, zodat er geen kiertje blijft.
function klikVast(s, alleen) {
  if (s.s === 'mal') return malKlik(s);
  const { punten } = veld(), eigen = punten(s), ander = alles().filter(q => q !== s).flatMap(punten); let best = null;
  eigen.forEach((p, i) => { if (alleen !== undefined && i !== alleen) return; for (const q of ander) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 20 && (!best || d < best.d)) best = { d, dx: q[0] - p[0], dy: q[1] - p[1] }; } });
  return best;
}
const rond = s => { for (const k of ['x', 'y', 'x1', 'y1', 'x2', 'y2']) if (k in s) s[k] = Math.round(s[k] * 10) / 10; };

const wereld = e => { const m = $('#scherm').getBoundingClientRect(); return { x: (e.clientX - m.left - K.ox) / K.s, y: (e.clientY - m.top - K.oy) / K.s }; };
function legNeer(soort) {
  if (over(soort) <= 0) return;
  if (V.rit && !V.los) stopRit();
  onthoud(); const n = V.stukken.length, F = veld(), kijk = groot() && V.kijk.w, s = maakStuk(soort, (kijk ? V.cx : F.B / 2) - 60 + (n * 70) % 210, (kijk ? V.cy - 100 : F.H * .4 + 10) + (n * 50) % 160);
  if (s.s === 'mal') malNeer(s);
  V.stukken.push(s); V.sel = V.stukken.length - 1; Geluid.leg(); tipBij(s); veranderd();
}
// In de eerste opdrachten en bij vrij bouwen vertelt de bever hoe je iets draait; daarna komt de tip van de opdracht terug.
const tipLevel = () => { if (!V.vrij) zegt(tr('knikker.opdracht.' + V.level.id + '.tip')); };
function tipBij(s) { if (V.werk) { const w = sleutel(s); if (!V.gezien.has(w)) { V.gezien.add(w); zegt(uitlegVan(w)); } return; } if (V.vrij || (V.level.id <= 6 && V.stukken.length === 1)) { if (s.s === 'plank') zegt(tr('knikker.bouw.tipPlank')); else if (s.s === 'bel') zegt(tr('knikker.bouw.tipBel')); else if (DRAAIVER[s.s]) zegt(tr('knikker.bouw.tipGrepen')); } }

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
  const p = wereld(e), m = greepMaat() * 1.35, schuiven = laat => { V.sleep = kijkSleep(e); volg(e, () => { const sl = V.sleep; V.sleep = null; if (!sl.bewogen) laat(); }); };
  if (groot() && V.rit) { schuiven(() => { if (V.rit && (!V.klaar || V.vrij)) stopRit(); }); return; } // op het grote bord kun je rondkijken terwijl de machine loopt; een tik stopt hem
  if (V.rit && !V.los) { if (V.klaar && !V.vrij) return; stopRit(); }
  const g = grepen().map(q => ({ ...q, d: Math.hypot(q.x - p.x, q.y - p.y) })).filter(q => q.d < m).sort((a, b) => a.d - b.d)[0];
  if (g && g.wat === 'weg') { doeWeg(V.sel); return; }
  if (g && (g.wat === 'spiegel' || g.wat === 'kleur' || g.wat === 'stand')) { const s = V.stukken[V.sel]; onthoud(); if (g.wat === 'kleur') werkKleur(s); else if (g.wat === 'stand') eilandStand(s); else s.f = -s.f; Geluid.klik(); veranderd(); return; }
  if (g) { V.sleep = { wat: g.wat, i: V.sel, dx: g.x - p.x, dy: g.y - p.y, oud: stand(), bewogen: false }; volg(e, laatLosGreep); return; }
  const ruim = Math.max(16, 20 / K.s); let best = null;
  V.stukken.forEach((s, i) => { const d = veld().afstand(s, p.x, p.y) - (i === V.sel ? 6 : 0); if (d < ruim && (!best || d <= best.d)) best = { i, d }; });
  if (!best && V.los) {
    if (Math.abs(p.x - V.start.x) < 40 && p.y > V.start.y - 70 && p.y < V.start.y + 50) best = { i: 'start' };
    else if (Math.abs(p.x - V.emmer.x) < 72 && p.y > V.emmer.y - 130 && p.y < V.emmer.y + 14) best = { i: 'emmer' };
  }
  // Tik op een grijs onderdeel: dan vertelt de bever wat het doet.
  if (!best && V.werk) { const w = V.vast.map(s => ({ s, d: Werk.afstand(s, p.x, p.y) })).filter(q => q.d < ruim).sort((a, b) => a.d - b.d)[0]; if (w) { zegt(uitlegVan(sleutel(w.s))); Geluid.pak(); } }
  if (!best) { if (V.sel !== null) { V.sel = null; teken(); } if (groot()) schuiven(() => {}); return; }
  const al = best.i === V.sel; V.sel = best.i;
  const c = best.i === 'start' ? V.start : best.i === 'emmer' ? V.emmer : midden(V.stukken[best.i]);
  V.sleep = { wat: typeof best.i === 'number' ? 'stuk' : best.i, i: best.i, dx: c.x - p.x, dy: c.y - p.y, oud: stand(), al, x0: e.clientX, y0: e.clientY, bewogen: false };
  Geluid.pak(); teken(); volg(e, ev => { const sl = V.sleep; V.sleep = null; laatVallen(ev, sl); });
}
function sleepNaar(e) {
  const sl = V.sleep, p = wereld(e);
  if (!sl.bewogen && sl.x0 !== undefined) { if (Math.hypot(e.clientX - sl.x0, e.clientY - sl.y0) < 7) return; }
  sl.bewogen = true;
  if (sl.wat === 'kijk') { kijkNaarSleep(e, sl); return; }
  if (groot()) randSchuif(e);
  if (sl.wat === 'doos') {
    if (V.rit && !V.los) stopRit();
    sl.oud = stand(); sl.nieuw = true; sl.wat = 'stuk'; sl.dx = 0; sl.dy = sl.vinger ? -46 / K.s : 0;
    V.stukken.push(maakStuk(sl.soort, p.x, p.y)); V.sel = sl.i = V.stukken.length - 1; Geluid.pak(); knoppen();
  }
  if (sl.wat === 'start') { V.start = { x: Math.round(klem(p.x + sl.dx, 50, 950)), y: Math.round(klem(p.y + sl.dy, 70, 480)) }; } else if (sl.wat === 'emmer') { V.emmer = { x: Math.round(klem(p.x + sl.dx, 80, 920)), y: Natuur.GROND }; } else {
    const s = V.stukken[sl.i];
    if (sl.wat === 'stuk') {
      const mal = V.eiland && malVan(s), van = midden(s);
      zetOp(s, p.x + sl.dx, p.y + sl.dy);
      const v = klikVast(s); if (v) schuif(s, v.dx, v.dy);
      if (mal) { const nu = midden(s); schuif(mal, nu.x - van.x, nu.y - van.y); } // wat er in de oven zit, gaat mee
      klikGeluid(sl, v);
      $('#doos').classList.toggle('gooi', boven($('#doos'), e));
    } else if (sl.wat === 'draai') {
      const a = Math.atan2(p.y + sl.dy - s.y, p.x + sl.dx - s.x) * 180 / Math.PI - (V.werk ? WERKDRAAI[s.s][0] : DRAAIBAAR[s.s]);
      const recht = Math.round(a / 45) * 45;
      let h = LICHT.has(s.s) && Math.abs(a - recht) < 12 ? recht : Math.round(a / 5) * 5; // een spiegel klikt vast als hij recht of precies schuin staat
      h = ((h + 180) % 360 + 360) % 360 - 180;
      if (h !== s.h) s.h = h;
    } else {
      const [ex, ey, vx, vy] = sl.wat === 'eind1' ? ['x1', 'y1', s.x2, s.y2] : ['x2', 'y2', s.x1, s.y1];
      const F = veld(), x = klem(p.x + sl.dx, 0, F.B), y = klem(p.y + sl.dy, 20, F.GROND), l = Math.hypot(x - vx, y - vy) || 1, n = klem(l, KORTST, LANGST);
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
    if (s && V.werk) zegt(uitlegVan(sleutel(s)));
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
    else if (s.f) s.f = -s.f;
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
  if (V.werk) { werkStart(); return; }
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
function stopRit() { if (!V || !V.rit) return; clearTimeout(V.klok); V.rit = null; V.klaar = false; Geluid.rol(0); if (V.eiland) eilandStop(); teken(); knoppen(); }

let loopt = false, vonken = [];
function draai() { if (loopt) return; loopt = true; let voor = performance.now(); const beeld = nu => { const dt = Math.min(.05, (nu - voor) / 1000); voor = nu; if (V && (V.rit || vonken.length)) { try { if (V.rit) rijd(dt); tekenVonken(dt); } catch (e) { console.error(e); stopRit(); } requestAnimationFrame(beeld); } else { loopt = false; if (V) tekenVonken(0); } }; requestAnimationFrame(beeld); }

function rijd(dt) {
  if (V.werk) { werkRijd(dt); return; }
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
  if (V.werk) { werkBallen(opnieuw); return; }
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
  if (V.eiland) { eilandUitslag(n); return; }
  const id = V.level.id, laatste = id === FASE3, open = id === FASE1 || id === FASE2; // na opdracht 15 gaat de Werkplaats open, na 30 de ruimte
  const brug = V.totaalVoor < Bewaren.BRUG && O.totaal >= Bewaren.BRUG; V.totaalVoor = undefined; // net genoeg sterren voor het eiland
  const erbij = id === FASE2 ? '3' : '', vr = id > FASE2 ? vriendVan(id) : -1, vriend = vr < 0 ? null : k => tr('knikker.vriend.' + vr + '.' + k), titel = vriend ? tr('knikker.ruimte.vrij', { naam: vriend('naam') }) : tr('knikker.klaar.' + n);
  const ster = i => `<svg viewBox="-30 -30 60 60" class="${i < n ? 'vol' : ''}" style="animation-delay:${.15 + i * .18}s" aria-hidden="true"><path d="${Teken.ster5(0, 0, 27, 13.5)}"/></svg>`;
  const d = venster(`<div class="bever">${vriend ? vriendPlaatje(vr, n === 3) : `<svg viewBox="-78 -164 156 170" aria-hidden="true">${(erbij ? RuimteTeken : open ? WerkTeken : doek()).bever('blij')}</svg>`}</div><h2>${esc(titel)}</h2>${vriend ? `<p class="zegt">„${esc(vriend('zegt'))}”</p>` : ''}<div class="sterren">${[0, 1, 2].map(ster).join('')}</div>
    ${vriend ? `<p class="weetje"><span><b>💡 ${esc(tr('knikker.ruimte.wist'))}</b> ${esc(vriend('weetje'))}</span><button class="lees" data-lees aria-label="${esc(tr('knikker.bouw.lees'))}">${Schooltas.icoon('volume')}</button></p>` : ''}
    ${laatste ? `<p>${esc(tr(vriend ? 'knikker.ruimte.alles' : 'knikker.klaar.alles'))}</p>` : open ? `<p>${esc(tr('knikker.fase.open' + erbij))}</p>` : n < 3 ? `<p>${esc(tr('knikker.klaar.meer'))}</p>` : ''}
    ${brug ? `<p class="brugaf"><b>🌋 ${esc(tr('knikker.brug.net'))}</b></p>` : ''}
    <div class="knoppen"><button class="knop" data-nog>${Schooltas.icoon('undo')} ${esc(tr('knikker.klaar.nogeens'))}</button><button class="knop${brug ? '' : ' groen'}"${brug ? '' : ' data-eerst'} data-verder>${esc(tr(laatste ? 'knikker.basis.naar' : open ? 'knikker.fase.naar' + erbij : 'knikker.klaar.volgende'))} ${Schooltas.icoon('next')}</button>${brug ? `<button class="knop groen" data-eerst data-brug>${esc(tr('knikker.brug.kijk'))} ${Schooltas.icoon('next')}</button>` : ''}</div>`, 'uitslag');
  if (brug) d.querySelector('[data-brug]').onclick = () => { d.sluit(); Geluid.klik(); location.hash = 'brug'; };
  d.querySelector('[data-nog]').onclick = () => { Spraak.stop(); d.sluit(); tipLevel(); };
  if (vriend) { Geluid.stem(vr); d.querySelector('[data-lees]').onclick = () => { if (Spraak.bezig()) Spraak.stop(); else Spraak.zeg(`${vriend('zegt')} ${tr('knikker.ruimte.wist')} ${vriend('weetje')}`, { rate: .9 }); }; }
  d.querySelector('[data-verder]').onclick = () => { d.sluit(); Geluid.klik(); location.hash = laatste ? 'basis' : id + 1; };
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
  Basis.sluit();
  const h = location.hash.slice(1), nr = +h, baan = h.startsWith('baan=') && O.banen.find(b => b.id === h.slice(5));
  const l = Levels.find(q => q.id === nr);
  if (h !== 'boek') boekVan = '';
  if (l && magOp(nr)) openLevel(l);
  else if (h === 'bouw') openBaan(null, false);
  else if (h === 'machine' && O.open > FASE1) openBaan(null, true);
  else if (h === 'ruimte' && O.open > FASE2) openBaan(null, true, 'maan');
  else if ((h === 'eiland' || h === 'reus') && O.openEiland) openBaan(null, true, undefined, h === 'reus' ? 2 : 1);
  else if (h === 'basis' && O.open > FASE2) Basis.open();
  else if (h === 'brug') openBrug();
  else if (h === 'boek' && O.openEiland) openBoek();
  else if (h === 'draak' && O.openEiland) openDraak();
  else if (baan) openBaan(baan, !!baan.werk, baan.wereld, baan.eiland);
  else kaart();
}
addEventListener('hashchange', route);
addEventListener('resize', () => { if (O) meet(); });
(async () => { try { O = await api('GET', 'api/overzicht'); route(); } catch (e) { meld(e.message); } })();
