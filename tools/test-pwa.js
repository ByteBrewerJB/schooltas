// Test van School als app (PWA): de iconen hebben de maat die in het manifest staat, elke pagina verwijst naar het
// manifest, en de service worker doet alleen iets als een pagina niet te openen is.
//   node tools/test-pwa.js      (zit ook in de rooktest)
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REPO = path.join(__dirname, '..');
const lees = f => fs.readFileSync(path.join(REPO, f), 'utf8');

// 1. De iconen: naam en maat uit server.js, echte maat uit de png.
const iconen = [...lees('server.js').matchAll(/icoon\('([\w-]+)', (\d+), '(\w+)'\)/g)].map(m => ({ naam: m[1], maat: Number(m[2]), doel: m[3] }));
for (const maat of [192, 512]) assert(iconen.some(i => i.maat === maat && i.doel === 'any'), `Chrome wil een icoon van ${maat} bij ${maat}`);
assert(iconen.some(i => i.doel === 'maskable'), 'Android wil een vol gekleurd icoon (maskable)');
for (const { naam, maat } of [...iconen, { naam: 'tas-apple-180', maat: 180 }]) {
  const png = fs.readFileSync(path.join(REPO, 'start', 'icoon', naam + '.png'));
  assert.deepStrictEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [maat, maat], `${naam}.png is niet ${maat} bij ${maat}`);
}

// 2. Elke pagina: het manifest en het icoon voor de iPad.
const paginas = ['start', ...JSON.parse(lees('apps/apps.json')).map(a => `apps/${a.id}/public`)];
for (const map of paginas) {
  const html = lees(map + '/index.html');
  for (const wat of ['rel="manifest"', 'rel="apple-touch-icon"']) assert(html.includes(wat), `${map}/index.html mist <link ${wat}>`);
}

// 3. De service worker, met een nagemaakte browser eromheen.
function werker(antwoord) {
  const luister = {}, offline = { status: 200, offline: true };
  const ruimte = {
    self: { addEventListener: (naam, f) => { luister[naam] = f; } },
    caches: { match: async () => offline }, Request: class { }, Error, Promise, clearTimeout,
    setTimeout: f => setTimeout(f, 30), // niet echt tien tellen wachten
    fetch: antwoord,
  };
  vm.runInNewContext(lees('start/sw.js'), ruimte);
  return request => { let uit = null; luister.fetch({ request, respondWith: p => { uit = p; } }); return uit; };
}
const pagina = { mode: 'navigate', method: 'GET' };
(async () => {
  const geeft = status => werker(async () => ({ status }))(pagina);
  for (const s of [200, 302, 404, 500]) assert(!(await geeft(s)).offline, `antwoord ${s} moet gewoon doorgaan`);
  for (const s of [403, 502, 503, 504]) assert((await geeft(s)).offline, `bij ${s} hoort de offline-pagina`);
  assert((await werker(async () => { throw new TypeError('weg'); })(pagina)).offline, 'zonder verbinding hoort de offline-pagina');
  assert((await werker(() => new Promise(() => { }))(pagina)).offline, 'zonder antwoord hoort de offline-pagina');
  const nooit = werker(() => { throw new Error('de service worker mag dit niet ophalen'); });
  for (const r of [{ mode: 'cors', method: 'GET' }, { mode: 'no-cors', method: 'GET' }, { mode: 'same-origin', method: 'PUT' }, { mode: 'navigate', method: 'POST' }]) assert.strictEqual(nooit(r), null, 'alleen pagina\'s openen, geen scripts, plaatjes of API');
  console.log(`App (PWA): in orde (${iconen.length} iconen, ${paginas.length} pagina's, service worker).`);
})().catch(e => { console.error('App (PWA): ' + e.message); process.exit(1); });
