// Stripmaker – server-kant. Wordt door server.js onder /strip/ gehangen.
//   /strip/api/...        JSON-API
//   /strip/plaatjes/<n>   geüploade plaatjes
// Alle data staat in de datamap van deze app (data/strip/).
'use strict';
const fs = require('fs');
const path = require('path');
const { send, readBody, writeAtomic, serveFile } = require('../../lib/http');
const web = require('./webimages');
const mailer = require('./mailer');

const ID_RE = /^[a-z0-9]{6,40}$/;
const IMG_RE = /^[a-z0-9]{6,40}\.(png|jpg|jpeg|gif|webp)$/;

// Bestanden die vroeger direct in data/ stonden (vóór de app-suite).
const LEGACY = ['strips', 'plaatjes', 'prullenbak', 'mail.json', 'mail.log', 'mail.voorbeeld.json'];

function create({ dataDir, rootDataDir, log = console.log }) {
  const STRIPS = path.join(dataDir, 'strips');
  const TRASH = path.join(dataDir, 'prullenbak');
  const IMGS = path.join(dataDir, 'plaatjes');
  if (rootDataDir) migrate(rootDataDir, dataDir, log);
  for (const d of [dataDir, STRIPS, TRASH, IMGS]) fs.mkdirSync(d, { recursive: true });
  mailer.setDataDir(dataDir);

  async function api(req, res, parts) {
    if (parts[0] === 'strips' && parts.length === 1 && req.method === 'GET') {
      const list = [];
      for (const f of fs.readdirSync(STRIPS)) {
        if (!f.endsWith('.meta.json')) continue;
        try { list.push(JSON.parse(fs.readFileSync(path.join(STRIPS, f), 'utf8'))); } catch { /* overslaan */ }
      }
      list.sort((a, b) => (b.updated || 0) - (a.updated || 0));
      return send(res, 200, list);
    }
    if (parts[0] === 'strips' && parts.length === 2) {
      const id = parts[1];
      if (!ID_RE.test(id)) return send(res, 400, { error: 'ongeldige id' });
      const file = path.join(STRIPS, id + '.json');
      const meta = path.join(STRIPS, id + '.meta.json');
      if (req.method === 'GET') {
        if (!fs.existsSync(file)) return send(res, 404, { error: 'niet gevonden' });
        return send(res, 200, fs.readFileSync(file, 'utf8'));
      }
      if (req.method === 'PUT') {
        const body = await readBody(req);
        let strip;
        try { strip = JSON.parse(body); } catch { return send(res, 400, { error: 'geen geldige JSON' }); }
        strip.id = id;
        writeAtomic(file, JSON.stringify(strip));
        writeAtomic(meta, JSON.stringify({
          id, title: strip.title || '', author: strip.author || '', updated: strip.updated || Date.now(),
          created: strip.created || Date.now(), pages: (strip.pages || []).length, thumb: strip.thumb || '',
        }));
        return send(res, 200, { ok: true });
      }
      if (req.method === 'DELETE') {
        // Niet echt weggooien: naar de prullenbak-map, zodat het altijd terug te halen is.
        const stamp = Date.now();
        if (fs.existsSync(file)) fs.renameSync(file, path.join(TRASH, `${id}-${stamp}.json`));
        if (fs.existsSync(meta)) fs.renameSync(meta, path.join(TRASH, `${id}-${stamp}.meta.json`));
        return send(res, 200, { ok: true });
      }
    }
    if (parts[0] === 'images' && parts.length === 1) {
      if (req.method === 'GET') {
        const files = fs.readdirSync(IMGS).filter(f => IMG_RE.test(f))
          .map(f => ({ name: f, t: fs.statSync(path.join(IMGS, f)).mtimeMs }))
          .sort((a, b) => b.t - a.t).map(f => 'plaatjes/' + f.name);
        return send(res, 200, files);
      }
      if (req.method === 'POST') {
        const body = await readBody(req, 30 * 1024 * 1024);
        let j; try { j = JSON.parse(body); } catch { return send(res, 400, { error: 'geen JSON' }); }
        const m = /^data:image\/(png|jpeg|gif|webp);base64,(.+)$/.exec(j.dataUrl || '');
        if (!m) return send(res, 400, { error: 'geen plaatje' });
        const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
        const name = Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.' + ext;
        fs.writeFileSync(path.join(IMGS, name), Buffer.from(m[2], 'base64'));
        return send(res, 200, { url: 'plaatjes/' + name });
      }
    }
    if (parts[0] === 'websearch' && req.method === 'GET') {
      const q = new URL(req.url, 'http://x').searchParams;
      try { return send(res, 200, await web.search(q.get('q') || '', q.get('soort') || 'tekening', Number(q.get('page')) || 1)); }
      catch (e) { return send(res, 502, { error: e.message }); }
    }
    if (parts[0] === 'webimage' && req.method === 'POST') {
      // Haalt een plaatje van internet op en geeft het terug als data-URL (de browser verkleint en bewaart het).
      let j; try { j = JSON.parse(await readBody(req, 64 * 1024)); } catch { return send(res, 400, { error: 'geen JSON' }); }
      try {
        const { type, buf } = await web.fetchImage(j.url);
        return send(res, 200, { dataUrl: `data:${type};base64,${buf.toString('base64')}` });
      } catch (e) { return send(res, 400, { error: e.message }); }
    }
    if (parts[0] === 'mail' && req.method === 'GET') return send(res, 200, mailer.publicInfo());
    if (parts[0] === 'mail' && req.method === 'POST') {
      let j; try { j = JSON.parse(await readBody(req, 25 * 1024 * 1024)); } catch { return send(res, 400, { error: 'geen JSON' }); }
      try { await mailer.sendStrip(j); return send(res, 200, { ok: true }); }
      catch (e) { console.error('mail:', e.message); return send(res, 400, { error: e.message }); }
    }
    if (parts[0] === 'images' && parts.length === 2 && req.method === 'DELETE') {
      const name = parts[1];
      if (!IMG_RE.test(name)) return send(res, 400, { error: 'ongeldig' });
      const f = path.join(IMGS, name);
      if (fs.existsSync(f)) fs.renameSync(f, path.join(TRASH, name));
      return send(res, 200, { ok: true });
    }
    send(res, 404, { error: 'onbekend' });
  }

  // rel = het pad na /strip, bijvoorbeeld "/api/strips". Geeft true als deze app het afhandelt.
  async function handle(req, res, rel) {
    if (rel.startsWith('/api/')) { await api(req, res, rel.slice(5).split('/').filter(Boolean)); return true; }
    if (rel.startsWith('/plaatjes/')) {
      const name = rel.slice('/plaatjes/'.length);
      if (!IMG_RE.test(name)) send(res, 404, 'Niet gevonden', 'text/plain; charset=utf-8');
      else serveFile(res, path.join(IMGS, name));
      return true;
    }
    return false;
  }

  // Voor de gezondheidscheck: kan de app zijn datamap lezen?
  function healthy() { fs.readdirSync(STRIPS); return true; }

  return { handle, healthy };
}

// Eenmalige verhuizing: oude data/strips enz. naar data/strip/. Overschrijft nooit iets;
// een tweede start doet niets meer. Wat niet kan (doel bestaat al) blijft staan en wordt gemeld.
function migrate(rootDataDir, dataDir, log) {
  for (const name of LEGACY) {
    const from = path.join(rootDataDir, name);
    if (!fs.existsSync(from)) continue;
    fs.mkdirSync(dataDir, { recursive: true });
    const to = path.join(dataDir, name);
    if (!fs.existsSync(to)) {
      fs.renameSync(from, to);
      log(`migratie: ${name} -> ${path.basename(dataDir)}/${name}`);
      continue;
    }
    if (fs.statSync(from).isDirectory() && fs.statSync(to).isDirectory()) {
      // Bestand voor bestand samenvoegen, zonder te overschrijven.
      let moved = 0, kept = 0;
      for (const f of fs.readdirSync(from)) {
        const t = path.join(to, f);
        if (fs.existsSync(t)) { kept++; continue; }
        fs.renameSync(path.join(from, f), t); moved++;
      }
      if (!fs.readdirSync(from).length) fs.rmdirSync(from);
      log(`migratie: ${name}: ${moved} bestand(en) verplaatst` + (kept ? `, ${kept} bleven staan in data/${name} (bestond al)` : ''));
    } else {
      log(`migratie: ${name} blijft staan in data/, want ${path.basename(dataDir)}/${name} bestaat al`);
    }
  }
}

module.exports = { create, migrate };
