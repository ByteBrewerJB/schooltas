// Test voor de Knikkerbaan: klopt de natuurkunde, is elke opdracht te halen (met alle sterren en met speling
// voor een kinderhand), heeft alles een tekening en een tekst, en houdt de server zich aan de regels?
// Geen npm-pakketten nodig. Zit ook in de rooktest.
//   node tools/test-knikker.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const APP = path.join(__dirname, '..', 'apps', 'knikker');
const N = require(path.join(APP, 'public', 'natuur.js'));
const Teken = require(path.join(APP, 'public', 'teken.js'));
const W = require(path.join(APP, 'public', 'werk.js'));
const WerkTeken = require(path.join(APP, 'public', 'werkteken.js'));
const Werkplaats = require(path.join(APP, 'public', 'werkplaats.js'));
const Levels = require(path.join(APP, 'public', 'levels.js'));
const Bewaren = require(path.join(APP, 'public', 'bewaren.js'));
const { create, netteBaan, AANTAL, MAX_BANEN } = require(path.join(APP, 'api.js'));
const nl = JSON.parse(fs.readFileSync(path.join(APP, 'locales', 'nl.json'), 'utf8')).knikker;

let fouten = 0;
const check = (ok, wat) => { if (!ok) { fouten++; console.log('  FOUT: ' + wat); } };
const SOORTEN = ['plank', 'bocht', 'veer', 'lus', 'molen', 'wind', 'bel'];
const WERKSOORTEN = ['wip', 'domino', 'band', 'katrol', 'kanon', 'buis', 'magneet', 'cactus', 'knop', 'luik', 'emmer', 'raket', 'lamp', 'egel'], BALLEN = Object.keys(W.BAL);
const sleutel = s => (s.s === 'bal' ? s.b : s.s);
const lang = b => Math.hypot(b.vx, b.vy);

// 1. De natuurkunde.
{
  const hoek = Math.atan2(100, 600), r = N.rit({ stukken: [{ s: 'plank', x1: 100, y1: 200, x2: 700, y2: 300 }] });
  const b = r.laatLos(130 + Math.sin(hoek) * 26, 205 - Math.cos(hoek) * 26);
  for (let i = 0; i < 480; i++) r.stap();
  const hoort = 5 / 7 * 1000 * Math.sin(hoek);
  check(lang(b) > hoort * 0.93 && lang(b) < hoort * 1.01, `een rollende bol versnelt met 5/7 van glijden (${lang(b).toFixed(0)}, hoort ${hoort.toFixed(0)})`);
  check(Math.abs(b.w * N.R - lang(b)) < 3, 'de knikker rolt en glijdt niet');
}
{
  const rol = h => { const r = N.rit({ stukken: [{ s: 'lus', x: 600, y: 600 }, { s: 'plank', x1: 465 - h * 1.2, y1: 695 - h, x2: 465, y2: 695 }] }); const b = r.laatLos(465 - h * 1.2 + 22, 681 - h); let ver = 0; for (let i = 0; i < 480 * 6; i++) { r.stap(); ver = Math.max(ver, b.x); } return ver; };
  check(rol(300) > 740, 'met genoeg vaart haalt de knikker de looping');
  check(rol(140) < 700, 'met te weinig vaart haalt hij de looping niet');
}
{
  const r = N.rit({ stukken: [{ s: 'veer', x: 500, y: 700, h: 0 }] }), b = r.laatLos(500, 300), toppen = []; let v = 0;
  for (let i = 0; i < 480 * 5; i++) { r.stap(); if (v < 0 && b.vy >= 0) toppen.push(Math.round(b.y)); v = b.vy; }
  check(toppen.length >= 3 && toppen.every(t => Math.abs(t - toppen[0]) < 3), `een trampoline geeft elke keer dezelfde sprong (${toppen})`);
}
{
  const r = N.rit({ stukken: [{ s: 'wind', x: 500, y: 700, h: -90 }] }), b = r.laatLos(505, 300);
  for (let i = 0; i < 480 * 6; i++) r.stap();
  check(b.y > 380 && b.y < 620 && Math.abs(b.x - 500) < 20, 'boven een ventilator blijft de knikker zweven');
}
{
  const gerinkel = []; const r = N.rit({ stukken: [{ s: 'bel', x: 500, y: 300, k: 3 }] }, (w, g) => { if (w === 'bel') gerinkel.push(g.k); });
  r.laatLos(500, 80); for (let i = 0; i < 480 * 2; i++) r.stap();
  check(gerinkel.join() === '3', `een belletje rinkelt één keer, op zijn eigen toon (${gerinkel})`);
}
{
  // Wat er ook ligt: de knikker blijft in beeld en rekent nooit iets onmogelijks uit.
  let zaad = 5; const rnd = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647; };
  for (let n = 0; n < 60; n++) {
    const stukken = Array.from({ length: 10 }, () => { const s = SOORTEN[Math.floor(rnd() * 7)], x = 40 + rnd() * 920, y = 60 + rnd() * 680; return s === 'plank' ? { s, x1: x, y1: y, x2: x + rnd() * 300 - 150, y2: y + rnd() * 300 - 150 } : { s, x, y, h: rnd() * 360, k: 1 }; });
    const r = N.rit({ stukken, emmer: { x: 700, y: 764 } }); for (let i = 0; i < 4; i++) r.laatLos(100 + i * 230, 40);
    let goed = true;
    for (let i = 0; i < 480 * 5; i++) { r.stap(); for (const b of r.ballen) if (!(b.x > -5 && b.x < 1005 && b.y < 790 && b.y > -1500)) goed = false; }
    if (!goed) { check(false, `knikker uit beeld bij willekeurige baan ${n}`); break; }
  }
}

// 1b. De Werkplaats: doet elk onderdeel wat het hoort te doen?
{
  const bal = (b, x, y, extra) => ({ s: 'bal', b, x, y, ...extra });
  const loop = (stukken, tellen) => { const wat = [], r = W.rit({ stukken }, (soort, g) => wat.push(soort + (g.nr === undefined ? '' : g.nr))); for (let i = 0; i < 480 * tellen; i++) r.stap(); return { r, wat, bal: nr => r.ballen.find(b => b.nr === nr) }; };
  let hoogst = 999; { const r = W.rit({ stukken: [bal('kogel', 385, 240), { s: 'wip', x: 500, y: 700, f: 1 }, bal('knikker', 608, 720)] }); for (let i = 0; i < 700; i++) { r.stap(); hoogst = Math.min(hoogst, r.ballen[1].y); } }
  check(hoogst < 500, `een kogel op de wip schiet de knikker omhoog (tot ${hoogst.toFixed(0)})`);
  const d = loop([{ s: 'plank', x1: 200, y1: 500, x2: 400, y2: 560 }, bal('knikker', 230, 470), { s: 'domino', x: 500, y: 560 }, { s: 'domino', x: 690, y: 560 }, { s: 'knop', x: 830, y: 560, h: -90, k: 1 }, { s: 'raket', x: 1000, y: 960, k: 1 }], 5);
  check(d.wat.filter(q => q.startsWith('domino')).length === 10 && d.wat.includes('raket5'), 'dominostenen vallen door naar het volgende plankje, en de laatste drukt op de knop');
  const lift = nr => loop([{ s: 'katrol', x: 600, y: 600, f: 1 }, bal(nr, 470, 300), bal('knikker', 730, 660)], 3);
  check(lift('kogel').wat.includes('lift0') && lift('kogel').bal(2).x > 740, 'een kogel in het ene bakje hijst de knikker in het andere, en die rolt eruit');
  check(loop([bal('kogel', 300, 500), { s: 'magneet', x: 400, y: 400 }], 3).bal(0).y < 470 && loop([bal('knikker', 300, 500), { s: 'magneet', x: 400, y: 400 }], 3).bal(0).y > 900, 'een magneet pakt alleen kogels');
  check(loop([{ s: 'kanon', x: 300, y: 700, h: -60 }, bal('knikker', 300, 400)], 3).wat.join().includes('lont0,schot0'), 'een kanon slikt een bal in en schiet');
  const b = loop([{ s: 'buis', x: 300, y: 700, h: -90, k: 0 }, { s: 'buis', x: 1200, y: 300, h: 180, k: 0 }, { s: 'buis', x: 300, y: 850, h: 0, k: 2 }, bal('knikker', 300, 400)], 2);
  check(b.wat.join().includes('buisin0,buisuit1'), 'een buis brengt de bal naar de buis met dezelfde kleur');
  check(loop([bal('ballon', 300, 800, { doel: true }), { s: 'cactus', x: 300, y: 200 }], 5).wat.includes('prik0'), 'een ballon stijgt op en gaat kapot aan de cactus');
  check(loop([bal('post', 300, 500), { s: 'wind', x: 200, y: 500, h: 0 }, { s: 'cactus', x: 620, y: 500 }], 4).r.ballen.some(q => q.b === 'knikker'), 'uit de kapotte luchtpost valt een knikker');
  check(loop([bal('knikker', 300, 300), { s: 'bel', x: 300, y: 500, k: 1 }, { s: 'egel', x: 450, y: 700 }], 2).wat.includes('wakker2') && !loop([bal('knikker', 300, 300), { s: 'bel', x: 300, y: 500, k: 1 }, { s: 'egel', x: 1200, y: 700 }], 2).wat.includes('wakker2'), 'de egel wordt wakker van een bel, als die dichtbij is');
  check(loop([bal('knikker', 500, 700), { s: 'emmer', x: 500, y: 960, b: 'kogel' }], 2).wat.includes('fout1'), 'de verkeerde bal telt niet');
  let zaad = 4711; const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647, alle = [...SOORTEN, ...WERKSOORTEN];
  for (let n = 0; n < 25; n++) {
    const stukken = Array.from({ length: 24 }, (_, i) => { const s = i < 8 ? 'bal' : alle[Math.floor(rnd() * alle.length)], x = 60 + rnd() * 1480, y = 60 + rnd() * 860; return s === 'plank' ? { s, x1: x, y1: y, x2: x + rnd() * 300 - 150, y2: y + rnd() * 300 - 150 } : { s, x, y, h: rnd() * 360, k: Math.floor(rnd() * 4), f: rnd() < .5 ? 1 : -1, b: s === 'bal' ? BALLEN[i % 5] : undefined }; });
    const r = W.rit({ stukken }); let goed = true;
    for (let i = 0; i < 480 * 4; i++) { r.stap(); for (const q of r.ballen) if (!(q.x > -30 && q.x < W.B + 30 && q.y < W.H + 30 && q.y > -60)) goed = false; }
    if (!goed) { check(false, `een bal uit beeld bij willekeurige machine ${n}`); break; }
  }
}

// 2. De opdrachten.
check(Levels.length === AANTAL && Levels.every((l, i) => l.id === i + 1), `er zijn ${AANTAL} opdrachten, op volgorde genummerd`);
let krapst = 1;
for (const l of Levels) {
  const E = l.werk ? W : N; // fase 2 heeft zijn eigen natuurkunde
  const vast = (l.vast || []).map(s => ({ ...s, vast: true })), baan = o => ({ ...l, stukken: [...vast, ...o] });
  const telt = {}; for (const s of l.oplossing) telt[sleutel(s)] = (telt[sleutel(s)] || 0) + 1;
  check(Object.entries(telt).every(([s, n]) => (l.doos[s] || 0) >= n), `opdracht ${l.id}: de oplossing past in de doos`);
  check(l.sterren.length === 3, `opdracht ${l.id}: drie sterren`);
  const u = E.speel(baan(l.oplossing));
  check(u.gelukt && u.sterren === 3, `opdracht ${l.id}: de oplossing haalt het doel met ${u.sterren} sterren (gelukt: ${u.gelukt})`);
  if (l.werk) {
    check(l.oplossing.every((_, i) => !W.speel(baan(l.oplossing.filter((q, j) => j !== i))).gelukt), `opdracht ${l.id}: elk onderdeel is echt nodig`);
    check(Werkplaats.KAMER[l.kamer] && vast.some(W.isDoel), `opdracht ${l.id}: een kamer en een doel`);
    for (const [soort, eigen] of Object.entries(l.maak || {})) check(l.oplossing.filter(s => s.s === soort).every(s => Object.keys(eigen).every(k => s[k] === eigen[k])), `opdracht ${l.id}: ${soort} komt uit de doos zoals in de oplossing`);
  }
  check(!E.speel(baan([])).gelukt, `opdracht ${l.id}: zonder iets te leggen gaat het niet vanzelf goed`);
  let zaad = 97 + l.id; const j = a => { zaad = (zaad * 16807) % 2147483647; return (zaad / 2147483647 * 2 - 1) * a; };
  let raak = 0; const keer = 40;
  for (let i = 0; i < keer; i++) if (E.speel(baan(l.oplossing.map(s => { const t = { ...s }; for (const k of ['x', 'y', 'x1', 'y1', 'x2', 'y2']) if (k in t) t[k] += j(5); if ('h' in t) t.h += j(2); return t; }))).gelukt) raak++;
  krapst = Math.min(krapst, raak / keer);
  check(raak / keer >= 0.7, `opdracht ${l.id}: genoeg speling (${raak} van ${keer} keer raak als alles een beetje scheef ligt)`);
  check(nl.opdracht[l.id] && nl.opdracht[l.id].naam && nl.opdracht[l.id].tip, `opdracht ${l.id}: naam en tip in nl.json`);
}

// 3. Tekeningen en namen.
for (const s of SOORTEN) {
  const svg = Teken.icoon(s) + Teken.stuk(s === 'plank' ? { s, x1: 100, y1: 100, x2: 300, y2: 150 } : { s, x: 200, y: 200, h: 30, k: 2 });
  check(svg.length > 200 && !/undefined|NaN/.test(svg), `tekening van ${s}`);
  check(typeof nl.stuk[s] === 'string', `naam van ${s} in nl.json`);
}
for (const s of [...WERKSOORTEN, ...BALLEN]) {
  const stuk = BALLEN.includes(s) ? { s: 'bal', b: s, x: 200, y: 200 } : { s, x: 200, y: 200, h: 30, k: 2, f: -1 }, svg = WerkTeken.icoon(s) + WerkTeken.stuk(stuk) + WerkTeken.gloed(stuk) + WerkTeken.hint(stuk);
  check(svg.length > 400 && !/undefined|NaN/.test(svg), `tekening van ${s}`);
  check(typeof nl.stuk[s] === 'string', `naam van ${s} in nl.json`);
}
for (const s of [...SOORTEN, ...WERKSOORTEN, ...BALLEN]) check(typeof nl.werk.uitleg[s] === 'string', `uitleg van ${s} in nl.json`);
for (const st of ['kijk', 'blij', 'oei']) check(!/undefined|NaN/.test(Teken.bever(st) + WerkTeken.bever(st)), `de bever (${st})`);
for (const k of Object.keys(Werkplaats.KAMER)) check(!/undefined|NaN/.test(Werkplaats.maak(k)), `de kamer ${k}`);

// 4. De server: alleen nette banen, sterren gaan nooit omlaag, weggooien gaat naar de prullenbak.
(async () => {
  const goed = { naam: 'Mijn baan', start: { x: 200, y: 80 }, emmer: { x: 700, y: 764 }, stukken: [{ s: 'plank', x1: 100, y1: 100, x2: 300, y2: 150, vast: true, rommel: 1 }, { s: 'bel', x: 50, y: 60, k: 2 }] };
  const n = netteBaan(goed);
  check(JSON.stringify(n.stukken) === JSON.stringify([{ s: 'plank', x1: 100, y1: 100, x2: 300, y2: 150 }, { s: 'bel', x: 50, y: 60, k: 2 }]), 'alleen bekende velden blijven bewaard');
  const weiger = (b, wat) => { try { netteBaan(b); check(false, wat + ' is niet geweigerd'); } catch (e) { check(e.status === 400, wat + ': ' + e.message); } };
  weiger({ ...goed, stukken: [{ s: 'kanon', x: 1, y: 1 }] }, 'een stuk dat niet bestaat');
  weiger({ ...goed, stukken: [{ s: 'bel', x: 'veel', y: 1 }] }, 'een plek die geen getal is');
  weiger({ ...goed, stukken: Array.from({ length: 200 }, () => ({ s: 'bel', x: 1, y: 1 })) }, 'veel te veel stukken');
  weiger({ ...goed, stukken: 'plank' }, 'geen lijst');
  const machine = { naam: 'Mijn machine', werk: true, stukken: [{ s: 'bal', b: 'kogel', x: 1500, y: 90, rommel: 1 }, { s: 'wip', x: 1400, y: 950, f: -1 }, { s: 'knop', x: 20, y: 30, h: 90, k: 3 }] };
  check(JSON.stringify(netteBaan(machine)) === JSON.stringify({ ...machine, stukken: [{ s: 'bal', x: 1500, y: 90, b: 'kogel' }, { s: 'wip', x: 1400, y: 950, f: -1 }, { s: 'knop', x: 20, y: 30, h: 90, k: 3 }] }), 'een machine uit de Werkplaats blijft heel, zonder rommel');
  weiger({ ...machine, stukken: [{ s: 'bal', b: 'olifant', x: 1, y: 1 }] }, 'een bal die niet bestaat');
  weiger({ ...machine, stukken: Array.from({ length: 13 }, () => ({ s: 'bal', b: 'knikker', x: 1, y: 1 })) }, 'te veel ballen');

  const map = fs.mkdtempSync(path.join(os.tmpdir(), 'schooltas-knikker-'));
  try {
    const app = create({ dataDir: map, log: () => {} });
    const vraag = async (method, rel, body, extra = {}) => {
      const { Readable } = require('stream');
      const req = Object.assign(Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]), { method });
      let status = 0, uit = ''; const res = { writeHead: c => { status = c; }, end: t => { uit = String(t || ''); }, setHeader() {} };
      try { const aan = await app.handle(req, res, rel, { gebruiker: { id: 'sam', naam: 'Sam', avatar: '🦖' }, meekijken: false, ...extra }); if (!aan) return { status: 404 }; } catch (e) { return { status: e.status || 500, fout: e.message }; }
      return { status, j: uit ? JSON.parse(uit) : null };
    };
    let r = await vraag('GET', '/api/overzicht');
    check(r.status === 200 && r.j.banen.length === 0 && r.j.open === 1, 'een nieuw kind begint bij opdracht 1');
    check((await vraag('POST', '/api/opdracht', { id: 3, sterren: 3 })).status === 403, 'een opdracht die nog dicht is telt niet');
    check((await vraag('POST', '/api/opdracht', { id: 1, sterren: 9 })).status === 400, 'negen sterren bestaat niet');
    r = await vraag('POST', '/api/opdracht', { id: 1, sterren: 2 });
    check(r.j.sterren['1'] === 2 && r.j.open === 2 && r.j.totaal === 2, 'na opdracht 1 gaat opdracht 2 open');
    r = await vraag('POST', '/api/opdracht', { id: 1, sterren: 0 });
    check(r.j.sterren['1'] === 2, 'een mindere beurt haalt geen sterren weg');
    r = await vraag('POST', '/api/opdracht', { id: 2, sterren: 0 });
    check(r.j.open === 3 && r.j.sterren['2'] === 0, 'ook zonder sterren mag je door naar de volgende');
    check((await vraag('POST', '/api/opdracht', { id: 1, sterren: 3 }, { meekijken: true })).status === 403, 'wie meekijkt verdient geen sterren');

    for (let i = 3; i <= 15; i++) await vraag('POST', '/api/opdracht', { id: i, sterren: 1 });
    r = await vraag('GET', '/api/overzicht'); check(r.j.open === 16, 'na opdracht 15 gaat de Werkplaats open');

    r = await vraag('PUT', '/api/banen/b1abc', goed);
    check(r.status === 200 && r.j.baan.naam === 'Mijn baan', 'een baan bewaren');
    check((await vraag('PUT', '/api/banen/..%2Fx', goed)).status === 400, 'een rare naam voor een bestand wordt geweigerd');
    check((await vraag('PUT', '/api/banen/b1abc', goed, { meekijken: true })).status === 403, 'wie meekijkt verandert geen baan');
    r = await vraag('GET', '/api/overzicht');
    check(r.j.banen.length === 1 && r.j.banen[0].stukken.length === 2, 'de baan staat in de lijst');
    r = await vraag('GET', '/api/overzicht', undefined, { gebruiker: { id: 'noor', naam: 'Noor' } });
    check(r.j.banen.length === 0 && r.j.open === 1, 'een ander kind ziet die baan en die sterren niet');
    r = await vraag('DELETE', '/api/banen/b1abc');
    check(r.status === 200 && !r.j.banen.length && fs.readdirSync(path.join(map, 'sam', 'prullenbak')).length === 1, 'weggooien gaat naar de prullenbak');
    for (let i = 0; i < MAX_BANEN; i++) await vraag('PUT', '/api/banen/vol' + i, goed);
    check((await vraag('PUT', '/api/banen/teveel', goed)).status === 400, `niet meer dan ${MAX_BANEN} banen`);
    check((await vraag('PUT', '/api/banen/vol3', goed)).status === 200, 'een baan die er al is kan altijd bewaard worden');
  } finally { fs.rmSync(map, { recursive: true, force: true }); }

  // 5. Bewaren als het internet even weg is: niets raakt kwijt, en alles gaat in de goede volgorde.
  {
    const wacht = ms => new Promise(ok => setTimeout(ok, ms));
    let net = false, server = {}, volgorde = [], meldingen = [], nee = null;
    const post = (sleutel, wat) => { if (nee) throw Object.assign(new Error('nee'), { status: nee }); if (!net) throw new TypeError('Failed to fetch'); server[sleutel] = wat; volgorde.push(sleutel); };
    const q = Bewaren.maak({ stuurBaan: async (id, b) => { await wacht(2); post(id, b); }, stuurSterren: async (id, n) => { await wacht(2); post(id, n); }, geweigerd: e => meldingen.push('nee ' + e.status), weg: () => meldingen.push('weg'), terug: () => meldingen.push('terug'), aantal: 15, pauze: 10 });
    q.baan('b1', { naam: 'oud', stukken: [] }); q.sterren(2, 3); q.sterren(1, 2); q.sterren(1, 1);
    await wacht(40);
    check(!Object.keys(server).length && meldingen.join() === 'weg', 'zonder internet komt er één melding, niet steeds weer');
    q.baan('b1', { naam: 'nieuw', stukken: [] });
    const o = q.over({ sterren: {}, open: 1, totaal: 0, banen: [{ id: 'b1', naam: 'van de server', stukken: [] }, { id: 'b2', naam: 'ander', stukken: [] }] });
    check(o.banen.map(b => b.naam).join() === 'nieuw,ander' && o.open === 3 && o.totaal === 5, 'wat nog wacht staat gewoon op het scherm');
    net = true; await wacht(60);
    check(volgorde.join() === '1,2,b1' && server.b1.naam === 'nieuw' && server['1'] === 2, 'met internet gaat alles alsnog mee, opdracht 1 voor 2, en de nieuwste baan wint');
    check(meldingen.join() === 'weg,terug' && !q.wachtend().length, 'daarna is de wachtrij leeg');
    q.baan('b3', { naam: 'a' }); q.baan('b3', { naam: 'b' }); await wacht(30);
    check(server.b3.naam === 'b', 'wie doorbouwt tijdens het versturen raakt niets kwijt');
    nee = 503; q.baan('b4', { naam: 'x' }); await wacht(15); check(q.wachtend().length === 1, 'een storing op de server is geen nee');
    nee = null; await wacht(40); check(server.b4 && !q.wachtend().length, 'na de storing is de baan er toch');
    nee = 400; q.baan('b5', { naam: 'x' }); await wacht(30); check(!q.wachtend().length && meldingen.at(-1) === 'nee 400', 'een echt nee blijft niet eindeloos terugkomen');
  }

  if (fouten) { console.log(`Knikkerbaan: ${fouten} fout(en).`); process.exit(1); }
  console.log(`Knikkerbaan: in orde (${Levels.length} opdrachten nagespeeld, krapste ${Math.round(krapst * 100)}% raak bij scheef leggen).`);
})();
