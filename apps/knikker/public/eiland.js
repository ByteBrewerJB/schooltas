// Knikkerbaan – de natuurkunde van het Vulkaaneiland (fase 4): water, vuur, stoom, tandwielen en stroom. Bouwt voort op
// werk.js: dezelfde machines, met negen materialen en 28 nieuwe onderdelen erbij. Dit bestand tekent niets.
//
// Werk.rit({ stukken, sterren, eiland }) roept Eiland.maak() aan als er een eiland is. Zonder eiland verandert er niets aan
// de andere fases. eiland = 1: het gewone bord, 2: het grote bord (het Drakennest). Alles wat een teken geeft, doet dat met
// een kleur k (0 t/m 3), net als een knop. f = welke kant op (1 = rechts, -1 = links).
//   water   kraan k          een waterstraal recht naar beneden (met een kleur: pas na dat teken)
//           bak f, vol       loopt vol; wat drijft, spoelt aan kant f over de rand. vol = staat al vol
//           rad              draait als er water op valt
//           sluis k          een deur: open bij het teken, of als er een draaiend tandwiel tegenaan zit
//           geiser           spuit om de paar tellen alles omhoog
//   vuur    lavabak f        spuugt uit wat ertegen kan; klei wordt steen, de rest gaat op
//           gietoven m, f    maakt van elke bal materiaal m (of leg er een mal in)
//           niesdraakje f    niest vuur als je hem aanraakt
//           vriesblazer f    maakt ijs van het water in een bak
//           muur             breekt alleen als iets hards er hard tegenaan komt
//   stoom   ketel k          water erin en vuur eronder: dan stoomt alles met die kleur
//           zuiger h, k      schiet weg wat ervoor ligt
//           fluit k          maakt iedereen wakker
//           mandje k         een luchtballon: stijgt op met een bal erin (met een kleur: pas na dat teken)
//   kracht  tandwielen       geeft draaien door aan wat ernaast staat
//           takel f          hijst een bal omhoog zolang er een tandwiel draait
//           sloopkogel f, k  zwaait los bij het teken
//           grijper f        pakt een bal en legt hem een eind verderop neer
//           katapult f       hoe zwaarder de bal die erop valt, hoe harder hij schiet
//   slim    dynamo k         geeft een teken als hij draait
//           stroomplaat k    geeft een teken als er iets overheen rolt waar stroom door kan
//           samenslot ks     gaat open als alle lampjes branden; met t alleen als dat binnen t tellen na elkaar is
//           wissel f         stuurt ballen om en om naar links en rechts
//           teller n, k      telt ballen, en geeft bij de n-de een teken
//           zandloper        houdt een bal drie tellen vast
//           weegschaal n, k  geeft een teken als het zwaar genoeg is
//           sorteerder m     materiaal m gaat rechtsaf, de rest linksaf
//           kopieer f        één bal erin, twee eruit
//   en      mal m            hoort in een gietoven of sorteerder. draak: hier hoort het hart in.
'use strict';
const Eiland = (() => {
  const N = typeof Natuur !== 'undefined' ? Natuur : require('./natuur.js');
  const R = typeof Ruimte !== 'undefined' ? Ruimte : require('./ruimte.js');
  const DT = N.DT, rad = N.rad, G = 1000, PAS = 8, DTP = DT * PAS; // PAS: water, warmte en tandwielen gaan 60 keer per tel
  const MAAT = { 1: { B: 1600, H: 1000, GROND: 960 }, 2: { B: 2400, H: 1500, GROND: 1460 } };
  // drijft = welk deel van de bal onder water zit (0 = hij zinkt), zwaar = 0 licht, 1 zwaar, 2 loodzwaar,
  // heet = wat er in de lava gebeurt: brandt, smelt, steen (wordt steen) of kan (kan ertegen), hard = breekt een muur
  const STOF = {
    hout: { drijft: .5, zwaar: 0, stroom: 0, heet: 'brandt', breekt: 0, hard: 0 },
    ijsbal: { drijft: .85, zwaar: 0, stroom: 0, heet: 'smelt', breekt: 1, hard: 0 },
    knikker: { drijft: 0, zwaar: 0, stroom: 0, heet: 'kan', breekt: 1, hard: 0 },
    stuiter: { drijft: .5, zwaar: 0, stroom: 0, heet: 'smelt', breekt: 0, hard: 0 },
    spons: { drijft: .3, zwaar: 0, stroom: 0, heet: 'brandt', breekt: 0, hard: 0 },
    klei: { drijft: 0, zwaar: 1, stroom: 0, heet: 'steen', breekt: 0, hard: 0 },
    steen: { drijft: 0, zwaar: 1, stroom: 0, heet: 'kan', breekt: 0, hard: 1 },
    kogel: { drijft: 0, zwaar: 1, stroom: 1, heet: 'kan', breekt: 0, hard: 1 },
    goud: { drijft: 0, zwaar: 2, stroom: 1, heet: 'kan', breekt: 0, hard: 1 },
  };
  const STOFFEN = Object.keys(STOF), EIGENSCHAPPEN = ['drijft', 'zwaar', 'stroom', 'heet', 'breekt'];
  const ANDERS = { drijft: .3, zwaar: 0, stroom: 0, heet: 'brandt', breekt: 0, hard: 0 }, HART = { drijft: 0, zwaar: 1, stroom: 1, heet: 'kan', breekt: 0, hard: 0 };
  const stof = b => STOF[b] || (b === 'hart' ? HART : ANDERS);
  const BALLEN = { // hoe ze rollen; knikker, stuiter en kogel staan al in werk.js
    hout: { r: 19, m: .6, e: .3, wind: 1 }, ijsbal: { r: 19, m: .9, e: .12, wind: .8, glad: .03 }, spons: { r: 19, m: .35, e: .3, wind: 1.4 },
    klei: { r: 19, m: 2.4, e: 0, wind: .4 }, steen: { r: 20, m: 4, e: .12, wind: .3 }, goud: { r: 20, m: 10, e: .08, wind: .15 }, hart: { r: 26, m: 2, e: .1, wind: .3 },
  };
  const SOORTEN = ['kraan', 'bak', 'rad', 'sluis', 'geiser', 'lavabak', 'gietoven', 'niesdraakje', 'vriesblazer', 'muur', 'ketel', 'zuiger', 'fluit', 'mandje',
    'tandwielen', 'takel', 'sloopkogel', 'grijper', 'katapult', 'dynamo', 'stroomplaat', 'samenslot', 'wissel', 'teller', 'zandloper', 'weegschaal', 'sorteerder', 'kopieer'];
  const eigen = new Set([...SOORTEN, 'mal', 'draak']);
  const BAK = 96, LIP = 64, RAND = 120, PEIL = 84;            // de waterbak: halve breedte, lage en hoge kant, en hoe hoog het water komt
  const WIEL = 84, HIJS = 300, GRIJP = 400, GRIJPT = 250, TOUW = 150, KOGEL = 31, STOOT = 1000, NAT = 1.1, HANDEN = 1100;
  const GEISER = { om: 3.2, van: 2.2, tot: 3.1, hoog: 340, snel: 780 }, WARM = 190, VLAM = 250, KOUD = 300;
  const LOOPT = 3, OVEN = 1.2, SCHIET = [560, 840, 1060], KOORTS = 3;
  const klem = (v, a, b) => Math.max(a, Math.min(b, v)), kant = s => s.f || 1, zacht = t => t * t * (3 - 2 * t);
  const lijn = (x1, y1, x2, y2, extra) => ({ t: 'lijn', x1, y1, x2, y2, d: 5, ...extra });
  const weegt = b => (b.nat ? 1 : stof(b.b).zwaar);

  // Hoe groot is iets? [links, boven, rechts, onder] vanaf het midden, met f = 1. Voor het vastpakken en de icoontjes.
  const DOOS = {
    kraan: [-88, -80, 40, 34], bak: [-108, -132, 108, 12], rad: [-88, -88, 88, 94], sluis: [-52, -100, 52, 60], geiser: [-68, -10, 68, 60],
    lavabak: [-80, -30, 80, 50], gietoven: [-76, -100, 96, 92], niesdraakje: [-62, -80, 90, 64], vriesblazer: [-48, -46, 52, 50], muur: [-46, -80, 48, 68],
    ketel: [-68, -112, 68, 66], zuiger: [-72, -42, 96, 42], fluit: [-34, -74, 34, 68], mandje: [-58, -106, 58, 72],
    tandwielen: [-82, -78, 84, 72], takel: [-76, -94, 76, 50], sloopkogel: [-78, -94, 70, 80], grijper: [-46, -98, 46, 58], katapult: [-90, -60, 90, 72],
    dynamo: [-60, -62, 60, 64], stroomplaat: [-86, -10, 86, 58], samenslot: [-72, -88, 72, 58], wissel: [-90, -112, 90, 92], teller: [-56, -78, 66, 58],
    zandloper: [-48, -82, 48, 82], weegschaal: [-70, -74, 70, 64], sorteerder: [-90, -76, 90, 78], kopieer: [-100, -68, 100, 76], mal: [-28, -28, 28, 28], draak: [-60, -60, 60, 60],
  };
  const doos = s => { const [a, b, c, d] = DOOS[s.s]; return s.f === -1 ? [-c, b, -a, d] : [a, b, c, d]; };

  // ---------- vormen ----------
  // `tot` = het stuk kan verdwijnen (een deur die opengaat, een muur die breekt)
  function vormen(s, nr) {
    const { x, y } = s, f = kant(s), l = (a, b, c, d, extra) => lijn(x + a * f, y + b, x + c * f, y + d, extra);
    const kast = (a, b, c, d, extra) => [l(a, b, c, b, extra), l(a, b, a, d, extra), l(c, b, c, d, extra)];
    switch (s.s) {
      case 'bak': return [l(-BAK, 0, BAK, 0, { d: 8, bak: nr }), l(BAK, 0, BAK, -LIP, { d: 8 }), l(-BAK, 0, -BAK, -RAND, { d: 8 }), l(-BAK + 8, -PEIL, BAK - 8, -PEIL, { d: 6, tot: 'ijs' + nr, glad: .02, bakijs: nr })];
      case 'sluis': return [l(0, -26, 0, 46, { d: 14, tot: nr }), l(0, -84, 0, -60, { d: 16 })];
      case 'geiser': return [l(-60, 56, -26, 16), l(60, 56, 26, 16), l(-26, 16, 0, 28), l(0, 28, 26, 16)]; // bovenin een kuiltje: een langzame bal blijft erin liggen
      case 'lavabak': return [l(-70, -16, -58, 14), l(70, -16, 58, 14), l(-58, 14, -30, 42), l(58, 14, 30, 42), l(-30, 42, 30, 42)];
      case 'gietoven': return [l(-50, -92, -40, -56), l(50, -92, 40, -56), l(-62, -46, -62, 86), l(62, -46, 62, 86), l(-62, -46, -40, -56), l(62, -46, 40, -56), l(-70, 86, 70, 86)];
      case 'niesdraakje': return [{ t: 'boog', x: x - 6 * f, y: y + 16, r: 0, van: 0, hoek: Math.PI * 2, d: 42, nies: nr }, { t: 'boog', x: x + 14 * f, y: y - 32, r: 0, van: 0, hoek: Math.PI * 2, d: 34, nies: nr }];
      case 'vriesblazer': return [l(-22, 4, 26, 4, { d: 34 })];
      case 'muur': return [l(-22, -56, -22, 46, { d: 20, muur: nr, tot: nr }), l(22, -56, 22, 46, { d: 20, muur: nr, tot: nr })];
      case 'ketel': return [l(-48, -48, 48, -48, { d: 18, ketel: nr }), l(-62, -40, -62, 60), l(62, -40, 62, 60)];
      case 'zuiger': { const c = Math.cos(rad(s.h || 0)), z = Math.sin(rad(s.h || 0)), p = (a, b) => [x + a * c - b * z, y + a * z + b * c]; return [lijn(...p(-42, 0), ...p(-4, 0), { d: 30 }), lijn(...p(20, -34), ...p(20, 34), { d: 8, zuiger: nr })]; }
      case 'fluit': return [l(0, -46, 0, 40, { d: 26 }), l(-26, 62, 26, 62)];
      case 'takel': return [l(-64, -84, 64, -84, { d: 8 })];
      case 'katapult': return [l(26, -14, 74, -36, { d: 7, pad: nr }), l(-58, 64, 56, 64, { d: 8 })];
      case 'dynamo': return [...kast(-52, -44, 52, 58), l(-52, 58, 52, 58)];
      case 'stroomplaat': return [l(-82, 0, 82, 0, { d: 8, stroom: nr })];
      case 'wissel': return [l(-28, -84, -28, -30), l(28, -84, 28, -30), l(-28, -30, -80, 54), l(28, -30, 80, 54)];
      case 'teller': return [l(-32, -74, -24, -54), l(32, -74, 24, -54), ...kast(-50, -52, 50, 50), l(-50, 50, 50, 50)];
      case 'zandloper': return [l(-42, -72, -42, 74), l(42, -72, 42, 74)];
      case 'weegschaal': return [l(-56, -40, 56, -40, { d: 8 }), l(-56, -40, -64, -66), l(56, -40, 64, -66), l(-46, -8, -56, 60), l(46, -8, 56, 60)];
      case 'sorteerder': return [l(-66, -74, -34, -32), l(66, -74, 34, -32), l(-42, -30, -42, 44), l(42, -30, 42, 44)];
      case 'kopieer': return [l(-56, -62, 56, -62), l(56, -62, 56, 68), l(-56, -62, -56, 68), l(-64, 68, 64, 68)];
      default: return []; // een kraan, tandwiel, dynamowiel, luchtballon of slot hangt erachter
    }
  }
  function afstand(s, x, y) { const [a, b, c, d] = doos(s); if (s.s === 'zuiger' && s.h) return Math.max(0, Math.hypot(x - s.x, y - s.y) - 52); return Math.hypot(Math.max(s.x + a - x, 0, x - s.x - c), Math.max(s.y + b - y, 0, y - s.y - d)); }
  const punten = s => (s.s === 'stroomplaat' ? [[s.x - 82, s.y], [s.x + 82, s.y]] : []);

  // ---------- draaien ----------
  // De wielen van een onderdeel: [x, y, straal]. Twee wielen die elkaar (bijna) raken, draaien samen.
  function wielen(s) {
    const f = kant(s), w = { rad: [[0, 0, 86]], tandwielen: [[-28, 14, 54], [44, -34, 38]], dynamo: [[-14, 6, 40]], takel: [[34, -30, 40]], sluis: [[0, -92, 26]] }[s.s];
    return w ? w.map(([x, y, r]) => [s.x + x * f, s.y + y, r]) : [];
  }
  function koppels(stukken) {
    const uit = [], w = stukken.map(wielen);
    for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) {
      let best = null; for (const a of w[i]) for (const b of w[j]) { const kier = Math.hypot(a[0] - b[0], a[1] - b[1]) - a[2] - b[2]; if (kier < 26 && (!best || kier < best.kier)) best = { a, b, kier }; }
      if (best) uit.push([i, j, best.a, best.b]);
    }
    return uit;
  }
  // Een mal ligt in een oven of sorteerder als hij er vlakbij ligt.
  const venster = s => (s.s === 'gietoven' ? [s.x, s.y + 64] : s.s === 'sorteerder' ? [s.x, s.y + 4] : null);
  function malIn(stukken, s) { const v = venster(s); let best = null; if (v) for (const m of stukken) if (m.s === 'mal') { const d = Math.hypot(m.x - v[0], m.y - v[1]); if (d < 56 && (!best || d < best.d)) best = { d, m }; } return best ? best.m.m : s.m; }

  // ---------- meedoen met een rit van werk.js ----------
  // o = wat werk.js deelt: stukken, vast, lijven, BAL, en de functies bots, meld, gehaald, lawaai, drukOp, erbij, op
  function maak(o) {
    const { stukken, vast, lijven, BAL, aan, weg, meld, tijd } = o;
    const soort = wat => stukken.map((s, nr) => ({ ...s, nr, f: kant(s) })).filter(s => s.s === wat);
    const kranen = soort('kraan'), geisers = soort('geiser').map(s => ({ ...s, spuit: false })), sluizen = soort('sluis'), lava = soort('lavabak').map(s => ({ ...s, rij: [] }));
    const bakken = soort('bak').map(s => ({ ...s, peil: s.vol ? 1 : 0, ijs: 0, krijgt: 0, over: false })), raderen = soort('rad').map(s => ({ ...s, krijgt: 0, uren: 0 }));
    const draken = soort('niesdraakje').map(s => ({ ...s, stand: 'rust', t: 0 })), blazers = soort('vriesblazer'), blokken = soort('ijs'), ketels = soort('ketel').map(s => ({ ...s, water: 0, vuur: false, druk: 0, krijgt: 0 }));
    const zuigers = soort('zuiger').map(s => ({ ...s, slot: 0, c: Math.cos(rad(s.h || 0)), z: Math.sin(rad(s.h || 0)) })), fluiten = soort('fluit'), manden = soort('mandje').map(s => ({ ...s, x0: s.x, y0: s.y, stand: 'wacht', bal: null, t: 0 }));
    const takels = soort('takel').map(s => ({ ...s, q: 0, stand: 'wacht', bal: null, t: 0 })), slopers = soort('sloopkogel').map(s => ({ ...s, px: s.x + 36 * s.f, py: s.y - 80, a: -s.f * 1.15, w: 0, los: false }));
    const grijpers = soort('grijper').map(s => ({ ...s, x0: s.x, y0: s.y, naar: s.x, stand: 'wacht', bal: null, t: 0 })), katapulten = soort('katapult').map(s => ({ ...s, bal: null, slag: -9 }));
    const dynamos = soort('dynamo').map(s => ({ ...s, t: 0 })), sloten = soort('samenslot').map(s => ({ ...s, ks: s.ks || [0, 1], open: false })), schalen = soort('weegschaal').map(s => ({ ...s, som: 0 })), wensen = soort('draak');
    const M = MAAT[o.eiland] || MAAT[1]; for (const g of grijpers) g.naar = klem(g.x0 + GRIJP * g.f, 60, M.B - 60);
    const teken = new Map(), smelt = new Map(), draait = new Map(), hoek = new Map(), gezien = new Set(), stralen = [], getimed = [];
    const paren = koppels(stukken), buren = new Map(); for (const [i, j] of paren) { for (const [a, b] of [[i, j], [j, i]]) { if (!buren.has(a)) buren.set(a, []); buren.get(a).push(b); } }
    const winden = soort('wind').map(s => ({ ...s, c: Math.cos(rad(s.h)), z: Math.sin(rad(s.h)) }));
    for (const b of bakken) weg.add('ijs' + b.nr);
    for (const s of raderen) { s.lijf = { t: 'rad', nr: s.nr, x: s.x, y: s.y, a: 0, w: 0, I: 90000, max: Infinity, ver: WIEL, d: 6, segs: [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return [24 * Math.cos(a), 24 * Math.sin(a), WIEL * Math.cos(a), WIEL * Math.sin(a)]; }) }; lijven.push(s.lijf); }
    let beurt = 0, bezig = false;

    const ontdek = (b, e) => { const k = b.b + '.' + e; if (!STOF[b.b] || gezien.has(k)) return; gezien.add(k); o.op('ontdek', { m: b.b, e, x: b.x, y: b.y }); };
    const op = (b, wat, x, y) => meld(wat, { nr: b.nr, x, y });
    function wordt(b, m) { const e = BAL[m]; b.b = m; b.r = e.r; b.m = e.m; b.nat = 0; b.dorst = 0; }
    function verdwijnt(b, wat) { if (b.weg) return; b.weg = true; b.in = null; meld(wat, { nr: b.nr, x: b.x, y: b.y, b: b.b }); }

    // Een teken met kleur k: van een knop, dynamo, ketel, weegschaal, teller of stroomplaat.
    function kleur(k) {
      teken.set(k, tijd());
      for (const s of sluizen) if (s.k === k) opent(s);
      for (const s of slopers) if ((s.k || 0) === k && !s.los) { s.los = true; op(s, 'zwaai', s.px, s.py); }
      for (const s of fluiten) if ((s.k || 0) === k) { op(s, 'toet', s.x, s.y - 40); o.lawaai(s.x, s.y, HANDEN); }
      for (const s of kranen) if (s.k === k) op(s, 'kraan', s.x + 14 * s.f, s.y + 30);
    }
    function opent(s) { if (weg.has(s.nr)) return; weg.add(s.nr); op(s, 'sluis', s.x, s.y); }
    const mag = s => s.k === undefined || aan.has(s.k);

    // ---------- waar wordt een bal heen getrokken? ----------
    const uit = { x: 0, y: 0 };
    function trek(b, e) {
      uit.x = 0; uit.y = e.rem ? -e.stijgt : G;
      const s = stof(b.b);
      for (const w of bakken) {
        if (w.ijs >= 1 || w.peil <= 0 || b.y > w.y || Math.abs(b.x - w.x) > BAK + 14) continue;
        const top = w.y - w.peil * PEIL, onder = klem((b.y + b.r - top) / (2 * b.r), 0, 1); if (!onder) continue;
        uit.y -= G * onder / (s.drijft ? (b.nat ? .5 : s.drijft) : 3.4); uit.x -= 1.6 * onder * b.vx; uit.y -= 6 * onder * b.vy;
        if (w.over) uit.x += w.f * 560 * onder;
        if (!(b.plons > tijd() - .4)) { if (b.vy > 150) meld('plons', { nr: w.nr, x: b.x, y: top, hard: b.vy }); } b.plons = tijd();
        b.zwemt = (b.zwemt || 0) + DT; if (b.zwemt > .9) ontdek(b, 'drijft');
        if (b.b === 'spons') drinkt(b, DT);
      }
      for (const g of geisers) if (g.spuit && Math.abs(b.x - g.x) < 36 && b.y < g.y + 20 && b.y > g.y - GEISER.hoog) {
        const kracht = [5600, 4300, 900][weegt(b)]; if (b.vy > -GEISER.snel) uit.y -= kracht; uit.x -= 3 * b.vx; if (b.b === 'spons') drinkt(b, DT);
      }
      return uit;
    }
    function drinkt(b, dt) { if (b.nat) return; b.dorst = (b.dorst || 0) + dt; if (b.dorst >= NAT) { b.nat = 1; b.m = 3; meld('nat', { nr: b.nr, x: b.x, y: b.y }); } }

    // ---------- een bal raakt iets ----------
    // Geeft true als de gewone botsing niet meer hoeft.
    function raakt(b, v, nx, ny, diep) {
      const vn = b.vx * nx + b.vy * ny, s = stof(b.b), hard = -vn;
      if (hard > 640) ontdek(b, 'breekt');
      if (s.breekt && hard > 1180) { verdwijnt(b, 'barst'); return true; }
      if (v.muur !== undefined) { if (s.hard && hard > 170) { sloop(v.muur, b.vx); b.vx *= .8; b.vy *= .8; return true; } }
      else if (v.nies !== undefined) { if (hard > 25) kietel(v.nies); }
      else if (v.stroom !== undefined) { const p = stukken[v.stroom]; if (Math.abs(b.x - p.x) < 20 && Math.abs(ny) > .5) { ontdek(b, 'stroom'); if (s.stroom && !aan.has(p.k || 0)) { meld('vonk', { nr: v.stroom, x: p.x, y: p.y - 20 }); o.drukOp(p.k || 0, v.stroom); } } }
      else if (v.pad !== undefined) { if (hard > 90 && ny < -.4) schiet(v.pad, b); }
      else if (v.ijs !== undefined && b.gloei > tijd()) heet(v.ijs, 9 * DT);
      return false;
    }
    function sloop(nr, vx) { if (weg.has(nr)) return; weg.add(nr); const s = stukken[nr]; meld('puin', { nr, x: s.x, y: s.y, kant: Math.sign(vx) || 1 }); }
    function kietel(nr) { const d = draken.find(q => q.nr === nr); if (d.stand !== 'rust') return; d.stand = 'kriebel'; d.t = 0; op(d, 'kriebel', d.x, d.y - 60); }
    function schiet(nr, b) {
      const k = katapulten.find(q => q.nr === nr); if (tijd() - k.slag < .6) return; k.slag = tijd(); const w = weegt(b); ontdek(b, 'zwaar');
      meld('katapult', { nr, x: k.x, y: k.y }); const p = k.bal; if (!p) return; k.bal = null; k.dicht = tijd() + 1;
      Object.assign(p, { in: null, x: k.x - 62 * k.f, y: k.y - 12, vx: k.f * SCHIET[w] * .47, vy: -SCHIET[w] * .883, w: 0 });
    }

    // ---------- machines waar een bal in valt ----------
    const MOND = { gietoven: [0, -84, 42, 26], lavabak: [0, -4, 54, 18], wissel: [0, -74, 26, 24], teller: [0, -62, 28, 18], zandloper: [0, -70, 38, 18], sorteerder: [0, -52, 44, 20], kopieer: [-84, 11, 22, 30] };
    const machines = stukken.map((s, nr) => ({ ...s, nr, f: kant(s), tel: 0, om: kant(s) })).filter(s => MOND[s.s]);
    for (const s of machines) if (s.s === 'gietoven' || s.s === 'sorteerder') s.m = malIn(stukken, s);
    const eruit = (b, x, y, vx, vy) => Object.assign(b, { in: null, x, y, vx, vy, w: 0, lus: {}, sprong: true });
    const straks = (s, b, duur, doe) => { b.in = { machine: s.nr }; b.vx = b.vy = 0; b.x = s.x; b.y = s.y; getimed.push({ nr: s.nr, van: tijd(), tot: tijd() + duur, b, doe }); };
    const vrij = s => !getimed.some(q => q.nr === s.nr && q.tot - tijd() > q.tot - q.van - .3) && !(s.dicht > tijd());
    function slik(s, b) {
      const { x, y, f, nr } = s, e = stof(b.b);
      if (s.s === 'gietoven') { if (getimed.some(q => q.nr === nr)) return false; meld('oven', { nr, x, y }); straks(s, b, OVEN, () => { if (s.m) wordt(b, s.m); if (e !== stof(b.b) && ['kogel', 'goud', 'steen'].includes(b.b)) b.gloei = tijd() + 1.2; eruit(b, x + 106 * f, y + 58, 190 * f, 0); meld('gegoten', { nr, x: b.x, y: b.y }); }); }
      if (s.s === 'lavabak') {
        ontdek(b, 'heet'); if (e.heet === 'brandt' || e.heet === 'smelt') { verdwijnt(b, e.heet); return true; }
        meld('blub', { nr, x, y }); straks(s, b, .9, () => { if (e.heet === 'steen') { wordt(b, 'steen'); meld('gebakken', { nr, x, y }); } b.gloei = tijd() + KOORTS; eruit(b, x + 20 * f, y - 40, 250 * f, -640); meld('spuug', { nr, x: b.x, y: b.y }); });
      }
      if (s.s === 'wissel') { const k = s.om; s.om = -k; meld('wissel', { nr, x, y }); s.klep = -k; straks(s, b, .35, () => eruit(b, x + 58 * k, y + 74, 130 * k, 190)); }
      if (s.s === 'teller') { s.tel++; o.op('tel', { nr, x, y, n: s.tel }); if (s.tel === (s.n || 3)) { straks(s, b, .4, () => eruit(b, x, y + 78, 0, 60)); meld('geteld', { nr, x, y }); o.drukOp(s.k || 0, nr); return true; } straks(s, b, .4, () => eruit(b, x, y + 78, 0, 60)); }
      if (s.s === 'zandloper') { meld('zand', { nr, x, y }); straks(s, b, LOOPT, () => { eruit(b, x, y + 84, 0, 60); meld('zandop', { nr, x, y }); }); }
      if (s.s === 'sorteerder') { const goed = b.b === s.m; s.keus = goed ? 1 : -1; meld(goed ? 'goedezo' : 'jijniet', { nr, x, y }); straks(s, b, .4, () => eruit(b, x + (goed ? 74 : -74), y + 78, goed ? 130 : -130, 90)); }
      if (s.s === 'kopieer') {
        if (getimed.some(q => q.nr === nr)) return false; meld('ratel', { nr, x, y });
        straks(s, b, OVEN, () => { eruit(b, x + 96 * f, y + 32, 180 * f, 0); if (o.ballen().length < 12) { const c = o.erbij(x + 96 * f, y - 26, b.b, b.nr, { vx: 230 * f, kopie: true }); if (b.nat) { c.nat = 1; c.m = 3; } } meld('kopie', { nr, x: b.x, y }); });
      }
      return true;
    }

    // Wat er per bal gebeurt nadat hij bewogen heeft.
    function bal(b) {
      const e = BAL[b.b]; if (e.rem) return; const t = tijd();
      for (const s of machines) { const m = MOND[s.s]; if (b.vy > -80 && Math.abs(b.x - s.x - m[0] * s.f) < m[2] && Math.abs(b.y - s.y - m[1]) < m[3] && vrij(s) && slik(s, b)) { if (b.in) b.in.dicht = true; return; } }
      for (const k of katapulten) if (!k.bal && !(k.dicht > t) && Math.abs(b.x - k.x + 62 * k.f) < 26 && Math.abs(b.y - k.y - 14) < 24) { k.bal = b; b.in = { open: true }; Object.assign(b, { x: k.x - 62 * k.f, y: k.y + 14, vx: 0, vy: 0 }); op(k, 'legt', b.x, b.y); return; }
      for (const m of manden) if (m.stand === 'wacht' && Math.abs(b.x - m.x) < 34 && Math.abs(b.y - m.y - 34) < 18) { m.stand = 'vol'; m.t = 0; m.bal = b; b.in = { open: true }; b.vx = b.vy = 0; op(m, 'instap', b.x, b.y); return; }
      for (const q of takels) if (q.stand === 'wacht' && !(q.dicht > t) && Math.abs(b.x - q.x + 42 * q.f) < 44 && Math.abs(b.y - q.y - HIJS + 24) < 22) { q.stand = 'vol'; q.bal = b; b.in = { open: true }; b.vx = b.vy = 0; b.x = q.x - 42 * q.f; b.y = q.y + HIJS - b.r - 6; op(q, 'haakt', b.x, b.y); return; }
      for (const g of grijpers) if (g.stand === 'wacht' && t > (b.greep || 0) && Math.abs(b.x - g.x) < 40 && b.y > g.y0 + 30 && b.y < g.y0 + GRIJPT) { g.stand = 'pakt'; g.t = 0; g.bal = b; g.vx = b.x; g.vy = b.y; b.in = { open: true }; b.vx = b.vy = 0; op(g, 'hebbes', b.x, b.y); return; }
      for (const q of slopers) {
        const kx = q.px + TOUW * Math.sin(q.a), ky = q.py + TOUW * Math.cos(q.a), snel = Math.abs(q.w * TOUW); if (Math.hypot(b.x - kx, b.y - ky) > b.r + KOGEL) continue;
        if (snel > 200) { ontdek(b, 'breekt'); if (stof(b.b).breekt) { verdwijnt(b, 'barst'); return; } }
        o.bots(b, kx, ky, KOGEL, { t: 'lijn' }, { vx: q.w * TOUW * Math.cos(q.a), vy: -q.w * TOUW * Math.sin(q.a), k: () => 1 / 60, zet: () => {} });
      }
      for (const s of wensen) if (b.b === 'hart' && Math.hypot(b.x - s.x, b.y - s.y) < 62) { b.in = { dicht: true }; b.x = s.x; b.y = s.y; o.gehaald(s.nr, 'hartin', { x: s.x, y: s.y }); return; }
      for (const s of stralen) if (Math.abs(b.x - s.x) < b.r + 12 && b.y > s.y1 && b.y < s.y2 + 20 && b.b === 'spons') drinkt(b, DT);
    }

    // ---------- water ----------
    // Een straal valt recht naar beneden, tot hij iets raakt.
    const stil = R.schermen(vast);
    function straal(x, y, nr) {
      let t = 3000, w = null;
      for (const q of stil) { if ((q.v.tot !== undefined && weg.has(q.v.tot)) || (q.v.luik !== undefined && o.open.has(q.v.luik))) continue; const d = R.straalScherm(x, y, 0, 1, q); if (d < t) { t = d; w = q.v; } }
      for (const s of raderen) if (Math.abs(x - s.x) < WIEL - 6 && s.y > y) { const d = s.y - Math.sqrt(WIEL * WIEL - (x - s.x) ** 2) - y; if (d < t) { t = d; w = { rad: s }; } }
      let y2 = y + t;
      if (w && w.rad) { w.rad.krijgt = tijd(); w.rad.kant = x >= w.rad.x ? 1 : -1; }
      if (w && w.bak !== undefined) { const b = bakken.find(q => q.nr === w.bak); b.krijgt = tijd(); y2 = Math.max(y, Math.min(y2, b.y - b.peil * PEIL)); }
      if (w && w.ketel !== undefined) ketels.find(q => q.nr === w.ketel).krijgt = tijd();
      stralen.push({ x, y1: y, y2, nr });
    }
    function vloeit() {
      stralen.length = 0; const nu = tijd();
      for (const s of kranen) if (mag(s)) straal(s.x + 14 * s.f, s.y + 30, s.nr);
      for (const w of bakken) if (w.over) straal(w.x + (BAK + 22) * w.f, w.y - LIP - 4, w.nr);
      for (const w of bakken) {
        const krijgt = nu - w.krijgt < DTP * 1.5 && w.krijgt > 0; w.over = false;
        if (w.ijs >= 1) continue;
        if (krijgt) { if (w.peil < 1) { w.peil = Math.min(1, w.peil + DTP / 3); bezig = true; if (w.peil >= 1) op(w, 'vol', w.x, w.y - PEIL); } else w.over = true; }
      }
      for (const k of ketels) {
        if (nu - k.krijgt < DTP * 1.5 && k.krijgt > 0 && k.water < 1) { if (!k.water) op(k, 'gevuld', k.x, k.y - 80); k.water = Math.min(1, k.water + DTP / 1.6); bezig = true; }
        if (k.water >= 1 && k.vuur && k.druk < 1) { if (!k.druk) op(k, 'kookt', k.x, k.y); k.druk = Math.min(1, k.druk + DTP / 1.4); bezig = true; if (k.druk >= 1) { op(k, 'stoom', k.x, k.y - 100); o.drukOp(k.k || 0, k.nr); } }
      }
    }

    // ---------- warm en koud ----------
    function heet(nr, dt) { if (weg.has(nr)) return; const t = (smelt.get(nr) || 0) + dt / .9, s = stukken[nr]; if (!smelt.get(nr)) meld('sis', { nr }); smelt.set(nr, t); bezig = true; if (t >= 1) { weg.add(nr); meld('gesmolten', { nr, x: s.x, y: s.y }); if (s.b) o.erbij(s.x, s.y, s.b, nr); } }
    const in_ = (x, y, v) => x > v[0] && x < v[2] && y > v[1] && y < v[3];
    function warmte(v) {
      for (const s of blokken) if (in_(s.x, s.y, v)) heet(s.nr, DTP);
      for (const w of bakken) if (w.ijs > 0 && v[0] < w.x + BAK && v[2] > w.x - BAK && w.y - PEIL > v[1] - 20 && w.y - PEIL < v[3] + 20) { const was = w.ijs; w.ijs = Math.max(0, w.ijs - DTP / .7); bezig = true; w.dooi = tijd(); if (was >= 1) { weg.add('ijs' + w.nr); op(w, 'dooi', w.x, w.y - PEIL); for (const b of o.ballen()) if (b.in && b.in.vries === w.nr) b.in = null; } }
      for (const k of ketels) if (!k.vuur && v[0] < k.x + 50 && v[2] > k.x - 50 && k.y + 50 > v[1] && k.y + 50 < v[3] + 20) { k.vuur = true; op(k, 'vuur', k.x, k.y + 60); }
    }
    function klimaat() {
      for (const s of lava) warmte([s.x - 62, s.y - WARM, s.x + 62, s.y - 10]);
      for (const d of draken) {
        if (d.stand === 'rust') continue; d.t += DTP; bezig = true;
        if (d.stand === 'kriebel' && d.t > .6) { d.stand = 'niest'; d.t = 0; op(d, 'hatsjoe', d.x + 90 * d.f, d.y - 32); }
        if (d.stand === 'niest') {
          const v = [Math.min(d.x + 40 * d.f, d.x + VLAM * d.f), d.y - 84, Math.max(d.x + 40 * d.f, d.x + VLAM * d.f), d.y + 22]; warmte(v);
          for (const b of o.ballen()) if (!b.in && !b.weg && in_(b.x, b.y, v)) { const e = stof(b.b); ontdek(b, 'heet'); if (e.heet === 'steen') { wordt(b, 'steen'); meld('gebakken', { nr: d.nr, x: b.x, y: b.y }); } else if (e.heet !== 'kan') verdwijnt(b, e.heet); else b.gloei = tijd() + KOORTS; }
          if (d.t > 1) { d.stand = 'moe'; d.t = 0; }
        }
        if (d.stand === 'moe' && d.t > 1.2) d.stand = 'rust';
      }
      for (const s of blazers) {
        if (!mag(s)) continue; const x1 = Math.min(s.x + 40 * s.f, s.x + KOUD * s.f), x2 = Math.max(s.x + 40 * s.f, s.x + KOUD * s.f);
        for (const w of bakken) if (w.ijs < 1 && w.peil > .9 && !(tijd() - w.dooi < 3) && x1 < w.x + BAK - 30 && x2 > w.x - BAK + 30 && Math.abs(w.y - PEIL - s.y) < 76) { // na het dooien duurt het even voor het weer vriest
          w.ijs = Math.min(1, w.ijs + DTP / .9); bezig = true; if (w.ijs < 1) continue;
          weg.delete('ijs' + w.nr); op(w, 'bevroren', w.x, w.y - PEIL);
          for (const b of o.ballen()) if (!b.in && Math.abs(b.x - w.x) < BAK && b.y > w.y - PEIL - 30 && b.y < w.y) { if (b.y < w.y - PEIL + 12) { b.y = w.y - PEIL - b.r - 7; b.vy = 0; } else { b.in = { vries: w.nr, open: true }; b.vx = b.vy = 0; } }
        }
      }
    }

    // ---------- tandwielen ----------
    function tandwerk() {
      draait.clear(); const nu = tijd(), rij = [];
      for (const s of raderen) { const l = s.lijf, nat = nu - s.krijgt < DTP * 1.5 && s.krijgt > 0; if (nat) l.w += klem(s.kant * 2.6 - l.w, -5 * DTP, 5 * DTP); if (nat && Math.abs(l.w) > 1) { if (!s.uren) op(s, 'rad', s.x, s.y); s.uren += DTP; draait.set(s.nr, Math.sign(l.w)); rij.push(s.nr); } }
      while (rij.length) { const i = rij.shift(); for (const j of buren.get(i) || []) if (!draait.has(j)) { draait.set(j, -draait.get(i)); rij.push(j); if (stukken[j].s === 'tandwielen' && !hoek.has(j)) meld('ratelt', { nr: j, x: stukken[j].x, y: stukken[j].y }); if (stukken[j].s === 'sluis') { opent(stukken[j].nr === undefined ? { ...stukken[j], nr: j } : stukken[j]); draait.delete(j); } } }
      for (const [i, k] of draait) hoek.set(i, (hoek.get(i) || 0) + k * 2.6 * DTP);
      for (const s of dynamos) if (draait.has(s.nr) && s.t < 1) { if (!s.t) op(s, 'laadt', s.x, s.y); s.t += DTP / .7; bezig = true; if (s.t >= 1) { meld('vonk', { nr: s.nr, x: s.x, y: s.y - 60 }); o.drukOp(s.k || 0, s.nr); } }
    }

    // ---------- alles wat beweegt ----------
    function stap() {
      const t = tijd(); beurt++;
      if (beurt % PAS === 1) {
        bezig = false; vloeit(); klimaat(); tandwerk();
        for (const s of schalen) { let som = 0; for (const b of o.ballen()) if (!b.in && !b.weg && Math.abs(b.x - s.x) < 62 && b.y > s.y - 130 && b.y < s.y - 44) { som += weegt(b); ontdek(b, 'zwaar'); } if (som > s.som) op(s, 'weegt', s.x, s.y); s.som = som; if (som >= (s.n || 1) && !aan.has(s.k || 0)) o.drukOp(s.k || 0, s.nr); }
        for (const s of sloten) { if (s.open) continue; s.brandt = s.ks.map(k => teken.has(k) && (!s.t || t - teken.get(k) < s.t)); if (s.brandt.every(Boolean)) { s.open = true; if (s.k === undefined) o.gehaald(s.nr, 'slot', { x: s.x, y: s.y }); else { op(s, 'slot', s.x, s.y); o.drukOp(s.k, s.nr); } } }
        for (const s of kranen) if (mag(s)) bezig = bezig || t < 1;
      }
      for (const g of geisers) { const p = t % GEISER.om, spuit = p > GEISER.van && p < GEISER.tot; if (spuit && !g.spuit) o.op('spuit', { nr: g.nr, x: g.x, y: g.y }); g.spuit = spuit; g.p = p; if (o.ballen().some(b => !b.in && Math.abs(b.x - g.x) < 70 && Math.abs(b.y - g.y) < 80)) bezig = true; }
      for (let i = 0; i < getimed.length; i++) if (t >= getimed[i].tot) { const q = getimed.splice(i--, 1)[0]; if (!q.b.weg) q.doe(); }
      for (const s of zuigers) {
        if (!aan.has(s.k || 0) || t < s.slot) continue;
        for (const b of o.ballen()) {
          if (b.in || b.weg || BAL[b.b].rem) continue; const dx = b.x - s.x, dy = b.y - s.y, ver = dx * s.c + dy * s.z, naast = -dx * s.z + dy * s.c; if (ver < 22 || ver > 34 + b.r + 26 || Math.abs(naast) > 46) continue;
          s.slot = t + 1; s.stoot = t; op(s, 'bonk', b.x, b.y); ontdek(b, 'breekt'); if (stof(b.b).breekt) { verdwijnt(b, 'barst'); continue; }
          const v = weegt(b) > 1 ? STOOT * .68 : STOOT; b.vx = v * s.c; b.vy = v * s.z; b.w = 0; b.x += 6 * s.c; b.y += 6 * s.z;
        }
      }
      for (const q of slopers) {
        if (!q.los) continue; q.w += (-(G / TOUW) * Math.sin(q.a) - .22 * q.w) * DT; q.a += q.w * DT;
        const x = q.px + TOUW * Math.sin(q.a), y = q.py + TOUW * Math.cos(q.a), snel = Math.abs(q.w * TOUW); if (snel > 60 && Math.abs(q.a) + Math.abs(q.w) * .1 > .35) bezig = true;
        if (snel > 150) for (const v of vast) { if (v.muur !== undefined && !weg.has(v.muur)) { const [a, b] = N.dichtstbij(v, x, y); if (Math.hypot(a - x, b - y) < v.d + KOGEL) { sloop(v.muur, q.w); q.w *= .9; } } else if (v.nies !== undefined && Math.hypot(v.x - x, v.y - y) < v.d + KOGEL) { kietel(v.nies); q.w *= -.4; } }
      }
      for (const g of grijpers) {
        if (g.stand === 'wacht') continue; g.t += DT; bezig = true; const b = g.bal;
        if (g.stand === 'pakt') { const u = zacht(Math.min(1, g.t / .6)); g.arm = g.t < .3 ? (g.vy - g.y0 - 60) * g.t / .3 : (g.vy - g.y0 - 60) * (1 - (g.t - .3) / .3); if (g.t > .3) { b.x = g.vx + (g.x - g.vx) * u; b.y = g.vy + (g.y0 + 52 - g.vy) * (g.t - .3) / .3; } if (g.t >= .6) { g.stand = 'rijdt'; g.t = 0; g.arm = 0; } } else if (g.stand === 'rijdt') { const u = zacht(Math.min(1, g.t / 1.5)); g.x = g.x0 + (g.naar - g.x0) * u; b.x = g.x; b.y = g.y0 + 52; if (g.t >= 1.5) { g.stand = 'terug'; g.t = 0; g.bal = null; b.greep = t + 2; eruit(b, g.x, g.y0 + 60, 0, 30); op(g, 'laatlos', b.x, b.y); } } else { const u = zacht(klem((g.t - .4) / 1.4, 0, 1)); g.x = g.naar + (g.x0 - g.naar) * u; if (u >= 1) { g.stand = 'wacht'; g.x = g.x0; } }
      }
      for (const q of takels) {
        const loopt = draait.has(q.nr) || (q.k !== undefined && aan.has(q.k));
        if (q.stand === 'vol') { if (loopt) { q.q = Math.min(1, q.q + DT / 2); bezig = true; } const b = q.bal; b.y = q.y + HIJS - q.q * (HIJS - 74) - b.r - 6; if (q.q >= 1) { q.stand = 'leeg'; q.bal = null; q.dicht = t + 1.5; q.kiep = t; eruit(b, b.x + 8 * q.f, b.y - 6, 210 * q.f, -120); op(q, 'boven', b.x, b.y); } } else if (q.stand === 'leeg' && t > q.dicht - .8) { q.q = Math.max(0, q.q - DT / 1.2); if (!q.q) q.stand = 'wacht'; }
      }
      for (const m of manden) if (m.bal) {
        const b = m.bal; m.t += DT; if (m.stand === 'vol' && m.t > .5 && mag(m)) { m.stand = 'stijgt'; op(m, 'stijgt', m.x, m.y); }
        if (m.stand === 'stijgt') {
          let vx = 0; for (const w of winden) if (w.k === undefined || aan.has(w.k)) { const dx = m.x - w.x, dy = m.y - 40 - w.y, ver = dx * w.c + dy * w.z, naast = -dx * w.z + dy * w.c; if (ver > 0 && ver < N.BLAAS + 60 && Math.abs(naast) < 96) vx += 150 * w.c; }
          let vrijOp = true; m.y -= 130 * DT; m.x += vx * DT;
          for (const v of vast) { if ((v.tot !== undefined && weg.has(v.tot)) || (v.luik !== undefined && o.open.has(v.luik))) continue; const [qx, qy] = N.dichtstbij(v, m.x, m.y - 50), d = Math.hypot(qx - m.x, qy - m.y + 50); if (d < v.d + 54) { if (v.prik) { m.stand = 'stuk'; m.bal = null; weg.add(m.nr); eruit(b, m.x, m.y + 36, 0, 0); meld('knal', { x: m.x, y: m.y - 50, b: 'ballon', nr: m.nr }); o.lawaai(m.x, m.y); break; } vrijOp = false; m.x += (m.x - qx) / (d || 1) * (v.d + 54 - d); m.y += (m.y - 50 - qy) / (d || 1) * (v.d + 54 - d); } }
          if (vrijOp) bezig = true;
        }
        if (m.bal) { b.x = m.x; b.y = m.y + 32; }
      }
    }
    return { glad: 0, kleur, trek, raakt, bal, stap, voelt: () => {}, tegen: () => {}, stralen, bakken, raderen, geisers, draken, ketels, zuigers, manden, takels, slopers, grijpers, katapulten, dynamos, sloten, schalen, machines, getimed, smelt, draait, hoek, teken, paren, get bezig() { return bezig || getimed.length > 0; } };
  }

  return { MAAT, STOF, STOFFEN, EIGENSCHAPPEN, BALLEN, SOORTEN, eigen, DOOS, doos, BAK, LIP, RAND, PEIL, WIEL, HIJS, GRIJP, GRIJPT, TOUW, KOGEL, GEISER, WARM, VLAM, KOUD, LOOPT, OVEN, stof, vormen, afstand, punten, wielen, koppels, venster, malIn, maak };
})();
if (typeof module !== 'undefined') module.exports = Eiland;
