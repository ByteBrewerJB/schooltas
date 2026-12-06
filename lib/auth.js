// Gebruikers (kinderen en ouders), plaatjescodes en sessies.
// - De basislijst komt uit de configuratie; ouders kunnen kinderen toevoegen/verwijderen
//   (opgeslagen in data/gebruikers.json, samen met de codes).
// - Een code is een rij plaatjes (nummers 0..PLAATJES-1), opgeslagen als scrypt-hash met zout.
// - Sessies: willekeurig token in een HttpOnly/SameSite=Strict-cookie, bewaard in data/sessies.json.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { writeAtomic } = require('./http');

const PLAATJES = 12;
const ID_RE = /^[a-z][a-z0-9-]{1,30}$/;
const GERESERVEERD = new Set(['strips', 'plaatjes', 'prullenbak', 'api', 'health']);
const COOKIE = 'school_sessie';
const MAX_FOUT = 5, WACHT_MS = 30 * 1000;

function create({ dataDir, config, log = console.log }) {
  const USERS = path.join(dataDir, 'gebruikers.json');
  const SESS = path.join(dataDir, 'sessies.json');
  const read = (f, std) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return std; } };
  let store = Object.assign({ extra: [], verwijderd: [], codes: {} }, read(USERS, {}));
  let sessies = read(SESS, {});
  const fouten = new Map(); // id -> { n, tot }

  const bewaarUsers = () => { writeAtomic(USERS, JSON.stringify(store, null, 2)); fs.chmodSync(USERS, 0o600); };
  const bewaarSess = () => { writeAtomic(SESS, JSON.stringify(sessies)); fs.chmodSync(SESS, 0o600); };

  function schoon(u) {
    if (!u || !ID_RE.test(u.id || '') || GERESERVEERD.has(u.id)) return null;
    return {
      id: u.id, naam: String(u.naam || u.id).slice(0, 30), rol: u.rol === 'ouder' ? 'ouder' : 'kind',
      avatar: String(u.avatar || (u.rol === 'ouder' ? '🧑' : '🙂')).slice(0, 8), kleur: /^#[0-9a-f]{6}$/i.test(u.kleur || '') ? u.kleur : '#7b61ff',
    };
  }
  function gebruikers() {
    const lijst = [...config.gebruikers, ...store.extra].map(schoon).filter(Boolean);
    const gezien = new Set();
    return lijst.filter(u => !store.verwijderd.includes(u.id) && !gezien.has(u.id) && gezien.add(u.id));
  }
  const vind = id => gebruikers().find(u => u.id === id);
  const lengte = u => u.rol === 'ouder' ? config.login.ouderCodeLengte : config.login.codeLengte;
  const heeftCode = id => !!store.codes[id];
  const setupNodig = () => !gebruikers().some(u => u.rol === 'ouder' && heeftCode(u.id));

  function geldigeCode(u, code) {
    return Array.isArray(code) && code.length === lengte(u) && code.every(n => Number.isInteger(n) && n >= 0 && n < PLAATJES);
  }
  function hash(code, salt) { return crypto.scryptSync(code.join('-'), salt, 32).toString('hex'); }
  function zetCode(id, code) {
    const u = vind(id); if (!u) throw fout(404, 'Die persoon bestaat niet');
    if (!geldigeCode(u, code)) throw fout(400, `Kies precies ${lengte(u)} plaatjes`);
    const salt = crypto.randomBytes(16).toString('hex');
    store.codes[id] = { salt, hash: hash(code, salt), gezet: new Date().toISOString() };
    bewaarUsers();
    // Oude sessies van deze persoon vervallen.
    for (const [t, s] of Object.entries(sessies)) if (s.id === id) delete sessies[t];
    bewaarSess();
  }
  function controleer(id, code) {
    const u = vind(id); if (!u) throw fout(404, 'Die persoon bestaat niet');
    if (!heeftCode(id)) throw fout(403, u.rol === 'kind' ? 'Je hebt nog geen code. Vraag papa of mama om een code!' : 'Nog geen code ingesteld');
    const f = fouten.get(id);
    if (f && f.tot > Date.now()) throw fout(429, `Even wachten… over ${Math.ceil((f.tot - Date.now()) / 1000)} tellen mag je het weer proberen.`, { wacht: Math.ceil((f.tot - Date.now()) / 1000) });
    const c = store.codes[id];
    const ok = geldigeCode(u, code) && crypto.timingSafeEqual(Buffer.from(hash(code, c.salt), 'hex'), Buffer.from(c.hash, 'hex'));
    if (!ok) {
      const n = (f && f.tot <= Date.now() && f.n >= MAX_FOUT ? 0 : (f ? f.n : 0)) + 1;
      fouten.set(id, { n, tot: n >= MAX_FOUT ? Date.now() + WACHT_MS : 0 });
      log(`login mislukt voor ${id} (${n}x)`);
      if (n >= MAX_FOUT) throw fout(429, 'Oeps, te vaak fout. Even 30 tellen wachten.', { wacht: WACHT_MS / 1000 });
      throw fout(401, 'Oeps, dat was niet goed. Probeer het nog eens!');
    }
    fouten.delete(id);
    return u;
  }

  function nieuweSessie(u) {
    const token = crypto.randomBytes(32).toString('hex');
    const ms = u.rol === 'ouder' ? config.login.ouderSessieUren * 3600e3 : config.login.kindSessieDagen * 86400e3;
    sessies[token] = { id: u.id, tot: Date.now() + ms };
    for (const [t, s] of Object.entries(sessies)) if (s.tot < Date.now()) delete sessies[t];
    bewaarSess();
    return { token, maxAge: Math.floor(ms / 1000) };
  }
  function sessie(req) {
    const m = /(?:^|;\s*)school_sessie=([a-f0-9]{64})/.exec(req.headers.cookie || '');
    if (!m) return null;
    const s = sessies[m[1]];
    if (!s || s.tot < Date.now()) return null;
    const u = vind(s.id);
    if (!u) return null;
    const als = u.rol === 'ouder' && s.alsKind ? vind(s.alsKind) : null;
    return { token: m[1], gebruiker: u, als: als && als.rol === 'kind' ? als : null };
  }
  function zetAls(token, kindId) {
    if (!sessies[token]) return;
    if (kindId) sessies[token].alsKind = kindId; else delete sessies[token].alsKind;
    bewaarSess();
  }
  function stop(token) { if (sessies[token]) { delete sessies[token]; bewaarSess(); } }

  function voegKindToe({ naam, avatar, kleur }) {
    naam = String(naam || '').trim().slice(0, 30);
    if (!naam) throw fout(400, 'Vul een naam in');
    let id = naam.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'kind';
    if (!/^[a-z]/.test(id)) id = 'k-' + id;
    let n = 2, basis = id; while (vind(id) || GERESERVEERD.has(id) || id.length < 2) id = basis + '-' + n++;
    store.verwijderd = store.verwijderd.filter(x => x !== id);
    store.extra.push({ id, naam, rol: 'kind', avatar, kleur });
    bewaarUsers();
    return vind(id);
  }
  function verwijderKind(id) {
    const u = vind(id); if (!u || u.rol !== 'kind') throw fout(404, 'Dat kind bestaat niet');
    // Alleen uit de lijst; het werk van het kind blijft bewaard in de datamap.
    store.verwijderd.push(id); delete store.codes[id];
    bewaarUsers();
    for (const [t, s] of Object.entries(sessies)) if (s.id === id || s.alsKind === id) delete sessies[t];
    bewaarSess();
  }

  const publiek = u => ({ ...u, heeftCode: heeftCode(u.id), codeLengte: lengte(u) });
  return { PLAATJES, COOKIE, gebruikers, vind, publiek, setupNodig, zetCode, controleer, nieuweSessie, sessie, zetAls, stop, voegKindToe, verwijderKind };
}

function fout(status, bericht, extra) { const e = new Error(bericht); e.status = status; e.extra = extra; return e; }

module.exports = { create, fout, ID_RE };
