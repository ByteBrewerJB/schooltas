// Raadsels – server-kant. Wordt door server.js onder /raadsels/ gehangen.
// Niet valsspelen: de puzzels en de antwoorden blijven hier. De browser krijgt alleen de opdracht
// (zonder oplossing) en stuurt een antwoord terug; de server zegt of het goed is en deelt de sterren uit.
// - Raden kost sterren: 3 sterren min het aantal foute pogingen (minstens 1).
// - Na 2 keer fout komt er een nieuwe variant van de puzzel (bij keuzepuzzels en lucifers).
// - Wie te snel achter elkaar antwoordt of vaak fout zit, moet even wachten.
// - Een hint kost een lampje en geeft een duwtje, niet het antwoord.
// - Een ouder die meekijkt, kan alles zien maar niet antwoorden.
// Data per gebruiker: data/raadsels/<gebruiker>/voortgang.json (zie docs/apps/raadsels.md).
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { send, readBody, writeAtomic } = require('../../lib/http');
const { Fout } = require('../../lib/i18n');
const { WERELDEN, LEVELS, soortVan } = require('./puzzels');

const USER_RE = /^[a-z][a-z0-9-]{1,30}$/;
const START_LAMPJES = 3, MAX_LAMPJES = 20;
const MIN_TUSSEN_MS = 1500;          // zo lang minstens tussen twee antwoorden
const WACHT_NA_FOUTEN = 3;           // na zoveel fouten op een rij: even wachten
const WACHT_STAP_S = 10, WACHT_MAX_S = 60;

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
    return { lampjes: START_LAMPJES, sterren: {}, bezig: {}, reeks: 0, laatste: 0, wachtTot: 0, ...v };
  }
  const bewaar = (id, v) => writeAtomic(bestand(id), JSON.stringify(v));

  const totaal = v => Object.values(v.sterren).reduce((s, w) => s + Object.values(w).reduce((a, b) => a + b, 0), 0);
  const wereldOpen = (v, w) => !w.nodig || totaal(v) >= w.nodig;
  const levelOpen = (v, wid, level) => level === 1 || ((v.sterren[wid] || {})[level - 1] || 0) > 0;

  function controleerKeuze(v, wereld, level) {
    const w = WERELDEN.find(x => x.id === wereld);
    if (!w || !Number.isInteger(level) || level < 1 || level > LEVELS) throw Fout(400, 'server.fout.ongeldig');
    if (!wereldOpen(v, w) || !levelOpen(v, wereld, level)) throw Fout(403, 'raadsels.fout.dicht');
    return w;
  }

  // basis: vast toeval per keer dat je aan een level begint (de uil kiest daarmee zijn eerste raadsel,
  // en na twee keer fout het volgende).
  function nieuwePuzzel(wereld, level, variant, fout, basis = crypto.randomInt(0, 1000)) {
    const s = soortVan(wereld, level);
    const seed = crypto.randomInt(0, 2 ** 31);
    const { publiek, geheim } = s.mod.maak(s.level, seed, { meester: s.meester, volgnummer: basis + variant });
    return { soort: s.soort, variant, basis, fout, hints: [], publiek, geheim, gestart: Date.now() };
  }

  // Een hint in de taal van wie kijkt; zonder geheimen (alleen wat de browser mag tonen).
  function hintTekst(h, ctx) {
    const uit = {};
    uit.tekst = h.tekst || ctx.tr('raadsels.hint.' + h.sleutel, typeof h.plek === 'string' ? { plek: ctx.tr('raadsels.plek.' + h.plek) } : undefined);
    for (const k of ['markeer', 'muntje', 'weg']) if (h[k]) uit[k] = h[k];
    if (Array.isArray(h.plek)) uit.plek = h.plek;
    return uit;
  }

  function puzzelVoorBrowser(v, wereld, level, b, ctx) {
    const s = soortVan(wereld, level);
    return {
      wereld, level, soort: b.soort, puzzel: b.publiek, fout: b.fout,
      sterrenNu: Math.max(1, 3 - b.fout), hints: b.hints.map(h => hintTekst(h, ctx)), maxHints: s.mod.maxHints,
      lampjes: v.lampjes, best: (v.sterren[wereld] || {})[level] || 0,
    };
  }

  function wacht(v) {
    const nu = Date.now();
    const s = Math.max(v.wachtTot - nu, v.laatste + MIN_TUSSEN_MS - nu);
    if (s > 0) { const tellen = Math.ceil(s / 1000); throw Fout(429, 'raadsels.fout.wacht', { tellen }, { wacht: tellen }); }
  }

  async function json(req) {
    try { return JSON.parse(await readBody(req, 16 * 1024) || '{}'); } catch { throw Fout(400, 'server.fout.ongeldig'); }
  }

  async function api(req, res, parts, ctx) {
    const id = ctx.gebruiker.id;
    if (parts[0] === 'overzicht' && req.method === 'GET') {
      const v = lees(id);
      return send(res, 200, {
        naam: ctx.gebruiker.naam, avatar: ctx.gebruiker.avatar, meekijken: ctx.meekijken,
        lampjes: v.lampjes, sterren: totaal(v),
        werelden: WERELDEN.map(w => ({
          id: w.id, icoon: w.icoon, kleur: w.kleur, nodig: w.nodig || 0, open: wereldOpen(v, w),
          levels: Array.from({ length: LEVELS }, (_, i) => ({ level: i + 1, sterren: (v.sterren[w.id] || {})[i + 1] || 0, open: levelOpen(v, w.id, i + 1), bezig: !!v.bezig[w.id + '/' + (i + 1)] })),
        })),
      });
    }
    if (req.method !== 'POST') return false;
    const j = await json(req);
    const wereld = String(j.wereld || ''), level = Number(j.level);
    const v = lees(id);
    controleerKeuze(v, wereld, level);
    const sleutel = wereld + '/' + level;

    if (parts[0] === 'start') {
      // Een puzzel waar je al mee bezig was, komt terug (opnieuw beginnen geeft geen nieuwe kans).
      if (!v.bezig[sleutel]) { v.bezig[sleutel] = nieuwePuzzel(wereld, level, 0, 0); bewaar(id, v); }
      return send(res, 200, puzzelVoorBrowser(v, wereld, level, v.bezig[sleutel], ctx));
    }

    if (ctx.meekijken) throw Fout(403, 'raadsels.fout.meekijken');
    const b = v.bezig[sleutel];
    if (!b) throw Fout(409, 'raadsels.fout.geenPuzzel');
    const mod = soortVan(wereld, level).mod;

    if (parts[0] === 'hint') {
      if (b.hints.length >= mod.maxHints) throw Fout(400, 'raadsels.fout.geenHints');
      if (v.lampjes < 1) throw Fout(400, 'raadsels.fout.geenLampjes');
      const h = mod.hint(b.geheim, b.hints.length);
      b.hints.push(h); v.lampjes--;
      bewaar(id, v);
      return send(res, 200, { hint: hintTekst(h, ctx), lampjes: v.lampjes, hints: b.hints.length });
    }

    if (parts[0] === 'antwoord') {
      wacht(v);
      v.laatste = Date.now();
      const goed = mod.controleer(b.geheim, j.antwoord);
      if (goed) {
        const sterren = Math.max(1, 3 - b.fout);
        const w = v.sterren[wereld] || (v.sterren[wereld] = {});
        const eerste = !w[level];
        w[level] = Math.max(w[level] || 0, sterren);
        if (eerste) v.lampjes = Math.min(MAX_LAMPJES, v.lampjes + 1);
        v.reeks = 0;
        const uitleg = b.geheim.uitleg ? (b.geheim.uitleg.tekst || ctx.tr('raadsels.uitleg.' + b.geheim.uitleg.sleutel)) : null;
        delete v.bezig[sleutel];
        bewaar(id, v);
        log(`${id} ${sleutel} goed (${sterren} sterren)`);
        const volgende = level < LEVELS ? { wereld, level: level + 1 } : null;
        return send(res, 200, { goed: true, sterren, best: w[level], lampjes: v.lampjes, lampjeErbij: eerste, uitleg, volgende, totaal: totaal(v) });
      }
      b.fout++; v.reeks++;
      if (v.reeks >= WACHT_NA_FOUTEN) v.wachtTot = Date.now() + Math.min(WACHT_MAX_S, WACHT_STAP_S * (v.reeks - WACHT_NA_FOUTEN + 1)) * 1000;
      let nieuw = null;
      if (mod.varianten && b.fout % 2 === 0) {
        v.bezig[sleutel] = nieuwePuzzel(wereld, level, b.variant + 1, b.fout, b.basis);
        nieuw = puzzelVoorBrowser(v, wereld, level, v.bezig[sleutel], ctx);
      }
      bewaar(id, v);
      const wachtS = Math.max(0, Math.ceil((v.wachtTot - Date.now()) / 1000));
      return send(res, 200, { goed: false, fout: b.fout, sterrenNu: Math.max(1, 3 - b.fout), nieuw, wacht: wachtS });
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

module.exports = { create };
