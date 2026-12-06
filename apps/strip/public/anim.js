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
  flits: { laag: 'licht' },
  rijd: { laag: 'pad' }, rol: { laag: 'pad', ook: 'kantel' }, vlieg: { laag: 'pad' }, drijf: { laag: 'pad' }, stijg: { laag: 'pad' }, val: { laag: 'pad' },
};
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
  'o:auto': ['rijd', 'tril'], 'o:bus': ['rijd', 'tril'], 'o:fiets': ['rijd'], 'o:raket': ['stijg', 'tril', 'zweef'], 'o:boot': ['dobber', 'drijf'],
  'o:vliegtuig': ['vlieg', 'zweef'], 'o:ufo': ['zweef', 'vlieg', 'wiebel'], 'o:skateboard': ['rijd'], 'o:rallyauto': ['rijd', 'tril'], 'o:raceauto': ['rijd', 'tril'],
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
  'o:keyboard': ['tril'], 'o:versterker': ['tril'], 'o:luidspreker': ['klop', 'tril'],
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
function voor(it) {
  const past = (PAST[sleutelVan(it)] || []).filter(id => LIJST[id]);
  return { past, gek: GEK.filter(id => !past.includes(id)) };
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
const CSS = `
svg .item { --onder: 0px calc(var(--s, 100px) * .5); --boven: 0px calc(var(--s, 100px) * -.5); }
svg .item .b0, svg .item .b1, svg .item .b2, svg .item .b3, svg .item .b4 { transform-origin: 0px 0px; }
.animmini { --onder: 50% 100%; --boven: 50% 0%; }
.a-zweef .b1 { animation: a-zweef 2.8s ease-in-out var(--ad, 0s) infinite; }
.a-stuiter .b1 { transform-origin: var(--onder) !important; animation: a-stuiter .56s cubic-bezier(.3,0,.7,1) var(--ad, 0s) infinite alternate; }
.a-hup .b1 { animation: a-hup 1.1s ease-in-out var(--ad, 0s) infinite; }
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
.a-rijd .b0, .a-rol .b0 { animation: a-rijd var(--rt, 4s) linear var(--ad, 0s) infinite; }
.a-vlieg .b0 { animation: a-vlieg 6s ease-in-out var(--ad, 0s) infinite; }
.a-drijf .b0 { animation: a-drijf 16s ease-in-out var(--ad, 0s) infinite; }
.a-stijg .b0 { animation: a-stijg 3.4s cubic-bezier(.5,0,.9,.6) var(--ad, 0s) infinite; }
.a-val .b0 { animation: a-val 2.8s cubic-bezier(.5,0,.9,.6) var(--ad, 0s) infinite; }
@keyframes a-zweef { 0%, 100% { transform: translateY(calc(var(--s, 100px) * -.045)); } 50% { transform: translateY(calc(var(--s, 100px) * .045)); } }
@keyframes a-stuiter { from { transform: translateY(0) scale(1.06, .94); } 25% { transform: translateY(calc(var(--s, 100px) * -.05)) scale(1, 1); } to { transform: translateY(calc(var(--s, 100px) * -.3)) scale(.98, 1.03); } }
@keyframes a-hup { 0%, 50%, 100% { transform: translateY(0); } 18% { transform: translateY(calc(var(--s, 100px) * -.14)); } 36% { transform: translateY(0); } 43% { transform: translateY(calc(var(--s, 100px) * -.05)); } }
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
@keyframes a-vlieg { 0%, 100% { transform: translate(calc(var(--pw, 300px) * -.16), calc(var(--s, 100px) * .06)); } 50% { transform: translate(calc(var(--pw, 300px) * .16), calc(var(--s, 100px) * -.06)); } }
@keyframes a-drijf { 0%, 100% { transform: translateX(calc(var(--pw, 300px) * -.1)); } 50% { transform: translateX(calc(var(--pw, 300px) * .1)); } }
@keyframes a-stijg { from { transform: translateY(var(--u0, 150px)); } to { transform: translateY(var(--u1, -150px)); } }
@keyframes a-val { from { transform: translateY(var(--u1, -150px)); } to { transform: translateY(var(--u0, 150px)); } }
.a-w-sneeuw, .a-w-blaadjes, .a-w-confetti, .a-w-bubbels, .a-w-regen { animation: a-w-val var(--wt) linear var(--wd) infinite; }
.a-w-sneeuw > *, .a-w-bubbels > * { animation: a-w-zwier calc(var(--wt) * .5) ease-in-out var(--wd) infinite alternate; }
.a-w-blaadjes > *, .a-w-confetti > * { transform-box: fill-box; transform-origin: center; animation: a-w-dwarrel calc(var(--wt) * .4) ease-in-out var(--wd) infinite alternate; }
.a-w-sterren { transform-box: fill-box; transform-origin: center; animation: a-w-twinkel var(--wt) ease-in-out var(--wd) infinite; }
@keyframes a-w-val { from { translate: 0 0; } to { translate: var(--wz, 0px) var(--wh); } }
@keyframes a-w-zwier { from { transform: translateX(calc(var(--wz, 0px) * -1)); } to { transform: translateX(var(--wz, 0px)); } }
@keyframes a-w-dwarrel { from { transform: translateX(calc(var(--wz, 0px) * -1)) rotate(-50deg); } to { transform: translateX(var(--wz, 0px)) rotate(130deg); } }
@keyframes a-w-twinkel { 0%, 100% { transform: scale(.25); opacity: .25; } 50% { transform: scale(1); opacity: 1; } }
@media print { .item ${B}, .a-w, .a-w > * { animation: none !important; } }
`;
function stijl() {
  if (typeof document === 'undefined' || document.getElementById('anim-stijl')) return;
  const st = document.createElement('style'); st.id = 'anim-stijl'; st.textContent = CSS; document.head.appendChild(st);
}

window.ANIM = { beurten, leesvolgorde, spreker, LIJST, GEK, PAST, WEER, voor, zet, klassen, maten, sleutelVan, weer, CSS, stijl };
})();
