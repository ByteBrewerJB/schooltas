// School – kleine webserver zonder extra pakketten. Startscherm op /, elke app onder /<id>/.
// Start met:  node server.js. Instellingen uit config/school.config.json (zie de .example.json);
// PORT, DATA_DIR, SCHOOL_TITEL en SCHOOL_KIND als omgevingsvariabele gaan voor.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { send, redirect, serveStatic } = require('./lib/http');
const CONFIG = require('./lib/config').load();

const PORT = CONFIG.poort;
const ROOT = __dirname;
const DATA = CONFIG.dataMap;
const START = path.join(ROOT, 'start');
const APPS_DIR = path.join(ROOT, 'apps');
const ID_RE = /^[a-z][a-z0-9-]{1,30}$/;
fs.mkdirSync(DATA, { recursive: true });

// Apps uit het register laden. Een app = map apps/<id>/ met public/ (browser) en
// optioneel api.js (server). Zie AGENTS.md, "Een nieuwe app toevoegen".
const registry = JSON.parse(fs.readFileSync(path.join(APPS_DIR, 'apps.json'), 'utf8'));
const apps = new Map();
for (const a of registry) {
  if (!ID_RE.test(a.id || '') || a.aan === false) continue;
  const dir = path.join(APPS_DIR, a.id);
  const entry = { info: a, pub: path.join(dir, 'public'), server: null };
  const apiFile = path.join(dir, 'api.js');
  if (fs.existsSync(apiFile)) {
    entry.server = require(apiFile).create({
      dataDir: path.join(DATA, a.id),
      rootDataDir: a.id === 'strip' ? DATA : null, // alleen de Stripmaker had oude data in data/
      log: m => console.log(`[${a.id}] ${m}`),
    });
  }
  apps.set(a.id, entry);
}
const publicList = [...apps.values()].map(({ info }) => ({
  id: info.id, naam: info.naam, icoon: info.icoon, kleur: info.kleur, uitleg: info.uitleg, url: info.id + '/',
}));

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);
    if (p === '/health') {
      for (const a of apps.values()) if (a.server && a.server.healthy) a.server.healthy();
      return send(res, 200, { ok: true, apps: [...apps.keys()] });
    }
    if (p === '/apps.json') return send(res, 200, publicList);
    if (p === '/site.json') return send(res, 200, { titel: CONFIG.titel, kindNaam: CONFIG.kindNaam });
    const seg = p.split('/')[1] || '';
    const app = apps.get(seg);
    if (app) {
      const rel = p.slice(seg.length + 1);
      if (rel === '') return redirect(res, '/' + seg + '/' + url.search);
      if (app.server && await app.server.handle(req, res, rel)) return;
      return serveStatic(res, app.pub, rel);
    }
    return serveStatic(res, START, p);
  } catch (e) {
    console.error(e);
    send(res, 500, { error: String(e.message || e) });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`${CONFIG.titel} draait! Open in de browser:`);
  console.log(`  op deze laptop:  http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(`  in het netwerk:  http://${a.address}:${PORT}`);
  }
  console.log(`  apps: ${[...apps.keys()].join(', ')}   data: ${DATA}`);
});
