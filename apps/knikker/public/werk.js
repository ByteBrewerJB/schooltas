// Knikkerbaan – de natuurkunde van de Werkplaats (fase 2): een groter veld met machines die elkaar aanzetten.
// Dit bestand tekent niets. natuur.js blijft de natuurkunde van het bos (fase 1); wat gelijk is, komt daarvandaan.
//
// Het veld is 1600 breed en 1000 hoog (y loopt naar beneden), met een vloer, wanden en een plafond. Alles is een
// stuk, ook de ballen en de doelen. Bij Start komt alles tegelijk los. De stukken uit het bos (plank, bocht, veer,
// lus, molen, wind, bel) werken hier ook, en verder:
//   { s: 'bal', x, y, b }          b = 'knikker', 'kogel' (zwaar, van ijzer), 'stuiter', 'ballon' (stijgt op) of
//                                  'post' (een ballon met een knikker eraan)
//   { s: 'wip', x, y, f }          een wip; f = 1: rechts laag, f = -1: links laag
//   { s: 'domino', x, y }          een plankje met vijf dominostenen
//   { s: 'band', x, y, f, k }      een lopende band; f = welke kant op
//   { s: 'katrol', x, y, f }       een lift: twee bakjes aan één touw; f = 1: links hoog, f = -1: rechts hoog
//   { s: 'kanon', x, y, h }        slikt een bal in en schiet hem naar h
//   { s: 'buis', x, y, h, k }      twee buizen met dezelfde kleur horen bij elkaar; h = waar de opening heen wijst
//   { s: 'magneet', x, y, k }      trekt kogels aan
//   { s: 'cactus', x, y }          prikt ballonnen kapot
//   { s: 'knop', x, y, h, k }      zet alles met dezelfde kleur om
//   { s: 'luik', x, y, h, k }      gaat open als de knop met die kleur is ingedrukt
//   doelen: { s: 'emmer', x, y, b }, { s: 'raket', x, y, k }, { s: 'lamp', x, y, k }, { s: 'egel', x, y }
//           en elke bal met `doel: true` (een ballon die kapot moet)
// k = kleur (0 t/m 3). Een band, ventilator of magneet zonder kleur staat altijd aan; met een kleur begint een band of
// ventilator uit, en gaat een magneet juist uit als de knop wordt ingedrukt.
// Met een `wereld` erbij is het fase 3, de ruimte: dan doet ruimte.js mee (X), met andere zwaartekracht en meer onderdelen.
// Met een `eiland` is het fase 4, het Vulkaaneiland: dan doet eiland.js mee, en eiland = 2 geeft een groter veld (zie maat()).
'use strict';
const Werk = (() => {
  const N = typeof Natuur !== 'undefined' ? Natuur : require('./natuur.js');
  const R = typeof Ruimte !== 'undefined' ? Ruimte : require('./ruimte.js');
  const E = typeof Eiland !== 'undefined' ? Eiland : require('./eiland.js');
  const B = 1600, H = 1000, GROND = 960, G = 1000, DT = N.DT, rad = N.rad;
  const BAL = {
    knikker: { r: 18, m: 1, e: .28, wind: 1 },
    kogel: { r: 22, m: 6, e: .1, wind: .2 },
    stuiter: { r: 20, m: .7, e: .82, wind: 1 },
    ballon: { r: 30, m: .15, e: .3, wind: .3, stijgt: 250, rem: 1.7 },
    post: { r: 30, m: 1.1, e: .3, wind: .3, stijgt: 0, rem: 1.1 },
    robot: { r: 27, m: 4, e: 0, wind: .3, loopt: true }, // alleen in de ruimte
    koe: { r: 31, m: 5, e: .22, wind: .25 },
    ...E.BALLEN, // alleen op het eiland
  };
  const WIP = 125, WIPHOEK = rad(21), LIP = 24;
  const STEEN = 64, STENEN = 5, TUSSEN = 36, RIJ = 95;
  const BAND = 120, BANDSNEL = 230, BANDDIK = 15;
  const KATROL = 130, BAK = 50, HEF = 95, KIEP = rad(13);
  const KANON = 32, LOOP = 82, SCHOT = 1000, LONT = .8;
  const BUIS = 32, BUISSNEL = 380;
  const MAGNEET = 26, TREK = 250;
  const KNOP = 26, LUIK = 65, OOR = 330;
  const WRIJVING = .55, MAXSNEL = 1700;
  const DOELEN = new Set(['emmer', 'raket', 'lamp', 'egel', 'vriend', 'draak']);
  const isDoel = s => DOELEN.has(s.s) || !!s.doel || (s.s === 'samenslot' && s.k === undefined); // met een kleur geeft een slot alleen een teken
  const maat = eiland => E.MAAT[eiland] || { B, H, GROND };
  const lijn = (x1, y1, x2, y2, extra) => ({ t: 'lijn', x1, y1, x2, y2, d: N.DIK, ...extra });
  const schuin = (s, half) => { const c = Math.cos(rad(s.h || 0)), z = Math.sin(rad(s.h || 0)); return [s.x - half * c, s.y - half * z, s.x + half * c, s.y + half * z]; };

  // ---------- vormen die stilstaan ----------
  function vormen(s, nr) {
    if (R.eigen.has(s.s)) return R.vormen(s, nr);
    if (E.eigen.has(s.s)) return E.vormen(s, nr);
    switch (s.s) {
      case 'domino': return [lijn(s.x - RIJ, s.y, s.x + RIJ, s.y)];
      case 'band': return [lijn(s.x - BAND, s.y, s.x + BAND, s.y, { d: BANDDIK, band: nr })];
      case 'knop': { const c = Math.cos(rad(s.h || 0)), z = Math.sin(rad(s.h || 0)); const [a, b, d, e] = schuin(s, KNOP); return [lijn(a + 5 * z, b - 5 * c, d + 5 * z, e - 5 * c, { d: 12, knop: s.k || 0, nr, naar: [z, -c] })]; }
      case 'luik': return [lijn(...schuin(s, LUIK), { luik: nr })];
      case 'cactus': return [lijn(s.x, s.y - 34, s.x, s.y + 30, { d: 17, prik: true })];
      case 'magneet': return [{ t: 'boog', x: s.x, y: s.y, r: 0, van: 0, hoek: Math.PI * 2, d: MAGNEET }];
      case 'raket': return [lijn(s.x, s.y - 74, s.x, s.y - 26, { d: 24, raket: nr })];
      case 'egel': return [lijn(s.x - 52, s.y - 10, s.x + 52, s.y - 10, { d: 10 }), lijn(s.x - 58, s.y - 34, s.x - 58, s.y - 6, { d: 5 }), lijn(s.x + 58, s.y - 24, s.x + 58, s.y - 6, { d: 5 })];
      case 'emmer': return N.emmerVormen(s);
      default: return N.vormen(s, nr); // de stukken uit het bos; van een bal, wip of buis komt er niets
    }
  }
  function punten(s) {
    if (R.eigen.has(s.s)) return R.punten(s);
    if (E.eigen.has(s.s)) return E.punten(s);
    if (s.s === 'band') return [[s.x - BAND, s.y], [s.x + BAND, s.y]];
    if (s.s === 'domino') return [[s.x - RIJ, s.y], [s.x + RIJ, s.y]];
    if (s.s === 'luik') { const [a, b, c, d] = schuin(s, LUIK); return [[a, b], [c, d]]; }
    return N.punten(s);
  }

  // ---------- een rit ----------
  // op(wat, gegevens): zie gebeurt() in app.js en werkbord.js
  function rit({ stukken, sterren = [], wereld, eiland }, op = () => {}) {
    const { B, H, GROND } = maat(eiland), vast = [
      { t: 'lijn', x1: -200, y1: GROND + 40, x2: B + 200, y2: GROND + 40, d: 40, vloer: true }, { t: 'lijn', x1: -200, y1: -40, x2: B + 200, y2: -40, d: 40 },
      { t: 'lijn', x1: -40, y1: -400, x2: -40, y2: H + 100, d: 40 }, { t: 'lijn', x1: B + 40, y1: -400, x2: B + 40, y2: H + 100, d: 40 }];
    const soort = wat => stukken.map((s, nr) => ({ ...s, nr })).filter(s => s.s === wat);
    stukken.forEach((s, i) => vast.push(...vormen(s, i)));
    const lussen = soort('lus'), bellen = soort('bel'), emmers = soort('emmer'), egels = soort('egel'), magneten = soort('magneet'), buizen = soort('buis');
    const winden = soort('wind').map(s => ({ ...s, c: Math.cos(rad(s.h)), z: Math.sin(rad(s.h)) }));
    const kanonnen = soort('kanon').map(s => ({ ...s, vol: null, tot: 0, slot: 0 }));

    // Dingen die om één punt draaien: a = de hoek, w = hoe snel, I = hoe zwaar ze draaien, segs = de lijnen eraan.
    const lijven = [];
    for (const s of soort('wip')) lijven.push({ t: 'wip', nr: s.nr, x: s.x, y: s.y, a: (s.f || 1) * WIPHOEK, w: 0, I: 6000, max: WIPHOEK, ver: WIP + LIP, d: N.DIK, segs: [[-WIP, 0, WIP, 0], [-WIP, 0, -WIP - 4, -LIP], [WIP, 0, WIP + 4, -LIP]] });
    for (const s of soort('molen')) lijven.push({ t: 'molen', nr: s.nr, x: s.x, y: s.y, a: Math.PI / 4, w: 0, I: 2600, max: Infinity, ver: N.MOLEN, d: 6, segs: [0, 1, 2, 3].map(i => [0, 0, N.MOLEN * Math.cos(i * Math.PI / 2), N.MOLEN * Math.sin(i * Math.PI / 2)]) });
    for (const s of soort('domino')) for (let j = 0; j < STENEN; j++) lijven.push({ t: 'steen', nr: s.nr, j, x: s.x + (j - (STENEN - 1) / 2) * TUSSEN, y: s.y - N.DIK, a: 0, w: 0, I: 760, max: 1.46, ver: STEEN, d: 5, segs: [[0, 0, 0, -STEEN]] });
    const stenen = lijven.filter(l => l.t === 'steen').sort((a, b) => a.x - b.x);
    // Een lift: q = hoeveel het linkerbakje onder het midden hangt. Het rechterbakje hangt evenveel erboven.
    const liften = soort('katrol').map(s => ({ nr: s.nr, x: s.x, y: s.y, q: -(s.f || 1) * HEF, w: 0, I: 1.6, kiep: 0 }));

    const aan = new Set(), open = new Map(), gedaan = new Set(), gehad = new Set(), weg = new Set();
    const doelen = stukken.map((s, i) => i).filter(i => isDoel(stukken[i]));
    let ballen = [], tijd = 0, volgnr = 0, nieuws = 0, vers = 0, X = null;
    const ooit = new Set(); // in de ruimte kan iets eeuwig rondjes draaien: dan telt alleen wat voor het eerst gebeurt
    const meld = (wat, g) => { nieuws = tijd; if (X && !ooit.has(wat + g.nr)) { ooit.add(wat + g.nr); vers = tijd; } op(wat, g); };
    const gehaald = (nr, wat, g) => { if (gedaan.has(nr)) return; gedaan.add(nr); meld(wat, { nr, ...g }); };

    function erbij(x, y, b, van, extra) {
      const e = BAL[b], bal = { id: volgnr++, nr: van, b, x, y, r: e.r, m: e.m, vx: 0, vy: 0, w: 0, hoek: 0, lus: {}, bel: {}, binnen: {}, tik: -1, raakt: 0, klaar: false, stil: 0, ax: x, ay: y, ...extra };
      if (e.loopt) { const s = stukken[van]; bal.kant = s.f || 1; if (s.s === 'bal') bal.k = s.k; }
      ballen.push(bal); return bal;
    }
    for (const s of soort('bal')) erbij(s.x, s.y, s.b, s.nr);

    function lawaai(x, y, ver = OOR) { for (const e of egels) if (Math.hypot(e.x - x, e.y - 30 - y) < ver) gehaald(e.nr, 'wakker', { x: e.x, y: e.y }); }
    function drukOp(k, nr) {
      if (aan.has(k)) return;
      aan.add(k); meld('knop', { k, nr });
      stukken.forEach((s, i) => {
        if ((s.k || 0) !== k || (s.k === undefined && !['luik', 'raket', 'lamp'].includes(s.s))) return;
        if (s.s === 'luik') { open.set(i, 0); op('luik', { nr: i }); }
        if (s.s === 'raket') { weg.add(i); gehaald(i, 'raket', { x: s.x, y: s.y }); }
        if (s.s === 'lamp') gehaald(i, 'lamp', { x: s.x, y: s.y });
      });
      if (X) X.kleur(k);
    }
    function knal(b) {
      if (b.weg) return;
      b.weg = true; meld('knal', { x: b.x, y: b.y, b: b.b, nr: b.nr }); lawaai(b.x, b.y);
      if (b.nr !== undefined && stukken[b.nr] && stukken[b.nr].doel) gehaald(b.nr, 'prik', { x: b.x, y: b.y });
      if (b.b === 'post') erbij(b.x, b.y + 54, 'knikker', b.nr, { vx: b.vx * .5, vy: b.vy * .5 });
    }
    const deelt = { stukken, vast, lijven, BAL, aan, open, weg, meld, gehaald, lawaai, drukOp, knal, erbij, tijd: () => tijd, ballen: () => ballen };
    if (wereld) X = R.maak({ ...deelt, wereld });
    else if (eiland) X = E.maak({ ...deelt, eiland, bots, op });
    const glad = X && X.glad;

    // Botsing van bal b met een punt (qx, qy). `mee` = snelheid van dat punt, en hoe het ding zelf meegeeft.
    function bots(b, qx, qy, dik, v, mee) {
      let nx = b.x - qx, ny = b.y - qy;
      const af = Math.hypot(nx, ny), diep = b.r + dik - af;
      if (diep <= 0) return;
      if (af > 1e-6) { nx /= af; ny /= af; } else { nx = 0; ny = -1; }
      if (v.prik && (b.b === 'ballon' || b.b === 'post')) { knal(b); return; }
      if (X && X.raakt(b, v, nx, ny, diep)) return;
      b.x += nx * diep; b.y += ny * diep;
      let mvx = mee ? mee.vx : 0, mvy = mee ? mee.vy : 0;
      if (v.band !== undefined && ny < -.5) { const s = stukken[v.band]; if (s.k === undefined || aan.has(s.k)) mvx = (s.f || 1) * BANDSNEL; }
      const rvx = b.vx - mvx, rvy = b.vy - mvy, vn = rvx * nx + rvy * ny;
      if (v.knop !== undefined && b.b !== 'ballon' && nx * v.naar[0] + ny * v.naar[1] > .4) drukOp(v.knop, v.nr);
      if (vn >= 0) return;
      b.raakt = tijd;
      const hard = -vn, soort = BAL[b.b];
      if (v.veer && nx * v.veer[0] + ny * v.veer[1] > .5) {
        const uit = b.b === 'ballon' || b.b === 'post' ? 200 : Math.max(N.VEERKRACHT, hard * .8);
        b.vx += (uit - vn) * v.veer[0]; b.vy += (uit - vn) * v.veer[1];
        meld('veer', { nr: v.nr, x: qx, y: qy });
        return;
      }
      if (hard > 90 && tijd - b.tik > .05) { b.tik = tijd; op('tik', { hard, x: qx, y: qy, b: b.b }); }
      const e = v.zacht ? .05 : hard > 70 ? (mee ? soort.e * .5 : soort.e) : 0, im = 1 / b.m;
      const jn = -(1 + e) * vn / (im + (mee ? mee.k(nx, ny) : 0));
      const snel0 = Math.hypot(b.vx, b.vy);
      b.vx += jn * im * nx; b.vy += jn * im * ny;
      if (mee) mee.zet(-jn * nx, -jn * ny);
      if (soort.loopt && !b.bubbel) { X && X.voelt(b, nx, ny, mee, mvx); b.w = 0; return; } // een robotje loopt, het rolt niet
      // In een bocht verandert alleen de richting, niet de snelheid.
      if (v.t === 'boog' && v.r && !e && hard < snel0 * .12 && snel0 > 90) {
        const snel1 = Math.hypot(b.vx, b.vy); if (snel1 > 1) { b.vx *= snel0 / snel1; b.vy *= snel0 / snel1; }
      }
      const tx = -ny, ty = nx, vt = (b.vx - mvx) * tx + (b.vy - mvy) * ty - b.w * b.r;
      const gl = glad || soort.glad || v.glad, wr = gl && v.band === undefined ? gl : WRIJVING, jt = Math.max(-wr * jn, Math.min(wr * jn, -vt * 2 / 7 * b.m));
      b.vx += jt * im * tx; b.vy += jt * im * ty; b.w -= jt * im * 2.5 / b.r;
      const rem = 1 - (v.zacht ? 6 : v.vloer && !gl ? .35 : .05) * DT;
      b.vx *= rem; b.vy *= rem; b.w *= rem;
    }
    const lijf = { vx: 0, vy: 0, k: null, zet: null }; // steeds hetzelfde doosje, dat scheelt opruimen
    function botsLijf(b, l) {
      const c = Math.cos(l.a), z = Math.sin(l.a);
      for (const s of l.segs) {
        const [qx, qy] = N.dichtstbij({ t: 'lijn', x1: l.x + s[0] * c - s[1] * z, y1: l.y + s[0] * z + s[1] * c, x2: l.x + s[2] * c - s[3] * z, y2: l.y + s[2] * z + s[3] * c }, b.x, b.y);
        const rx = qx - l.x, ry = qy - l.y;
        if (Math.hypot(b.x - qx, b.y - qy) >= b.r + l.d) continue;
        lijf.vx = -l.w * ry; lijf.vy = l.w * rx;
        // Staat de wip al helemaal schuin, dan geeft hij die kant op niet meer mee.
        lijf.k = (nx, ny) => { const h = rx * ny - ry * nx; return (l.a >= l.max && h < 0) || (l.a <= -l.max && h > 0) ? 0 : h * h / l.I; };
        lijf.zet = (ix, iy) => { const d = (rx * iy - ry * ix) / l.I; if (!((l.a >= l.max && d > 0) || (l.a <= -l.max && d < 0))) l.w += d; };
        bots(b, qx, qy, l.d, { t: 'lijn' }, lijf);
      }
      if (l.t === 'molen' && Math.abs(l.w) > .8 && tijd - (l.tik || 0) > .12 && b.raakt === tijd) { l.tik = tijd; meld('molen', { nr: l.nr }); }
    }
    const bakken = l => [[-1, l.q], [1, -l.q]];
    function botsLift(b, l) {
      for (const [kant, q] of bakken(l)) {
        const x = l.x + kant * KATROL, y = l.y + q;
        if (Math.abs(b.x - x) > BAK + b.r + 12 || Math.abs(b.y - y) > 90) continue;
        const kiept = l.kiep && q < 0, sc = kiept ? KIEP * kant * l.kiep : 0, c = Math.cos(sc), z = Math.sin(sc);
        const segs = [[-BAK, 0, BAK, 0], [-BAK * kant, 0, -BAK * kant, -26]]; // de rand aan de binnenkant
        if (!kiept) segs.push([BAK * kant, 0, BAK * kant, -26]);
        for (const s of segs) {
          const [qx, qy] = N.dichtstbij({ t: 'lijn', x1: x + s[0] * c - s[1] * z, y1: y + s[0] * z + s[1] * c, x2: x + s[2] * c - s[3] * z, y2: y + s[2] * z + s[3] * c }, b.x, b.y);
          if (Math.hypot(b.x - qx, b.y - qy) >= b.r + 6) continue;
          const t = -kant; // links: naar beneden = q groter; rechts juist andersom
          lijf.vx = 0; lijf.vy = t * l.w;
          const dicht = d => (l.q >= HEF && d > 0) || (l.q <= -HEF && d < 0);
          lijf.k = (nx, ny) => (dicht(-t * ny) ? 0 : ny * ny / l.I);
          lijf.zet = (ix, iy) => { if (!dicht(t * iy)) l.w += t * iy / l.I; };
          bots(b, qx, qy, 6, { t: 'lijn' }, lijf);
        }
      }
    }

    function machines() {
      for (const l of lijven) {
        if (l.t === 'steen') {
          // Een steen staat stevig tot hij te scheef is; dan valt hij om.
          const s = Math.abs(l.a);
          if (s > .085) l.w += 24 * Math.sin(l.a) * DT; else if (l.a) l.w -= (30 * l.a + 6 * l.w) * DT;
          if (s < 1e-4 && Math.abs(l.w) < 1e-3) { l.a = 0; l.w = 0; }
          if (s > .085 && !l.om) { l.om = true; meld('domino', { nr: l.nr, j: l.j }); }
        } else l.w *= 1 - (l.t === 'molen' ? .5 : .9) * DT;
        l.a += l.w * DT;
        if (Math.abs(l.a) > l.max) { const hard = Math.abs(l.w); l.a = Math.sign(l.a) * l.max; if (l.t === 'wip' && hard > 1.2) meld('wip', { nr: l.nr, hard }); if (l.w * l.a > 0) l.w *= l.t === 'steen' ? 0 : -.08; }
      }
      // Een vallende steen duwt de volgende om, ook die van het volgende plankje.
      for (let i = 0; i < stenen.length; i++) {
        const a = stenen[i]; if (!a.a) continue;
        const kant = Math.sign(a.a);
        for (let j = i + kant; stenen[j]; j += kant) {
          const b = stenen[j], dx = Math.abs(b.x - a.x);
          if (dx > STEEN) break;
          if (Math.abs(b.y - a.y) > 14 || dx < 4) continue;
          const tot = Math.asin(Math.min(1, Math.max(0, dx - 10) / STEEN)) + .84 * Math.max(0, b.a * kant);
          if (Math.abs(a.a) > tot) {
            const wa = a.w * kant, wb = b.w * kant;
            if (wa > wb) { const w = (wa + wb) / 2 * .98; a.w = w * kant; b.w = Math.max(w, wb) * kant; if (Math.abs(b.a) < .085) b.a += .02 * kant; }
            a.a = kant * Math.min(tot + .01, 1.46);
          }
          break;
        }
        for (const v of vast) if (v.knop !== undefined && Math.abs(a.a) > .3) { const tx = a.x + STEEN * Math.sin(a.a), ty = a.y - STEEN * Math.cos(a.a), [qx, qy] = N.dichtstbij(v, tx, ty); if (Math.hypot(tx - qx, ty - qy) < v.d + 12) drukOp(v.knop, v.nr); }
      }
      for (const l of liften) {
        l.w *= 1 - 2.2 * DT; const oud = l.q; l.q += l.w * DT;
        if (Math.abs(l.q) >= HEF) { l.q = Math.sign(l.q) * HEF; if (Math.abs(l.w) > 20) { if (l.onderweg) meld('lift', { nr: l.nr }); } if (l.w * l.q > 0) l.w = 0; if (l.onderweg) l.kiep = Math.min(1, l.kiep + 5 * DT); } else { if (Math.abs(l.q - oud) > .02 && Math.abs(l.q) < HEF - 12) l.onderweg = true; l.kiep = Math.max(0, l.kiep - 5 * DT); }
      }
      for (const [nr, t] of open) if (t < 1) open.set(nr, Math.min(1, t + 4 * DT));
      for (const k of kanonnen) {
        if (!k.vol || tijd < k.tot) continue;
        const b = k.vol, c = Math.cos(rad(k.h)), z = Math.sin(rad(k.h)); k.vol = null; k.slot = tijd + .35;
        Object.assign(b, { in: null, x: k.x + LOOP * c, y: k.y + LOOP * z, vx: SCHOT * c, vy: SCHOT * z, w: 0, lus: {} });
        meld('schot', { nr: k.nr, x: b.x, y: b.y }); lawaai(k.x, k.y);
      }
    }

    function pakSter(b) { sterren.forEach((s, i) => { if (!gehad.has(i) && Math.hypot(b.x - s[0], b.y - s[1]) < N.STER + b.r) { gehad.add(i); meld('ster', { nr: i }); } }); }

    function stap() {
      tijd += DT;
      machines(); if (X) X.stap();
      for (const b of ballen) {
        if (b.weg) continue;
        if (b.in) {
          if (b.in.naar && tijd >= b.in.tot) {
            const u = b.in.naar, c = Math.cos(rad(u.h)), z = Math.sin(rad(u.h));
            Object.assign(b, { in: null, x: u.x + 14 * c, y: u.y + 14 * z, vx: BUISSNEL * c, vy: BUISSNEL * z, w: 0, uit: { nr: u.nr, tot: tijd + .5 }, lus: {} });
            meld('buisuit', { nr: u.nr, x: b.x, y: b.y });
          }
          if (b.in && (b.in.ufo !== undefined || b.in.open)) pakSter(b); // onder een ufo of in een mandje hangt hij in de open lucht
          continue;
        }
        const e = BAL[b.b];
        let ax = 0, ay = e.rem ? -e.stijgt : G; const wi = b.bubbel ? .35 : b.nat ? .3 : e.wind; // een natte spons waait niet weg
        if (X) { const t = X.trek(b, e); ax = t.x; ay = t.y; }
        for (const w of winden) {
          if (w.k !== undefined && !aan.has(w.k)) continue;
          const dx = b.x - w.x, dy = b.y - w.y, ver = dx * w.c + dy * w.z, naast = -dx * w.z + dy * w.c;
          if (ver > 0 && ver < N.BLAAS && Math.abs(naast) < N.BLAASBREED) {
            const kracht = 1900 * (1 - .65 * ver / N.BLAAS), midden = -14 * naast;
            ax += (kracht * w.c - midden * w.z - 1.1 * b.vx) * wi; ay += (kracht * w.z + midden * w.c - 1.1 * b.vy) * wi;
          }
        }
        if (b.b === 'kogel') for (const m of magneten) {
          if (m.k !== undefined && aan.has(m.k)) continue;
          const dx = m.x - b.x, dy = m.y - b.y, ver = Math.hypot(dx, dy);
          if (ver < TREK && ver > 1) { const kracht = 4200 * (1 - .8 * ver / TREK), rem = ver < 70 ? 9 : 1.5; ax += kracht * dx / ver - rem * b.vx; ay += kracht * dy / ver - rem * b.vy; }
        }
        if (e.rem) { ax -= e.rem * b.vx; ay -= e.rem * b.vy; }
        b.vx += ax * DT; b.vy += ay * DT;
        const snel = Math.hypot(b.vx, b.vy); if (snel > MAXSNEL) { b.vx *= MAXSNEL / snel; b.vy *= MAXSNEL / snel; }
        b.x += b.vx * DT; b.y += b.vy * DT; b.hoek += b.w * DT;

        for (const s of lussen) {
          const dx = b.x - s.x, dy = b.y - s.y, i = s.nr;
          if (Math.hypot(dx, dy) > N.LUS + b.r + N.DIK + 6) { delete b.lus[i]; continue; }
          if (!b.lus[i]) b.lus[i] = dy < -N.LUS * .3 ? 'dicht' : dx < 0 ? 'rechts' : 'links';
          else if (b.lus[i] === 'rechts' && dy < 0 && dx < 0) { b.lus[i] = 'links'; meld('lus', { nr: i }); } else if (b.lus[i] === 'links' && dy < 0 && dx > 0) { b.lus[i] = 'rechts'; meld('lus', { nr: i }); }
        }
        for (const v of vast) {
          if (v.lus !== undefined && b.lus[v.lus] !== 'dicht' && b.lus[v.lus] !== v.kant) continue;
          if ((v.luik !== undefined && open.has(v.luik)) || (v.raket !== undefined && weg.has(v.raket)) || (v.tot !== undefined && weg.has(v.tot))) continue;
          const [qx, qy] = N.dichtstbij(v, b.x, b.y), dx = b.x - qx, dy = b.y - qy, m = b.r + v.d;
          if (dx * dx + dy * dy < m * m) { bots(b, qx, qy, v.d, v); if (b.weg) break; }
        }
        if (b.weg) continue;
        for (const l of lijven) if (Math.abs(b.x - l.x) < l.ver + b.r + 12 && Math.abs(b.y - l.y) < l.ver + b.r + 12) botsLijf(b, l);
        for (const l of liften) if (Math.abs(b.x - l.x) < KATROL + BAK + 50) botsLift(b, l);

        for (const s of bellen) {
          const binnen = Math.hypot(b.x - s.x, b.y - s.y) < N.BEL + b.r;
          if (binnen && !b.bel[s.nr]) { meld('bel', { nr: s.nr, k: s.k || 0 }); lawaai(s.x, s.y); }
          b.bel[s.nr] = binnen;
        }
        pakSter(b);
        if (X) { X.bal(b); if (b.in || b.weg) continue; }
        if (e.rem || b.bubbel) continue; // een ballon past nergens in
        for (const k of kanonnen) if (!k.vol && tijd > k.slot && Math.hypot(b.x - k.x, b.y - k.y) < KANON) { k.vol = b; k.tot = tijd + LONT; b.in = { kanon: k.nr }; b.x = k.x; b.y = k.y; meld('lont', { nr: k.nr }); break; }
        if (b.in) continue;
        if (b.uit && tijd > b.uit.tot) b.uit = null;
        for (const u of buizen) {
          if ((b.uit && b.uit.nr === u.nr) || Math.hypot(b.x - u.x, b.y - u.y) > BUIS) continue;
          const maten = buizen.filter(q => (q.k || 0) === (u.k || 0)); if (maten.length < 2) continue;
          const naar = maten[(maten.indexOf(u) + 1) % maten.length], duur = .25 + Math.hypot(naar.x - u.x, naar.y - u.y) / 1500;
          b.in = { buis: u.nr, naar, van: tijd, tot: tijd + duur }; meld('buisin', { nr: u.nr, x: u.x, y: u.y }); break;
        }
        for (const m of emmers) {
          if (Math.abs(b.x - m.x) < N.EMMER.boven && b.y > m.y - N.EMMER.hoog + 16 && b.y < m.y) {
            b.binnen[m.nr] = (b.binnen[m.nr] || 0) + DT;
            if (b.binnen[m.nr] > .22 && !b.klaar) { b.klaar = true; if (!m.b || m.b === b.b) gehaald(m.nr, 'emmer', { bal: b, x: m.x, y: m.y }); else op('fout', { nr: m.nr, x: m.x, y: m.y }); }
          } else b.binnen[m.nr] = 0;
        }
      }
      // ballen onderling
      for (let i = 0; i < ballen.length; i++) for (let j = i + 1; j < ballen.length; j++) {
        const a = ballen[i], b = ballen[j]; if (a.in || b.in || a.weg || b.weg) continue;
        const dx = b.x - a.x, dy = b.y - a.y, som = a.r + b.r; if (Math.abs(dx) >= som || Math.abs(dy) >= som) continue;
        const af = Math.hypot(dx, dy); if (af >= som || af < 1e-6) continue;
        const nx = dx / af, ny = dy / af, ia = 1 / a.m, ib = 1 / b.m, diep = (som - af) / (ia + ib);
        a.x -= nx * diep * ia; a.y -= ny * diep * ia; b.x += nx * diep * ib; b.y += ny * diep * ib;
        if (X) X.tegen(a, b, nx, ny);
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          const jn = -(1 + (vn < -40 ? .6 : 0)) * vn / (ia + ib);
          a.vx -= jn * ia * nx; a.vy -= jn * ia * ny; b.vx += jn * ib * nx; b.vy += jn * ib * ny;
          if (-vn > 90 && tijd - a.tik > .05) { a.tik = tijd; op('tik', { hard: -vn, x: a.x + nx * a.r, y: a.y + ny * a.r, glas: true, b: a.b }); }
        }
      }
      // Is er nog beweging? Een bal die niet meer van zijn plek komt, telt als stil.
      for (const b of ballen) { if (b.in || Math.hypot(b.x - b.ax, b.y - b.ay) > 26) { b.ax = b.x; b.ay = b.y; b.stil = 0; } else b.stil += DT; }
      // In de ruimte telt ook een plek waar een bal nog niet geweest is als nieuws: zo mag een robotje een lange wandeling maken.
      if (X) for (const b of ballen) { const c = Math.floor(b.x / 100) * 100 + Math.floor(b.y / 100); if (c !== b.vak) { b.vak = c; const k = b.id + ':' + c; if (!ooit.has(k)) { ooit.add(k); vers = tijd; } } }
      if (ballen.some(b => b.weg)) ballen = ballen.filter(b => !b.weg);
    }

    return {
      lijven, liften, open, aan, gedaan, gehad, kanonnen, doelen, weg, ruimte: wereld ? X : null, eiland: eiland ? X : null,
      get ballen() { return ballen; },
      get tijd() { return tijd; },
      get klaar() { return doelen.length > 0 && gedaan.size === doelen.length; },
      // Alles ligt stil en er gebeurt niets nieuws meer.
      get stil() { return tijd - nieuws > 1.6 && ballen.every(b => b.stil > 1.4) && !(X && X.bezig); },
      get rust() { return this.stil || (!!X && tijd - vers > 9); },
      stap,
    };
  }

  // Hoe ver ligt (x, y) van een stuk af? 0 = erop.
  function afstand(s, x, y) {
    if (R.eigen.has(s.s)) return R.afstand(s, x, y);
    if (E.eigen.has(s.s)) return E.afstand(s, x, y);
    const blok = (x1, y1, x2, y2) => Math.hypot(Math.max(x1 - x, 0, x - x2), Math.max(y1 - y, 0, y - y2));
    if (s.s === 'bal') return Math.min(Math.max(0, Math.hypot(x - s.x, y - s.y) - BAL[s.b].r), s.b === 'post' ? Math.max(0, Math.hypot(x - s.x, y - s.y - 54) - 18) : Infinity);
    if (s.s === 'wip') { const a = (s.f || 1) * WIPHOEK, c = Math.cos(a), z = Math.sin(a), [qx, qy] = N.dichtstbij({ t: 'lijn', x1: s.x - WIP * c, y1: s.y - WIP * z, x2: s.x + WIP * c, y2: s.y + WIP * z }, x, y); return Math.min(Math.max(0, Math.hypot(x - qx, y - qy) - N.DIK), blok(s.x - 26, s.y, s.x + 26, s.y + 56)); }
    if (s.s === 'domino') return blok(s.x - RIJ, s.y - STEEN - 8, s.x + RIJ, s.y + 8);
    if (s.s === 'katrol') return Math.min(blok(s.x - KATROL, s.y - HEF - 100, s.x + KATROL, s.y - HEF - 70), ...[[-1, -(s.f || 1)], [1, s.f || 1]].map(([k, q]) => blok(s.x + k * KATROL - BAK, s.y + q * HEF - 30, s.x + k * KATROL + BAK, s.y + q * HEF + 8)));
    if (s.s === 'kanon') return Math.max(0, Math.min(Math.hypot(x - s.x, y - s.y) - 40, Math.hypot(x - s.x - 50 * Math.cos(rad(s.h)), y - s.y - 50 * Math.sin(rad(s.h))) - 26));
    if (s.s === 'buis') return Math.max(0, Math.hypot(x - s.x, y - s.y) - 36);
    if (s.s === 'lamp') return blok(s.x - 30, s.y - 40, s.x + 30, s.y + 42);
    if (s.s === 'raket') return blok(s.x - 34, s.y - 120, s.x + 34, s.y);
    if (s.s === 'egel') return blok(s.x - 62, s.y - 60, s.x + 62, s.y);
    if (s.s === 'emmer') return blok(s.x - 66, s.y - 112, s.x + 66, s.y);
    if (s.s === 'band' || s.s === 'knop' || s.s === 'luik' || s.s === 'cactus' || s.s === 'magneet') { let af = Infinity; for (const v of vormen(s, 0)) { const [qx, qy] = N.dichtstbij(v, x, y); af = Math.min(af, Math.hypot(x - qx, y - qy) - v.d); } return Math.max(0, af); }
    return N.afstand(s, x, y);
  }

  // Speelt een opdracht in één keer na. Voor de test, niet voor het scherm.
  function speel({ stukken, sterren, wereld, eiland }, seconden = eiland ? 90 : 45, volg) {
    const wat = [], paden = {};
    const r = rit({ stukken, sterren, wereld, eiland }, (soort, g) => { if (soort !== 'tik') wat.push([+r_tijd().toFixed(2), soort, g.nr]); });
    function r_tijd() { return r ? r.tijd : 0; }
    for (let i = 0; i < seconden * 480 && !r.klaar && !r.rust; i++) {
      r.stap();
      if (volg && i % 8 === 0) for (const b of r.ballen) (paden[b.id] = paden[b.id] || []).push([Math.round(b.x), Math.round(b.y)]);
    }
    return { gelukt: r.klaar, sterren: r.gehad.size, tijd: r.tijd, wat, paden, gedaan: r.gedaan, doelen: r.doelen, ballen: r.ballen };
  }

  return { B, H, GROND, maat, DT, BAL, WIP, WIPHOEK, LIP, STEEN, STENEN, TUSSEN, RIJ, BAND, BANDDIK, KATROL, BAK, HEF, KIEP, KANON, LOOP, BUIS, MAGNEET, TREK, KNOP, LUIK, OOR, isDoel, vormen, punten, afstand, rit, speel };
})();
if (typeof module !== 'undefined') module.exports = Werk;
