// Stripmaker – server-kant. Wordt door server.js onder /strip/ gehangen.
//   /strip/api/...        JSON-API
//   /strip/plaatjes/<n>   geüploade plaatjes
// Data per gebruiker in data/strip/<gebruiker>/ (strips, plaatjes, prullenbak, versies);
// mail.json en mail.log zijn gedeeld in data/strip/.
'use strict';
const fs = require('fs');
const path = require('path');
const { send, readBody, writeAtomic, serveFile } = require('../../lib/http');
const web = require('./webimages');
const mailer = require('./mailer');
const { Fout } = require('../../lib/i18n');

const ID_RE = /^[a-z0-9]{6,40}$/;
const IMG_RE = /^[a-z0-9]{6,40}\.(png|jpg|jpeg|gif|webp)$/;

// Mappen per gebruiker, en gedeelde bestanden. Vroeger stond alles direct in data/ (vóór de
// app-suite) en daarna in data/strip/ (vóór de gebruikers); de migratie hieronder ruimt dat op.
const PER_GEBRUIKER = ['strips', 'plaatjes', 'prullenbak'];
const GEDEELD = ['mail.json', 'mail.log', 'mail.voorbeeld.json'];
const USER_RE = /^[a-z][a-z0-9-]{1,30}$/;

// Oudere versies van een strip (versies/<id>/<tijd>.json): hoogstens één per 10 minuten werk. De laatste 3 blijven
// staan, en van 3 eerdere dagen de laatste van die dag.
const VERSIE_NA_MS = 10 * 60 * 1000, VERSIES_LAATST = 3, VERSIES_DAGEN = 3;

function create({ dataDir, rootDataDir, legacyEigenaar, log = console.log }) {
  fs.mkdirSync(dataDir, { recursive: true });
  if (rootDataDir) migrate(rootDataDir, dataDir, GEDEELD, log, 'data/');
  if (legacyEigenaar && USER_RE.test(legacyEigenaar)) {
    const eigen = path.join(dataDir, legacyEigenaar);
    if (rootDataDir) migrate(rootDataDir, eigen, PER_GEBRUIKER, log, 'data/');
    migrate(dataDir, eigen, PER_GEBRUIKER, log, path.basename(dataDir) + '/');
  }
  mailer.setDataDir(dataDir);

  function mappen(id) {
    if (!USER_RE.test(id || '')) throw Fout(400, 'server.fout.ongeldig');
    const base = path.join(dataDir, id);
    const m = { STRIPS: path.join(base, 'strips'), TRASH: path.join(base, 'prullenbak'), IMGS: path.join(base, 'plaatjes') };
    for (const d of Object.values(m)) fs.mkdirSync(d, { recursive: true });
    return { ...m, VERSIES: path.join(base, 'versies') }; // die map komt er pas bij de eerste oudere versie
  }

  async function api(req, res, parts, ctx) {
    const { STRIPS, TRASH, IMGS, VERSIES } = mappen(ctx.gebruiker.id);
    if (parts[0] === 'ik' && req.method === 'GET') {
      return send(res, 200, { id: ctx.gebruiker.id, naam: ctx.gebruiker.naam, avatar: ctx.gebruiker.avatar, rol: ctx.gebruiker.rol,
        meekijken: ctx.meekijken, ingelogd: ctx.ingelogd.naam });
    }
    // Favorieten en laatst gebruikt in de spullen-kiezer: { favorieten: [sleutel], recent: [sleutel] },
    // sleutel = 'o:<spul>', 'a:<dier>', 'p:<persoon>' of 's:<achtergrond>'.
    if (parts[0] === 'bibliotheek' && parts.length === 1) {
      const file = path.join(dataDir, ctx.gebruiker.id, 'bibliotheek.json');
      const SLEUTEL = /^[oaps]:[a-z0-9_-]{1,40}$/;
      const schoon = (l, max) => [...new Set((Array.isArray(l) ? l : []).map(String).filter(k => SLEUTEL.test(k)))].slice(0, max);
      if (req.method === 'GET') { let j = {}; try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { } return send(res, 200, { favorieten: schoon(j.favorieten, 200), recent: schoon(j.recent, 24) }); }
      if (req.method === 'PUT') {
        let j; try { j = JSON.parse((await readBody(req, 64 * 1024)).toString('utf8')); } catch { throw Fout(400, 'server.fout.ongeldig'); }
        const uit = { favorieten: schoon(j.favorieten, 200), recent: schoon(j.recent, 24) };
        writeAtomic(file, JSON.stringify(uit)); return send(res, 200, uit);
      }
    }
    if ((parts[0] === 'strips' || parts[0] === 'laatste-strip') && parts.length === 1 && req.method === 'GET') {
      const list = [];
      for (const f of fs.readdirSync(STRIPS)) {
        if (!f.endsWith('.meta.json')) continue;
        try { list.push(JSON.parse(fs.readFileSync(path.join(STRIPS, f), 'utf8'))); } catch { /* overslaan */ }
      }
      list.sort((a, b) => (b.updated || 0) - (a.updated || 0));
      // Op het startscherm is één miniatuur genoeg. Geef ook het profiel mee,
      // zodat een antwoord na een profielwissel niet bij het verkeerde kind verschijnt.
      if (parts[0] === 'laatste-strip') {
        const laatste = list[0];
        return send(res, 200, {
          gebruiker: ctx.gebruiker.id,
          strip: laatste ? { id: laatste.id, title: laatste.title, thumb: laatste.thumb } : null,
        });
      }
      return send(res, 200, list);
    }
    // Van wanneer is de strip op de server? Zo merkt een open strip dat hij op een ander apparaat veranderd is.
    if (parts[0] === 'strips' && parts.length === 3 && parts[2] === 'versie' && req.method === 'GET') {
      if (!ID_RE.test(parts[1])) throw Fout(400, 'server.fout.ongeldig');
      const updated = vanWanneer(path.join(STRIPS, parts[1] + '.meta.json'));
      if (!updated) throw Fout(404, 'server.fout.nietGevonden');
      return send(res, 200, { updated });
    }
    if (parts[0] === 'strips' && parts.length === 2) {
      const id = parts[1];
      if (!ID_RE.test(id)) throw Fout(400, 'server.fout.ongeldig');
      const file = path.join(STRIPS, id + '.json');
      const meta = path.join(STRIPS, id + '.meta.json');
      const versies = path.join(VERSIES, id);
      if (req.method === 'GET') {
        if (!fs.existsSync(file)) throw Fout(404, 'server.fout.nietGevonden');
        return send(res, 200, fs.readFileSync(file, 'utf8'));
      }
      if (req.method === 'PUT') {
        const body = await readBody(req);
        let strip;
        try { strip = JSON.parse(body); } catch { throw Fout(400, 'server.fout.ongeldig'); }
        if (!strip || !Array.isArray(strip.pages)) throw Fout(400, 'server.fout.ongeldig');
        if (fs.existsSync(file)) {
          // ?basis= is de `updated` van de versie waar de browser op verder werkt. Staat er intussen iets anders (van
          // een ander apparaat), dan overschrijven we dat niet: de browser bewaart zijn werk dan als kopie.
          const basis = Number(new URL(req.url, 'http://x').searchParams.get('basis')) || 0;
          if (basis && vanWanneer(meta) !== basis) {
            const updated = vanWanneer(file); // de strip zelf beslist, mocht de meta achterlopen
            if (updated && updated !== basis) throw Fout(409, 'strip.fout.anderApparaat', undefined, { updated });
          }
          try { bewaarVersie(file, versies); } catch (e) { log('oudere versie niet bewaard: ' + e.message); } // i18n-ok: logboek
        }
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
        if (fs.existsSync(versies)) fs.renameSync(versies, path.join(TRASH, `${id}-${stamp}.versies`));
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
        let j; try { j = JSON.parse(body); } catch { throw Fout(400, 'server.fout.ongeldig'); }
        const m = /^data:image\/(png|jpeg|gif|webp);base64,(.+)$/.exec(j.dataUrl || '');
        if (!m) throw Fout(400, 'strip.fout.geenPlaatje');
        const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
        const name = Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.' + ext;
        fs.writeFileSync(path.join(IMGS, name), Buffer.from(m[2], 'base64'));
        return send(res, 200, { url: 'plaatjes/' + name });
      }
    }
    if (parts[0] === 'websearch' && req.method === 'GET') {
      const q = new URL(req.url, 'http://x').searchParams;
      try { return send(res, 200, await web.search(q.get('q') || '', q.get('soort') || 'tekening', Number(q.get('page')) || 1, ctx.taal)); }
      catch (e) { throw Object.assign(e, { status: e.status || 502 }); }
    }
    if (parts[0] === 'webimage' && req.method === 'POST') {
      // Haalt een plaatje van internet op en geeft het terug als data-URL (de browser verkleint en bewaart het).
      let j; try { j = JSON.parse(await readBody(req, 64 * 1024)); } catch { throw Fout(400, 'server.fout.ongeldig'); }
      try {
        const { type, buf } = await web.fetchImage(j.url);
        return send(res, 200, { dataUrl: `data:${type};base64,${buf.toString('base64')}` });
      } catch (e) { throw Object.assign(e, { status: e.status || 400 }); }
    }
    if (parts[0] === 'mail' && req.method === 'GET') return send(res, 200, mailer.publicInfo());
    if (parts[0] === 'mail' && req.method === 'POST') {
      let j; try { j = JSON.parse(await readBody(req, 45 * 1024 * 1024)); } catch { throw Fout(400, 'server.fout.ongeldig'); }
      try { await mailer.sendStrip({ ...j, kind: ctx.gebruiker.naam }, ctx.tr); return send(res, 200, { ok: true }); }
      catch (e) { console.error('mail:', e.message); throw Object.assign(e, { status: e.status || 400 }); }
    }
    if (parts[0] === 'images' && parts.length === 2 && req.method === 'DELETE') {
      const name = parts[1];
      if (!IMG_RE.test(name)) throw Fout(400, 'server.fout.ongeldig');
      const f = path.join(IMGS, name);
      if (fs.existsSync(f)) fs.renameSync(f, path.join(TRASH, name));
      return send(res, 200, { ok: true });
    }
    throw Fout(404, 'server.fout.onbekend');
  }

  // rel = het pad na /strip, bijvoorbeeld "/api/strips"; ctx.gebruiker = voor wie (kind of ouder).
  // Geeft true als deze app het afhandelt.
  async function handle(req, res, rel, ctx) {
    if (rel.startsWith('/api/')) { await api(req, res, rel.slice(5).split('/').filter(Boolean), ctx); return true; }
    if (rel.startsWith('/plaatjes/')) {
      const name = rel.slice('/plaatjes/'.length);
      if (!IMG_RE.test(name)) send(res, 404, 'Niet gevonden', 'text/plain; charset=utf-8'); // i18n-ok: kaal HTTP-antwoord
      else serveFile(res, path.join(mappen(ctx.gebruiker.id).IMGS, name));
      return true;
    }
    return false;
  }

  // Voor de gezondheidscheck: kan de app zijn datamap lezen?
  function healthy() { fs.readdirSync(dataDir); return true; }

  return { handle, healthy };
}

// Het tijdstip (`updated`) in een strip of in zijn meta-bestand; 0 als het er niet is.
function vanWanneer(bestand) { try { return Number(JSON.parse(fs.readFileSync(bestand, 'utf8')).updated) || 0; } catch { return 0; } }

// Zet de strip zoals hij nu op de server staat apart, vlak voor hij overschreven wordt. Dat gebeurt als het kind
// na een pauze verder gaat, of als de vorige oudere versie van meer dan 10 minuten eerder is.
function bewaarVersie(file, map, nu = Date.now()) {
  const tijd = Math.floor(fs.statSync(file).mtimeMs); // van toen dit bewaard werd
  const er = fs.existsSync(map) ? fs.readdirSync(map).filter(f => /^\d+\.json$/.test(f)).map(f => Number(f.slice(0, -5))).sort((a, b) => b - a) : [];
  if (er.includes(tijd) || (er.length && nu - tijd < VERSIE_NA_MS && tijd - er[0] < VERSIE_NA_MS)) return;
  fs.mkdirSync(map, { recursive: true });
  const doel = path.join(map, tijd + '.json');
  fs.copyFileSync(file, doel + '.tmp'); fs.renameSync(doel + '.tmp', doel);
  const dag = t => new Date(t).toDateString(), alle = [tijd, ...er].sort((a, b) => b - a), gehad = new Set(alle.slice(0, VERSIES_LAATST).map(dag));
  let dagen = 0;
  for (const t of alle.slice(VERSIES_LAATST)) {
    if (!gehad.has(dag(t)) && dagen < VERSIES_DAGEN) { gehad.add(dag(t)); dagen++; } else fs.unlinkSync(path.join(map, t + '.json'));
  }
}

// Eenmalige verhuizing van namen uit `van` naar `naar`. Overschrijft nooit iets; een tweede
// start doet niets meer. Wat niet kan (doel bestaat al) blijft staan en wordt gemeld.
function migrate(van, naar, namen, log, label) {
  for (const name of namen) {
    const from = path.join(van, name);
    if (!fs.existsSync(from)) continue;
    fs.mkdirSync(naar, { recursive: true });
    const to = path.join(naar, name);
    const doel = path.relative(path.dirname(van), to).split(path.sep).join('/');
    if (!fs.existsSync(to)) {
      fs.renameSync(from, to);
      log(`migratie: ${label}${name} -> ${doel}`); // i18n-ok: logboek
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
      log(`migratie: ${label}${name}: ${moved} bestand(en) verplaatst naar ${doel}` + (kept ? `, ${kept} bleven staan (bestond al)` : '')); // i18n-ok: logboek
    } else {
      log(`migratie: ${label}${name} blijft staan, want ${doel} bestaat al`); // i18n-ok: logboek
    }
  }
}

module.exports = { create, migrate, bewaarVersie };
