// Knikkerbaan – server-kant. Wordt door server.js onder /knikker/ gehangen.
// De browser rekent de rit van de knikker uit (natuur.js) en meldt hoeveel sterren er gepakt zijn; dat is spelen,
// geen toets. De server kijkt of de opdracht open is, bewaart de beste score en de zelfgebouwde banen.
// - Een opdracht gaat open als die ervoor gehaald is, ook zonder sterren.
// - Een baan weggooien = naar de prullenbak-map, nooit echt weg.
// - Een ouder die meekijkt kan alles proberen, maar er wordt niets bewaard.
// Data per gebruiker: data/knikker/<gebruiker>/ (zie docs/apps/knikkerbaan.md).
'use strict';
const fs = require('fs');
const path = require('path');
const { send, readBody, writeAtomic } = require('../../lib/http');
const { Fout } = require('../../lib/i18n');

const USER_RE = /^[a-z][a-z0-9-]{1,30}$/, BAAN_RE = /^[a-z0-9]{3,24}$/;
const AANTAL = 15;                   // zoveel opdrachten staan er in public/levels.js
const MAX_STUKKEN = 60, MAX_BANEN = 40;
const PUNT = new Set(['bocht', 'veer', 'lus', 'molen', 'wind', 'bel']);

const getal = (v, van, tot) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw Fout(400, 'server.fout.ongeldig'); return Math.round(Math.max(van, Math.min(tot, v)) * 10) / 10; };
const plek = p => { if (!p || typeof p !== 'object') throw Fout(400, 'server.fout.ongeldig'); return { x: getal(p.x, 0, 1000), y: getal(p.y, 0, 800) }; };

// Alleen wat we kennen blijft over; iets onbekends wordt geweigerd.
function netteBaan(j) {
  if (!j || !Array.isArray(j.stukken) || j.stukken.length > MAX_STUKKEN) throw Fout(400, 'server.fout.ongeldig');
  const stukken = j.stukken.map(s => {
    if (s && s.s === 'plank') return { s: 'plank', x1: getal(s.x1, -100, 1100), y1: getal(s.y1, -100, 900), x2: getal(s.x2, -100, 1100), y2: getal(s.y2, -100, 900) };
    if (!s || !PUNT.has(s.s)) throw Fout(400, 'server.fout.ongeldig');
    const n = { s: s.s, ...plek(s) };
    if (s.h !== undefined) n.h = getal(s.h, -360, 360);
    if (s.k !== undefined) n.k = Math.round(getal(s.k, 0, 5));
    return n;
  });
  return { naam: String(j.naam || '').replace(/\s+/g, ' ').trim().slice(0, 40), start: plek(j.start), emmer: plek(j.emmer), stukken };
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
    return { sterren };
  }
  function banen(id) {
    const d = map(id, 'banen');
    return fs.readdirSync(d).filter(f => f.endsWith('.json') && BAAN_RE.test(f.slice(0, -5)))
      .map(f => { const b = json(path.join(d, f)); return b && Array.isArray(b.stukken) ? { ...b, id: f.slice(0, -5) } : null; })
      .filter(Boolean).sort((a, b) => String(b.gewijzigd).localeCompare(String(a.gewijzigd)));
  }
  function overzicht(id) {
    const { sterren } = lees(id); let open = 1;
    while (open < AANTAL && sterren[open] !== undefined) open++;
    return { sterren, open, totaal: Object.values(sterren).reduce((a, b) => a + b, 0), banen: banen(id) };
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
      if (j.id > overzicht(id).open) throw Fout(403, 'knikker.fout.dicht');
      const v = lees(id);
      v.sterren[j.id] = Math.max(v.sterren[j.id] || 0, j.sterren);
      writeAtomic(path.join(map(id), 'voortgang.json'), JSON.stringify({ ...v, laatst: new Date().toISOString() }));
      log(`${id} opdracht ${j.id}: ${j.sterren} sterren`);
      return send(res, 200, overzicht(id));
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

module.exports = { create, netteBaan, AANTAL, MAX_BANEN };
