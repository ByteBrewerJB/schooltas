// Knikkerbaan – het bord van de Werkplaats (fase 2), en ook van de ruimte (fase 3, met ruimtebord.js erbij): welke onderdelen er zijn, hoe je ze draait of omkeert, en wat
// je ziet en hoort als een machine loopt. app.js doet de rest (slepen, bewaren, de kaart) voor beide fases.
// De natuurkunde staat in werk.js, de tekeningen in werkteken.js en werkplaats.js.
'use strict';
const WERKDOOS = { // bij Zelf uitvinden, in drie laatjes
  rollen: ['plank', 'bocht', 'band', 'veer', 'lus', 'buis', 'wip', 'katrol', 'molen'],
  machines: ['domino', 'kanon', 'wind', 'magneet', 'cactus', 'bel', 'knop', 'luik'],
  ballen: ['knikker', 'kogel', 'stuiter', 'ballon', 'post', 'emmer', 'raket', 'lamp', 'egel'],
};
const WERKDRAAI = { bocht: [225, 88], veer: [-90, 92], wind: [0, 104], kanon: [0, 128], buis: [0, 92], knop: [-90, 84], luik: [0, 116],
  laser: [0, 100], spiegel: [-90, 84], paneel: [-90, 86], poort: [-90, 96], turbo: [0, 98], omkeer: [0, 94], kussen: [-90, 88], zuiger: [0, 128] }; // draairondje: hoek vanaf h, en hoe ver
const WERKKLEUR = new Set(['buis', 'knop', 'luik', 'raket', 'lamp', 'wind', 'band', 'magneet', 'laser', 'paneel', 'poort', 'omkeer', 'vuurwerk', 'vriend', 'ijs', 'robot',
  'kraan', 'sluis', 'vriesblazer', 'ketel', 'zuiger', 'fluit', 'mandje', 'sloopkogel', 'dynamo', 'stroomplaat', 'samenslot', 'weegschaal', 'teller']);
const ALTIJD = new Set(['wind', 'band', 'magneet', 'laser', 'robot', 'kraan', 'vriesblazer', 'mandje', 'samenslot']); // die doen het ook zonder knop (een samenslot zonder kleur is een doel)
const MAX_BALLEN = 12, FASE1 = 15;
const sleutel = s => (s.s === 'bal' ? s.b : s.s === 'mal' ? 'mal_' + s.m : s.s);
// De naam en de uitleg van iets uit de doos. Een mal (mal_goud, mal_hout ...) heeft er één, met de naam van de stof erin.
const isMal = w => w.startsWith('mal_'), stofIn = w => ({ stof: tr('knikker.stof.' + w.slice(4) + '.naam').toLowerCase() });
const naamVan = w => (isMal(w) ? tr('knikker.stuk.mal', stofIn(w)) : tr('knikker.stuk.' + w));
const uitlegVan = w => (isMal(w) ? tr('knikker.werk.uitleg.mal', stofIn(w)) : Eiland.STOF[w] && (!V || V.eiland) ? tr('knikker.stof.' + w + '.zegt') : tr('knikker.werk.uitleg.' + w)); // op het eiland heeft elk materiaal zijn eigen zinnetje
const doosIcoon = (w, extra) => (isMal(w) ? EilandTeken.malIcoon(w.slice(4)) : WerkTeken.icoon(w, extra));
const kamerVan = id => (id > FASE2 ? ruimteVan(id) : ['atelier', 'machines', 'sterren'][Math.floor((id - FASE1 - 1) / 5)] || 'sterren');

function werkStuk(soort, x, y) {
  const eigen = (V.level && V.level.maak && V.level.maak[soort]) || {};
  if (Werk.BAL[soort]) return { s: 'bal', x, y, b: soort, ...(soort === 'robot' ? { f: 1 } : {}), ...eigen };
  if (Ruimte.eigen.has(soort)) return { ...ruimteStuk(soort, x, y), ...eigen };
  if (Eiland.eigen.has(soort) || soort.startsWith('mal_')) return { ...eilandStuk(soort, x, y), ...eigen };
  if (soort === 'plank') return { s: soort, x1: x - 130, y1: y - 40, x2: x + 130, y2: y + 40 };
  const s = { s: soort, x, y };
  if (WERKDRAAI[soort]) s.h = { bocht: 90, wind: 0, kanon: -45, buis: -90 }[soort] || 0;
  if (['wip', 'band', 'katrol'].includes(soort)) s.f = 1;
  if (soort === 'bel') s.k = V.stukken.filter(q => q.s === 'bel').length % 6;
  else if (WERKKLEUR.has(soort) && !ALTIJD.has(soort)) {
    // Een buis zoekt vanzelf een maatje; de rest begint met de eerste kleur.
    s.k = 0; if (soort === 'buis') while (s.k < 3 && V.stukken.filter(q => q.s === 'buis' && q.k === s.k).length > 1) s.k++;
  }
  return { ...s, ...eigen };
}

// De rondjes bij een gekozen onderdeel: draaien, omkeren, een andere kleur, en het kruisje.
function werkGrepen(s) {
  const uit = [], r = Natuur.rad, F = veld(), past = (x, y) => x > 24 && x < F.B - 24 && y > 24 && y < F.H - 24;
  const zet = (wat, x, y) => uit.push({ wat, x: klem(x, 24, F.B - 24), y: klem(y, 24, F.H - 24) });
  const [, boven, , onder] = WerkTeken.DOOS[s.s] || RuimteTeken.DOOS[s.s] || Eiland.DOOS[s.s] || (s.s === 'bal' ? [0, -46, 0, 46] : s.s === 'lus' ? [0, -118, 0, 118] : s.s === 'molen' ? [0, -72, 0, 72] : [0, -48, 0, 48]);
  const kleur = V.vrij && WERKKLEUR.has(sleutel(s)), draai = WERKDRAAI[s.s], rij = [];
  if (s.f) rij.push('spiegel');
  if (kleur) rij.push('kleur');
  if (V.eiland && V.vrij && EILANDSTAND.has(s.s)) rij.push('stand');
  rij.push('weg');
  const extra = Math.max(0, greepMaat() - 30) * 1.2; // op een klein scherm zijn de rondjes groter, dus iets verder uit elkaar
  if (draai) {
    const a = r(s.h + draai[0]), c = Math.cos(a), z = Math.sin(a);
    uit.push({ wat: 'draai', x: s.x + (draai[1] + extra) * c, y: s.y + (draai[1] + extra) * z });
    zet('weg', s.x - (84 + extra) * c, s.y - (84 + extra) * z);
    if (kleur) { const k = s.s === 'luik' || s.s === 'knop' ? 62 + extra : 78 + extra, p = [s.x + k * z, s.y - k * c]; if (past(...p) && s.s !== 'knop') zet('kleur', ...p); else zet('kleur', s.x - k * z, s.y + k * c); if (s.s === 'knop') uit[uit.length - 1] = { wat: 'kleur', x: s.x + (78 + extra) * Math.cos(r(s.h)), y: s.y + (78 + extra) * Math.sin(r(s.h)) }; }
    return uit;
  }
  const y = s.y + onder + 34, hoog = y < F.H - 24 ? y : s.y + boven - 30;
  rij.forEach((wat, i) => zet(wat, s.x + (i - (rij.length - 1) / 2) * (92 + extra), hoog));
  return uit;
}
function werkKleur(s) {
  if (ruimteKleur(s)) return;
  if (ALTIJD.has(sleutel(s))) { if (s.k === undefined) s.k = 0; else if (s.k >= 3) delete s.k; else s.k++; } else s.k = ((s.k || 0) + 1) % 4;
}

/* ---------- tekenen ---------- */
function werkKlas(s, i) {
  const r = V.rit, k = s.k !== undefined && r && r.aan.has(s.k), uit = s.s === 'magneet' ? k : s.s === 'laser' ? s.k !== undefined && !k : s.s === 'band' ? !r || (s.k !== undefined && !k) : s.s === 'wind' ? s.k !== undefined && !k : false;
  return [uit ? 'uit' : '', s.f === -1 ? 'andersom' : '', r && r.gedaan.has(i) ? 'gedaan' : '', (s.s === 'knop' || s.s === 'paneel') && r && r.aan.has(s.k || 0) ? 'in' : '', s.s === 'ijs' && r && r.weg.has(i) ? 'weg' : '', r && r.ruimte && r.ruimte.smelt.has(i) ? 'smelt-nu' : '', s.s === 'ufo' && r && r.ruimte && r.ruimte.ufos.some(u => u.nr === i && u.bal) ? 'pakt' : '', s.s === 'kanon' && r && r.kanonnen.some(q => q.nr === i && q.vol) ? 'lont' : '', V.eiland ? EilandTeken.klas(s, i, r) : ''].filter(Boolean).join(' ');
}
const werkGroepen = nr => { V.groepen = V.groepen || new Map(); if (!V.groepen.has(nr)) V.groepen.set(nr, [...document.querySelectorAll(`#lAchter > [data-nr="${nr}"], #lVoor > [data-nr="${nr}"]`)]); return V.groepen.get(nr); };
function werkKlassen() {
  alles().forEach((s, i) => { const k = werkKlas(s, i); werkGroepen(i).forEach(g => { if (g.getAttribute('class') !== k) g.setAttribute('class', k); }); });
  document.querySelectorAll('.snoer').forEach(g => g.classList.toggle('aan', !!V.rit && V.rit.aan.has(+g.dataset.kleur)));
  document.querySelectorAll('[data-doel]').forEach(g => g.classList.toggle('af', !!V.rit && V.rit.gedaan.has(+g.dataset.doel)));
}
function werkTeken() {
  const st = alles(), r = V.rit, delen = st.map(s => (s.s === 'bal' && r ? { achter: '', voor: '' } : WerkTeken.deel(s)));
  const laag = k => delen.map((d, i) => `<g data-nr="${i}">${d[k]}</g>`).join('');
  $('#lAchter').innerHTML = WerkTeken.achtergrond(st) + (V.stukken[V.sel] ? WerkTeken.gloed(V.stukken[V.sel]) : '') + laag('achter');
  $('#lVoor').innerHTML = laag('voor');
  V.groepen = null; werkKlassen();
  if (r) { for (const l of [...r.lijven, ...r.liften]) l.vorig = undefined; WerkTeken.beweeg(werkGroepen, r, st); }
  if (V.wereld) ruimteLicht();
  if (V.eiland) { if (r) eilandBeweeg(r); if (groot()) miniTeken(); }
}
const werkDoelen = () => V.vast.map((s, i) => (Werk.isDoel(s) ? `<span data-doel="${i}" title="${esc(tr('knikker.werk.doel.' + sleutel(s)))}">${doelIcoon(s) || WerkTeken.icoon(sleutel(s), s.s === 'vriend' ? { n: s.n, k: s.k, b: s.b } : s.b && s.s === 'emmer' ? { b: s.b } : s.k === undefined ? {} : { k: s.k })}</span>` : '')).join('');

const balKleur = b => (STOFKLEUR[b.b] ? STOFKLEUR[b.b] : b.b === 'kogel' ? '#5a6080' : b.b === 'stuiter' ? '#ff8a3d' : b.b === 'koe' || b.b === 'robot' ? '#fff' : Teken.KNIKKERS[b.kleur % 6][0]);
function werkBallen(opnieuw) {
  const ballen = V.rit ? V.rit.ballen : [], g = $('#lBal'), wie = ballen.map(b => b.id + b.b + (b.bubbel ? 'o' : '') + (V.eiland ? eilandBalStand(b) : '')).join();
  if (opnieuw || V.wie !== wie) {
    V.wie = wie;
    ballen.forEach(b => { if (b.staart) return; b.staart = []; b.kleur = (b.nr !== undefined && alles()[b.nr] && alles()[b.nr].kleur) || 0; });
    g.innerHTML = ballen.map(b => `<g class="knikker${b.b === 'robot' ? ' stapt' : ''}${b.nat ? ' e-nat' : ''}">${V.eiland && gloeit(b) ? EilandTeken.gloei : ''}${b.b === 'robot' ? RuimteTeken.robot(b.k) : WerkTeken.bol(b.b, b.kleur)}${b.bubbel ? RuimteTeken.bel(b.r) : ''}${b.nat ? EilandTeken.druppels : ''}</g>`).join('');
    $('#lStaart').innerHTML = ballen.map(b => `<path fill="${balKleur(b)}" opacity=".4"/>`).join('');
  }
  const st = $('#lStaart').children;
  ballen.forEach((b, i) => {
    const el = g.children[i]; if (!el) return;
    let { x, y } = b;
    if (b.in && b.in.naar) { const u = alles()[b.in.buis]; [x, y] = WerkTeken.opBuis(WerkTeken.buisPad(u, b.in.naar), klem((V.rit.tijd - b.in.van) / (b.in.tot - b.in.van), 0, 1)); }
    el.style.display = b.in && (b.in.kanon !== undefined || b.in.dicht) ? 'none' : '';
    el.setAttribute('transform', `translate(${Teken.f(x)} ${Teken.f(y)})${V.wereld ? ruimteBal(b, V.rit) : ''}`);
    const d = el.querySelector('.draai'); if (d && b.b !== 'post') d.setAttribute('transform', `rotate(${Teken.f(b.hoek * 180 / Math.PI)})`);
    if (st[i]) st[i].setAttribute('d', b.in || b.bubbel || b.b === 'ballon' || b.b === 'post' ? '' : staart(b.staart));
  });
}

/* ---------- de machine loopt ---------- */
function werkStart() {
  if (V.rit) { if (V.eiland && !V.vrij && !V.klaar && V.rit.tijd > 4) V.missers++; if (!V.klaar || V.vrij) stopRit(); return; } // op het eiland duurt een rit lang: zelf stoppen telt ook als een misser, anders komt het lampje nooit
  if (!V.stukken.length) { zegt(tr('knikker.werk.leeg'), 'oei'); Geluid.oei(); if (!STIL) $('#doos').animate([{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }], 500); return; }
  Spraak.stop(); V.rit = Werk.rit({ stukken: alles(), sterren: V.sterren, wereld: V.wereld, eiland: V.eiland }, werkGebeurt);
  Object.assign(V, { rest: 0, spoor: [], sel: null, klaar: false, na: 0 }); if (V.eiland) eilandStart();
  zegt($('#ballon').textContent); Geluid.start(); teken(); knoppen(); draai();
}
function werkRijd(dt) {
  const r = V.rit; V.rest += (V.wereld || V.eiland) && traag ? dt * .3 : dt;
  while (V.rest >= Werk.DT) { V.rest -= Werk.DT; r.stap(); if (V.rit !== r) return; }
  werkBallen(); WerkTeken.beweeg(werkGroepen, r, alles()); if (V.wereld) ruimteBeweeg(r); if (V.eiland) eilandBeweeg(r, dt);
  let rolt = 0, kijk = null;
  for (const b of r.ballen) {
    const snel = Math.hypot(b.vx, b.vy);
    if (b.in || b.sprong) { b.staart.length = 0; b.sprong = false; continue; }
    if (r.tijd - b.raakt < .03) rolt = Math.max(rolt, snel);
    b.staart.push([b.x, b.y]); if (b.staart.length > 14) b.staart.shift();
    if (!kijk || snel > kijk.snel) kijk = { x: b.x, y: b.y, snel };
    if (!V.klaar && V.spoor.length < (V.eiland ? 700 : 420) && Math.hypot(b.x - (b.sx || 0), b.y - (b.sy || 0)) > 32) { b.sx = b.x; b.sy = b.y; V.spoor.push([Teken.f(b.x), Teken.f(b.y)]); }
  }
  Geluid.rol(rolt); if (kijk) kijkNaar(kijk.x, kijk.y);
  const los = V.vrij && V.wereld, af = los ? r.stil || r.tijd > 300 : r.rust || r.tijd > (V.eiland ? 120 : 60); // een eigen ruimtemachine mag eindeloos rondjes draaien
  if (V.klaar) { V.na += dt; if (V.vrij && V.na > 2.5 && (los ? af : r.rust)) stopRit(); return; }
  if (r.klaar) werkRaak(); else if (af) werkMis();
}
function werkMis() {
  if (V.vrij) { stopRit(); return; }
  Geluid.oei(); V.missers++; const af = V.rit.gedaan.size, bord = V, lig = V.rit.ballen[V.rit.ballen.length - 1]; if (lig) V.eindplek = { x: lig.x, y: lig.y };
  stopRit(); zegt(V.eiland && !af ? eilandMis() : tr(af ? 'knikker.werk.mis.bijna' : V.wereld ? 'knikker.ruimte.mis.' + ((V.missers - 1) % 5 + 1) : 'knikker.werk.mis.' + ((V.missers - 1) % 3 + 1)), 'oei');
  if (V.missers >= 2 && (V.eiland || V.hint < V.level.oplossing.length) && !STIL) $('#hint').animate([{ transform: 'none' }, { transform: 'scale(1.25) rotate(-8deg)' }, { transform: 'scale(1.25) rotate(8deg)' }, { transform: 'none' }], 700);
  V.klok = setTimeout(() => { if (V === bord && !V.rit && V.stand === 'oei') zegt($('#ballon').textContent); }, 2600);
}
function werkRaak() {
  const bord = V, r = V.rit, n = r.gehad.size; V.klaar = true;
  for (const nr of r.gedaan) { const s = alles()[nr]; confetti(s.x, s.y - 90, V.vrij ? 24 : 46); }
  Geluid.feest(); zegt(tr(V.vrij ? 'knikker.werk.vrijRaak' : 'knikker.klaar.' + n), 'blij');
  if (V.vrij) return;
  V.nieuwDeel = O.sterren[V.level.id] === undefined; bewaarLevel(V.level.id, n);
  // De machine loopt nog even door: de raket moet nog vertrekken, en misschien pakt een bal nog een ster.
  V.klok = setTimeout(() => { if (V !== bord) return; const m = r.gehad.size; if (m > n) bewaarLevel(V.level.id, m); uitslag(m); }, alles().some(s => s.s === 'draak') ? 4600 : 2200); // de draak mag eerst nog brullen
}
function werkGebeurt(wat, g) {
  const s = alles()[g.nr], deel = k => werkGroepen(g.nr).flatMap(q => [...q.querySelectorAll(k)]);
  if (V.wereld && ruimteGebeurt(wat, g)) return;
  if (V.eiland && eilandGebeurt(wat, g)) return;
  switch (wat) {
    case 'knop': Geluid.knop(); spat(s.x, s.y, 10, WerkTeken.KLEUREN[g.k].c); setTimeout(() => { if (V && V.rit) werkKlassen(); }); break;
    case 'luik': Geluid.luik(); break;
    case 'lont': Geluid.lont(); werkKlassen(); break;
    case 'schot': Geluid.schot(); werkKlassen(); spat(g.x, g.y, 16, '#ffb52e'); pof(g.x, g.y, '#c9cde0'); if (!STIL) deel('.loop').forEach(d => d.animate([{ transform: 'none' }, { transform: 'translate(-14px,0)' }, { transform: 'none' }], 260)); break;
    case 'buisin': Geluid.buis(true); break;
    case 'buisuit': Geluid.buis(false); spat(g.x, g.y, 6, '#fff'); break;
    case 'domino': Geluid.domino(g.j); break;
    case 'wip': Geluid.wip(g.hard); break;
    case 'lift': Geluid.lift(); break;
    case 'knal': Geluid.knal(); pof(g.x, g.y, g.b === 'post' ? '#5bbcf5' : '#ff5a6e'); spat(g.x, g.y, 14, g.b === 'post' ? '#5bbcf5' : '#ff5a6e'); break;
    case 'emmer': Geluid.emmer(); spat(g.x, g.y - 100, 20, balKleur(g.bal)); setTimeout(() => { if (V && V.rit) werkKlassen(); }); break;
    case 'fout': Geluid.oei(); if (!V.klaar) zegt(tr('knikker.werk.verkeerd'), 'oei'); break;
    case 'raket': Geluid.raket(); spat(g.x, g.y, 24, '#ffb52e'); break;
    case 'lamp': Geluid.lamp(); break;
    case 'wakker': Geluid.wakker(); if (V.wereld || V.eiland) roep('wakker', g.x, g.y - 60); break;
    case 'prik': break;
    case 'tik': if (g.b === 'koe' && g.hard > 200) { Geluid.boe(); roep('koe', g.x, g.y - 20, .6); } gebeurt(wat, g); break;
    default: gebeurt(wat, g);
  }
  if (['raket', 'lamp', 'wakker', 'prik'].includes(wat)) setTimeout(() => { if (V && V.rit) werkKlassen(); });
}
