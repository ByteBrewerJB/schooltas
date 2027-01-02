// Maakt de screenshots voor de documentatie (docs/img/*.png), altijd met DEMO-gegevens:
// een losse server op deze computer met een tijdelijke datamap en verzonnen namen (Sam, Noor, Papa, Mama),
// en een demo-strip van de ingebouwde tekeningen. Jouw echte configuratie en data worden niet gebruikt.
//
//   node tools/screenshots.js            (Chrome of Edge nodig; geen npm-pakketten)
//   node tools/screenshots.js --demo     alleen de demo-server, om zelf rond te kijken (stop met Ctrl+C)
//
// Werkt via het Chrome DevTools-protocol met de WebSocket die in Node 22+ zit.
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const UIT = path.join(ROOT, 'docs', 'img');
const POORT = Number(process.env.DEMO_POORT) || 8899, DEBUG = POORT + 440; // DEMO_POORT: een andere poort als 8899 al bezet is
const BASIS = `http://127.0.0.1:${POORT}`;
const W = 1280, H = 800;

const DEMO = {
  titel: 'School',
  gebruikers: [
    { id: 'sam', naam: 'Sam', rol: 'kind', avatar: '🦖', kleur: '#ff8c42' },
    { id: 'noor', naam: 'Noor', rol: 'kind', avatar: '🦄', kleur: '#ff7eb6' },
    { id: 'papa', naam: 'Papa', rol: 'ouder', avatar: '🧔', kleur: '#3498db' },
    { id: 'mama', naam: 'Mama', rol: 'ouder', avatar: '👩', kleur: '#9b59b6' },
  ],
};
const OUDERCODE = [0, 1, 2, 3], KINDCODE = [1, 2, 3];

function zoekBrowser() {
  const kandidaten = [
    process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  const b = kandidaten.find(p => fs.existsSync(p));
  if (!b) throw new Error('Geen Chrome of Edge gevonden (zet het pad in de omgevingsvariabele CHROME)');
  return b;
}
const wacht = ms => new Promise(r => setTimeout(r, ms));
async function wachtOp(url, pogingen = 50) {
  for (let i = 0; i < pogingen; i++) { try { const r = await fetch(url); if (r.ok) return r; } catch { } await wacht(200); }
  throw new Error('Geen antwoord van ' + url);
}

// Heel klein CDP-clientje
async function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((ok, fout) => { ws.onopen = ok; ws.onerror = fout; });
  let id = 0; const wachtend = new Map(), luisteraars = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && wachtend.has(m.id)) { const { ok, fout } = wachtend.get(m.id); wachtend.delete(m.id); m.error ? fout(new Error(m.error.message)) : ok(m.result); }
    else if (m.method) luisteraars.forEach(l => l(m));
  };
  const stuur = (method, params = {}) => new Promise((ok, fout) => { const i = ++id; wachtend.set(i, { ok, fout }); ws.send(JSON.stringify({ id: i, method, params })); });
  const eenmaal = naam => new Promise(ok => { const l = m => { if (m.method === naam) { luisteraars.splice(luisteraars.indexOf(l), 1); ok(m.params); } }; luisteraars.push(l); });
  return {
    stuur, sluit: () => ws.close(),
    async ga(url) { const klaar = eenmaal('Page.loadEventFired'); await stuur('Page.navigate', { url }); await klaar; await wacht(900); },
    async js(code) {
      const r = await stuur('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('JS-fout: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async foto(naam) {
      await wacht(500);
      const { data } = await stuur('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(UIT, naam + '.png'), Buffer.from(data, 'base64'));
      console.log('  docs/img/' + naam + '.png');
    },
  };
}

// In de Stripmaker: een demo-strip bouwen met de ingebouwde tekeningen (draait in de pagina).
const DEMO_STRIP = `
  openStrip(newStrip(), true); document.activeElement.blur();
  strip.title = 'De ufo in het park'; strip.author = 'Sam'; syncInputs();
  curPage().layout = '4'; render();
  const zet = (pi, data, fx, fy, extra) => { const r = layoutRects(curPage())[pi]; const it = addFromPalette(data, pi, { x: r.w * fx, y: r.h * fy }); Object.assign(it, extra || {}); return it; };
  const bg = (pi, id) => { curPage().panels[pi].bg = { type: 'scene', id }; };
  const praat = (pi, kind, tekst, fx, fy) => { const it = zet(pi, { type: 'bubble', kind }, fx, fy); it.text = tekst; return it; };
  bg(0, 'park'); bg(1, 'nacht'); bg(2, 'ruimte'); bg(3, 'kamer');
  const p1 = zet(0, { type: 'person', preset: 'sam' }, 0.3, 0.62); p1.p.pose = 'zwaaien';
  zet(0, { type: 'animal', kind: 'hond' }, 0.72, 0.74, { pose: 'rennen' });
  praat(0, 'spraak', 'Kom mee, hond!', 0.5, 0.18);
  zet(1, { type: 'object', kind: 'ufo' }, 0.55, 0.3, { opt: { straal: 'aan', alien: 'ja' } });
  const p2 = zet(1, { type: 'person', preset: 'noor' }, 0.22, 0.68); p2.p.expr = 'verbaasd';
  praat(1, 'roep', 'Een ufo!', 0.28, 0.14);
  zet(2, { type: 'object', kind: 'raket' }, 0.32, 0.5, { opt: { plek: 'vliegen' } });
  zet(2, { type: 'animal', kind: 'alien' }, 0.72, 0.62, { pose: 'zwaaien' });
  zet(2, { type: 'pow', text: 'ZOEF!', color: '#5ec4e8' }, 0.66, 0.16);
  zet(3, { type: 'animal', kind: 'kat' }, 0.62, 0.7, { pose: 'slapen' });
  zet(3, { type: 'object', kind: 'maan' }, 0.2, 0.25, { opt: { gezicht: 'slapen', sterren: 'ja' } });
  praat(3, 'verteller', 'En toen werd ik wakker…', 0.5, 0.12);
  sel = null; activePanel = 0; render(); showTab('dieren');
  await save(true);
  return strip.id;
`;

async function main() {
  fs.mkdirSync(UIT, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'school-demo-'));
  const env = {
    ...process.env, PORT: String(POORT), DATA_DIR: path.join(tmp, 'data'),
    SCHOOL_CONFIG: path.join(tmp, 'geen-config.json'), // nooit de echte configuratie
    SCHOOL_SITE_B64: Buffer.from(JSON.stringify(DEMO)).toString('base64'), SCHOOL_TITEL: 'School',
  };
  // --demo draait de server in dit proces: stopt dit script, dan stopt de server ook.
  const demo = process.argv.includes('--demo');
  let server = null, browser = null;
  if (demo) { Object.assign(process.env, env); require(path.join(ROOT, 'server.js')); }
  else server = spawn(process.execPath, [path.join(ROOT, 'server.js')], { env, stdio: 'ignore' });
  try {
    await wachtOp(BASIS + '/health');
    // codes instellen via de API (als Papa)
    let cookie = '';
    const api = async (method, url, body) => {
      const r = await fetch(BASIS + url, { method, headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) });
      const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
      if (!r.ok) throw new Error(url + ': ' + r.status + ' ' + await r.text());
    };
    await api('POST', '/api/setup', { id: 'papa', code: OUDERCODE });
    await api('POST', '/api/login', { id: 'papa', code: OUDERCODE });
    for (const [id, code] of [['sam', KINDCODE], ['noor', KINDCODE], ['mama', OUDERCODE]]) await api('POST', '/api/ouders/code', { id, code });
    if (demo) {
      const nrs = c => c.map(i => i + 1).join(', ');
      console.log(`\nDemo: ${BASIS}/  Sam en Noor: plaatje ${nrs(KINDCODE)}. Papa en Mama: plaatje ${nrs(OUDERCODE)}.`);
      await new Promise(ok => process.once('SIGINT', ok));
      return;
    }

    browser = spawn(zoekBrowser(), [`--remote-debugging-port=${DEBUG}`, `--user-data-dir=${path.join(tmp, 'browser')}`, '--headless=new',
      '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--mute-audio', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
    await wachtOp(`http://127.0.0.1:${DEBUG}/json/version`);
    const doel = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' })).json();
    const b = await cdp(doel.webSocketDebuggerUrl);
    await b.stuur('Page.enable');
    await b.stuur('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await b.stuur('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

    console.log('Screenshots (demo-gegevens):');
    await b.ga(BASIS + '/');
    await b.foto('start-wie-ben-jij');
    // School als app: de browser zonder venster stuurt zelf geen installatievraag, dus die doen we na.
    await b.js(`document.querySelector('#naarOuders').click(); dispatchEvent(new Event('beforeinstallprompt'));`);
    await b.foto('start-als-app');
    await b.ga(BASIS + '/offline.html');
    await b.foto('start-offline');
    await b.ga(BASIS + '/');
    await b.js(`document.querySelector('[data-login="sam"]').click(); await new Promise(r => setTimeout(r, 300));
      for (const i of [1, 2]) document.querySelector('#codeGrid [data-i="' + i + '"]').click();`);
    await b.foto('start-plaatjescode');
    // Test de overgang via de echte codekaart. Het nieuws moet zonder verversen openen.
    await b.js(`document.querySelector('#codeGrid [data-i="${KINDCODE[2]}"]').click();
      for (let i = 0; i < 50 && !document.querySelector('.nws-overlay'); i++) await new Promise(r => setTimeout(r, 100));`);
    await b.foto('wat-is-er-nieuw');
    await b.js(`document.querySelector('.nws-overlay [data-ok]').click();
      const { berichten } = await (await fetch('api/nieuws')).json();
      await fetch('api/nieuws/gezien', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: berichten.map(x => x.id) }) });`);
    await b.ga(BASIS + '/');
    if (await b.js(`return !!document.querySelector('.verder');`)) throw new Error('Onverwachte strip bij een leeg profiel');
    await b.js(`document.querySelector('#letterKnop').click(); await new Promise(r => setTimeout(r, 400));`);
    await b.foto('letters-kiezen');
    await b.js(`document.querySelector('.ltr-overlay [data-ok]').click();`);

    await b.ga(BASIS + '/strip/');
    const stripId = await b.js(DEMO_STRIP);
    await wacht(800);
    await b.foto('stripmaker-editor');
    await b.js(`const it = curPage().panels[1].items.find(i => i.kind === 'ufo'); selectItem(1, it.id);
      await new Promise(r => setTimeout(r, 200)); document.querySelector('[data-groep="o:ufo|straal"]').click(); await new Promise(r => setTimeout(r, 200));`);
    await b.foto('stripmaker-opties');
    await b.js(`const it = curPage().panels[0].items.find(i => i.type === 'person'); selectItem(0, it.id);
      await new Promise(r => setTimeout(r, 200)); document.querySelector('[data-groep="person|kleren"]').click(); await new Promise(r => setTimeout(r, 200));`);
    await b.foto('stripmaker-aanpassen');
    await b.js(`selectItem(0, null); Idee.open(); await new Promise(r => setTimeout(r, 400));`);
    await b.foto('stripmaker-idee');
    await b.js(`Idee.dicht();`);
    await b.js(`sel = null; render(); showTab('spullen'); document.querySelector('[data-thema="muziek"]').click(); await new Promise(r => setTimeout(r, 300));`);
    await b.foto('stripmaker-bibliotheek');
    await b.js(`sel = null; render(); openViewer('blad'); await new Promise(r => setTimeout(r, 400)); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); await new Promise(r => setTimeout(r, 900)); if (window.MUSIC) MUSIC.stop();`);
    await b.foto('stripmaker-bekijken');
    await b.js(`Kijker.close(); openMail(); await new Promise(r => setTimeout(r, 2500)); document.querySelector('[data-msoort="filmpje"]').click(); await new Promise(r => setTimeout(r, 2500));`);
    await b.foto('stripmaker-mailen');
    await b.js(`closeMail(); await showGallery();`);
    await b.foto('stripmaker-mijn-strips');
    await b.ga(BASIS + '/');
    const verder = await b.js(`return document.querySelector('.verder')?.getAttribute('href');`);
    if (verder !== 'strip/#strip=' + stripId) throw new Error('De laatst bewerkte strip ontbreekt op het startscherm');
    await b.foto('start-apps');
    // de editor op een telefoon (rechtop)
    await b.stuur('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 1, mobile: true });
    await b.stuur('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await b.ga(BASIS + '/strip/?telefoon#strip=' + stripId);
    await b.js(`const it = curPage().panels[0].items.find(i => i.type === 'animal'); selectItem(0, it.id); await new Promise(r => setTimeout(r, 300));`);
    await b.foto('stripmaker-telefoon');
    await b.js(`dirty = false;`);
    await b.stuur('Emulation.setTouchEmulationEnabled', { enabled: false, maxTouchPoints: 1 });
    await b.stuur('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

    // Raadsels: de werelden, de levels en een paar puzzels (welke puzzel je krijgt, verschilt per keer)
    await b.ga(BASIS + '/raadsels/');
    await b.foto('raadsels-werelden');
    const naar = async h => b.js(`location.hash = ${JSON.stringify(h)}; await new Promise(r => setTimeout(r, 900));`);
    await naar('lucifers');
    await b.foto('raadsels-levels');
    await naar('lucifers/1');
    await b.foto('raadsels-lucifers');
    await naar('muntjes/1');
    await b.foto('raadsels-muntjes');
    await naar('rijtjes/1');
    await b.foto('raadsels-rijtjes');
    await naar('uil/1');
    await b.foto('raadsels-uil');
    await b.stuur('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 1, mobile: true });
    await naar('vreemd/1');
    await b.foto('raadsels-telefoon');
    await b.stuur('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

    // Tafel×Turbo: de kaart, een som op volgorde, hulp na een fout, turbo en een telefoon
    await b.ga(BASIS + '/tafels/');
    const post = `(t, s, f) => fetch('api/ronde', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tafel: t, stap: s, ms: 52000, sommen: Array.from({ length: 10 }, (_, i) => ({ a: i + 1, n: t, fout: f === i ? 1 : 0 })) }) })`;
    await b.js(`const p = ${post}; await p(1, 'volgorde'); await p(1, 'mix'); await p(2, 'volgorde', 6); await p(2, 'mix'); await p(2, 'turbo'); await p(4, 'volgorde');`);
    await b.ga(BASIS + '/tafels/');
    await b.foto('tafels-kaart');
    const pauze = `await new Promise(r => setTimeout(r, 700));`;
    await b.js(`begin(4, 'volgorde'); R.i = 5; R.invoer = '2'; toonSom(); ${pauze}`);
    await b.foto('tafels-volgorde');
    await b.js(`begin(10, 'mix'); R.rij[0].som = R.lijst[0] = { a: 8, n: 10, fout: 1 }; R.rij[0].mis = 1; toonSom(); ${pauze}`);
    await b.foto('tafels-bijna');
    await b.js(`begin(2, 'turbo'); document.querySelector('#knopStart').click(); for (let i = 0; i < 6; i++) R.rij[i].klaar = true; R.i = 6; R.start = Date.now() - 31000; R.invoer = '1'; toonTurbo(); ${pauze}`);
    await b.foto('tafels-turbo');
    await b.stuur('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 1, mobile: true });
    await b.stuur('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await b.js(`begin(5, 'volgorde'); R.i = 6; toonSom(); ${pauze}`);
    await b.foto('tafels-telefoon');
    await b.js(`kaart();`);
    await b.stuur('Emulation.setTouchEmulationEnabled', { enabled: false, maxTouchPoints: 1 });
    await b.stuur('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    // Knikkerbaan: de kaart, een opdracht, een rit door de looping, zelf bouwen en een telefoon
    await b.ga(BASIS + '/knikker/');
    await b.js(`for (const [id, sterren] of [[1, 3], [2, 2], [3, 3], [4, 3], [5, 1], [6, 3]]) await fetch('api/opdracht', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, sterren }) });
      const stukken = [...Levels[12].oplossing, { s: 'bel', x: 570, y: 300, k: 2 }, { s: 'bel', x: 420, y: 450, k: 4 }];
      await fetch('api/banen/demo1', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ naam: 'Mijn muziekbaan', start: { x: 150, y: 80 }, emmer: { x: 800, y: 764 }, stukken }) });`);
    await b.ga(BASIS + '/knikker/?kaart');
    await b.foto('knikker-kaart');
    await naar('3');
    await b.js(`V.stukken = [{ ...Levels[2].oplossing[0] }]; V.sel = 0; veranderd(); ${pauze}`);
    await b.foto('knikker-bouwen');
    await naar('5');
    await b.js(`V.stukken = Levels[4].oplossing.map(s => ({ ...s })); veranderd(); losKnop(); await new Promise(r => setTimeout(r, 1500));`);
    await b.foto('knikker-looping');
    await naar('baan=demo1');
    await b.js(`for (let i = 0; i < 4; i++) { losKnop(); await new Promise(r => setTimeout(r, 650)); }`);
    await b.foto('knikker-zelf');
    // De Werkplaats: een opdracht terwijl hij loopt, en zelf uitvinden
    await b.js(`for (let id = 7; id <= 29; id++) await fetch('api/opdracht', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, sterren: 1 + id % 3 }) });`);
    await b.ga(BASIS + '/knikker/');
    await naar('30');
    await b.js(`V.stukken = kopie(V.level.oplossing); veranderd(); losKnop(); await new Promise(r => setTimeout(r, 2900));`);
    await b.foto('knikker-werkplaats');
    await naar('machine');
    await b.js(`stopRit(); V.la = 'machines'; vulDoos(); V.stukken = kopie([...Levels[24].vast.slice(1, 3), { s: 'bal', b: 'kogel', x: 330, y: 120 }, { s: 'plank', x1: 220, y1: 240, x2: 480, y2: 330 }, { s: 'kanon', x: 620, y: 640, h: -40 }, { s: 'katrol', x: 1330, y: 640, f: 1 }, { s: 'wip', x: 300, y: 830, f: 1 }, { s: 'bal', b: 'ballon', x: 900, y: 760 }, { s: 'cactus', x: 900, y: 160 }]); V.sel = 4; veranderd(); ${pauze}`);
    await b.foto('knikker-machine');
    // De ruimte: de sterrenkaart, licht om de hoek, een verrassing en de maanbasis
    await b.js(`for (let id = 30; id <= 44; id++) await fetch('api/opdracht', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, sterren: 2 + id % 2 }) });`);
    await b.ga(BASIS + '/knikker/?ruimte');
    await b.foto('knikker-ruimte');
    await naar('34');
    await b.js(`V.stukken = kopie(V.level.oplossing); V.sel = 0; veranderd(); ${pauze}`);
    await b.foto('knikker-laser');
    await naar('ruimte');
    await b.js(`for (let i = 0; i < 2; i++) document.querySelector('#verras').click(); losKnop(); await new Promise(r => setTimeout(r, 2600));`);
    await b.foto('knikker-verras');
    await naar('basis');
    await b.js(`document.querySelector('[data-vriend="4"]').click(); Spraak.stop(); ${pauze}`);
    await b.foto('knikker-maanbasis');
    // Het Vulkaaneiland: de kaart, het grote bord terwijl alles loopt, en het uitvindersboek
    await b.js(`for (let id = 51; id <= 66; id++) await fetch('api/opdracht', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, sterren: 2 + id % 2 }) });
      await fetch('api/ontdekt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ontdekt: ['hout.drijft', 'hout.heet', 'steen.drijft', 'steen.heet', 'steen.zwaar', 'klei.heet', 'goud.stroom', 'goud.zwaar', 'spons.drijft', 'knikker.breekt'] }) });`);
    await b.ga(BASIS + '/knikker/?eiland');
    await b.foto('knikker-eiland');
    await naar('boek');
    await b.js(`document.querySelector('.ruggen button:last-child').click(); ${pauze}`);
    await b.foto('knikker-boek');
    await b.js(`for (let id = 67; id <= 74; id++) await fetch('api/opdracht', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, sterren: 3 }) });`);
    await b.ga(BASIS + '/knikker/?draak');
    await naar('75');
    await b.js(`V.stukken = kopie(V.level.oplossing); V.volg = V.wilVolgen = false; volgKnop(); veranderd(); losKnop(); await new Promise(r => setTimeout(r, 2300));`);
    await b.foto('knikker-draak');
    await b.stuur('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 1, mobile: true });
    await b.stuur('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await naar('7');
    await b.js(`V.stukken = [{ ...Levels[6].oplossing[0] }]; V.sel = 0; veranderd(); ${pauze}`);
    await b.foto('knikker-telefoon');
    await b.stuur('Emulation.setTouchEmulationEnabled', { enabled: false, maxTouchPoints: 1 });
    await b.stuur('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await b.ga(BASIS + '/');

    await b.js(`await fetch('api/logout', { method: 'POST' }); await fetch('api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'papa', code: ${JSON.stringify(OUDERCODE)} }) });`);
    await b.ga(BASIS + '/');
    await b.js(`document.querySelector('.nws-overlay [data-ok]')?.click(); document.querySelector('#ouderscherm').click(); await new Promise(r => setTimeout(r, 500));`);
    await b.foto('ouderscherm');
    b.sluit();
  } finally {
    if (browser) browser.kill();
    if (server) server.kill();
    await wacht(800);
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
  }
}
if (require.main === module) main().then(() => { console.log('Klaar.'); process.exit(0); }, e => { console.error('Mislukt:', e.message); process.exit(1); });
module.exports = { zoekBrowser }; // ook voor tools/iconen.js
