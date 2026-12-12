// Test voor beweging en afspelen in de Stripmaker. Geen npm-pakketten nodig.
//   node tools/test-anim.js
// De rooktest draait deze test ook.
'use strict';
const path = require('path');
const PUB = path.join(__dirname, '..', 'apps', 'strip', 'public');
global.window = global;
global.fetch = () => Promise.reject(new Error('geen netwerk in de test'));
// Alles laden zoals de pagina dat doet: de tekeningen, de pakketten (die tekeningen toevoegen) en dan anim.js.
const fs = require('fs');
for (const f of ['art.js', 'music.js', 'sfx.js', 'pakketten/pakket.js']) require(path.join(PUB, f));
for (const f of fs.readdirSync(path.join(PUB, 'pakketten')).sort()) if (f !== 'pakket.js' && f.endsWith('.js')) require(path.join(PUB, 'pakketten', f));
for (const f of ['anim.js', 'beweegpad.js', 'beweegkeuze.js']) require(path.join(PUB, f));
const { ANIM, ART, Beweegpad, Beweegkeuze } = global;
const nl = JSON.parse(fs.readFileSync(path.join(PUB, '..', 'locales', 'nl.json'), 'utf8')).strip;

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

// ---------- zelf een eindpunt kiezen, onderweg bewegen en starten bij een wolkje ----------
{
  const maat = { w: 400, h: 200 }, route = { x: .75, y: .25, tempo: 1 };
  const auto = { id: 'auto', type: 'object', kind: 'auto', x: 80, y: 120, w: 100, h: 50, route };
  const links = { dx: -90, dy: 2 }, rechts = { dx: 90, dy: -2 };
  const dier = { type: 'animal', kind: 'hond' };
  check('een auto en een hond kijken onderweg in de juiste richting zonder het origineel te veranderen',
    Beweegpad.onderweg(auto, links).flip && !Beweegpad.onderweg(auto, rechts).flip &&
    !Beweegpad.onderweg(dier, links).flip && Beweegpad.onderweg(dier, rechts).flip && !auto.flip && !dier.flip);
  const rand = Beweegpad.bestemming(auto, maat, -1, 2, 99);
  check('route blijft in het vak en een onbekend tempo wordt gewoon', rand.x === .125 && rand.y === .875 && rand.tempo === 1);
  const draai = Beweegpad.bestemming({ ...auto, rot: 90 }, maat, 1, 0);
  check('de randen houden rekening met draaien', draai.x === .9375 && draai.y === .25);
  const groot = Beweegpad.bestemming({ ...auto, w: 500, h: 250 }, maat, 0, 0);
  check('een te groot plaatje komt in het midden', groot.x === .5 && groot.y === .5);
  const ritten = [0, 1, 2].map(tempo => Beweegpad.reis({ ...auto, route: { ...route, tempo } }, maat));
  check('elk tempo eindigt op hetzelfde punt', ritten.every(r => r.dx === 220 && r.dy === -70));
  check('langzaam duurt langer dan gewoon en snel', ritten[0].duur > ritten[1].duur && ritten[1].duur > ritten[2].duur && ritten[2].duur > 0);
  check('een oude strip of een onvolledige route krijgt geen reis', !Beweegpad.reis({}, maat) && !Beweegpad.reis({ ...auto, route: { x: .5 } }, maat));

  const oud = { ...auto, anim: ['rijd', 'tril', 'wielen'] }, origineel = JSON.stringify(oud);
  check('een route vervangt rijden, behoudt trillen en verdubbelt de wielen niet', Beweegpad.onderweg(oud).anim.join() === 'tril,wielen');
  check('de route voegt automatisch wielen, benen of een staart toe', Beweegpad.onderweg(auto).anim.includes('wielen')
    && Beweegpad.onderweg({ type: 'person' }).anim.includes('loop') && Beweegpad.onderweg({ type: 'animal', kind: 'vis' }).anim.includes('kwispel'));
  const wolk = { id: 'hoi', type: 'bubble', text: 'Hoi!' };
  const hond = { id: 'hond', type: 'animal', kind: 'hond', anim: ['kwispel'], wanneer: wolk.id };
  const bal = { id: 'bal', type: 'object', kind: 'voetbal', anim: ['stuiter'], wanneer: 'na' };
  const vak = { items: [auto, wolk, hond, bal] }, voor = JSON.stringify(vak);
  const acties = Beweegpad.acties(vak, maat);
  check('de acties houden hun volgorde en hun startmoment', acties.map(a => a.id + '/' + a.wanneer).join() === 'auto/nu,hond/hoi,bal/na');
  check('de route duurt tot aankomst', acties[0]?.duur === ritten[1].duur);
  check('een verdwenen of leeg wolkje blokkeert geen beweging', [[], [{ ...wolk, text: ' ' }]].every(rest =>
    Beweegpad.acties({ items: [hond, ...rest] }, maat)[0]?.wanneer === 'nu'));
  check('een wolkje kan niet op zichzelf wachten', Beweegpad.acties({ items: [{ ...wolk, anim: ['tril'], wanneer: wolk.id }] }, maat)[0]?.wanneer === 'nu');
  check('afspelen laat de opgeslagen bewegingen en bestemming intact', JSON.stringify(oud) === origineel && JSON.stringify(vak) === voor && !auto.anim);
}

// ---------- de eerste tegels passen bij het ding en werken ook met een eigen route ----------
{
  // De kiezer gebruikt voor spullen dezelfde tekening als de editor, hier zonder diens cache.
  global.getArt = it => ART.object(it.kind, it.color, it.opt);
  const auto = { type: 'object', kind: 'auto' }, raket = { type: 'object', kind: 'raket', opt: { vuur: 'uit' } };
  const keuze = (it, id) => Beweegkeuze.sets(it).find(s => s.id === id);
  check('rijden draait de wielen en botsen is apart te kiezen', keuze(auto, 'rijden')?.anim.join() === 'rijd,wielen' && keuze(auto, 'bots')?.anim.includes('bots'));
  const start = keuze(raket, 'lanceer');
  check('opstijgen zet de vlam aan zonder het voorbeeld op te slaan', start?.anim.join() === 'stijg,tril,vlammen' && start.opt?.vuur === 'aan' && raket.opt.vuur === 'uit');
  const groet = keuze({ type: 'person', p: {} }, 'begroet');
  check('begroeten heft de arm en knippert', groet?.pose === 'zwaaien' && groet.anim.join() === 'zwaai,knipper');
  const hond = { type: 'animal', kind: 'hond' }, draak = { type: 'animal', kind: 'draak' };
  check('de blije hond springt en kwispelt', keuze(hond, 'blij')?.anim.join() === 'hup,kwispel');
  check('de draak spuwt vuur en de hond niet', keuze(draak, 'vuurspuw')?.anim.includes('vuurspuw') && !keuze(hond, 'vuurspuw'));
  const dingen = [...ART.OBJECTS.map(o => ({ type: 'object', kind: o.id })), ...ART.ANIMALS.map(a => ({ type: 'animal', kind: a.id })),
    ...Object.keys(ART.POSES).map(pose => ({ type: 'person', p: { pose } })), { type: 'image' }, { type: 'draw' }, { type: 'text' }, { type: 'bubble' }];
  for (const it of dingen) {
    const naam = it.kind || it.p?.pose || it.type;
    const sets = Beweegkeuze.sets(it);
    check(`${naam}: voorbeelden zijn beschikbaar en uniek`, sets.length > 0 && sets.length === new Set(sets.map(s => s.id)).size);
    for (const s of sets) {
      check(`${naam}: voorbeeld '${s.id}' mist een naam`, !!(s.los ? nl.anim : nl.beweegkeuze)[s.id]);
      check(`${naam}: bewegingen van '${s.id}' verdringen elkaar`, s.anim.reduce(ANIM.zet, []).join() === s.anim.join());
    }
    const metPad = Beweegkeuze.sets({ ...it, route: { x: .5, y: .5 } });
    check(`${naam}: een eigen route houdt passende keuzes over`, metPad.length > 0 && metPad.every(s => !s.anim.some(Beweegpad.pad)));
    check(`${naam}: wat onderweg vanzelf beweegt is geen extra voorbeeld`, !metPad.some(s => s.los && Beweegpad.onderweg(it).anim.includes(s.id)));
  }
  console.log(`  Routes, startmomenten en voorbeelden voor ${dingen.length} dingen en houdingen nagekeken.`);
}

// ---------- bewegen: elke tekening heeft een regel, en alles wat genoemd wordt bestaat ----------
{
  const ids = Object.keys(ANIM.LIJST);
  // 1. Elk spul en elk dier (ook uit de pakketten) staat in de tabel, desnoods met een lege lijst.
  const nodig = [...ART.OBJECTS.map(o => 'o:' + o.id), ...ART.ANIMALS.map(a => 'a:' + a.id), 'p', 'i', 'd',
    ...['spraak', 'denk', 'roep', 'fluister', 'verteller'].map(k => 'w:' + k), ...['gewoon', 'vet', 'knal'].map(k => 't:' + k)];
  for (const k of nodig) check(`'${k}' heeft geen regel in PAST (anim.js): zet erbij wat past, of een lege lijst`, Array.isArray(ANIM.PAST[k]));
  // 2. Geen regels voor tekeningen die niet (meer) bestaan, en geen onbekende bewegingen.
  for (const [k, lijst] of Object.entries(ANIM.PAST)) {
    check(`PAST heeft een regel voor '${k}', maar die tekening bestaat niet`, nodig.includes(k));
    for (const id of lijst) check(`PAST['${k}'] noemt de onbekende beweging '${id}'`, ids.includes(id));
    check(`PAST['${k}'] heeft twee bewegingen dubbel`, new Set(lijst).size === lijst.length);
  }
  for (const id of ANIM.GEK) check(`GEK noemt de onbekende beweging '${id}'`, ids.includes(id));
  // 3. Elke beweging en elk weer heeft een naam (locales) en opmaak (CSS).
  for (const id of ids) {
    check(`beweging '${id}' heeft geen naam in nl.json (strip.anim.${id})`, typeof nl.anim[id] === 'string');
    check(`beweging '${id}' heeft geen opmaak in ANIM.CSS`, ANIM.CSS.includes('.a-' + id + ' '));
    check(`beweging '${id}' heeft een onbekende laag`, ['pad', 'hop', 'kantel', 'maat', 'licht', 'arm', 'been', 'hoofd', 'oog', 'staart'].includes(ANIM.LIJST[id].laag) || ANIM.LIJST[id].laag === 'd:' + id);
  }
  for (const id of ANIM.WEER) {
    check(`weer '${id}' heeft geen naam in nl.json (strip.weer.${id})`, typeof nl.weer[id] === 'string');
    check(`weer '${id}' tekent niets`, ANIM.weer([id], 400, 300, {}).length > 100 && ANIM.weer([id], 400, 300, { beweeg: true }).includes('a-w-' + id));
    check(`weer '${id}' beweegt in een stilstaand plaatje`, !ANIM.weer([id], 400, 300, {}).includes('class="a-w '));
  }
  // 4. Kiezen: per laag één beweging, nog een tik zet hem uit, en wat samen kan blijft samen.
  const zelfde = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  check('zet: aan', zelfde(ANIM.zet(undefined, 'zweef'), ['zweef']));
  check('zet: uit', zelfde(ANIM.zet(['zweef'], 'zweef'), []));
  check('zet: zelfde laag vervangt', zelfde(ANIM.zet(['zweef', 'klop'], 'stuiter'), ['klop', 'stuiter']));
  check('zet: andere lagen blijven', zelfde(ANIM.zet(['rijd', 'tril'], 'klop'), ['rijd', 'tril', 'klop']));
  check('zet: een beweging met twee lagen maakt beide vrij', zelfde(ANIM.zet(['zweef', 'wiebel', 'klop'], 'dobber'), ['klop', 'dobber']));
  check('zet: onbekende beweging uit een oude strip verdwijnt', zelfde(ANIM.zet(['bestaatniet', 'klop'], 'zweef'), ['klop', 'zweef']));
  // 5. Elk ding krijgt keuzes, en 'past' en 'gek' overlappen niet.
  for (const it of [{ type: 'object', kind: 'auto' }, { type: 'animal', kind: 'vis' }, { type: 'person' }, { type: 'bubble', kind: 'roep' }, { type: 'text', style: 'knal' }, { type: 'image' }, { type: 'draw' }, { type: 'object', kind: 'bestaat-niet' }]) {
    const v = ANIM.voor(it);
    check(`voor(${JSON.stringify(it)}) geeft geen keuzes`, v.past.length + v.gek.length >= ANIM.GEK.length && !v.past.some(id => v.gek.includes(id)));
  }
  // 6. De maten: een gespiegeld ding rijdt de andere kant op; zonder bewegingen geen klassen.
  const m = ANIM.maten({ id: 'x', x: 100, y: 100, w: 60, h: 80 }, { w: 400, h: 300 }, 0), ms = ANIM.maten({ id: 'x', x: 100, y: 100, w: 60, h: 80, flip: true }, { w: 400, h: 300 }, 0);
  check('maten: rijden van links naar rechts', /--r0:-150px;--r1:350px/.test(m), m);
  check('maten: gespiegeld rijdt terug', /--r0:350px;--r1:-150px/.test(ms), ms);
  check('klassen', ANIM.klassen({ anim: ['zweef', 'bestaatniet', 'klop'] }) === 'a-zweef a-klop' && ANIM.klassen({}) === '');
  console.log(`  ${nodig.length} tekeningen en soorten hebben een regel, ${ids.length} bewegingen, ${ANIM.WEER.length} soorten weer.`);
}

// ---------- bewegende delen: wielen, vlammen, lampjes, wolken in een achtergrond ----------
{
  // Elke tekening in al zijn opties (bij heel veel opties: elke optie apart en per tweetal).
  const varianten = o => {
    const opts = (o.opts || []).map(([k, , ch]) => [k, /^zit/.test(k) ? ch.slice(0, 2).map(c => c[0]) : ch.map(c => c[0])]);
    let lijst = [{}];
    if (opts.reduce((a, [, ch]) => a * ch.length, 1) <= 300) for (const [k, ch] of opts) lijst = lijst.flatMap(c => ch.map(v => ({ ...c, [k]: v })));
    else for (const [k, ch] of opts) for (const v of ch) { lijst.push({ [k]: v }); for (const [k2, ch2] of opts) if (k2 !== k) lijst.push({ [k]: v, [k2]: ch2[ch2.length - 1] }); }
    return lijst;
  };
  const ALLE = { ...ANIM.DEEL, ...ANIM.LIJF }, lijfDeel = d => Object.values(ANIM.LIJF).some(l => l.includes(d));
  const bij = d => Object.keys(ALLE).filter(id => ALLE[id].includes(d));
  const gevonden = {}; let stukjes = 0;
  const kijk = (sleutel, svg) => {
    const set = gevonden[sleutel] = gevonden[sleutel] || new Set();
    for (const m of svg.matchAll(/<g class="d-([a-z0-9]+)( d-x-([a-z]+))?"([^>]*)>/g)) {
      stukjes++;
      if (m[1] === 'x') { // een extraatje: alleen te zien als dat deel beweegt
        check(`${sleutel}: een extraatje (d-x) is ook te zien als er niets beweegt`, m[4].includes('display="none"'));
        check(`${sleutel}: extraatje d-x-${m[3]} hoort bij een onbekende knop`, !!ALLE[m[3]] && ANIM.CSS.includes('.d-x-' + m[3]));
        if (ANIM.DEEL[m[3]] || (ANIM.LIJF[m[3]] && sleutel[0] !== 'o')) set.add(m[3]);
        continue;
      }
      const ids = bij(m[1]);
      check(`${sleutel}: het stukje d-${m[1]} hoort bij geen enkele knop (ANIM.DEEL of ANIM.LIJF)`, ids.length > 0);
      if (lijfDeel(m[1]) && sleutel[0] === 'o') continue; // iemand die in een voertuig zit: die beweegt daar niet los
      for (const id of ids) set.add(id);
    }
  };
  for (const o of ART.OBJECTS) for (const v of varianten(o)) kijk('o:' + o.id, ART.object(o.id, undefined, v).svg);
  for (const sc of ART.SCENES) kijk('s:' + sc.id, ART.scene(sc.id));
  // Personen in elke houding (ook die uit pakketten) en dieren in elke houding.
  for (const pp of ART.PEOPLE) for (const pose of Object.keys(ART.POSES)) kijk('p', ART.person({ ...pp.p, pose }).svg);
  for (const a of ART.ANIMALS) for (const pose of ['', ...ART.ANIMAL_POSES.map(x => x[0])]) kijk('a:' + a.id, ART.animal(a.id, 'blij', undefined, pose).svg);
  for (const a of ART.ANIMALS) check(`dier '${a.id}' heeft geen regel in ANIM.ONDERDELEN`, Array.isArray(ANIM.ONDERDELEN['a:' + a.id]));
  for (const [id, delen] of Object.entries(ANIM.LIJF)) for (const d of delen) check(`lijfdeel d-${d} (${id}) heeft geen opmaak`, new RegExp(`\\.a-${id}[^{]* \\.d-${d} \\{`).test(ANIM.CSS));
  const lijf = (it, a) => ANIM.voor(it, a.svg).deel.join(',');
  check('een persoon kan lopen, zwaaien, juichen, knikken en knipperen', lijf({ type: 'person' }, ART.person({ ...ART.PEOPLE[0].p })) === 'loop,zwaai,juich,knik,knipper');
  check('een hond kwispelt; zwaaien alleen in de houding Zwaaien', lijf({ type: 'animal', kind: 'hond' }, ART.animal('hond')) === 'kwispel,loop,knik' && lijf({ type: 'animal', kind: 'hond' }, ART.animal('hond', 'blij', undefined, 'zwaaien')) === 'kwispel,loop,knik,zwaai');
  check('zwaaien en juichen kunnen niet samen, lopen en zwaaien wel', JSON.stringify(ANIM.zet(['loop', 'zwaai', 'knik'], 'juich')) === '["loop","knik","juich"]');
  // De lijst per tekening klopt precies met wat er getekend wordt.
  for (const [sleutel, set] of Object.entries(gevonden)) {
    const lijst = ANIM.ONDERDELEN[sleutel] || [];
    for (const id of set) check(`${sleutel} heeft het bewegende deel '${id}', maar dat staat niet in ANIM.ONDERDELEN`, lijst.includes(id));
    for (const id of lijst) check(`ANIM.ONDERDELEN['${sleutel}'] noemt '${id}', maar geen enkele optie van de tekening heeft dat deel`, set.has(id));
  }
  for (const sleutel of Object.keys(ANIM.ONDERDELEN)) check(`ANIM.ONDERDELEN['${sleutel}'] hoort bij een tekening die niet bestaat`, !!gevonden[sleutel]);
  // Elk deel heeft opmaak, en elke opmaak verwijst naar een beweging die bestaat.
  for (const [id, delen] of Object.entries(ANIM.DEEL)) for (const d of delen) check(`deel d-${d} (${id}) heeft geen opmaak`, ANIM.CSS.includes(`.a-${id} .d-${d}, .a-plek .d-${d} {`));
  for (const m of ANIM.CSS.matchAll(/animation: ([a-z0-9-]+) /g)) if (m[1] !== 'none') check(`opmaak verwijst naar @keyframes ${m[1]} die niet bestaat`, ANIM.CSS.includes('@keyframes ' + m[1] + ' '));
  // Alleen de delen die er nu in zitten krijgen een knop.
  const knoppen = (kind, opt) => ANIM.voor({ type: 'object', kind }, ART.object(kind, undefined, opt).svg).deel.join(',');
  check('een gewone auto heeft geen zwaailicht', knoppen('auto', {}) === 'wielen', knoppen('auto', {}));
  check('een politieauto heeft een zwaailicht', knoppen('auto', { soort: 'politie' }) === 'wielen,zwaailicht', knoppen('auto', { soort: 'politie' }));
  check('een kaars die uit is heeft geen vlam', knoppen('kaars', { vlam: 'uit' }) === '' && knoppen('kaars', {}) === 'vlammen,licht');
  check('delen kunnen samen met gewone bewegingen', JSON.stringify(ANIM.zet(['rijd', 'tril', 'wielen'], 'zwaailicht')) === '["rijd","tril","wielen","zwaailicht"]');
  check('plekKan', ANIM.plekKan('zee') && !ANIM.plekKan('klas') && !ANIM.plekKan('bestaat-niet'));
  const metDelen = Object.values(gevonden).filter(s => s.size).length;
  console.log(`  ${Object.keys(gevonden).length} tekeningen en achtergronden nagekeken in al hun opties: ${metDelen} hebben bewegende delen (${stukjes} stukjes).`);
}

if (fouten) { console.log(`Beweging: ${fouten} fout(en).`); process.exit(1); }
console.log('Beweging: in orde.');
