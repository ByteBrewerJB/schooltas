// Kijkt elk onderdeel van het Vulkaaneiland na (Knikkerbaan, fase 4): doet het wat het moet doen, en laat het liggen wat
// het moet laten liggen? tools/test-knikker-opdrachten.js speelt de opdrachten zelf na.
'use strict';
const path = require('path');
const { check, klaar } = (() => { let goed = 0, fout = 0; return { check: (ok, wat) => { if (ok) goed++; else { fout++; console.log('  FOUT: ' + wat); } }, klaar: () => { console.log(fout ? `${fout} fout, ${goed} goed` : `Vulkaaneiland: alle ${goed} controles goed`); process.exitCode = fout ? 1 : 0; } }; })();
const PUB = path.join(__dirname, '..', 'apps', 'knikker', 'public');
const W = require(path.join(PUB, 'werk.js')), E = require(path.join(PUB, 'eiland.js'));

// Speelt een paar tellen en geeft terug wat er gebeurde.
function ga(stukken, tellen = 8, tijdens) {
  const wat = [], r = W.rit({ stukken, sterren: [], eiland: 1 }, (soort, g) => wat.push([soort, g, r && r.tijd]));
  for (let i = 0; i < tellen * 480; i++) { r.stap(); if (tijdens) tijdens(r); }
  return { r, wat, was: (soort, nr) => wat.some(q => q[0] === soort && (nr === undefined || q[1].nr === nr)), toen: soort => (wat.find(q => q[0] === soort) || [])[2], bal: nr => r.ballen.find(b => b.nr === nr) };
}
const bal = (b, x, y) => ({ s: 'bal', b, x, y }), plank = (x1, y1, x2, y2) => ({ s: 'plank', x1, y1, x2, y2 });
const vloer = (x, y) => plank(x - 60, y, x + 60, y);

// water
{
  const bak = { s: 'bak', x: 800, y: 700, f: 1, vol: 1 };
  for (const b of E.STOFFEN) { const u = ga([bak, bal(b, 780, 520)], 4), q = u.bal(1); check(q && (E.STOF[b].drijft && b !== 'spons' ? q.y < 660 : true), `${b} drijft`); check(!q || E.STOF[b].drijft || q.y > 660, `${b} zinkt`); }
  const u = ga([{ ...bak, vol: undefined }, { s: 'kraan', x: 760, y: 200 }, bal('hout', 820, 600), bal('knikker', 750, 640)], 9);
  check(u.was('vol') && u.bal(2).x > 900, 'een volle bak spoelt hout over de lage kant'); check(Math.abs(u.bal(3).x - 800) < 90, 'een knikker blijft op de bodem liggen');
  const v = ga([{ s: 'kraan', x: 800, y: 200 }, { s: 'rad', x: 850, y: 500 }, { s: 'dynamo', x: 1000, y: 494, k: 2 }, { s: 'kraan', x: 300, y: 200, k: 2 }], 5);
  check(v.was('rad') && v.was('vonk', 2) && v.was('kraan', 3), 'water draait het rad, het rad de dynamo, en die zet een kraan aan');
  check(!ga([{ s: 'kraan', x: 800, y: 200, k: 1 }, { s: 'rad', x: 850, y: 500 }], 3).was('rad'), 'een kraan met een kleur wacht op zijn teken');
  const t = ga([{ s: 'kraan', x: 800, y: 200 }, { s: 'rad', x: 850, y: 500 }, { s: 'tandwielen', x: 1020, y: 486 }, { s: 'sluis', x: 1130, y: 520 }], 4);
  check(t.was('sluis'), 'tandwielen geven het draaien door aan de deur'); check(!ga([{ s: 'kraan', x: 800, y: 200 }, { s: 'rad', x: 850, y: 500 }, { s: 'sluis', x: 1130, y: 520 }], 4).was('sluis'), 'zonder tandwielen blijft de deur dicht');
  let hoog = 999; ga([{ s: 'geiser', x: 500, y: 900 }, bal('steen', 500, 880)], 4, r => { hoog = Math.min(hoog, r.ballen[0].y); }); check(hoog < 560, `een geiser spuit een steen omhoog (tot ${Math.round(hoog)})`);
  hoog = 999; ga([{ s: 'geiser', x: 500, y: 900 }, bal('goud', 500, 880)], 4, r => { hoog = Math.min(hoog, r.ballen[0].y); }); check(hoog > 820, 'goud is te zwaar voor de geiser');
  const n = ga([{ s: 'kraan', x: 486, y: 200 }, bal('spons', 500, 640), plank(500, 560, 500, 700), vloer(500, 700), plank(450, 690, 450, 600), plank(550, 690, 550, 600)], 4); check(n.was('nat'), 'een spons onder de kraan wordt nat');
}
// vuur en ijs
{
  for (const b of E.STOFFEN) {
    const u = ga([{ s: 'lavabak', x: 800, y: 700, f: 1 }, bal(b, 800, 600)], 2), q = u.bal(1), e = E.STOF[b].heet;
    check(e === 'kan' ? q && q.b === b && q.x > 840 : e === 'steen' ? q && q.b === 'steen' : !q, `${b} in de lava: ${e}`);
  }
  for (const m of ['goud', 'hout']) { const u = ga([{ s: 'gietoven', x: 800, y: 600, f: -1, m }, bal('knikker', 800, 420)], 3); check(u.bal(1).b === m && u.bal(1).x < 720, `de gietoven maakt ${m}, aan de goede kant`); }
  check(ga([{ s: 'gietoven', x: 800, y: 600 }, { s: 'mal', x: 806, y: 660, m: 'ijsbal' }, bal('knikker', 800, 420)], 3).bal(2).b === 'ijsbal', 'een mal in de oven telt');
  const u = ga([{ s: 'niesdraakje', x: 800, y: 700, f: 1 }, { s: 'ijs', x: 960, y: 670, b: 'kogel' }, bal('knikker', 800, 560)], 5); check(u.was('hatsjoe') && u.was('gesmolten', 1), 'het niesdraakje ontdooit een blok ijs');
  const d = ga([{ s: 'niesdraakje', x: 800, y: 700, f: 1 }, { s: 'ijs', x: 640, y: 670 }, bal('knikker', 800, 560)], 5); check(!d.was('gesmolten'), 'het niest maar één kant op');
  let over = 0; const v = ga([{ s: 'bak', x: 800, y: 700, vol: 1 }, { s: 'vriesblazer', x: 600, y: 610, f: 1 }, bal('kogel', 790, 250), { s: 'zandloper', x: 790, y: 380 }], 6, r => { if (!r.ballen[0].in) over = Math.max(over, r.ballen[0].y); }); check(v.was('bevroren') && over < 612, `over ijs kun je heen (${Math.round(over)})`);
  const w = ga([{ s: 'bak', x: 800, y: 700, vol: 1 }, { s: 'vriesblazer', x: 600, y: 610, f: 1, k: 1 }, bal('kogel', 790, 480)], 4); check(!w.was('bevroren'), 'een vriesblazer met een kleur wacht');
  for (const b of E.STOFFEN) { const q = ga([{ s: 'muur', x: 800, y: 894 }, plank(300, 700, 700, 930), bal(b, 330, 660)], 5); check(q.was('puin') === !!E.STOF[b].hard, `${b} en de brokkelmuur`); }
}
// stoom
{
  const ketel = [{ s: 'kraan', x: 790, y: 200 }, { s: 'ketel', x: 800, y: 700, k: 1 }], vuur = { s: 'lavabak', x: 800, y: 800 };
  check(ga([...ketel, vuur], 6).was('stoom'), 'water en vuur maken stoom'); check(!ga(ketel, 6).was('stoom'), 'zonder vuur geen stoom'); check(!ga([ketel[1], vuur], 6).was('stoom'), 'zonder water geen stoom');
  let hoog = 999; ga([...ketel, vuur, { s: 'zuiger', x: 300, y: 900, h: -90, k: 1 }, bal('steen', 300, 840)], 8, r => { const b = r.ballen[0]; if (b) hoog = Math.min(hoog, b.y); }); check(hoog < 480, `een zuiger schiet een steen omhoog (tot ${Math.round(hoog)})`);
  check(ga([...ketel, vuur, { s: 'zuiger', x: 300, y: 900, h: -90, k: 1 }, bal('knikker', 300, 840)], 8).was('barst'), 'een glazen knikker kan niet tegen een zuiger');
  check(ga([...ketel, vuur, { s: 'fluit', x: 300, y: 890, k: 1 }, { s: 'egel', x: 1100, y: 960 }], 8).was('wakker'), 'van de fluit wordt iedereen wakker');
  const m = ga([{ s: 'mandje', x: 400, y: 800 }, { s: 'cactus', x: 400, y: 300 }, bal('steen', 400, 760)], 6); check(m.was('knal') && m.toen('knal') > 2, 'het mandje stijgt op en knalt bij de cactus');
  const w = ga([{ s: 'mandje', x: 400, y: 800 }, { s: 'wind', x: 200, y: 560, h: 0 }, bal('steen', 400, 760)], 5); check(w.bal(2).x > 460, `wind blaast het mandje opzij (${Math.round(w.bal(2).x)})`);
}
// kracht
{
  const rad = [{ s: 'kraan', x: 800, y: 100 }, { s: 'rad', x: 850, y: 400 }, { s: 'takel', x: 960, y: 440, f: -1 }];
  const u = ga([...rad, vloer(1000, 760), bal('goud', 1002, 700)], 7); check(u.was('boven') || u.bal(4).y < 640, 'de takel hijst goud omhoog'); check(!ga([rad[2], vloer(1000, 760), bal('goud', 1002, 700)], 5).was('boven'), 'zonder draaien geen takel');
  const knop = [{ s: 'knop', x: 200, y: 952, k: 0 }, bal('steen', 200, 700)];
  check(ga([...knop, { s: 'sloopkogel', x: 800, y: 700, k: 0 }, { s: 'muur', x: 900, y: 780 }], 5).was('puin'), 'de sloopkogel breekt een muur'); check(!ga([{ s: 'sloopkogel', x: 800, y: 700, k: 0 }, { s: 'muur', x: 900, y: 780 }], 5).was('puin'), 'maar niet uit zichzelf');
  const g = ga([{ s: 'grijper', x: 500, y: 500, f: 1 }, vloer(500, 700), bal('klei', 500, 660)], 5); check(g.bal(2).x > 860, 'de grijparm legt een bal verderop');
  const ver = b => { let x = 0; ga([{ s: 'katapult', x: 400, y: 880, f: 1 }, bal('hout', 338, 850), bal(b, 460, 600)], 5, r => { const q = r.ballen.find(p => p.nr === 1); if (q) x = Math.max(x, q.x); }); return x; };
  const a = ver('hout'), s = ver('steen'), z = ver('goud'); check(a < s && s < z, `hoe zwaarder, hoe verder de katapult schiet (${[a, s, z].map(Math.round)})`);
}
// stroom en slim
{
  for (const b of E.STOFFEN) check(ga([{ s: 'stroomplaat', x: 800, y: 600, k: 1 }, bal(b, 804, 560)], 2).was('vonk') === !!E.STOF[b].stroom, `${b} en stroom`);
  const drie = [bal('klei', 800, 100), bal('klei', 800, 20), bal('klei', 800, 200)], teller = { s: 'teller', x: 800, y: 600, n: 3, k: 2 };
  check(ga([teller, ...drie], 5).was('geteld') && !ga([teller, drie[0], drie[1]], 5).was('geteld'), 'de teller telt tot drie');
  const z = ga([{ s: 'zandloper', x: 800, y: 600 }, bal('knikker', 800, 500)], 5); check(z.toen('zandop') - z.toen('zand') > 2.9, 'de zandloper houdt een bal drie tellen vast');
  const w = ga([{ s: 'wissel', x: 800, y: 600, f: 1 }, bal('klei', 800, 300), bal('klei', 800, 100)], 4); check(w.bal(1).x > 840 && w.bal(2).x < 760, 'de wissel stuurt ze om en om');
  const s = ga([{ s: 'sorteerder', x: 800, y: 600, m: 'goud' }, bal('goud', 800, 480)], 2), t = ga([{ s: 'sorteerder', x: 800, y: 600, m: 'goud' }, bal('klei', 800, 480)], 2); check(s.bal(1).x > 850 && t.bal(1).x < 750, 'de sorteerder kiest goed');
  const kop = [{ s: 'kopieer', x: 800, y: 892, f: 1 }, plank(400, 860, 690, 920), bal('steen', 430, 820)], k = ga(kop, 7); check(k.was('kopie') && k.r.ballen.length === 2 && k.r.ballen.every(b => b.b === 'steen' && b.x > 860), 'uit de kopieermachine komen er twee');
  const weeg = (n, ...b) => ga([{ s: 'weegschaal', x: 800, y: 700, n, k: 1 }, ...b.map((q, i) => bal(q, 780 + i * 44, 560))], 4).r.aan.has(1);
  check(weeg(1, 'steen') && !weeg(1, 'hout') && !weeg(2, 'steen') && weeg(2, 'steen', 'klei') && weeg(2, 'goud'), 'de weegschaal weegt goed');
  const slot = t => [{ s: 'knop', x: 200, y: 952, k: 0 }, bal('steen', 200, 700), { s: 'knop', x: 500, y: 952, k: 1 }, bal('steen', 500, 300), { s: 'zandloper', x: 500, y: 500 }, { s: 'samenslot', x: 900, y: 600, ks: [0, 1], ...(t ? { t } : {}) }];
  check(ga(slot(0), 6).was('slot') && ga(slot(5), 6).was('slot') && !ga(slot(2), 6).was('slot'), 'het samenslot gaat open als alle lampjes branden, op tijd'); check(!ga(slot(0).slice(1), 6).was('slot'), 'eén lampje is niet genoeg');
  check(ga([{ s: 'draak', x: 800, y: 700 }, bal('hart', 800, 400)], 3).was('hartin') && !ga([{ s: 'draak', x: 800, y: 700 }, bal('goud', 800, 400)], 3).was('hartin'), 'alleen het hart past in de draak');
}
// ontdekken, en het grote bord
{
  const u = ga([{ s: 'bak', x: 800, y: 700, vol: 1 }, bal('hout', 780, 560)], 4); check(u.wat.filter(q => q[0] === 'ontdek').map(q => q[1].m + '.' + q[1].e).join() === 'hout.drijft', 'wat je ziet gebeuren, is ontdekt: één keer');
  const r = W.rit({ stukken: [bal('steen', 2300, 1300)], eiland: 2 }); for (let i = 0; i < 1200; i++) r.stap(); check(r.ballen[0].y > 1400 && r.ballen[0].x > 2200, 'het grote bord is 2400 bij 1500');
  for (const s of E.SOORTEN) { const p = { s, x: 500, y: 500, f: 1 }; check(W.afstand(p, 500, 500) === 0 && W.afstand(p, 900, 500) > 200 && E.DOOS[s], `${s} kun je vastpakken`); }
}
klaar();
