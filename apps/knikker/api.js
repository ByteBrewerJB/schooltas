// Knikkerbaan – server-kant. Wordt door server.js onder /knikker/ gehangen.
// De browser rekent de rit van de knikker uit (natuur.js) en meldt hoeveel sterren er gepakt zijn; dat is spelen,
// geen toets. De server kijkt of de opdracht open is, bewaart de beste score en de zelfgebouwde banen.
// - Een opdracht gaat open als die ervoor gehaald is, ook zonder sterren. Het Vulkaaneiland (51 en verder) heeft een eigen
//   teller: dat gaat open bij 75 sterren in totaal, ook als de ruimte nog niet uit is.
// - Wat een kind over de materialen ontdekt heeft (voor het uitvindersboek) wordt ook bewaard.
// - Een baan weggooien = naar de prullenbak-map, nooit echt weg.
// - Een ouder die meekijkt kan alles proberen, maar er wordt niets bewaard.
// Data per gebruiker: data/knikker/<gebruiker>/ (zie docs/apps/knikkerbaan.md).
'use strict';
const fs = require('fs');
const path = require('path');
const { send, readBody, writeAtomic } = require('../../lib/http');
const { Fout } = require('../../lib/i18n');

const USER_RE = /^[a-z][a-z0-9-]{1,30}$/, BAAN_RE = /^[a-z0-9]{3,24}$/;
const AANTAL = 75;                   // zoveel opdrachten staan er in public/levels.js (1-15 het bos, 16-30 de Werkplaats, 31-50 de ruimte, 51-75 het eiland)
const LAATSTE = 50, BRUG = 75;       // de laatste opdracht voor het eiland, en hoeveel sterren er nodig zijn om er te komen (zie public/bewaren.js)
const MAX_STUKKEN = 60, MAX_BANEN = 40;
const PUNT = new Set(['bocht', 'veer', 'lus', 'molen', 'wind', 'bel']);
// De Werkplaats kent nog meer onderdelen, en ook de ballen en de doelen zijn daar gewoon een stuk.
const WERK = new Set([...PUNT, 'wip', 'domino', 'band', 'katrol', 'kanon', 'buis', 'magneet', 'cactus', 'knop', 'luik', 'emmer', 'raket', 'lamp', 'egel', 'bal']);
const BALLEN = new Set(['knikker', 'kogel', 'stuiter', 'ballon', 'post']);
// De ruimte heeft vier werelden, met weer meer onderdelen. In een ijsblok kan een bal zitten, en een vriendje kan bevroren zijn.
const WERELDEN = new Set(['maan', 'ijs', 'blub', 'heelal']);
const RUIMTE = new Set([...WERK, 'laser', 'spiegel', 'kristal', 'paneel', 'ijs', 'poort', 'planeet', 'turbo', 'omkeer', 'bubbel', 'ufo', 'kussen', 'vuurwerk', 'vriend']);
const RUIMTEBALLEN = new Set([...BALLEN, 'robot', 'koe']);
// Het Vulkaaneiland (eiland 1 = het gewone bord, 2 = het grote) heeft eigen onderdelen en negen materialen, zie public/eiland.js.
const { SOORTEN: EILANDSOORTEN, STOFFEN, EIGENSCHAPPEN, MAAT } = require('./public/eiland.js');
const EILAND = new Set([...WERK, ...EILANDSOORTEN]), STOF = new Set(STOFFEN), EILANDBALLEN = new Set([...BALLEN, ...STOFFEN]);
const ONTDEKT = new Set(STOFFEN.flatMap(m => EIGENSCHAPPEN.map(e => m + '.' + e)));
const MAX_BALLEN = 12;

const getal = (v, van, tot) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw Fout(400, 'server.fout.ongeldig'); return Math.round(Math.max(van, Math.min(tot, v)) * 10) / 10; };
const plek = (p, b = 1000, h = 800) => { if (!p || typeof p !== 'object') throw Fout(400, 'server.fout.ongeldig'); return { x: getal(p.x, 0, b), y: getal(p.y, 0, h) }; };

// Alleen wat we kennen blijft over; iets onbekends wordt geweigerd.
function netteBaan(j) {
  if (!j || !Array.isArray(j.stukken) || j.stukken.length > MAX_STUKKEN) throw Fout(400, 'server.fout.ongeldig');
  const werk = j.werk === true, wereld = werk ? j.wereld : undefined, eiland = werk && !wereld ? j.eiland : undefined;
  if ((wereld !== undefined && !WERELDEN.has(wereld)) || (eiland !== undefined && eiland !== 1 && eiland !== 2)) throw Fout(400, 'server.fout.ongeldig');
  const [b, h] = eiland ? [MAAT[eiland].B, MAAT[eiland].H] : werk ? [1600, 1000] : [1000, 800];
  const soorten = eiland ? EILAND : wereld ? RUIMTE : werk ? WERK : PUNT, ballen = eiland ? EILANDBALLEN : wereld ? RUIMTEBALLEN : BALLEN;
  const stukken = j.stukken.map(s => {
    if (s && s.s === 'plank') return { s: 'plank', x1: getal(s.x1, -100, b + 100), y1: getal(s.y1, -100, h + 100), x2: getal(s.x2, -100, b + 100), y2: getal(s.y2, -100, h + 100) };
    if (!s || !soorten.has(s.s)) throw Fout(400, 'server.fout.ongeldig');
    const n = { s: s.s, ...plek(s, b, h) };
    if (s.s === 'bal' || (s.s === 'ijs' && s.b !== undefined)) { if (!ballen.has(s.b)) throw Fout(400, 'server.fout.ongeldig'); n.b = s.b; }
    if (s.s === 'vriend') { n.n = Math.round(getal(s.n, 0, 19)); if (s.b === 'ijs') n.b = 'ijs'; }
    if (werk && s.f !== undefined) n.f = s.f === -1 ? -1 : 1;
    if (s.h !== undefined) n.h = getal(s.h, -360, 360);
    if (s.k !== undefined) n.k = Math.round(getal(s.k, 0, 5));
    if (eiland) {
      if (s.m !== undefined) { if (!STOF.has(s.m)) throw Fout(400, 'server.fout.ongeldig'); n.m = s.m; } // wat er uit een oven komt, of door een sorteerder mag
      if (s.n !== undefined) n.n = Math.round(getal(s.n, 1, 9));
      if (s.ks !== undefined) { if (!Array.isArray(s.ks) || !s.ks.length || s.ks.length > 4) throw Fout(400, 'server.fout.ongeldig'); n.ks = s.ks.map(k => Math.round(getal(k, 0, 3))); }
      if (s.vol) n.vol = 1;
    }
    return n;
  });
  if (stukken.filter(s => s.s === 'bal' || (s.s === 'ijs' && s.b)).length > MAX_BALLEN) throw Fout(400, 'server.fout.ongeldig');
  const naam = String(j.naam || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return werk ? { naam, werk, ...(wereld ? { wereld } : {}), ...(eiland ? { eiland } : {}), stukken } : { naam, start: plek(j.start), emmer: plek(j.emmer), stukken };
}

function create({ dataDir, log = console.log }) {
  fs.mkdirSync(dataDir, { recursive: true });
  const map = (id, ...deel) => {
    if (!USER_RE.test(id || '')) throw Fout(400, 'server.fout.ongeldig');
    const d = path.join(dataDir, id, ...deel); fs.mkdirSync(d, { recursive: true });
    return d;
  };
  const json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
  function lees(id) {
    const v = json(path.join(map(id), 'voortgang.json')) || {}, sterren = {};
    for (let i = 1; i <= AANTAL; i++) { const n = v.sterren && v.sterren[i]; if (Number.isInteger(n)) sterren[i] = Math.max(0, Math.min(3, n)); }
    return { sterren, ontdekt: Array.isArray(v.ontdekt) ? v.ontdekt.filter(k => ONTDEKT.has(k)) : [] };
  }
  const schrijf = (id, v) => writeAtomic(path.join(map(id), 'voortgang.json'), JSON.stringify({ ...v, laatst: new Date().toISOString() }));
  function banen(id) {
    const d = map(id, 'banen');
    return fs.readdirSync(d).filter(f => f.endsWith('.json') && BAAN_RE.test(f.slice(0, -5)))
      .map(f => { const b = json(path.join(d, f)); return b && Array.isArray(b.stukken) ? { ...b, id: f.slice(0, -5) } : null; })
      .filter(Boolean).sort((a, b) => String(b.gewijzigd).localeCompare(String(a.gewijzigd)));
  }
  function overzicht(id) {
    const { sterren, ontdekt } = lees(id), totaal = Object.values(sterren).reduce((a, b) => a + b, 0);
    const eerste = (van, tot) => { while (van < tot && sterren[van] !== undefined) van++; return van; };
    return { sterren, open: eerste(1, LAATSTE), openEiland: totaal < BRUG ? 0 : eerste(LAATSTE + 1, AANTAL), ontdekt, totaal, banen: banen(id) };
  }

  async function api(req, res, parts, ctx) {
    const id = ctx.gebruiker.id, [wat, welke] = parts;
    const body = async () => { try { return JSON.parse(await readBody(req, 64 * 1024) || '{}'); } catch (e) { if (e.status) throw e; throw Fout(400, 'server.fout.ongeldig'); } };
    if (wat === 'overzicht' && req.method === 'GET') {
      return send(res, 200, { naam: ctx.gebruiker.naam, avatar: ctx.gebruiker.avatar, meekijken: ctx.meekijken, ...overzicht(id) });
    }
    if (wat === 'opdracht' && req.method === 'POST') {
      if (ctx.meekijken) throw Fout(403, 'knikker.fout.meekijken');
      const j = await body();
      if (!Number.isInteger(j.id) || j.id < 1 || j.id > AANTAL || !Number.isInteger(j.sterren) || j.sterren < 0 || j.sterren > 3) throw Fout(400, 'server.fout.ongeldig');
      const o = overzicht(id); if (j.id > (j.id > LAATSTE ? o.openEiland : o.open)) throw Fout(403, 'knikker.fout.dicht');
      const v = lees(id);
      v.sterren[j.id] = Math.max(v.sterren[j.id] || 0, j.sterren);
      schrijf(id, v);
      log(`${id} opdracht ${j.id}: ${j.sterren} sterren`);
      return send(res, 200, overzicht(id));
    }
    if (wat === 'ontdekt' && req.method === 'POST') { // { ontdekt: ['hout.drijft', ...] }: komt bij wat er al stond
      if (ctx.meekijken) throw Fout(403, 'knikker.fout.meekijken');
      const j = await body(), v = lees(id);
      if (!Array.isArray(j.ontdekt) || j.ontdekt.length > ONTDEKT.size || !j.ontdekt.every(k => ONTDEKT.has(k))) throw Fout(400, 'server.fout.ongeldig');
      v.ontdekt = [...new Set([...v.ontdekt, ...j.ontdekt])]; schrijf(id, v);
      return send(res, 200, { ontdekt: v.ontdekt });
    }
    if (wat === 'banen' && welke) {
      if (!BAAN_RE.test(welke)) throw Fout(400, 'server.fout.ongeldig');
      if (ctx.meekijken) throw Fout(403, 'knikker.fout.meekijken');
      const f = path.join(map(id, 'banen'), welke + '.json');
      if (req.method === 'PUT') {
        const baan = netteBaan(await body()), oud = json(f), nu = new Date().toISOString();
        if (!oud && banen(id).length >= MAX_BANEN) throw Fout(400, 'knikker.fout.vol');
        Object.assign(baan, { gemaakt: (oud && oud.gemaakt) || nu, gewijzigd: nu });
        writeAtomic(f, JSON.stringify(baan));
        return send(res, 200, { baan: { ...baan, id: welke } });
      }
      if (req.method === 'DELETE') {
        // Niet echt weggooien: naar de prullenbak-map, zodat het altijd terug te halen is.
        if (fs.existsSync(f)) { fs.renameSync(f, path.join(map(id, 'prullenbak'), Date.now() + '-' + welke + '.json')); log(`${id} baan ${welke} naar de prullenbak`); }
        return send(res, 200, overzicht(id));
      }
    }
    return false;
  }

  return {
    async handle(req, res, rel, ctx) {
      if (!rel.startsWith('/api/')) return false;
      return (await api(req, res, rel.slice(5).split('/').filter(Boolean), ctx)) !== false;
    },
    healthy() { fs.accessSync(dataDir, fs.constants.W_OK); },
  };
}

module.exports = { create, netteBaan, AANTAL, LAATSTE, BRUG, MAX_BANEN };
