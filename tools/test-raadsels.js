// Test van de Raadsels-puzzels (zonder server): elke wereld, elk level, veel varianten.
// Controleert dat (1) elke puzzel een oplossing heeft die de server goedkeurt, (2) de beginstand en foute
// antwoorden worden afgekeurd, en (3) wat naar de browser gaat het antwoord niet verraadt.
//   node tools/test-raadsels.js        (draait ook in de rooktest)
'use strict';
const path = require('path');
const { WERELDEN, LEVELS, soortVan } = require(path.join(__dirname, '..', 'apps', 'raadsels', 'puzzels'));
const muntjes = require(path.join(__dirname, '..', 'apps', 'raadsels', 'puzzels', 'muntjes'));

let fouten = 0, aantal = 0;
const fout = m => { fouten++; if (fouten < 20) console.log('  FOUT ' + m); };

// Een goede oplossing, gemaakt uit wat alleen de server weet.
function oplossing(soort, g) {
  if (soort === 'lucifers') {
    if (g.zetten === 1) return g.start.filter(p => p !== g.oplossing.van).concat(g.oplossing.naar);
    return null; // twee zetten: de tweede zet staat niet in het geheim; zie hieronder
  }
  if (soort === 'muntjes') { const b = muntjes._test.besteOverlap(g.start, g.doel, g.rooster); return g.doel.map(([x, y]) => [x + b.dx, y + b.dy]); }
  return g.goedId;
}

for (const w of WERELDEN) for (let level = 1; level <= LEVELS; level++) {
  const s = soortVan(w.id, level);
  for (let i = 0; i < 60; i++) {
    aantal++;
    const waar = `${w.id}/${level} (seed ${i})`;
    let p;
    try { p = s.mod.maak(s.level, 1000 + i * 7919 + level, { meester: s.meester, volgnummer: i }); }
    catch (e) { fout(`${waar}: maken mislukt: ${e.message}`); continue; }
    const { publiek, geheim } = p;
    const tekst = JSON.stringify(publiek);
    // Niets uit het geheim mag in de browser komen.
    for (const k of ['goedId', 'oplossing', 'hint', 'uitleg', 'geheim']) if (tekst.includes(`"${k}"`)) fout(`${waar}: "${k}" staat in wat de browser krijgt`);
    if (publiek.soort !== s.soort) fout(`${waar}: verkeerde soort`);
    if (s.soort === 'lucifers') {
      if (s.mod.controleer(geheim, geheim.start)) fout(`${waar}: de beginstand is al goed`);
      if (s.mod.controleer(geheim, geheim.start.slice(1))) fout(`${waar}: een lucifer weghalen wordt goedgekeurd`);
      if (geheim.zetten === 1 && !s.mod.controleer(geheim, oplossing('lucifers', geheim))) fout(`${waar}: de oplossing wordt afgekeurd`);
      if (geheim.zetten === 2) {
        // Zoek een oplossing in twee zetten (die moet er zijn) en controleer dat één zet niet genoeg is.
        const alle = publiek.tokens.flatMap((t, i) => t === 'c' ? [...'abcdefg'].map(x => i + ':' + x) : t === 'o' ? [i + ':h', i + ':v'] : []);
        const zet = aan => { const set = new Set(aan), uit = []; for (const van of aan) for (const naar of alle) if (!set.has(naar)) uit.push(aan.filter(x => x !== van).concat(naar)); return uit; };
        const een = zet(geheim.start);
        if (een.some(a => s.mod.controleer(geheim, a))) fout(`${waar}: kan al met één lucifer`);
        const eerste = geheim.start.filter(x => x !== geheim.oplossing.van).concat(geheim.oplossing.naar);
        if (!zet(eerste).some(a => s.mod.controleer(geheim, a))) fout(`${waar}: geen oplossing in twee zetten`);
      }
    } else if (s.soort === 'muntjes') {
      if (s.mod.controleer(geheim, geheim.start)) fout(`${waar}: de beginstand is al goed`);
      const o = oplossing('muntjes', geheim);
      if (!s.mod.controleer(geheim, o)) fout(`${waar}: de oplossing wordt afgekeurd`);
      if (o.some(([x, y]) => x < 0 || y < 0 || x >= geheim.veld.breed || y >= geheim.veld.hoog)) fout(`${waar}: de oplossing past niet op het bord`);
      if (geheim.zetten < 1 || geheim.zetten > 4) fout(`${waar}: ${geheim.zetten} zetten`);
      if (s.mod.controleer(geheim, o.concat([[0, 0]]))) fout(`${waar}: een muntje erbij wordt goedgekeurd`);
    } else {
      const ids = publiek.opties.map(o => o.id);
      if (new Set(ids).size !== ids.length || ids.length < 3) fout(`${waar}: knoppen kloppen niet`);
      if (!s.mod.controleer(geheim, geheim.goedId)) fout(`${waar}: het goede antwoord wordt afgekeurd`);
      if (ids.filter(id => s.mod.controleer(geheim, id)).length !== 1) fout(`${waar}: niet precies één goed antwoord`);
      const goed = JSON.stringify(publiek.opties.find(o => o.id === geheim.goedId).item);
      if (s.soort !== 'vreemd' && publiek.opties.filter(o => JSON.stringify(o.item) === goed).length !== 1) fout(`${waar}: het goede plaatje staat er twee keer`);
    }
    // Hints mogen het antwoord niet letterlijk geven.
    for (let h = 0; h < s.mod.maxHints; h++) { const hint = s.mod.hint(geheim, h); if (!hint || (!hint.sleutel && !hint.tekst)) fout(`${waar}: hint ${h + 1} ontbreekt`); if (hint && hint.weg && hint.weg.includes(geheim.goedId)) fout(`${waar}: de hint haalt het goede antwoord weg`); }
  }
}
// De goede knop mag niet steeds op dezelfde plek of met dezelfde id staan.
{
  const s = soortVan('rijtjes', 1), plekken = new Set(), ids = new Set();
  for (let i = 0; i < 80; i++) { const p = s.mod.maak(1, i * 31 + 5, {}); plekken.add(p.publiek.opties.findIndex(o => o.id === p.geheim.goedId)); ids.add(p.geheim.goedId); }
  if (plekken.size < 4 || ids.size < 4) fout('de goede knop is te voorspellen');
}
console.log(fouten ? `Raadsels: ${fouten} fout(en) in ${aantal} puzzels.` : `Raadsels: in orde (${aantal} puzzels gecontroleerd).`);
process.exit(fouten ? 1 : 0);
