// Maakt de app-iconen (start/icoon/*.png) uit start/icoon/schooltas.svg. Alleen nodig als de tekening verandert.
//   node tools/iconen.js     (Chrome of Edge nodig; geen npm-pakketten)
// 'tas-192' en 'tas-512' hebben ronde hoeken. 'tas-vol-512' (Android) en 'tas-apple-180' (iPad) zijn vol gekleurd:
// het apparaat snijdt er zelf een vorm uit, dus daar staat de tas iets kleiner in het midden.
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { zoekBrowser } = require('./screenshots');

const MAP = path.join(__dirname, '..', 'start', 'icoon');
const rond = fs.readFileSync(path.join(MAP, 'schooltas.svg'), 'utf8');
const vol = rond.replace(' rx="112"', '').replace('<g id="tas"', '<g id="tas" transform="translate(256 256) scale(.8) translate(-256 -252)"');
if (vol === rond) throw new Error('schooltas.svg heeft een andere opbouw dan verwacht');
const ICONEN = [['tas-192', 192, rond], ['tas-512', 512, rond], ['tas-vol-512', 512, vol], ['tas-apple-180', 180, vol]];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'schooltas-iconen-'));
try {
  const pagina = path.join(tmp, 'iconen.html');
  fs.writeFileSync(pagina, `<!DOCTYPE html><meta charset="utf-8"><body><script>
    for (const [naam, maat, svg] of ${JSON.stringify(ICONEN).replace(/</g, '\\u003c')}) {
      const img = new Image();
      img.onload = () => {
        const c = Object.assign(document.createElement('canvas'), { width: maat, height: maat });
        c.getContext('2d').drawImage(img, 0, 0, maat, maat);
        document.body.append('[' + naam + '=' + c.toDataURL('image/png').split(',')[1] + ']');
      };
      img.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg width="' + maat + '" height="' + maat + '" '));
    }</script>`);
  const dom = execFileSync(zoekBrowser(), ['--headless=new', '--disable-extensions', '--no-first-run', `--user-data-dir=${path.join(tmp, 'browser')}`,
    '--virtual-time-budget=5000', '--dump-dom', 'file:///' + pagina.replace(/\\/g, '/')], { encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] });
  for (const [naam] of ICONEN) {
    const m = new RegExp(`\\[${naam}=([A-Za-z0-9+/=]+)\\]`).exec(dom);
    if (!m) throw new Error('geen plaatje voor ' + naam);
    fs.writeFileSync(path.join(MAP, naam + '.png'), Buffer.from(m[1], 'base64'));
    console.log(`  start/icoon/${naam}.png`);
  }
} finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* de browser sluit soms iets later; de tijdelijke map mag blijven staan */ } }
