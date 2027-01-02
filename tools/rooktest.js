// Rooktest: start de server met de voorbeeldconfiguratie en een lege, tijdelijke datamap, en kijkt of
// de belangrijkste adressen antwoorden. Geen npm-pakketten nodig. Draait ook in GitHub Actions.
//   node tools/rooktest.js
'use strict';
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REPO = path.join(__dirname, '..');
const PORT = 18800 + Math.floor(Math.random() * 1000);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'schooltas-rooktest-'));
const BASIS = `http://127.0.0.1:${PORT}`;

// 1. Alle JavaScript moet te parsen zijn (server- en browserkant).
const jsBestanden = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.js'], { cwd: REPO, encoding: 'utf8' })
  .split(/\r?\n/).filter(Boolean).filter(f => fs.existsSync(path.join(REPO, f)));
for (const f of jsBestanden) execFileSync(process.execPath, ['--check', path.join(REPO, f)], { stdio: 'inherit' });
console.log(`Syntax: in orde (${jsBestanden.length} JS-bestanden).`);

// 2. Alle JSON in de repo moet geldig zijn.
const jsonBestanden = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.json'], { cwd: REPO, encoding: 'utf8' })
  .split(/\r?\n/).filter(Boolean).filter(f => fs.existsSync(path.join(REPO, f)));
for (const f of jsonBestanden) JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'));
console.log(`JSON: in orde (${jsonBestanden.length} bestanden).`);

// 2b. De puzzels van Raadsels: oplosbaar, en het antwoord gaat niet naar de browser.
execFileSync(process.execPath, [path.join(REPO, 'tools', 'test-raadsels.js')], { stdio: 'inherit' });

// 2b2. Tafel×Turbo: de tekeningen, de verhaaltjes en de regels voor sterren en stappen.
execFileSync(process.execPath, [path.join(REPO, 'tools', 'test-tafels.js')], { stdio: 'inherit' });

// 2b3. Knikkerbaan: de natuurkunde, elke opdracht nagespeeld, de tekeningen en de regels van de server.
execFileSync(process.execPath, [path.join(REPO, 'tools', 'test-knikker-eiland.js')], { stdio: 'inherit' });
execFileSync(process.execPath, [path.join(REPO, 'tools', 'test-knikker.js')], { stdio: 'inherit' });

// 2b4. Strips bewaren: server weg, trage wifi, twee apparaten en oudere versies.
execFileSync(process.execPath, [path.join(REPO, 'tools', 'test-strip.js')], { stdio: 'inherit' });

// 2c. Beweging en afspelen in de Stripmaker: leesvolgorde, wie er praat, en of elke tekening een regel heeft.
execFileSync(process.execPath, [path.join(REPO, 'tools', 'test-anim.js')], { stdio: 'inherit' });

// 2c2. School als app (PWA): de iconen, het manifest op elke pagina en de service worker.
execFileSync(process.execPath, [path.join(REPO, 'tools', 'test-pwa.js')], { stdio: 'inherit' });

// 2d. Twee afspraken uit AGENTS.md: de app gebruikt geen npm-pakketten, en voorlezen gaat via start/spraak.js.
const { isBuiltin } = require('module');
const overtredingen = jsonBestanden.filter(f => /(^|\/)package(-lock)?\.json$/.test(f)).map(f => `${f}: de app heeft geen npm-pakketten`);
for (const f of jsBestanden.filter(b => /^(server\.js$|lib\/|start\/|apps\/)/.test(b))) {
  const tekst = fs.readFileSync(path.join(REPO, f), 'utf8');
  for (const [, naam] of tekst.matchAll(/\brequire\(\s*['"]([^'"]+)['"]\s*\)/g)) if (!naam.startsWith('.') && !isBuiltin(naam)) overtredingen.push(`${f}: npm-pakket "${naam}"`);
  if (f !== 'start/spraak.js' && /speechSynthesis/i.test(tekst)) overtredingen.push(`${f}: gebruik Spraak (start/spraak.js) in plaats van speechSynthesis`);
}
if (overtredingen.length) { console.log('Afspraken:\n  ' + overtredingen.join('\n  ')); process.exit(1); }
console.log('Afspraken: in orde (geen npm-pakketten, voorlezen via start/spraak.js).');

// 3. Server starten en een paar adressen opvragen.
const CONTROLES = [
  { pad: '/health', status: [200] },
  { pad: '/', status: [200], bevat: '<html' },
  { pad: '/schooltas.js', status: [200], bevat: 'window.Schooltas' },
  { pad: '/schooltas.css', status: [200], bevat: 'SchooltasKop' },
  ...['dino', 'auto', 'nacht', 'uil', 'papier', 'bever'].map(naam => ({ pad: '/schooltas/' + naam + '.svg', status: [200], bevat: '<svg' })),
  { pad: '/manifest.webmanifest', status: [200], bevat: '"display":"standalone"' },
  { pad: '/sw.js', status: [200], bevat: "const OFFLINE = '/offline.html'" },
  { pad: '/offline.html', status: [200], bevat: 'Even geen verbinding' },
  { pad: '/icoon/tas-192.png', status: [200] },
  { pad: '/strip/', status: [200, 302, 401] }, // zonder inloggen: doorsturen of weigeren, nooit een fout
  { pad: '/strip/api/laatste-strip', status: [401] },
  { pad: '/raadsels/', status: [200, 302, 401] },
  { pad: '/raadsels/api/overzicht', status: [401] }, // de API alleen na inloggen
  { pad: '/tafels/', status: [200, 302, 401] },
  { pad: '/tafels/api/overzicht', status: [401] },
  { pad: '/knikker/', status: [200, 302, 401] },
  { pad: '/knikker/api/overzicht', status: [401] },
  { pad: '/bestaat-niet-' + Date.now(), status: [302, 404] },
];

const server = spawn(process.execPath, ['server.js'], {
  cwd: REPO,
  env: { ...process.env, PORT: String(PORT), DATA_DIR: DATA,
         SCHOOL_CONFIG: path.join(REPO, 'config', 'school.config.example.json') },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let uitvoer = '';
server.stdout.on('data', d => { uitvoer += d; });
server.stderr.on('data', d => { uitvoer += d; });

const wacht = ms => new Promise(r => setTimeout(r, ms));
async function vraag(pad) {
  const r = await fetch(BASIS + pad, { redirect: 'manual' });
  return { status: r.status, tekst: await r.text() };
}

(async () => {
  let fouten = 0;
  try {
    for (let i = 0; ; i++) {
      try { if ((await vraag('/health')).status === 200) break; } catch { /* nog niet klaar */ }
      if (i > 50 || server.exitCode !== null) throw new Error('server start niet');
      await wacht(200);
    }
    for (const c of CONTROLES) {
      const r = await vraag(c.pad);
      const goed = c.status.includes(r.status) && (!c.bevat || r.tekst.includes(c.bevat));
      console.log(`  ${goed ? 'ok  ' : 'FOUT'} ${c.pad} -> ${r.status}`);
      if (!goed) fouten++;
    }
  } catch (e) {
    console.log('FOUT: ' + e.message);
    fouten++;
  } finally {
    server.kill();
    fs.rmSync(DATA, { recursive: true, force: true });
  }
  if (fouten) {
    console.log('Serveruitvoer:\n' + uitvoer);
    console.log(`Rooktest: ${fouten} fout(en).`);
    process.exit(1);
  }
  console.log('Rooktest: in orde.');
})();
