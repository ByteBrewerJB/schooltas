// Speelt opdrachten van de Knikkerbaan na: haalt de oplossing het doel met drie sterren, is elk onderdeel nodig, en lukt
// het ook als alles een beetje scheef ligt? tools/test-knikker.js verdeelt ze over een paar threads. Los te gebruiken als
// je aan een paar opdrachten werkt:
//   node tools/test-knikker-opdrachten.js 31 32
'use strict';
const fs = require('fs');
const path = require('path');
const { isMainThread, parentPort, workerData } = require('worker_threads');
const APP = path.join(__dirname, '..', 'apps', 'knikker');
const N = require(path.join(APP, 'public', 'natuur.js'));
const W = require(path.join(APP, 'public', 'werk.js'));
const Werkplaats = require(path.join(APP, 'public', 'werkplaats.js'));
const Ruimte = require(path.join(APP, 'public', 'ruimte.js'));
const EilandDecor = require(path.join(APP, 'public', 'eilanddecor.js'));
const Levels = require(path.join(APP, 'public', 'levels.js'));
const nl = JSON.parse(fs.readFileSync(path.join(APP, 'locales', 'nl.json'), 'utf8')).knikker;
const sleutel = s => (s.s === 'bal' ? s.b : s.s === 'mal' ? 'mal_' + s.m : s.s);

function speelNa(l) {
  const fouten = [], check = (ok, wat) => { if (!ok) fouten.push(wat); };
  const E = l.werk ? W : N; // fase 2 heeft zijn eigen natuurkunde
  const vast = (l.vast || []).map(s => ({ ...s, vast: true })), baan = o => ({ ...l, stukken: [...vast, ...o] });
  const telt = {}; for (const s of l.oplossing) telt[sleutel(s)] = (telt[sleutel(s)] || 0) + 1;
  check(Object.entries(telt).every(([s, n]) => (l.doos[s] || 0) >= n), `opdracht ${l.id}: de oplossing past in de doos`);
  check(l.sterren.length === 3, `opdracht ${l.id}: drie sterren`);
  const u = E.speel(baan(l.oplossing));
  check(u.gelukt && u.sterren === 3, `opdracht ${l.id}: de oplossing haalt het doel met ${u.sterren} sterren (gelukt: ${u.gelukt})`);
  if (l.werk) {
    check(l.oplossing.every((_, i) => !W.speel(baan(l.oplossing.filter((q, j) => j !== i))).gelukt), `opdracht ${l.id}: elk onderdeel is echt nodig`);
    check((l.eiland ? EilandDecor.KAMER[l.grot] : l.wereld ? Ruimte.WERELD[l.wereld] : Werkplaats.KAMER[l.kamer]) && vast.some(W.isDoel), `opdracht ${l.id}: een kamer of wereld, en een doel`);
    if (l.wereld) check(vast.filter(s => s.s === 'vriend').map(s => s.n).join() === String(l.id - 31), `opdracht ${l.id}: precies één vriendje om te redden, het juiste`);
    if (l.eiland) check((l.eiland === 2) === (l.id > 70) && l.grot === ['water', 'smelt', 'stoom', 'bliksem', 'nest'][Math.floor((l.id - 51) / 5)], `opdracht ${l.id}: in de goede kamer, en alleen de laatste vijf op het grote bord`);
    for (const [soort, eigen] of Object.entries(l.maak || {})) check(l.oplossing.filter(s => s.s === soort).every(s => Object.keys(eigen).every(k => s[k] === eigen[k])), `opdracht ${l.id}: ${soort} komt uit de doos zoals in de oplossing`);
  }
  check(!E.speel(baan([])).gelukt, `opdracht ${l.id}: zonder iets te leggen gaat het niet vanzelf goed`);
  let zaad = 97 + l.id; const j = a => { zaad = (zaad * 16807) % 2147483647; return (zaad / 2147483647 * 2 - 1) * a; };
  let raak = 0; const keer = 40; // een spiegel klikt vast op 45 graden: die staat dus nooit een beetje scheef
  for (let i = 0; i < keer; i++) if (E.speel(baan(l.oplossing.map(s => { const t = { ...s }; for (const k of ['x', 'y', 'x1', 'y1', 'x2', 'y2']) if (k in t) t[k] += j(5); if ('h' in t && t.s !== 'spiegel') t.h += j(2); return t; }))).gelukt) raak++;
  check(raak / keer >= 0.7, `opdracht ${l.id}: genoeg speling (${raak} van ${keer} keer raak als alles een beetje scheef ligt)`);
  check(nl.opdracht[l.id] && nl.opdracht[l.id].naam && nl.opdracht[l.id].tip, `opdracht ${l.id}: naam en tip in nl.json`);
  return { id: l.id, raak: raak / keer, fouten };
}

if (!isMainThread) parentPort.postMessage(Levels.filter(l => workerData.includes(l.id)).map(speelNa));
else {
  const ids = process.argv.slice(2).map(Number), rij = Levels.filter(l => !ids.length || ids.includes(l.id)).map(speelNa);
  for (const r of rij) console.log(`opdracht ${r.id}: ${Math.round(r.raak * 100)}% raak bij scheef leggen${r.fouten.map(f => '\n  FOUT: ' + f).join('')}`);
  process.exitCode = rij.some(r => r.fouten.length) ? 1 : 0;
}
