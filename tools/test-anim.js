// Test voor beweging en afspelen in de Stripmaker (apps/strip/public/anim.js). Geen npm-pakketten nodig.
//   node tools/test-anim.js
// De rooktest draait deze test ook.
'use strict';
const path = require('path');
const PUB = path.join(__dirname, '..', 'apps', 'strip', 'public');
global.window = global;
global.fetch = () => Promise.reject(new Error('geen netwerk in de test'));
for (const f of ['art.js', 'anim.js']) require(path.join(PUB, f));
const { ANIM } = global;

let fouten = 0;
const check = (naam, goed, extra = '') => { if (!goed) { fouten++; console.log(`  FOUT ${naam} ${extra}`); } };

// ---------- afspelen: leesvolgorde, wie praat er, welke stem ----------
{
  const vakje = { items: [
    { id: 'sam', type: 'person', preset: 'sam', p: {}, x: 150, y: 300, w: 120, h: 200 },
    { id: 'papa', type: 'person', preset: 'papa', p: {}, x: 450, y: 300, w: 130, h: 230 },
    { id: 'hond', type: 'animal', kind: 'hond', x: 300, y: 350, w: 110, h: 110 },
    { id: 'w3', type: 'bubble', kind: 'spraak', text: 'Woef!', x: 300, y: 230, w: 120, h: 70, tail: { x: 0, y: 70 } },
    { id: 'w2', type: 'bubble', kind: 'spraak', text: 'Hoi Sam!', x: 450, y: 110, w: 160, h: 80, tail: { x: 0, y: 90 } },
    { id: 'w1', type: 'bubble', kind: 'spraak', text: 'Hoi papa!', x: 150, y: 120, w: 160, h: 80, tail: { x: 0, y: 90 } },
    { id: 'v', type: 'bubble', kind: 'verteller', text: 'Op een dag…', x: 300, y: 30, w: 400, h: 50, tail: { x: 0, y: 50 } },
    { id: 'leeg', type: 'bubble', kind: 'spraak', text: '  ', x: 500, y: 30, w: 100, h: 50 },
    { id: 'k', type: 'text', style: 'knal', text: 'BOEM!', x: 300, y: 400, w: 200, h: 60 },
    { id: 'los', type: 'bubble', kind: 'denk', text: 'Hmm', x: 60, y: 400, w: 90, h: 60, tail: { x: 0, y: 10 } },
  ] };
  const b = ANIM.beurten(vakje), ids = b.map(x => x.id).join(' ');
  check('leesvolgorde', ids === 'v w1 w2 w3 los k', `(${ids})`);
  const van = id => b.find(x => x.id === id);
  check('verteller heeft geen spreker', van('v').wie == null && van('v').stem.hoog === 1);
  check('het puntje wijst naar wie praat', van('w1').wie === 'sam' && van('w2').wie === 'papa' && van('w3').wie === 'hond', JSON.stringify(b.map(x => [x.id, x.wie])));
  check('een puntje in het wolkje wijst naar niemand', van('los').wie == null);
  check('een kind praat hoger dan een volwassene', van('w1').stem.hoog > van('w2').stem.hoog);
  check('een knalwoord wordt niet voorgelezen', van('k').soort === 'tekst' && !van('k').stem);
  check('een leeg vakje geeft geen beurten', ANIM.beurten({ items: [] }).length === 0 && ANIM.beurten(null).length === 0);
}

if (fouten) { console.log(`Beweging: ${fouten} fout(en).`); process.exit(1); }
console.log('Beweging: in orde.');
