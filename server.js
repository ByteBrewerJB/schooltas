// School – kleine webserver zonder extra pakketten. Startscherm met inloggen op /, elke app onder /<id>/.
// Start met:  node server.js. Instellingen uit config/school.config.json (zie de .example.json);
// PORT, DATA_DIR, SCHOOL_TITEL en SCHOOL_SITE_B64 als omgevingsvariabele gaan voor.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { send, redirect, readBody, serveStatic } = require('./lib/http');
const CONFIG = require('./lib/config').load();
const { Fout, foutTekst } = require('./lib/i18n');
const I18N = require('./lib/i18n').create({ standaard: CONFIG.taal });
const auth = require('./lib/auth').create({ dataDir: CONFIG.dataMap, config: CONFIG, log: m => console.log('[login] ' + m) });
const instellingen = require('./lib/instellingen').create({ dataDir: CONFIG.dataMap, i18n: I18N });
const nieuws = require('./lib/nieuws').create({ bestand: path.join(__dirname, 'apps', 'nieuws.json'), dataDir: CONFIG.dataMap, log: m => console.log('[nieuws] ' + m) });

const PORT = CONFIG.poort;
const ROOT = __dirname;
const DATA = CONFIG.dataMap;
const START = path.join(ROOT, 'start');
const APPS_DIR = path.join(ROOT, 'apps');
const ID_RE = /^[a-z][a-z0-9-]{1,30}$/;
fs.mkdirSync(DATA, { recursive: true });

// Versie van wat de browser krijgt (startscherm, apps, nieuws, teksten). Verandert na een deploy; een open
// startscherm merkt dat via /api/nieuws en ververst zichzelf.
const VERSIE = (() => {
  const h = require('crypto').createHash('sha1');
  const loop = d => {
    for (const n of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const f = path.join(d, n.name);
      if (n.isDirectory()) loop(f); else if (n.isFile()) h.update(path.relative(ROOT, f) + '|').update(fs.readFileSync(f));
    }
  };
  try { loop(START); loop(APPS_DIR); if (fs.existsSync(path.join(ROOT, 'locales'))) loop(path.join(ROOT, 'locales')); } catch (e) { h.update(String(Date.now())); }
  return h.digest('hex').slice(0, 12);
})();

// Apps uit het register laden. Een app = map apps/<id>/ met public/ (browser) en
// optioneel api.js (server). Zie AGENTS.md, "Een nieuwe app toevoegen".
const registry = JSON.parse(fs.readFileSync(path.join(APPS_DIR, 'apps.json'), 'utf8'));
const apps = new Map();
for (const a of registry) {
  if (!ID_RE.test(a.id || '') || a.aan === false || a.id === 'api') continue;
  const dir = path.join(APPS_DIR, a.id);
  const entry = { info: a, pub: path.join(dir, 'public'), server: null };
  const apiFile = path.join(dir, 'api.js');
  if (fs.existsSync(apiFile)) {
    entry.server = require(apiFile).create({
      dataDir: path.join(DATA, a.id),
      rootDataDir: a.id === 'strip' ? DATA : null, // alleen de Stripmaker had oude data in data/
      legacyEigenaar: CONFIG.legacyEigenaar || (auth.gebruikers().find(u => u.rol === 'kind') || {}).id,
      log: m => console.log(`[${a.id}] ${m}`),
    });
  }
  apps.set(a.id, entry);
}
// Naam en uitleg van een app staan in apps.json (Nederlands); een andere taal kan ze vertalen met apps.<id>.naam/uitleg.
const appLijst = taal => [...apps.values()].map(({ info }) => ({
  id: info.id, naam: I18N.trOf(taal, `apps.${info.id}.naam`, info.naam), icoon: info.icoon, kleur: info.kleur,
  uitleg: I18N.trOf(taal, `apps.${info.id}.uitleg`, info.uitleg), url: info.id + '/',
}));
// Taal: van wie er achter het scherm zit (ook als een ouder meekijkt), anders de standaardtaal.
const taalVan = s => s ? instellingen.taal(s.gebruiker.id) : I18N.kies();
const titel = taal => CONFIG.titel || I18N.tr(taal, 'school.titel');
// /taal.js: alle teksten in de taal van wie er kijkt, voor start/i18n.js (vóór de andere scripts laden).
function taalScript(taal) {
  const m = I18N.meta(taal);
  const data = { taal, bcp47: m.bcp47, basis: I18N.BASIS, teksten: I18N.bundel(taal), talen: I18N.kiesbaar(), titel: titel(taal) };
  return 'window.I18N_DATA = ' + JSON.stringify(data).replace(/</g, '\\u003c') + ';\n';
}

// School als app op het apparaat (PWA). De naam komt uit de configuratie, in de standaardtaal: het icoon is van
// iedereen die het apparaat gebruikt. De versie in sw.js zorgt dat de browser na een deploy de nieuwe ophaalt.
const startTekst = naam => fs.readFileSync(path.join(START, naam), 'utf8');
const SW = startTekst('sw.js').replace('__VERSIE__', VERSIE);
const OFFLINE = startTekst('offline.html');
function manifest() {
  const taal = I18N.kies(), naam = titel(taal);
  const icoon = (bestand, maat, purpose) => ({ src: `/icoon/${bestand}.png`, sizes: `${maat}x${maat}`, type: 'image/png', purpose });
  return {
    id: '/', start_url: '/', scope: '/', display: 'standalone', lang: I18N.meta(taal).bcp47,
    name: naam, short_name: naam.length <= 12 ? naam : I18N.tr(taal, 'school.titel'),
    background_color: '#f6f3ff', theme_color: '#7b61ff',
    icons: [icoon('tas-192', 192, 'any'), icoon('tas-512', 512, 'any'), icoon('tas-vol-512', 512, 'maskable')],
  };
}
// offline.html met de teksten er al in: zonder verbinding kan de pagina ze niet meer ophalen.
const offlinePagina = taal => OFFLINE.replace('<html lang="nl">', `<html lang="${taal}">`)
  .replace(/(data-tr="([\w.-]+)"[^>]*>)[^<]*/g, (_, begin, sleutel) => begin + I18N.tr(taal, sleutel).replace(/&/g, '&amp;').replace(/</g, '&lt;'));

function cookie(req, res, waarde, maxAge) {
  const https = (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
  res.setHeader('Set-Cookie', `${auth.COOKIE}=${waarde}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}` + (https ? '; Secure' : ''));
}
async function json(req) {
  try { return JSON.parse(await readBody(req, 64 * 1024) || '{}'); } catch { return {}; }
}
const wie = s => s && { ...auth.publiek(s.gebruiker), letters: instellingen.letters(s.gebruiker.id), taal: instellingen.taal(s.gebruiker.id), als: s.als ? { ...auth.publiek(s.als), letters: instellingen.letters(s.als.id) } : null };

// /api/... van School zelf: site-info, inloggen, ouderscherm.
async function schoolApi(req, res, parts, s, taal) {
  const [a, b, c] = parts;
  const ouder = s && s.gebruiker.rol === 'ouder';
  if (a === 'site' && req.method === 'GET') {
    return send(res, 200, {
      titel: titel(taal), plaatjes: auth.PLAATJES, setupNodig: auth.setupNodig(), taal, talen: I18N.kiesbaar(),
      gebruikers: auth.gebruikers().map(u => { const p = auth.publiek(u); return { id: p.id, naam: p.naam, rol: p.rol, avatar: p.avatar, kleur: p.kleur, heeftCode: p.heeftCode, codeLengte: p.codeLengte, letters: instellingen.letters(p.id), taal: instellingen.taal(p.id) }; }),
      ik: wie(s), apps: s ? appLijst(taal) : [],
    });
  }
  if (a === 'login' && req.method === 'POST') {
    const j = await json(req);
    const u = auth.controleer(String(j.id || ''), j.code);
    const { token, maxAge } = auth.nieuweSessie(u);
    cookie(req, res, token, maxAge);
    return send(res, 200, { ok: true, ik: auth.publiek(u) });
  }
  if (a === 'logout' && req.method === 'POST') {
    if (s) auth.stop(s.token);
    cookie(req, res, '', 0);
    return send(res, 200, { ok: true });
  }
  if (a === 'setup' && req.method === 'POST') {
    // Eenmalig: zolang geen enkele ouder een code heeft, mag een ouder zijn eigen code kiezen.
    if (!auth.setupNodig()) throw Fout(403, 'server.fout.alEenOuder');
    const j = await json(req);
    const u = auth.vind(String(j.id || ''));
    if (!u || u.rol !== 'ouder') throw Fout(400, 'server.fout.kiesOuder');
    auth.zetCode(u.id, j.code);
    const { token, maxAge } = auth.nieuweSessie(u);
    cookie(req, res, token, maxAge);
    return send(res, 200, { ok: true });
  }
  if (a === 'nieuws') {
    // Wat er nieuw is voor wie er ingelogd is (een meekijkende ouder ziet zijn eigen lijst).
    if (!s) throw Fout(401, 'server.fout.eerstInloggen');
    if (!b && req.method === 'GET') return send(res, 200, { berichten: nieuws.voor(s.gebruiker, taal), versie: VERSIE, rol: s.gebruiker.rol, meekijken: !!s.als });
    if (b === 'gezien' && req.method === 'POST') { const j = await json(req); nieuws.markeer(s.gebruiker, Array.isArray(j.ids) ? j.ids.map(String) : []); return send(res, 200, { ok: true }); }
  }
  if (a === 'instellingen') {
    // Instellingen van wie er nu werkt (bij meekijken: het kind).
    // De taal hoort bij wie er achter het scherm zit (s.gebruiker), net als /taal.js.
    if (!s) throw Fout(401, 'server.fout.eerstInloggen');
    const voor = s.als || s.gebruiker;
    if (req.method === 'GET') return send(res, 200, { letters: instellingen.letters(voor.id), keuzes: instellingen.LETTERS, taal, talen: I18N.kiesbaar() });
    if (req.method === 'POST') {
      const j = await json(req);
      if (j.letters !== undefined) instellingen.zetLetters(voor.id, String(j.letters || ''));
      if (j.taal !== undefined) instellingen.zetTaal(s.gebruiker.id, String(j.taal || ''));
      return send(res, 200, { ok: true });
    }
  }
  if (a === 'ouders') {
    if (!ouder) throw Fout(403, 'server.fout.alleenOuders');
    if (b === 'letters' && req.method === 'POST') {
      const j = await json(req); const u = auth.vind(String(j.id || ''));
      if (!u) throw Fout(400, 'server.fout.persoonBestaatNiet');
      instellingen.zetLetters(u.id, String(j.letters || '')); return send(res, 200, { ok: true });
    }
    if (b === 'taal' && req.method === 'POST') {
      // Leeg = de standaardtaal uit de configuratie.
      const j = await json(req); const u = auth.vind(String(j.id || ''));
      if (!u) throw Fout(400, 'server.fout.persoonBestaatNiet');
      instellingen.zetTaal(u.id, String(j.taal || '')); return send(res, 200, { ok: true });
    }
    if (b === 'code' && req.method === 'POST') { const j = await json(req); auth.zetCode(String(j.id || ''), j.code); return send(res, 200, { ok: true }); }
    if (b === 'kind' && !c && req.method === 'POST') return send(res, 200, auth.publiek(auth.voegKindToe(await json(req))));
    if (b === 'kind' && c && req.method === 'DELETE') { auth.verwijderKind(c); return send(res, 200, { ok: true }); }
    if (b === 'als' && req.method === 'POST') {
      const j = await json(req);
      const k = j.id ? auth.vind(String(j.id)) : null;
      if (j.id && (!k || k.rol !== 'kind')) throw Fout(400, 'server.fout.kindBestaatNiet');
      auth.zetAls(s.token, k ? k.id : null);
      return send(res, 200, { ok: true });
    }
  }
  throw Fout(404, 'server.fout.onbekend');
}

const server = http.createServer(async (req, res) => {
  let taal = I18N.kies();
  try {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);
    if (p === '/health') {
      for (const a of apps.values()) if (a.server && a.server.healthy) a.server.healthy();
      return send(res, 200, { ok: true, versie: VERSIE, apps: [...apps.keys()] });
    }
    const s = auth.sessie(req);
    taal = taalVan(s);
    if (p === '/taal.js') return send(res, 200, taalScript(taal), 'text/javascript; charset=utf-8');
    if (p === '/manifest.webmanifest') return send(res, 200, manifest(), 'application/manifest+json; charset=utf-8');
    if (p === '/sw.js') return send(res, 200, SW, 'text/javascript; charset=utf-8');
    if (p === '/offline.html') return send(res, 200, offlinePagina(taal), 'text/html; charset=utf-8');
    if (p.startsWith('/api/')) return await schoolApi(req, res, p.slice(5).split('/').filter(Boolean), s, taal);
    const seg = p.split('/')[1] || '';
    const app = apps.get(seg);
    if (app) {
      const rel = p.slice(seg.length + 1);
      if (rel === '') return redirect(res, '/' + seg + '/' + url.search);
      // Apps alleen na inloggen. Een ouder die "meekijkt" werkt in de data van dat kind.
      if (!s) {
        // 302 (tijdelijk): na het inloggen moet dezelfde url wel naar de app gaan.
        if (rel === '/' || rel.endsWith('.html')) return redirect(res, '/', 302);
        if (rel.startsWith('/api/') || rel.startsWith('/plaatjes/')) throw Fout(401, 'server.fout.eerstInloggen');
        return serveStatic(res, app.pub, rel); // css/js mogen zonder login
      }
      const voor = s.als || s.gebruiker;
      const ctx = { gebruiker: voor, ingelogd: s.gebruiker, meekijken: !!s.als, taal, tr: (k, v) => I18N.tr(taal, k, v) };
      if (app.server && await app.server.handle(req, res, rel, ctx)) return;
      return serveStatic(res, app.pub, rel);
    }
    return serveStatic(res, START, p);
  } catch (e) {
    // Alleen eigen, vertaalde meldingen (Fout met sleutel) gaan naar de browser; andere fouten alleen in het log.
    if (e.status && e.sleutel) return send(res, e.status, { error: foutTekst(I18N, taal, e), ...(e.extra || {}) });
    if (e.status) { console.error(e); return send(res, e.status, { error: I18N.tr(taal, 'server.fout.intern'), ...(e.extra || {}) }); }
    console.error(e); // de details alleen in het log, niet naar de browser
    send(res, 500, { error: I18N.tr(taal, 'server.fout.intern') });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`${titel(I18N.kies())} draait! Open in de browser:`); // i18n-ok: meldingen voor de beheerder
  console.log(`  op deze laptop:  http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(`  in het netwerk:  http://${a.address}:${PORT}`);
  }
  console.log(`  apps: ${[...apps.keys()].join(', ')}   gebruikers: ${auth.gebruikers().length}   data: ${DATA}`);
  if (auth.setupNodig()) console.log('  Nog geen oudercode: open het startscherm en kies "Ouders" om er een te maken.');
});
