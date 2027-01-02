// Test voor het bewaren in de Stripmaker: raakt er echt niets kwijt als de server even weg is, als de wifi traag is
// of als dezelfde strip op twee apparaten openstaat? En bewaart de server oudere versies?
// Geen npm-pakketten nodig. Zit ook in de rooktest.
//   node tools/test-strip.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Readable } = require('stream');
const REPO = path.join(__dirname, '..');
const { create, bewaarVersie } = require(path.join(REPO, 'apps', 'strip', 'api.js'));
const StripBewaren = require(path.join(REPO, 'apps', 'strip', 'public', 'bewaren.js'));

let fouten = 0;
const check = (ok, wat) => { if (!ok) { fouten++; console.log('  FOUT: ' + wat); } };
const wacht = ms => new Promise(r => setTimeout(r, ms));
const kloon = o => JSON.parse(JSON.stringify(o));
const MIN = 60 * 1000, DAG = 24 * 60 * MIN;

(async () => {
  const map = fs.mkdtempSync(path.join(os.tmpdir(), 'schooltas-strip-'));
  try {
    const app = create({ dataDir: map, log: () => { } });
    const vraag = async (method, rel, body, id = 'sam') => {
      const req = Object.assign(Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]), { method, url: '/strip' + rel });
      let status = 0, uit = ''; const res = { writeHead: c => { status = c; }, end: t => { uit = String(t || ''); } };
      const ctx = { gebruiker: { id, naam: id, avatar: '🦖', rol: 'kind' }, ingelogd: { naam: id }, meekijken: false, taal: 'nl', tr: k => k };
      try { await app.handle(req, res, rel.split('?')[0], ctx); } catch (e) { return { status: e.status || 500, ...(e.extra || {}) }; }
      return { status, j: uit ? JSON.parse(uit) : null };
    };
    const S = (titel, updated, bladen = 1) => ({ title: titel, updated, pages: Array.from({ length: bladen }, () => ({ panels: [] })) });
    const pad = '/api/strips/strip0001', eigen = path.join(map, 'sam');

    // 1. De server: een nieuwere versie van een ander apparaat wordt niet overschreven.
    check((await vraag('PUT', pad, S('eerste', 100))).status === 200, 'een nieuwe strip bewaren');
    check((await vraag('PUT', pad + '?basis=100', S('tweede', 200))).status === 200, 'verder werken op de laatste versie');
    let r = await vraag('PUT', pad + '?basis=100', S('van een ander apparaat', 300));
    check(r.status === 409 && r.updated === 200, 'verder werken op een oude versie geeft 409 en zegt wat er staat');
    check((await vraag('GET', pad)).j.title === 'tweede', 'na een 409 staat de strip er nog precies zo');
    check((await vraag('PUT', pad, S('zonder basis', 400))).status === 200, 'een pagina van voor deze versie (zonder basis) kan nog bewaren');
    r = await vraag('GET', pad + '/versie'); check(r.status === 200 && r.j.updated === 400, 'de server zegt van wanneer de strip is');
    check((await vraag('GET', '/api/strips/bestaatniet/versie')).status === 404, 'een strip die er niet is heeft geen versie');
    check((await vraag('GET', pad, undefined, 'noor')).status === 404, 'een ander kind ziet die strip niet');
    fs.writeFileSync(path.join(eigen, 'strips', 'strip0001.meta.json'), JSON.stringify({ updated: 1 }));
    check((await vraag('PUT', pad + '?basis=400', S('meta liep achter', 500))).status === 200, 'een meta die achterloopt geeft geen valse botsing');
    for (const [b, wat] of [['tekst', 'losse tekst'], [[], 'een lijst'], [{ title: 'x' }, 'een strip zonder bladen']]) check((await vraag('PUT', pad, b)).status === 400, wat + ' wordt geweigerd');
    check((await vraag('GET', pad)).j.title === 'meta liep achter', 'wat geweigerd is, verandert niets');

    // 2. Oudere versies.
    const versies = path.join(eigen, 'versies', 'strip0001'), lijst = d => fs.readdirSync(d).map(f => Number(f.replace('.json', ''))).sort((a, b) => b - a);
    check(lijst(versies).length === 1 && JSON.parse(fs.readFileSync(path.join(versies, lijst(versies)[0] + '.json'), 'utf8')).title === 'eerste', 'kort na elkaar bewaren geeft één oudere versie');
    const f = path.join(map, 'proef.json'), d = path.join(map, 'proef'), nu = new Date(2026, 5, 15, 16, 0).getTime();
    const bewaard = (tijd, toen) => { fs.writeFileSync(f, 'inhoud van ' + tijd); fs.utimesSync(f, tijd / 1000, tijd / 1000); bewaarVersie(f, d, toen); };
    for (let dag = 6; dag >= 0; dag--) for (let m = 0; m < 60; m += 1) bewaard(nu - dag * DAG + m * MIN, nu - dag * DAG + m * MIN + 2000); // een week lang elke dag een uur
    const over = lijst(d), dagen = over.map(t => Math.round((nu - t) / DAG + 0.01));
    check(over.length === 6, `hoogstens 6 oudere versies (het zijn er ${over.length})`);
    check(dagen.filter(x => x <= 0).length === 3 && [1, 2, 3].every(x => dagen.includes(x)), `de laatste 3, en één van elk van de 3 dagen ervoor (nu: ${dagen})`);
    const eind = nu + 59 * MIN; bewaard(eind, eind + DAG);
    check(lijst(d)[0] === eind, 'na een nacht blijft staan hoe de strip gisteren geëindigd was');
    check(over.every(t => !fs.existsSync(path.join(d, t + '.json')) || fs.readFileSync(path.join(d, t + '.json'), 'utf8') === 'inhoud van ' + t), 'een oudere versie heeft de inhoud van toen');
    check((await vraag('DELETE', pad)).status === 200 && !fs.existsSync(versies) && fs.readdirSync(path.join(eigen, 'prullenbak')).some(n => n.endsWith('.versies')), 'bij weggooien gaan de oudere versies mee naar de prullenbak');
  } finally { fs.rmSync(map, { recursive: true, force: true }); }

  // 3. De browser: bewaren.js met een nagemaakte server.
  const wereld = () => {
    const w = { server: {}, net: true, traag: 0, antwoordKwijt: false, nee: 0, pogingen: 0, standen: [], kopie: 0 };
    w.stuur = async (s, basis) => {
      w.pogingen++; const in_ = kloon(s); if (w.traag) await wacht(w.traag);
      if (!w.net) throw new TypeError('Failed to fetch');
      if (w.nee) throw Object.assign(new Error('nee'), { status: w.nee });
      const er = w.server[in_.id]; if (er && basis && er.updated !== basis) throw Object.assign(new Error('409'), { status: 409, updated: er.updated });
      w.server[in_.id] = in_;
      if (w.antwoordKwijt) { w.antwoordKwijt = false; throw new TypeError('Failed to fetch'); }
    };
    w.apparaat = () => { const b = StripBewaren.maak({ stuur: w.stuur, toon: (st, e) => w.standen.push(st + (e ? '!' : '')), botsing: s => { s.id = 'kopie' + ++w.kopie; s.title += ' (kopie)'; }, wacht: 10, pauze: 30, geduld: 150 }); return b; };
    return w;
  };
  {
    const w = wereld(), b = w.apparaat(), s = { id: 'a', title: '1' };
    b.open(s, true); b.veranderd(); await wacht(40);
    check(w.server.a.title === '1' && !b.vuil(), 'na een verandering gaat bewaren vanzelf');
    w.net = false; s.title = '2'; b.veranderd(); await wacht(20);
    check(!await b.alles() && b.vuil() && w.server.a.title === '1', 'server weg: de strip mag nog niet dicht');
    await wacht(100); check(w.pogingen >= 4 && w.standen.filter(x => x === 'mislukt!').length === 1, 'hij blijft het proberen en meldt het maar één keer');
    w.net = true; await wacht(60);
    check(w.server.a.title === '2' && !b.vuil() && await b.alles(), 'server terug: het werk komt er vanzelf alsnog');
  }
  {
    const w = wereld(), b = w.apparaat(), s = { id: 'a', title: '1' };
    b.open(s, true); w.traag = 40; b.veranderd(); const loopt = b.nu(); await wacht(10); s.title = '2'; b.veranderd();
    check(await b.alles() && w.server.a.title === '2', 'trage wifi: wat je tijdens het bewaren verandert, gaat mee voor de strip dichtgaat');
    await loopt; w.traag = 400; s.title = '3'; b.veranderd(); const t = Date.now();
    check(!await b.alles() && Date.now() - t < 350, 'heel trage wifi: niet eindeloos wachten, de strip blijft open');
  }
  {
    const w = wereld(), b = w.apparaat(), s = { id: 'a', title: '1' };
    b.open(s, true); b.veranderd(); await b.nu(); await wacht(3);
    w.antwoordKwijt = true; s.title = '2'; b.veranderd(); await wacht(80);
    check(w.server.a.title === '2' && !w.kopie && !b.vuil(), 'alleen het antwoord raakte kwijt: dat is geen ander apparaat, dus geen kopie');
  }
  {
    const w = wereld(), laptop = w.apparaat(), tablet = w.apparaat(), l = { id: 'a', title: 'samen', bladen: 1 };
    laptop.open(l, true); laptop.veranderd(); await laptop.nu(); await wacht(3);
    const t = kloon(w.server.a); tablet.open(t); t.bladen = 3; tablet.veranderd(); await tablet.nu(); await wacht(3);
    check(!laptop.kent(w.server.a.updated) && tablet.kent(w.server.a.updated), 'de laptop merkt dat de tablet iets veranderde');
    l.title = 'laptop'; laptop.veranderd(); check(await laptop.alles(), 'de laptop kan zijn werk kwijt');
    check(w.server.a.bladen === 3 && w.server.kopie1 && w.server.kopie1.title === 'laptop (kopie)', 'twee apparaten: allebei de strips bestaan nog');
    l.title = 'laptop verder'; laptop.veranderd(); await laptop.nu();
    check(w.kopie === 1 && w.server.kopie1.title === 'laptop verder', 'daarna werkt de laptop gewoon verder in de kopie');
  }
  {
    const w = wereld(), b = w.apparaat(), s = { id: 'a', title: '1' };
    b.open({ id: 'oud' }); check(b.kent(12345), 'een oude strip zonder tijdstip wordt niet steeds opnieuw opgehaald');
    b.open(s, true); w.nee = 400; b.veranderd(); await wacht(100);
    check(w.pogingen === 1 && b.vuil(), 'een echt nee van de server wordt niet eindeloos herhaald');
    w.nee = 502; s.title = '2'; b.veranderd(); await wacht(50); w.nee = 0; await wacht(60);
    check(w.server.a && w.server.a.title === '2', 'een server die net opnieuw start is geen nee');
    b.dicht(); check(await b.alles(), 'zonder strip is er niets te bewaren');
  }

  if (fouten) { console.log(`Strips bewaren: ${fouten} fout(en).`); process.exit(1); }
  console.log('Strips bewaren: in orde (server weg, trage wifi, twee apparaten, oudere versies).');
})();
