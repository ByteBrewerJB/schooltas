// Test voor Tafel×Turbo: heeft elke tafel een tekening en een verhaaltje, en kloppen de regels van de server
// (stappen gaan op volgorde open, sterren alleen voor wat in één keer goed is, een rondje dat niet klopt
// wordt geweigerd)? Geen npm-pakketten nodig. Zit ook in de rooktest.
//   node tools/test-tafels.js
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const { verwerk, overzicht, TAFELS, BASIS } = require(path.join(REPO, 'apps', 'tafels', 'api.js'));
const Plaatjes = require(path.join(REPO, 'apps', 'tafels', 'public', 'plaatjes.js'));
const nl = JSON.parse(fs.readFileSync(path.join(REPO, 'apps', 'tafels', 'locales', 'nl.json'), 'utf8')).tafels;

let fouten = 0;
const check = (ok, wat) => { if (!ok) { fouten++; console.log('  FOUT: ' + wat); } };
const geweigerd = (v, j, wat) => { try { verwerk(v, j); check(false, wat + ' is niet geweigerd'); } catch (e) { check(!!e.status, wat + ': ' + e.message); } };
const nieuw = () => ({ sterren: 0, tafels: {}, lastig: {}, rondes: 0 });
const ronde = (tafel, stap, fout = [], ms = 0) => ({ tafel, stap, ms, sommen: Array.from({ length: 10 }, (_, i) => ({ a: i + 1, n: tafel, fout: fout.includes(i + 1) ? 1 : 0 })) });

// 1. Tekeningen en teksten voor alle tien de tafels.
check(TAFELS.length === 10 && [1, 2, 4, 5, 10].every(n => BASIS.includes(n)), 'de tafels 1, 2, 4, 5 en 10 komen eerst');
for (const n of TAFELS) {
  const svg = Plaatjes.svg(n, 0);
  check(/^<svg viewBox="0 0 \d+ \d+"/.test(svg) && svg.endsWith('</svg>') && !/undefined|NaN/.test(svg), `tekening van tafel ${n}`);
  check(Plaatjes.verhouding(n) > 0.3 && Plaatjes.verhouding(n) < 3, `verhouding van de tekening van tafel ${n}`);
  check(typeof nl.ding[n] === 'string' && nl.ding[n].includes(String(n)), `tafels.ding.${n} noemt het getal ${n}`);
  const v = nl.verhaal[n];
  check(v && /\{aantal\}/.test(v.other) && v.other.includes(String(n)) && v.one.includes('1') && !/\{aantal\}/.test(v.one), `tafels.verhaal.${n} (one en other)`);
  for (const t of v ? [v.one, v.other] : []) check((t.match(/\[/g) || []).length === (t.match(/\]/g) || []).length, `haakjes in tafels.verhaal.${n}`);
}

// 2. De regels.
let v = nieuw();
geweigerd(v, ronde(4, 'mix'), 'mix zonder eerst op volgorde');
geweigerd(v, ronde(4, 'turbo', [], 30000), 'turbo zonder eerst mix');
geweigerd(v, ronde(11, 'volgorde'), 'een tafel die niet bestaat');
geweigerd(v, { ...ronde(4, 'volgorde'), sommen: ronde(4, 'volgorde').sommen.slice(1) }, 'een rondje van negen sommen');
geweigerd(v, { ...ronde(4, 'volgorde'), sommen: ronde(5, 'volgorde').sommen }, 'sommen van een andere tafel');
geweigerd(v, { tafel: 4, stap: 'volgorde', sommen: Array.from({ length: 10 }, () => ({ a: 1, n: 4, fout: 0 })) }, 'tien keer dezelfde som');
geweigerd(v, { stap: 'alles', sommen: ronde(4, 'volgorde').sommen }, 'alles door elkaar met een tafel die nog niet gedaan is');
check(v.sterren === 0 && !Object.keys(v.lastig).length, 'een geweigerd rondje verandert niets');

let uit = verwerk(v, ronde(4, 'volgorde', [3, 7]));
check(uit.erbij === 8 && v.sterren === 8 && !uit.kampioen, 'op volgorde met twee fouten: 8 sterren, nog geen kampioen');
check(v.lastig['3x4'] === 1 && v.lastig['7x4'] === 1, 'de foute sommen zijn onthouden als lastig');
check(overzicht(v).tafels[4].volgorde && !overzicht(v).tafels[4].mix && overzicht(v).lastig.length === 2, 'overzicht na op volgorde');
geweigerd(v, ronde(4, 'turbo', [], 30000), 'turbo na alleen op volgorde');
uit = verwerk(v, ronde(4, 'mix', [7]));
check(uit.kampioen && uit.erbij === 9 && v.sterren === 17, 'na mix: kampioen (zonder turbo), 9 sterren erbij');
check(!v.lastig['3x4'] && v.lastig['7x4'] === 2, 'een lastige som die goed gaat verdwijnt, een die weer fout gaat blijft');
uit = verwerk(v, ronde(4, 'mix'));
check(!uit.kampioen && uit.erbij === 10, 'nog een keer mix: geen tweede keer kampioen');
geweigerd(v, ronde(4, 'turbo', [], 1000), 'een turbo van één tel');
uit = verwerk(v, ronde(4, 'turbo', [], 40000));
check(uit.record && uit.vorig === 0 && overzicht(v).tafels[4].turbo === 40000, 'eerste turbo is het record');
uit = verwerk(v, ronde(4, 'turbo', [], 50000));
check(!uit.record && uit.vorig === 40000 && overzicht(v).tafels[4].turbo === 40000, 'langzamer: het record blijft');
uit = verwerk(v, ronde(4, 'turbo', [], 30000));
check(uit.record && uit.vorig === 40000 && overzicht(v).tafels[4].turbo === 30000, 'sneller: nieuw record');
uit = verwerk(v, { stap: 'alles', sommen: ronde(4, 'volgorde').sommen });
check(uit.erbij === 10 && !uit.kampioen, 'alles door elkaar met een tafel die gedaan is');
check(JSON.stringify(overzicht(nieuw()).tafels[1]) === JSON.stringify({ volgorde: false, mix: false, turbo: 0, kampioen: false }), 'een nieuw kind begint leeg');

if (fouten) { console.log(`Tafels: ${fouten} fout(en).`); process.exit(1); }
console.log(`Tafels: in orde (${TAFELS.length} tafels met tekening en verhaaltje, regels kloppen).`);
