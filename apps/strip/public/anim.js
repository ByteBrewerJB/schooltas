/* Stripmaker – beweging en afspelen.
   Dit bestand weet wat er in een strip kan bewegen en in welke volgorde een vakje wordt afgespeeld.
   Het gebruikt niets van app.js, zodat het ook in Node te testen is (tools/test-anim.js) en mee kan in het
   losse filmpje (daar zorgt het voor de opmaak van de bewegingen).

   Bewegen staat standaard uit. Het kind kiest het zelf: per strip (strip.beweeg) en per ding (it.anim = ['zweef', ...]).
   Weer in een vakje staat in vakje.weer = ['sneeuw', ...]. Zonder bewegen zie je het weer als stilstaand plaatje.

   ANIM.beurten(vakje)       -> de wolkjes en knalwoorden van een vakje in leesvolgorde, met wie er praat en
                                met welke stem: [{ id, soort: 'wolk' | 'tekst', tekst, wie, stem: { hoog, snel, zacht } }]
   ANIM.LIJST                -> alle bewegingen: { id: { laag, ook } } (namen staan in locales: strip.anim.<id>)
   ANIM.voor(ding)           -> { past: [...], gek: [...] }: wat bij dit ding past, en wat elk ding kan
   ANIM.zet(lijst, id)       -> de nieuwe lijst als je op een beweging tikt (aan of uit; per laag kan er één)
   ANIM.klassen(ding)        -> de CSS-klassen voor de bewegingen van een ding
   ANIM.maten(ding, vak)     -> de CSS-variabelen (grootte, hoe ver rijden, wanneer begonnen)
   ANIM.weer(lijst, w, h, o) -> de svg van het weer in een vakje (o.beweeg: bewegend of stil, o.zaad, o.groot)
   ANIM.WEER                 -> de soorten weer
   ANIM.stijl()              -> zet de opmaak (ANIM.CSS) één keer in de pagina

   Een nieuwe tekening (spul of dier) krijgt een regel in PAST hieronder: de test faalt als die ontbreekt. */
(function () {
'use strict';

// ---------- leesvolgorde ----------
// Een strip lees je van boven naar beneden en in een rij van links naar rechts. Wolkjes die ongeveer
// even hoog staan horen bij dezelfde rij.
function leesvolgorde(items) {
  const lijst = items.slice().sort((a, b) => (a.y - b.y) || (a.x - b.x)), rijen = [];
  for (const it of lijst) {
    const rij = rijen[rijen.length - 1];
    if (rij && Math.abs(it.y - rij.y) < Math.min(it.h, rij.h) * 0.45) rij.items.push(it);
    else rijen.push({ y: it.y, h: it.h, items: [it] });
  }
  return rijen.flatMap(r => r.items.sort((a, b) => a.x - b.x));
}

// ---------- wie praat er ----------
// Het puntje van een wolkje wijst naar wie er praat: de persoon of het dier dat het dichtst bij het puntje staat.
function puntje(w) {
  if (!w.tail || w.kind === 'verteller') return null;
  const rx = w.w / 2 - 3, ry = w.h / 2 - 3;
  if (Math.hypot(w.tail.x / rx, w.tail.y / ry) <= 1.08) return null; // het puntje zit nog in het wolkje
  const a = (w.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [w.x + w.tail.x * c - w.tail.y * s, w.y + w.tail.x * s + w.tail.y * c];
}
function afstand(p, it) { // van een punt tot de rand van een ding (0 = erin)
  const dx = Math.max(Math.abs(p[0] - it.x) - it.w / 2, 0), dy = Math.max(Math.abs(p[1] - it.y) - it.h / 2, 0);
  return Math.hypot(dx, dy);
}
function spreker(w, items) {
  const p = puntje(w); if (!p) return null;
  let beste = null, bd = Infinity;
  for (const it of items) {
    if (it.type !== 'person' && it.type !== 'animal') continue;
    const d = afstand(p, it); if (d < bd && d <= Math.max(it.w, it.h) * 0.45) { bd = d; beste = it; }
  }
  return beste;
}

// ---------- stemmen ----------
// De computer heeft maar één stem per taal. Door hoger of lager te praten klinkt toch iedereen anders.
const DIERSTEM = { robot: 0.5, monster: 0.55, draak: 0.6, beer: 0.7, leeuw: 0.7, dino: 0.7, hond: 1.2, kat: 1.6, konijn: 1.7, pinguin: 1.5, uil: 1.1, vogel: 1.9, vis: 1.8, spook: 1.6, alien: 1.9 };
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function stemVan(wie) {
  if (!wie) return 1.15;
  if (wie.type === 'animal') return DIERSTEM[wie.kind] || 1.5;
  const voor = window.ART && wie.preset ? ART.PEOPLE.find(p => p.id === wie.preset) : null;
  const kind = voor ? voor.k < 1 : true, n = (hash(wie.preset || JSON.stringify(wie.p || {})) % 7) / 20; // 0 tot 0,3
  return kind ? 1.3 + n : 0.75 + n;
}
function stem(w, wie) {
  if (w.kind === 'verteller') return { hoog: 1, snel: 0.9, zacht: 1 };
  const hoog = stemVan(wie);
  if (w.kind === 'fluister') return { hoog, snel: 0.9, zacht: 0.45 };
  if (w.kind === 'roep') return { hoog, snel: 1.05, zacht: 1 };
  if (w.kind === 'denk') return { hoog, snel: 0.85, zacht: 0.8 };
  return { hoog, snel: 1, zacht: 1 };
}

function beurten(vakje) {
  const items = (vakje && vakje.items) || [];
  const praat = items.filter(it => (it.type === 'bubble' || it.type === 'text') && String(it.text || '').trim());
  return leesvolgorde(praat).map(it => {
    if (it.type === 'text') return { id: it.id, soort: 'tekst', tekst: it.text };
    const wie = spreker(it, items);
    return { id: it.id, soort: 'wolk', tekst: it.text, wie: wie ? wie.id : null, stem: stem(it, wie) };
  });
}


/* ================= bewegingen ================= */
// Een ding zit in vijf groepen in elkaar (b0 t/m b4). Elke beweging gebruikt één laag, zodat bewegingen
// samen kunnen (rijden + trillen + kloppen) zonder elkaar in de weg te zitten:
//   pad (b0) = door het vakje, hop (b1) = op en neer, kantel (b2) = draaien, maat (b3) = groter en kleiner,
//   licht (b4) = aan en uit. 'ook' = een beweging die een tweede laag erbij gebruikt.
const LIJST = {
  zweef: { laag: 'hop' }, stuiter: { laag: 'hop' }, hup: { laag: 'hop' }, tril: { laag: 'hop' }, dobber: { laag: 'hop', ook: 'kantel' },
  wiebel: { laag: 'kantel' }, schommel: { laag: 'kantel' }, draai: { laag: 'kantel' },
  klop: { laag: 'maat' }, fonkel: { laag: 'maat' }, adem: { laag: 'maat' }, knal: { laag: 'maat' },
  flits: { laag: 'licht' }, bots: { laag: 'hop', ook: 'kantel' },
  rijd: { laag: 'pad' }, rol: { laag: 'pad', ook: 'kantel' }, vlieg: { laag: 'pad' }, drijf: { laag: 'pad' }, stijg: { laag: 'pad' }, val: { laag: 'pad' },
};
// Bewegende delen: een stukje van een tekening dat zelf beweegt (wielen draaien, een vlam flakkert). De tekening
// geeft die stukjes een naam (class="d-wiel", zie D in art.js); hier staat welke knop welke stukjes laat bewegen.
// Elke knop heeft een eigen laag: delen kunnen altijd samen, ook met de bewegingen hierboven.
const DEEL = {
  wielen: ['wiel'], zwaailicht: ['zwaai'], lampjes: ['lamp'], vlammen: ['vlam', 'vlamo'], licht: ['licht'], wapper: ['vlag'], waai: ['blad'],
  stralen: ['straal'], wijzers: ['wijzer', 'wijzer2'], druppel: ['drup'], bubbel: ['bel'], rook: ['pluim'], glinster: ['glim'],
  geluid: ['toon', 'noot', 'boem'], dans: ['dans'], golven: ['golf'], klap: ['klapl', 'klapr'],
  // alleen in achtergronden
  wolken: ['wolk'], sterren: ['ster'], zon: ['zon'], sneeuw: ['sneeuw'], regen: ['regen'], wieken: ['wiek'],
};
for (const [id, deel] of Object.entries(DEEL)) LIJST[id] = { laag: 'd:' + id, deel };
// Het lijf van personen en dieren: armen, benen en poten, het hoofd, de ogen en de staart (de namen komen uit
// person en animal in art.js; bij juichen doet de rechterarm ook mee). Zwaaien en juichen gebruiken allebei de armen, dus daarvan kan er één tegelijk.
const LIJF = {
  zwaai: ['armr'], juich: ['arml'], loop: ['beenl', 'beenr', 'pootv', 'poota', 'knie', 'elleboog'],
  knik: ['hoofd', 'blik', 'haar', 'oor'], knipper: ['lid'], kwispel: ['staart'], vuurspuw: ['vuur', 'vonken', 'vleugel'],
};
const LIJFLAAG = { zwaai: 'arm', juich: 'arm', loop: 'been', knik: 'hoofd', knipper: 'oog', kwispel: 'staart', vuurspuw: 'hoofd' };
for (const [id, deel] of Object.entries(LIJF)) LIJST[id] = { laag: LIJFLAAG[id], deel };
// Welke delen elke tekening heeft (in minstens één van zijn opties). Staat een tekening er niet in, dan heeft hij geen
// bewegende delen. De test (tools/test-anim.js) tekent alles en controleert dat deze lijst klopt, in beide richtingen.
// Bij een achtergrond (s:...) gaan alle delen samen aan met één knop: "de plek beweegt".
const ONDERDELEN = {
  'o:boom': ['waai'], 'o:appelboom': ['waai'], 'o:den': ['waai'], 'o:palm': ['waai'], 'o:steen': ['glinster'], 'o:huis': ['rook', 'licht'],
  'o:kasteel': ['wapper', 'licht'], 'o:lantaarn': ['licht'], 'o:auto': ['wielen', 'zwaailicht', 'licht'], 'o:bus': ['wielen'], 'o:fiets': ['wielen'],
  'o:raket': ['vlammen', 'glinster'], 'o:boot': ['wapper', 'golven'], 'o:vliegtuig': ['wielen'], 'o:ufo': ['lampjes', 'licht', 'glinster'],
  'o:skateboard': ['wielen'], 'o:ballon': ['dans'], 'o:cadeau': ['glinster'], 'o:taart': ['vlammen'], 'o:schatkist': ['glinster'],
  'o:zwaard': ['glinster', 'licht'], 'o:toverstaf': ['glinster'], 'o:telefoon': ['licht'], 'o:kampvuur': ['vlammen'], 'o:zon': ['stralen'],
  'o:maan': ['glinster'], 'o:wolk': ['stralen'], 'o:regenwolk': ['druppel'], 'o:bliksem': ['licht'], 'o:uitroep': ['dans'], 'o:vraag': ['dans'],
  'o:zzz': ['dans'], 'o:hartjes': ['dans'], 'o:zweet': ['druppel'], 'o:idee': ['licht'], 'o:glans': ['glinster'],
  'o:kerstboom': ['lampjes'], 'o:kaars': ['vlammen', 'licht'], 'o:rendier': ['licht'], 'o:vuurpijl': ['vlammen', 'glinster'],
  'o:vuurwerkfontein': ['vlammen', 'licht', 'glinster'], 'o:kinderchampagne': ['bubbel'], 'o:klok': ['wijzers', 'licht'], 'o:jaarballonnen': ['dans'],
  'o:publiek': ['klap', 'dans'], 'o:drumstel': ['geluid'], 'o:luidspreker': ['geluid'], 'o:rallyauto': ['wielen'], 'o:raceauto': ['wielen'], 'o:finishvlag': ['wapper'],
  'o:beker': ['glinster'], 'o:verjaardagstaart': ['vlammen'],
  's:heuvels': ['wolken'], 's:park': ['wolken', 'waai'], 's:zee': ['wolken', 'golven', 'wapper'], 's:strand': ['zon', 'wolken', 'golven'],
  's:straat': ['wolken', 'licht'], 's:bos': ['waai'], 's:bergen': ['waai', 'sneeuw'], 's:woestijn': ['zon'], 's:ruimte': ['sterren'],
  's:onderwater': ['waai', 'bubbel'], 's:nacht': ['sterren'], 's:kamer': ['stralen'], 's:boerderij': ['wolken', 'waai'], 's:speeltuin': ['wolken'],
  's:regen': ['regen'], 's:kasteelberg': ['wolken', 'wapper'], 's:jungle': ['waai'], 's:kerstkamer': ['vlammen', 'licht', 'lampjes'],
  's:sneeuwstraat': ['sneeuw', 'licht'], 's:vuurwerknacht': ['sterren', 'glinster'], 's:podium': ['licht'], 's:oefenkamer': ['geluid'],
  's:racebaan': ['wolken', 'dans', 'wapper', 'lampjes'], 's:dorpsstraat': ['wolken'], 's:stadsstraat': ['licht'], 's:snelweg': ['wolken'],
  's:polderweg': ['wolken', 'wieken', 'golven'], 's:kruispunt': ['wolken'],
  // personen (allemaal hetzelfde lijf) en dieren; zwaaien kan een dier alleen in de houding Zwaaien
  'p': ['loop', 'zwaai', 'juich', 'knik', 'knipper'],
  'a:hond': ['kwispel', 'loop', 'knik', 'zwaai'], 'a:kat': ['kwispel', 'loop', 'knik', 'zwaai'], 'a:konijn': ['loop', 'knik', 'zwaai'],
  'a:beer': ['loop', 'knik', 'zwaai'], 'a:leeuw': ['kwispel', 'loop', 'knik', 'zwaai'], 'a:vogel': ['loop', 'knik', 'zwaai'], 'a:uil': ['loop', 'knik', 'zwaai'],
  'a:pinguin': ['loop', 'knik', 'zwaai'], 'a:vis': ['kwispel', 'knik', 'zwaai'], 'a:dino': ['kwispel', 'loop', 'knik', 'zwaai'],
  'a:draak': ['vuurspuw', 'kwispel', 'loop', 'knik', 'zwaai'], 'a:robot': ['loop', 'knik', 'zwaai'], 'a:monster': ['knik', 'zwaai'], 'a:spook': ['knik', 'zwaai'],
  'a:alien': ['knik', 'zwaai'],
};
// Welke delen zitten er in deze tekening (svg)? Zo krijgt een politieauto wel een zwaailicht-knop en een gewone auto niet.
const heeftDeel = (svg, id) => (DEEL[id] || LIJF[id] || []).some(d => svg.includes(`class="d-${d}"`));
const delenIn = (sleutel, svg) => (ONDERDELEN[sleutel] || []).filter(id => svg === undefined || heeftDeel(String(svg), id));
// Kan deze achtergrond bewegen?
const plekKan = id => !!(ONDERDELEN['s:' + id] || []).length;
// Wat elk ding kan, hoe gek het ook is (een dansend huis mag).
const GEK = ['wiebel', 'stuiter', 'zweef', 'draai', 'klop'];
// Wat er bij een tekening past. Sleutels: o:<spul>, a:<dier>, p (personen), w:<wolkje>, t:<tekststijl>, i (foto), d (eigen tekening).
// Een lege lijst betekent: niets bijzonders, alleen de gekke bewegingen.
const PAST = {
  // natuur
  'o:boom': ['wiebel'], 'o:appelboom': ['wiebel'], 'o:den': ['wiebel'], 'o:palm': ['wiebel'], 'o:bloem': ['wiebel', 'adem'], 'o:struik': ['wiebel', 'tril'],
  'o:paddenstoel': ['adem', 'wiebel', 'stuiter'], 'o:steen': [], 'o:cactus': ['wiebel'],
  // gebouwen en meubels
  'o:huis': [], 'o:kasteel': [], 'o:tent': ['wiebel', 'tril'], 'o:bank': [], 'o:tafel': [], 'o:hek': [], 'o:lantaarn': ['flits'],
  // voertuigen
  'o:auto': ['rijd', 'bots', 'tril'], 'o:bus': ['rijd', 'bots', 'tril'], 'o:fiets': ['rijd', 'bots'], 'o:raket': ['stijg', 'tril', 'zweef'], 'o:boot': ['dobber', 'drijf'],
  'o:vliegtuig': ['vlieg', 'zweef'], 'o:ufo': ['zweef', 'vlieg', 'wiebel'], 'o:skateboard': ['rijd', 'bots'], 'o:rallyauto': ['rijd', 'bots', 'tril'], 'o:raceauto': ['rijd', 'bots', 'tril'],
  // spelen en eten
  'o:voetbal': ['stuiter', 'rol', 'draai'], 'o:strandbal': ['stuiter', 'rol', 'zweef'], 'o:ballon': ['zweef', 'schommel', 'stijg'], 'o:cadeau': ['stuiter', 'tril', 'wiebel'],
  'o:taart': [], 'o:ijsje': ['wiebel'], 'o:appel': ['val', 'stuiter', 'rol'], 'o:pizza': ['draai'], 'o:schatkist': ['fonkel', 'tril'], 'o:zwaard': ['fonkel', 'wiebel'],
  'o:toverstaf': ['fonkel', 'wiebel'], 'o:boek': [], 'o:paraplu': ['zweef', 'wiebel'], 'o:telefoon': ['tril'], 'o:kampvuur': ['adem'],
  // lucht en weer
  'o:zon': ['klop', 'fonkel'], 'o:maan': ['zweef', 'fonkel'], 'o:wolk': ['drijf', 'zweef'], 'o:regenwolk': ['drijf', 'zweef'], 'o:ster': ['fonkel', 'val', 'draai'],
  'o:hart': ['klop', 'zweef'], 'o:regenboog': ['fonkel'], 'o:bliksem': ['flits', 'tril'],
  // effecten
  'o:uitroep': ['stuiter', 'klop', 'tril'], 'o:vraag': ['wiebel', 'klop'], 'o:zzz': ['zweef', 'stijg'], 'o:hartjes': ['klop', 'zweef', 'stijg'], 'o:duizelig': ['draai'],
  'o:zweet': ['tril', 'val'], 'o:snel': ['tril', 'flits'], 'o:idee': ['klop', 'flits', 'fonkel'], 'o:muziek': ['zweef', 'wiebel'], 'o:knal': ['knal', 'flits', 'tril'],
  'o:stof': ['adem', 'stijg'], 'o:boos': ['tril', 'klop'], 'o:glans': ['fonkel'],
  // kerst en oud en nieuw
  'o:kerstboom': ['fonkel', 'wiebel'], 'o:cadeaus': ['stuiter', 'tril'], 'o:sneeuwpop': ['wiebel', 'adem'], 'o:kerstbal': ['schommel', 'fonkel'], 'o:kaars': [],
  'o:kerstkrans': ['schommel'], 'o:rendier': ['hup', 'wiebel', 'adem'], 'o:oliebollen': [], 'o:appelflap': [], 'o:vuurpijl': ['stijg', 'tril'],
  'o:vuurwerkfontein': ['tril', 'flits'], 'o:kinderchampagne': ['tril'], 'o:klok': ['schommel', 'tril'], 'o:jaarballonnen': ['zweef', 'schommel'],
  // muziek
  'o:drumstel': ['tril'], 'o:drumstokken': ['tril', 'wiebel'], 'o:drumkruk': [], 'o:bekken': ['tril', 'wiebel'], 'o:gitaar': ['wiebel'], 'o:microfoon': ['wiebel'],
  'o:keyboard': ['tril'], 'o:versterker': ['tril'], 'o:luidspreker': ['klop', 'tril'], 'o:publiek': ['hup', 'tril'],
  // racen en verjaardag
  'o:finishvlag': ['wiebel'], 'o:beker': ['fonkel', 'stuiter'], 'o:verjaardagstaart': [],
  // dieren en wezens
  'a:hond': ['hup', 'adem', 'wiebel'], 'a:kat': ['adem', 'hup', 'wiebel'], 'a:konijn': ['hup', 'stuiter', 'adem'], 'a:beer': ['adem', 'wiebel', 'hup'],
  'a:leeuw': ['adem', 'tril', 'hup'], 'a:vogel': ['vlieg', 'zweef', 'hup'], 'a:uil': ['zweef', 'adem', 'vlieg'], 'a:pinguin': ['wiebel', 'hup', 'adem'],
  'a:vis': ['drijf', 'zweef', 'wiebel'], 'a:dino': ['hup', 'adem', 'tril'], 'a:draak': ['vlieg', 'zweef', 'adem'], 'a:robot': ['tril', 'wiebel', 'hup'],
  'a:monster': ['hup', 'tril', 'adem'], 'a:spook': ['zweef', 'drijf', 'wiebel'], 'a:alien': ['zweef', 'hup', 'wiebel'],
  // personen
  'p': ['hup', 'adem', 'wiebel'],
  // wolkjes, tekst, foto's en eigen tekeningen
  'w:spraak': [], 'w:denk': ['zweef'], 'w:roep': ['tril', 'klop'], 'w:fluister': [], 'w:verteller': [],
  't:knal': ['knal', 'tril', 'flits'], 't:vet': ['klop'], 't:gewoon': [],
  'i': [], 'd': ['tril'],
};
function sleutelVan(it) {
  if (!it) return '';
  if (it.type === 'object') return 'o:' + it.kind;
  if (it.type === 'animal') return 'a:' + it.kind;
  if (it.type === 'person') return 'p';
  if (it.type === 'bubble') return 'w:' + (it.kind || 'spraak');
  if (it.type === 'text') return 't:' + (it.style || 'gewoon');
  if (it.type === 'image') return 'i';
  if (it.type === 'draw') return 'd';
  return '';
}
// svg = de tekening van dit ding zoals hij nu is (met zijn opties): alleen de delen die erin zitten krijgen een knop.
function voor(it, svg) {
  const past = (PAST[sleutelVan(it)] || []).filter(id => LIJST[id]);
  return { deel: delenIn(sleutelVan(it), svg), past, gek: GEK.filter(id => !past.includes(id)) };
}
const lagen = id => { const a = LIJST[id]; return a ? [a.laag, a.ook].filter(Boolean) : []; };
// Tik op een beweging: stond hij aan, dan gaat hij uit. Anders gaat hij aan en gaat uit wat dezelfde laag gebruikt.
function zet(lijst, id) {
  const nu = (lijst || []).filter(x => LIJST[x]);
  if (!LIJST[id]) return [];
  if (nu.includes(id)) return nu.filter(x => x !== id);
  const bezet = lagen(id);
  return nu.filter(x => !lagen(x).some(l => bezet.includes(l))).concat(id);
}
const actief = it => ((it && it.anim) || []).filter(id => LIJST[id]);
const klassen = it => actief(it).map(id => 'a-' + id).join(' ');
const r1 = n => Math.round(n * 10) / 10;
// De maten die de opmaak nodig heeft. vak = { w, h } van het vakje; nu = seconden (om na opnieuw tekenen door te lopen).
function maten(it, vak, nu) {
  const w = it.w || 100, h = it.h || 100, x = it.x || 0, y = it.y || 0, vw = (vak && vak.w) || 400, vh = (vak && vak.h) || 300;
  const links = -(x + w / 2 + 20), rechts = vw - x + w / 2 + 20, fase = (hash(it.id || '') % 400) / 100;
  // rijden gaat in de kijkrichting: een gespiegeld ding rijdt naar links
  return `--s:${r1(h)}px;--pw:${r1(vw)}px;--r0:${r1(it.flip ? rechts : links)}px;--r1:${r1(it.flip ? links : rechts)}px;--rt:${r1(Math.max(2.5, (vw + w) / (vw * 0.28)))}s;`
    + `--richting:${it.flip ? -1 : 1};--blikrichting:${['hond', 'kat', 'leeuw'].includes(it.kind) ? -1 : 1};`
    + `--u0:${r1(vh - y + h / 2 + 20)}px;--u1:${r1(-(y + h / 2 + 20))}px;--ad:-${r1(((nu || 0) + fase) % 3600)}s`;
}

/* ================= weer ================= */
const WEER = ['sneeuw', 'regen', 'sterren', 'blaadjes', 'bubbels', 'confetti'];
function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ster4(cx, cy, r) { let d = ''; for (let i = 0; i < 8; i++) { const a = (i * 45 - 90) * Math.PI / 180, rr = i % 2 ? r * 0.3 : r; d += (i ? 'L' : 'M') + r1(cx + rr * Math.cos(a)) + ',' + r1(cy + rr * Math.sin(a)); } return d + 'Z'; }
// Elk deeltje heeft een plek in zijn baan (p, van 0 tot 1). Stil: daar getekend. Bewegend: de baan loopt, begonnen op p.
function weer(lijst, w, h, o = {}) {
  const soorten = (lijst || []).filter(id => WEER.includes(id)); if (!soorten.length) return '';
  const u = Math.min(w, h) / 100 * (o.groot || 1), beweeg = !!o.beweeg; let s = ''; // groot: voor een klein voorbeeld in de zijbalk
  for (const soort of soorten) {
    const R = rng((o.zaad || 1) * 31 + WEER.indexOf(soort) * 977 + 5);
    const deel = (vorm, x, duur, p, valt, extra = '') => {
      const y = valt > 0 ? -0.06 * h + p * 1.12 * h : 1.06 * h - p * 1.12 * h; // valt = 1 omlaag, -1 omhoog
      return beweeg ? `<g class="a-w a-w-${soort}" style="--wt:${r1(duur)}s;--wd:-${r1(p * duur)}s;--wh:${r1(1.12 * h * valt)}px;${extra}" transform="translate(${r1(x)} ${r1(valt > 0 ? -0.06 * h : 1.06 * h)})">${vorm}</g>`
        : `<g transform="translate(${r1(x)} ${r1(y)})">${vorm}</g>`;
    };
    if (soort === 'sneeuw') for (let i = 0; i < 44; i++) s += deel(`<circle r="${r1((0.7 + R() * 1.1) * u)}" fill="#fff" opacity="${r1(0.75 + R() * 0.25)}"/>`, R() * w, 5 + R() * 5, R(), 1, `--wz:${r1((-5 + R() * 10) * u)}px`);
    if (soort === 'regen') for (let i = 0; i < 44; i++) s += deel(`<path d="M0,0 l${r1(-2.2 * u)},${r1(7 * u)}" stroke="#5ab4f0" stroke-width="${r1(1.1 * u)}" stroke-linecap="round" opacity=".85"/>`, R() * w * 1.15, 0.6 + R() * 0.4, R(), 1, `--wz:${r1(-12 * u)}px`);
    if (soort === 'blaadjes') for (let i = 0; i < 16; i++) { const k = ['#e67e22', '#d35400', '#f4c542', '#c0392b', '#a0522d'][i % 5], a = r1(2 + R() * 1.6); s += deel(`<path d="M${r1(-a * u)},0 Q0,${r1(-a * 0.9 * u)} ${r1(a * u)},0 Q0,${r1(a * 0.9 * u)} ${r1(-a * u)},0Z" fill="${k}" stroke="#2b2536" stroke-width="${r1(0.35 * u)}"${beweeg ? '' : ` transform="rotate(${Math.round(R() * 180)})"`}/>`, R() * w, 5 + R() * 4, R(), 1, `--wz:${r1((-9 + R() * 18) * u)}px`); }
    if (soort === 'confetti') for (let i = 0; i < 40; i++) { const k = ['#ff4d5e', '#ffd23f', '#2ecc71', '#5ec4e8', '#9b59b6', '#ff8c42'][i % 6]; s += deel(`<rect x="${r1(-1.2 * u)}" y="${r1(-0.7 * u)}" width="${r1(2.4 * u)}" height="${r1(1.4 * u)}" rx="${r1(0.3 * u)}" fill="${k}"${beweeg ? '' : ` transform="rotate(${Math.round(R() * 180)})"`}/>`, R() * w, 3 + R() * 3, R(), 1, `--wz:${r1((-6 + R() * 12) * u)}px`); }
    if (soort === 'bubbels') for (let i = 0; i < 18; i++) { const r = (1 + R() * 2.2) * u; s += deel(`<circle r="${r1(r)}" fill="#fff" fill-opacity=".18" stroke="#fff" stroke-width="${r1(0.4 * u)}" opacity=".85"/><circle cx="${r1(-r * 0.35)}" cy="${r1(-r * 0.35)}" r="${r1(r * 0.2)}" fill="#fff" opacity=".9"/>`, R() * w, 5 + R() * 5, R(), -1, `--wz:${r1((-4 + R() * 8) * u)}px`); }
    if (soort === 'sterren') for (let i = 0; i < 16; i++) {
      const x = R() * w, y = (0.04 + R() * 0.5) * h, r = (1.6 + R() * 2.2) * u, t = r1(1.2 + R() * 2), d = r1(R() * 3);
      s += `<path${beweeg ? ` class="a-w a-w-sterren" style="--wt:${t}s;--wd:-${d}s"` : ''} d="${ster4(x, y, r)}" fill="#fff59d"/>`;
    }
  }
  return `<g class="a-weer" pointer-events="none">${s}</g>`;
}

/* ================= opmaak ================= */
// Afstanden hangen af van de grootte van het ding (--s = hoogte) of van het vakje (--pw), zodat het op elke
// schermgrootte klopt. --onder en --boven zijn de draaipunten; in een zijbalk-voorbeeld (.animmini, gewone
// HTML) staan die anders dan in de tekening (svg, waar 0 0 het midden van het ding is).
const B = '.b0, .b1, .b2, .b3, .b4';
// Bewegende delen. Een regel geldt als het ding die knop aan heeft (.a-wielen) of als de plek beweegt (.a-plek).
// --i = volgnummer van het stukje (dan gaan ze niet allemaal gelijk), --ad = de klok (zie maten).
const deelRegel = (id, d, regel) => `.a-${id} .d-${d}, .a-plek .d-${d} { ${regel} }`;
const T0 = 'calc(var(--ad, 0s) + var(--i, 0) * ', MID = 'transform-box: fill-box; transform-origin: center; ';
// Het lijf: alles draait om een vast punt (heup, schouder, nek). --h = hoe ver, een min-teken = de andere kant op.
const zwenk = (kies, h, duur) => `${kies} { --h: ${h}deg; animation: a-d-zwenk ${duur}s ease-in-out var(--ad, 0s) infinite alternate; }`; // i18n-ok
// Bij lopen zwaaien de armen mee, behalve een arm die al zwaait of juicht.
const LIJFCSS = [
  zwenk('.a-zwaai .d-armr', 5, 0.32), zwenk('.a-juich .d-armr', 11, 0.28), zwenk('.a-juich .d-arml', -11, 0.28),
  zwenk('.a-loop:not(.a-juich) .d-arml', -13, 0.42), zwenk('.a-loop:not(.a-zwaai):not(.a-juich) .d-armr', 13, 0.42),
  zwenk('.a-knik .d-hoofd', 4.5, 0.9), zwenk('.a-kwispel .d-staart', 16, 0.22),
  '.a-knipper .d-x-knipper { display: inline; }',
  '.a-knipper .d-lid { animation: a-d-knipoog 3.4s steps(1) var(--ad, 0s) infinite; }',
  '@keyframes a-d-zwenk { from { transform: rotate(calc(var(--h) * -1)); } to { transform: rotate(var(--h)); } }',
  '@keyframes a-d-knipoog { 0%, 100% { opacity: 0; } 46% { opacity: 1; } 50% { opacity: 0; } 90% { opacity: 1; } 94% { opacity: 0; } }',
].join('\n');
// Een stap begint met een gestrekt been. De knie buigt bij het terughalen.
// De andere voet volgt een halve pas later. De armen bewegen in tegenfase.
const STAPCSS = `
@media screen {
  :is(.a-loop, .a-zwaai, .a-hup) .vaste-rand { display: none; }
  :is(.a-loop, .a-zwaai, .a-hup) .buig-rand { display: inline; }
}
:where(.a-loop) .b1 { animation: a-stap .42s ease-in-out var(--ad, 0s) infinite; }
.a-loop .d-beenl { --heup: var(--heupl, 0deg); --knie: var(--kniel, 0deg); --pas: var(--ad, 0s); }
.a-loop .d-beenr { --heup: var(--heupr, 0deg); --knie: var(--knier, 0deg); --pas: calc(var(--ad, 0s) - .42s); }
.a-loop .d-beenl, .a-loop .d-beenr { animation: a-pas .84s ease-in-out var(--pas) infinite; }
.a-loop .d-knie { animation: a-knie .84s ease-in-out var(--pas) infinite; }
.a-loop:not(.a-juich) .d-arml .d-elleboog, .a-loop:not(.a-juich):not(.a-zwaai) .d-armr .d-elleboog { animation: a-arm .84s ease-in-out var(--ad, 0s) infinite; }
.a-loop:not(.a-juich) .d-arml .d-elleboog { animation-delay: calc(var(--ad, 0s) - .42s); }
.a-zwaai .d-armr .d-elleboog { animation: a-wuif .32s ease-in-out calc(var(--ad, 0s) - .57s) infinite alternate; }
.a-loop .d-pootv { animation: a-poot .6s ease-in-out calc(var(--ad, 0s) - var(--i, 0) * .3s) infinite; }
.a-loop .d-poota { animation: a-poot .6s ease-in-out calc(var(--ad, 0s) - .3s - var(--i, 0) * .3s) infinite; }
.a-hup:not(.a-loop) .d-knie { animation: a-intrekken 1.1s ease-in-out var(--ad, 0s) infinite; }
@keyframes a-stap {
  0%, 100% { transform: translateY(0); }
  52% { transform: translateY(calc(var(--s, 100px) * -.014)); }
}
@keyframes a-pas {
  0%, 100% { transform: rotate(calc(var(--heup) - 18deg)); }
  48% { transform: rotate(calc(var(--heup) + 17deg)); }
  82% { transform: rotate(calc(var(--heup) - 23deg)); }
}
@keyframes a-knie {
  0%, 40%, 100% { transform: rotate(var(--knie)); }
  65% { transform: rotate(calc(var(--knie) + 36deg)); }
  82% { transform: rotate(calc(var(--knie) + 13deg)); }
}
@keyframes a-arm {
  0%, 100% { transform: rotate(-15deg); }
  45% { transform: rotate(-3deg); }
}
@keyframes a-wuif { from { transform: rotate(5deg); } to { transform: rotate(36deg); } }
@keyframes a-poot {
  0%, 100% { transform: translateX(3px) rotate(-17deg); }
  48% { transform: translateX(-3px) rotate(17deg); }
  72% { transform: translateY(-5px) rotate(5deg); }
}
@keyframes a-intrekken {
  0%, 17%, 58%, 100% { transform: rotate(0deg); }
  37% { transform: rotate(24deg); }
}
.a-zwaai .d-haar, .a-knik .d-haar, .a-knik .d-oor { --h: 4deg; animation: a-d-zwenk .9s ease-in-out calc(var(--ad, 0s) - .72s) infinite alternate; }
.a-knik .d-haar { --h: 2.5deg; }
.a-loop .d-haar, .a-loop .d-oor, .a-loop:not(.a-kwispel) .d-staart { --h: 5deg; animation: a-d-zwenk .42s ease-in-out calc(var(--ad, 0s) - .71s) infinite alternate; }
.a-hup .d-haar, .a-hup .d-oor, .a-hup:not(.a-kwispel) .d-staart { animation: a-volg 1.1s ease-in-out var(--ad, 0s) infinite; }
@keyframes a-volg {
  0%, 79%, 100% { transform: rotate(0deg); }
  19% { transform: rotate(calc(8deg - var(--i, 0) * 16deg)); }
  45% { transform: rotate(-7deg); }
  64% { transform: rotate(calc(10deg - var(--i, 0) * 20deg)); }
}
.a-knik .d-blik, :is(.a-hup, .a-juich, .a-zwaai, .a-kwispel, .a-loop, .a-vuurspuw, .a-vlieg) .d-blik {
  animation: a-blik 3.2s ease-in-out var(--ad, 0s) infinite;
}
:is(.a-loop, .a-vlieg, .a-vuurspuw, .a-kwispel) .d-blik { --oog: calc(var(--kijk, var(--blikrichting, 1)) * 2px); }
.a-knipper .d-blik { animation: none; transform: translateX(var(--oog, 0px)); }
@keyframes a-blik {
  0%, 55%, 61%, 100% { transform: translateX(var(--oog, 0px)) scaleY(1); }
  58% { transform: translateX(var(--oog, 0px)) scaleY(.1); }
}
`;
const DEELCSS = [
  '.a-wielen .d-x-wielen, .a-rook .d-x-rook, .a-licht .d-x-licht, .a-plek .d-x-rook, .a-plek .d-x-licht { display: inline; }',
  '.a-plek { --dd: 2.5px; }', // (i18n-ok op de regels hieronder: dit is opmaak, geen tekst voor het kind)
  deelRegel('wielen', 'wiel', MID + 'animation: a-draai .8s linear var(--ad, 0s) infinite;'),
  deelRegel('zwaailicht', 'zwaai', 'animation: a-d-knipper .5s steps(1) var(--ad, 0s) infinite;'),
  deelRegel('lampjes', 'lamp', `animation: a-d-knipper 1.2s steps(1) ${T0}-.4s) infinite;`),
  deelRegel('vlammen', 'vlam', `transform-box: fill-box; transform-origin: 50% 100%; animation: a-d-vlam .42s ease-in-out ${T0}-.13s) infinite alternate;`), // i18n-ok
  deelRegel('vlammen', 'vlamo', 'transform-box: fill-box; transform-origin: 50% 0%; animation: a-d-vlam .3s ease-in-out var(--ad, 0s) infinite alternate;'), // i18n-ok
  deelRegel('licht', 'licht', `animation: a-d-gloei 1.6s ease-in-out ${T0}-.5s) infinite;`), // i18n-ok
  deelRegel('wapper', 'vlag', `transform-box: fill-box; transform-origin: 0% 50%; animation: a-d-wapper .8s ease-in-out ${T0}-.3s) infinite alternate;`), // i18n-ok
  deelRegel('waai', 'blad', `animation: a-d-waai 2.6s ease-in-out ${T0}-.7s) infinite alternate;`), // i18n-ok
  deelRegel('stralen', 'straal', 'animation: a-draai 14s linear var(--ad, 0s) infinite;'),
  deelRegel('wijzers', 'wijzer', 'animation: a-draai 4s linear var(--ad, 0s) infinite;'),
  deelRegel('wijzers', 'wijzer2', 'animation: a-draai 48s linear var(--ad, 0s) infinite;'),
  deelRegel('druppel', 'drup', `animation: a-d-drup 1s linear ${T0}-.27s) infinite;`),
  deelRegel('bubbel', 'bel', `animation: a-d-bel 2.4s ease-in ${T0}-.55s) infinite;`), // i18n-ok
  deelRegel('rook', 'pluim', MID + `animation: a-d-pluim 2.7s ease-out ${T0}-.9s) infinite;`),
  deelRegel('glinster', 'glim', MID + `animation: a-d-glim 1.3s ease-in-out ${T0}-.37s) infinite;`), // i18n-ok
  deelRegel('geluid', 'toon', `animation: a-d-gloei .5s ease-in-out ${T0}-.12s) infinite;`), // i18n-ok
  deelRegel('geluid', 'noot', `animation: a-d-dans .7s ease-in-out ${T0}-.3s) infinite alternate;`), // i18n-ok
  deelRegel('geluid', 'boem', `animation: a-d-boem .3s ease-in-out ${T0}-.1s) infinite alternate;`), // i18n-ok
  deelRegel('dans', 'dans', `animation: a-d-dans .55s ease-in-out ${T0}-.23s) infinite alternate;`), // i18n-ok
  deelRegel('klap', 'klapl', `--h: 9deg; animation: a-d-zwenk .2s ease-in-out ${T0}-.07s) infinite alternate;`), // i18n-ok
  deelRegel('klap', 'klapr', `--h: -9deg; animation: a-d-zwenk .2s ease-in-out ${T0}-.07s) infinite alternate;`), // i18n-ok
  deelRegel('golven', 'golf', `animation: a-d-golf 2.2s ease-in-out ${T0}-.8s) infinite alternate;`), // i18n-ok
  deelRegel('wolken', 'wolk', `animation: a-d-wolk 9s ease-in-out ${T0}-2.3s) infinite alternate;`), // i18n-ok
  deelRegel('sterren', 'ster', `animation: a-d-ster 2.4s ease-in-out ${T0}-.6s) infinite;`), // i18n-ok
  deelRegel('zon', 'zon', 'animation: a-d-boem 2.4s ease-in-out var(--ad, 0s) infinite alternate;'), // i18n-ok
  deelRegel('sneeuw', 'sneeuw', `animation: a-d-sneeuw 5s linear ${T0}-2.5s) infinite;`),
  deelRegel('regen', 'regen', `animation: a-d-regen .5s linear ${T0}-.25s) infinite;`),
  deelRegel('wieken', 'wiek', 'animation: a-draai 8s linear var(--ad, 0s) infinite;'),
  '@keyframes a-d-knipper { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }',
  '@keyframes a-d-vlam { from { transform: scale(1, 1) skewX(-3deg); } to { transform: scale(.9, 1.14) skewX(3deg); } }',
  '@keyframes a-d-gloei { 0%, 100% { opacity: 1; } 50% { opacity: .4; } }',
  '@keyframes a-d-wapper { from { transform: skewY(-8deg) scaleX(1); } to { transform: skewY(8deg) scaleX(.88); } }',
  '@keyframes a-d-waai { from { transform: rotate(-2.2deg); } to { transform: rotate(2.2deg); } }',
  '@keyframes a-d-drup { from { transform: translate(2px, -6px); opacity: 0; } 20% { opacity: 1; } 70% { opacity: 1; } to { transform: translate(-5px, 24px); opacity: 0; } }',
  '@keyframes a-d-bel { from { transform: translateY(8px); opacity: 0; } 20% { opacity: 1; } 70% { opacity: 1; } to { transform: translateY(-26px); opacity: 0; } }',
  '@keyframes a-d-pluim { from { transform: translate(0, 4px) scale(.5); opacity: 0; } 15% { opacity: .95; } to { transform: translate(12px, -48px) scale(1.6); opacity: 0; } }',
  '@keyframes a-d-glim { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(.55); opacity: .5; } }',
  '@keyframes a-d-boem { from { transform: scale(1); } to { transform: scale(1.08); } }',
  '@keyframes a-d-dans { from { transform: translateY(var(--dd, 4px)); } to { transform: translateY(calc(var(--dd, 4px) * -1)); } }',
  '@keyframes a-d-golf { from { transform: translateX(-5px); } to { transform: translateX(5px); } }',
  '@keyframes a-d-wolk { from { transform: translateX(-12px); } to { transform: translateX(12px); } }',
  '@keyframes a-d-ster { 0%, 100% { opacity: 1; } 50% { opacity: .2; } }',
  '@keyframes a-d-sneeuw { from { transform: translate(-4px, -30px); opacity: 0; } 20% { opacity: 1; } 80% { opacity: 1; } to { transform: translate(6px, 30px); opacity: 0; } }',
  '@keyframes a-d-regen { from { transform: translate(6px, -16px); opacity: 0; } 30% { opacity: 1; } 70% { opacity: 1; } to { transform: translate(-6px, 16px); opacity: 0; } }',
].join('\n');
const EFFECTCSS = `
@media screen {
  .a-vuurspuw .d-x-vuurspuw, .a-bots .botsing { display: inline; pointer-events: none; }
}
.a-vuurspuw .d-hoofd { animation: a-inademen 2.4s ease-in-out var(--ad, 0s) infinite; }
.a-vuurspuw .d-vuur { animation: a-blazen 2.4s ease-in-out var(--ad, 0s) infinite; }
.a-vuurspuw .d-vonken { animation: a-vonkjes 2.4s ease-out var(--ad, 0s) infinite; }
.a-vuurspuw .d-vleugel, .a-vlieg .d-vleugel {
  --h: calc(12deg - var(--i, 0) * 24deg);
  animation: a-d-zwenk .4s ease-in-out var(--ad, 0s) infinite alternate;
}
@keyframes a-inademen {
  0%, 90%, 100% { transform: rotate(0deg); }
  18% { transform: rotate(-9deg) scale(1.05); }
  30% { transform: rotate(6deg); }
  67% { transform: rotate(-4deg); }
}
@keyframes a-blazen {
  0%, 20%, 81%, 100% { transform: scale(0); opacity: 0; }
  24% { transform: scale(.2, .4); opacity: 1; }
  32%, 52%, 70% { transform: scale(1); opacity: 1; }
  41%, 61% { transform: scale(.89, .78) rotate(-4deg); }
  75% { transform: scale(.83, .51); opacity: 1; }
}
@keyframes a-vonkjes {
  0%, 30%, 57%, 100% { opacity: 0; transform: translate(-40px, 15px); }
  37%, 64% { opacity: 1; }
  56%, 83% { opacity: 0; transform: translate(17px, -21px); }
}
.a-bots .b1 { --duw: calc(var(--s, 100px) * var(--richting, 1)); animation: a-bots 1.65s ease-out var(--ad, 0s) infinite; }
.a-bots .b2 { transform-origin: var(--onder) !important; animation: a-schok 1.65s ease-out var(--ad, 0s) infinite; }
.a-bots .botsing > g { transform-origin: 0px 0px; animation: a-botspats 1.65s ease-out var(--ad, 0s) infinite; }
@keyframes a-bots {
  0%, 79%, 100% { transform: translateX(0px); animation-timing-function: ease-in; }
  15% { transform: translateX(calc(var(--duw) * -.05)); animation-timing-function: ease-in; }
  31% { transform: translateX(calc(var(--duw) * .19)); }
  39% { transform: translate(calc(var(--duw) * -.06), calc(var(--s, 100px) * -.09)); }
  51% { transform: translateX(calc(var(--duw) * -.12)); }
}
@keyframes a-schok {
  0%, 29%, 65%, 100% { transform: rotate(0deg); }
  33% { transform: rotate(calc(var(--richting, 1) * 8deg)) scale(.91, 1.06); }
  42% { transform: rotate(calc(var(--richting, 1) * -5deg)); }
  52% { transform: rotate(calc(var(--richting, 1) * 2deg)) scale(1.03, .94); }
}
@keyframes a-botspats {
  0%, 29%, 62%, 100% { transform: scale(0); opacity: 0; }
  33% { transform: scale(1.12); opacity: 1; }
  47% { transform: scale(.85) rotate(12deg); opacity: 1; }
  61% { transform: scale(1.3) rotate(25deg); opacity: 0; }
}
`;
const CSS = `
svg .item { --onder: 0px calc(var(--s, 100px) * .5); --boven: 0px calc(var(--s, 100px) * -.5); }
svg .item .b0, svg .item .b1, svg .item .b2, svg .item .b3, svg .item .b4 { transform-origin: 0px 0px; }
.animmini { --onder: 50% 100%; --boven: 50% 0%; }
.a-zweef .b1 { animation: a-zweef 2.8s ease-in-out var(--ad, 0s) infinite; }
.a-stuiter .b1 { transform-origin: var(--onder) !important; animation: a-stuiter .56s cubic-bezier(.3,0,.7,1) var(--ad, 0s) infinite alternate; }
.a-hup .b1 { transform-origin: var(--onder) !important; animation: a-hup 1.1s ease-in-out var(--ad, 0s) infinite; }
.a-tril .b1 { animation: a-tril .15s linear var(--ad, 0s) infinite; }
.a-dobber .b1 { animation: a-zweef 3.2s ease-in-out var(--ad, 0s) infinite; }
.a-dobber .b2 { transform-origin: var(--onder) !important; animation: a-dobber 3.2s ease-in-out var(--ad, 0s) infinite; }
.a-wiebel .b2 { transform-origin: var(--onder) !important; animation: a-wiebel 1.3s ease-in-out var(--ad, 0s) infinite; }
.a-schommel .b2 { transform-origin: var(--boven) !important; animation: a-schommel 1.9s ease-in-out var(--ad, 0s) infinite; }
.a-draai .b2 { animation: a-draai 3.6s linear var(--ad, 0s) infinite; }
.a-rol .b2 { animation: a-draai 1.3s linear var(--ad, 0s) infinite; }
.a-klop .b3 { animation: a-klop .9s ease-in-out var(--ad, 0s) infinite; }
.a-fonkel .b3 { animation: a-fonkel 1.5s ease-in-out var(--ad, 0s) infinite; }
.a-adem .b3 { transform-origin: var(--onder) !important; animation: a-adem 2.6s ease-in-out var(--ad, 0s) infinite; }
.a-knal .b3 { animation: a-knal .5s ease-in-out var(--ad, 0s) infinite alternate; }
.a-flits .b4 { animation: a-flits 1.4s steps(1) var(--ad, 0s) infinite; }
.a-rol .b0 { animation: a-rijd var(--rt, 4s) linear var(--ad, 0s) infinite; }
.a-rijd .b0 { animation: a-rijd var(--rt, 4s) cubic-bezier(.36,.03,.64,.97) var(--ad, 0s) infinite; }
.a-rijd.a-wielen .d-wiel { animation: a-band var(--rt, 4s) cubic-bezier(.36,.03,.64,.97) var(--ad, 0s) infinite; }
.a-vlieg .b0 { animation: a-vlieg 6s ease-in-out var(--ad, 0s) infinite; }
.a-drijf .b0 { animation: a-drijf 16s ease-in-out var(--ad, 0s) infinite; }
.a-stijg .b0 { animation: a-stijg 3.4s cubic-bezier(.5,0,.9,.6) var(--ad, 0s) infinite; }
.a-stijg.a-vlammen .b0 { animation-name: a-lanceer; }
.a-stijg.a-vlammen .d-vlamo { animation: a-uitlaat 3.4s ease-in-out var(--ad, 0s) infinite; }
.a-val .b0 { animation: a-val 2.8s cubic-bezier(.5,0,.9,.6) var(--ad, 0s) infinite; }
@keyframes a-zweef { 0%, 100% { transform: translateY(calc(var(--s, 100px) * -.045)); } 50% { transform: translateY(calc(var(--s, 100px) * .045)); } }
@keyframes a-stuiter { from { transform: translateY(0) scale(1.06, .94); } 25% { transform: translateY(calc(var(--s, 100px) * -.05)) scale(1, 1); } to { transform: translateY(calc(var(--s, 100px) * -.3)) scale(.98, 1.03); } }
@keyframes a-hup {
  0%, 85%, 100% { transform: translateY(0) scale(1); }
  12% { transform: translateY(0) scale(1.06, .9); animation-timing-function: ease-in; }
  18% { transform: translateY(0) scale(.96, 1.06); animation-timing-function: ease-out; }
  37% { transform: translateY(calc(var(--s, 100px) * -.21)) scale(1); animation-timing-function: ease-in; }
  56% { transform: translateY(0) scale(.97, 1.04); }
  61% { transform: translateY(0) scale(1.07, .89); }
  71% { transform: translateY(calc(var(--s, 100px) * -.03)) scale(.99, 1.01); }
}
@keyframes a-tril { 0%, 100% { transform: translate(calc(var(--s, 100px) * -.008), 0); } 50% { transform: translate(calc(var(--s, 100px) * .008), calc(var(--s, 100px) * .008)); } }
@keyframes a-dobber { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
@keyframes a-wiebel { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(6deg); } }
@keyframes a-schommel { 0%, 100% { transform: rotate(-10deg); } 50% { transform: rotate(10deg); } }
@keyframes a-draai { to { transform: rotate(360deg); } }
@keyframes a-klop { 0%, 100% { transform: scale(1); } 30% { transform: scale(1.14); } 55% { transform: scale(.97); } }
@keyframes a-fonkel { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(.8); opacity: .55; } }
@keyframes a-adem { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1.015, 1.04); } }
@keyframes a-knal { from { transform: scale(.9) rotate(-2deg); } to { transform: scale(1.1) rotate(2deg); } }
@keyframes a-flits { 0%, 100% { opacity: 1; } 42% { opacity: .15; } 50% { opacity: 1; } 58% { opacity: .15; } 66% { opacity: 1; } }
@keyframes a-rijd { from { transform: translateX(var(--r0, -200px)); } to { transform: translateX(var(--r1, 200px)); } }
@keyframes a-band { to { transform: rotate(4turn); } }
@keyframes a-vlieg { 0%, 100% { transform: translate(calc(var(--pw, 300px) * -.16), calc(var(--s, 100px) * .06)); } 50% { transform: translate(calc(var(--pw, 300px) * .16), calc(var(--s, 100px) * -.06)); } }
@keyframes a-drijf { 0%, 100% { transform: translateX(calc(var(--pw, 300px) * -.1)); } 50% { transform: translateX(calc(var(--pw, 300px) * .1)); } }
@keyframes a-stijg { from { transform: translateY(var(--u0, 150px)); } to { transform: translateY(var(--u1, -150px)); } }
@keyframes a-lanceer {
  0%, 20%, 100% { transform: translateY(0); }
  78% { transform: translateY(var(--u1, -150px)); animation-timing-function: steps(1); }
  79% { transform: translateY(var(--u0, 150px)); animation-timing-function: ease-out; }
}
@keyframes a-uitlaat {
  0%, 10%, 100% { transform: scale(.8, .48); }
  6%, 15% { transform: scale(1, .9); }
  23%, 35%, 47%, 59%, 71% { transform: scale(.91, 1.38) skewX(4deg); }
  29%, 41%, 53%, 65%, 77% { transform: scale(1.05, 1.13) skewX(-5deg); }
}
@keyframes a-val { from { transform: translateY(var(--u1, -150px)); } to { transform: translateY(var(--u0, 150px)); } }
.a-w-sneeuw, .a-w-blaadjes, .a-w-confetti, .a-w-bubbels, .a-w-regen { animation: a-w-val var(--wt) linear var(--wd) infinite; }
.a-w-sneeuw > *, .a-w-bubbels > * { animation: a-w-zwier calc(var(--wt) * .5) ease-in-out var(--wd) infinite alternate; }
.a-w-blaadjes > *, .a-w-confetti > * { transform-box: fill-box; transform-origin: center; animation: a-w-dwarrel calc(var(--wt) * .4) ease-in-out var(--wd) infinite alternate; }
.a-w-sterren { transform-box: fill-box; transform-origin: center; animation: a-w-twinkel var(--wt) ease-in-out var(--wd) infinite; }
@keyframes a-w-val { from { translate: 0 0; } to { translate: var(--wz, 0px) var(--wh); } }
@keyframes a-w-zwier { from { transform: translateX(calc(var(--wz, 0px) * -1)); } to { transform: translateX(var(--wz, 0px)); } }
@keyframes a-w-dwarrel { from { transform: translateX(calc(var(--wz, 0px) * -1)) rotate(-50deg); } to { transform: translateX(var(--wz, 0px)) rotate(130deg); } }
@keyframes a-w-twinkel { 0%, 100% { transform: scale(.25); opacity: .25; } 50% { transform: scale(1); opacity: 1; } }
${DEELCSS}
${LIJFCSS}
${STAPCSS}
${EFFECTCSS}
@media print {
  .item ${B}, .a-w, .a-w > *, [class^="d-"] { animation: none !important; }
  .d-x, .botsing { display: none !important; }
  .d-blik { transform: none !important; }
}
`;
function stijl() {
  if (typeof document === 'undefined' || document.getElementById('anim-stijl')) return;
  const st = document.createElement('style'); st.id = 'anim-stijl'; st.textContent = CSS; document.head.appendChild(st);
}

window.ANIM = { beurten, leesvolgorde, spreker, LIJST, GEK, PAST, DEEL, LIJF, ONDERDELEN, delenIn, plekKan, WEER, voor, zet, klassen, maten, sleutelVan, weer, CSS, stijl };
})();
