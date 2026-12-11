// Tafel×Turbo – server-kant. Wordt door server.js onder /tafels/ gehangen.
// De sommen zelf zijn geen geheim (het is oefenen, geen toets): de browser kijkt het antwoord na en stuurt
// na een rondje op hoe het ging. De server controleert of het rondje klopt (de goede tien sommen, een stap
// die open is), deelt de sterren uit en onthoudt de voortgang en de lastige sommen.
// - Per tafel drie stappen: 'volgorde' (1× tot 10×), 'mix' (door elkaar) en 'turbo' (op tijd, tegen je
//   eigen record). Mix gaat open na volgorde, turbo na mix. Turbo is extra: kampioen ben je na volgorde en mix.
// - 'alles': tien sommen door elkaar uit de tafels die je al op volgorde hebt gedaan.
// - Een ster voor elke som die in één keer goed is.
// - Een ouder die meekijkt, kan oefenen maar er wordt niets bewaard.
// Data per gebruiker: data/tafels/<gebruiker>/voortgang.json (zie docs/apps/tafels.md).
'use strict';
const fs = require('fs');
const path = require('path');
const { send, readBody, writeAtomic } = require('../../lib/http');
const { Fout } = require('../../lib/i18n');

const USER_RE = /^[a-z][a-z0-9-]{1,30}$/;
const BASIS = [1, 2, 4, 5, 10];      // de tafels die eerst komen (zoals op school)
const EXTRA = [3, 6, 7, 8, 9];       // voor wie er aan toe is
const TAFELS = [...BASIS, ...EXTRA];
const STAPPEN = ['volgorde', 'mix', 'turbo'];
const SOMMEN = 10;
const MIN_TURBO_MS = 5000;           // sneller dan dit kan niemand tien sommen typen
const MAX_LASTIG = 3;                // zo vaak komt een lastige som hoogstens extra terug

const leeg = () => ({ volgorde: 0, mix: 0, turbo: 0, turboKeer: 0 });
const sleutel = (a, n) => a + 'x' + n;

// De voortgang zoals de browser hem krijgt.
function overzicht(v) {
  const tafels = {};
  for (const n of TAFELS) {
    const t = v.tafels[n] || leeg();
    tafels[n] = { volgorde: t.volgorde > 0, mix: t.mix > 0, turbo: t.turbo || 0, kampioen: t.volgorde > 0 && t.mix > 0 };
  }
  const lastig = Object.keys(v.lastig).map(k => k.split('x').map(Number)).filter(([a, n]) => a >= 1 && a <= SOMMEN && TAFELS.includes(n));
  return { sterren: v.sterren, basis: BASIS, extra: EXTRA, tafels, lastig };
}

// Controleert een rondje en werkt de voortgang bij. Geeft terug wat er veranderde.
// Gooit een Fout als het rondje niet klopt. Los van het opslaan, zodat de test het kan gebruiken.
function verwerk(v, j) {
  const stap = String(j.stap || '');
  const alles = stap === 'alles';
  const tafel = Number(j.tafel);
  if (!alles && (!STAPPEN.includes(stap) || !TAFELS.includes(tafel))) throw Fout(400, 'server.fout.ongeldig');
  const t = alles ? null : (v.tafels[tafel] || (v.tafels[tafel] = leeg()));
  if (stap === 'mix' && !t.volgorde) throw Fout(403, 'tafels.fout.dicht');
  if (stap === 'turbo' && !t.mix) throw Fout(403, 'tafels.fout.dicht');
  if (!Array.isArray(j.sommen) || j.sommen.length !== SOMMEN) throw Fout(400, 'server.fout.ongeldig');
  const gezien = new Set();
  const sommen = j.sommen.map(s => {
    const a = Number(s && s.a), n = Number(s && s.n), fout = Math.min(9, Math.max(0, Math.floor(Number(s && s.fout) || 0)));
    if (!Number.isInteger(a) || a < 1 || a > SOMMEN || !TAFELS.includes(n) || gezien.has(sleutel(a, n))) throw Fout(400, 'server.fout.ongeldig');
    if (!alles && n !== tafel) throw Fout(400, 'server.fout.ongeldig');
    if (alles && !(v.tafels[n] && v.tafels[n].volgorde)) throw Fout(403, 'tafels.fout.dicht');
    gezien.add(sleutel(a, n));
    return { a, n, fout };
  });
  const ms = Math.floor(Number(j.ms) || 0);
  if (stap === 'turbo' && !(ms >= MIN_TURBO_MS && ms < 3600 * 1000)) throw Fout(400, 'server.fout.ongeldig');

  const inEenKeer = sommen.filter(s => !s.fout).length;
  for (const s of sommen) {
    const k = sleutel(s.a, s.n);
    if (s.fout) v.lastig[k] = Math.min(MAX_LASTIG, (v.lastig[k] || 0) + 1);
    else if (v.lastig[k]) { if (--v.lastig[k] <= 0) delete v.lastig[k]; }
  }
  v.sterren += inEenKeer;
  v.rondes = (v.rondes || 0) + 1;
  let kampioen = false, record = false, vorig = 0;
  if (t) {
    const was = t.volgorde > 0 && t.mix > 0;
    if (stap === 'turbo') {
      vorig = t.turbo || 0; t.turboKeer++;
      if (!vorig || ms < vorig) { t.turbo = ms; record = true; }
    } else t[stap]++;
    kampioen = !was && t.volgorde > 0 && t.mix > 0;
  }
  return { erbij: inEenKeer, inEenKeer, kampioen, record, vorig, ms: stap === 'turbo' ? ms : 0 };
}

function create({ dataDir, log = console.log }) {
  fs.mkdirSync(dataDir, { recursive: true });
  const bestand = id => {
    if (!USER_RE.test(id || '')) throw Fout(400, 'server.fout.ongeldig');
    const d = path.join(dataDir, id); fs.mkdirSync(d, { recursive: true });
    return path.join(d, 'voortgang.json');
  };
  function lees(id) {
    let v = {};
    try { v = JSON.parse(fs.readFileSync(bestand(id), 'utf8')); } catch { }
    v = { sterren: 0, tafels: {}, lastig: {}, rondes: 0, ...v };
    if (!v.tafels || typeof v.tafels !== 'object') v.tafels = {};
    if (!v.lastig || typeof v.lastig !== 'object') v.lastig = {};
    v.sterren = Math.max(0, Math.floor(Number(v.sterren) || 0));
    return v;
  }
  const bewaar = (id, v) => writeAtomic(bestand(id), JSON.stringify(v));

  async function api(req, res, parts, ctx) {
    const id = ctx.gebruiker.id;
    if (parts[0] === 'overzicht' && req.method === 'GET') {
      return send(res, 200, { naam: ctx.gebruiker.naam, avatar: ctx.gebruiker.avatar, meekijken: ctx.meekijken, ...overzicht(lees(id)) });
    }
    if (parts[0] === 'ronde' && req.method === 'POST') {
      if (ctx.meekijken) throw Fout(403, 'tafels.fout.meekijken');
      let j; try { j = JSON.parse(await readBody(req, 16 * 1024) || '{}'); } catch { throw Fout(400, 'server.fout.ongeldig'); }
      const v = lees(id);
      const uit = verwerk(v, j);
      v.laatst = new Date().toISOString();
      bewaar(id, v);
      log(`${id} ${j.stap} ${j.stap === 'alles' ? '' : 'tafel ' + Number(j.tafel) + ' '}${uit.inEenKeer}/${SOMMEN}${uit.ms ? ' ' + Math.round(uit.ms / 1000) + 's' : ''}`);
      return send(res, 200, { ...uit, ...overzicht(v) });
    }
    return false;
  }

  return {
    async handle(req, res, rel, ctx) {
      if (!rel.startsWith('/api/')) return false;
      const parts = rel.slice(5).split('/').filter(Boolean);
      return (await api(req, res, parts, ctx)) !== false;
    },
    healthy() { fs.accessSync(dataDir, fs.constants.W_OK); },
  };
}

module.exports = { create, verwerk, overzicht, BASIS, EXTRA, TAFELS, STAPPEN };
