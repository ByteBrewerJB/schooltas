// Knikkerbaan – de natuurkunde van de ruimte (fase 3). Bouwt voort op werk.js: hetzelfde bord en dezelfde machines,
// maar elke wereld heeft zijn eigen zwaartekracht, en er zijn nieuwe onderdelen. Dit bestand tekent niets.
//
// Werk.rit({ stukken, sterren, wereld }) roept Ruimte.maak() aan als er een wereld is. Zonder wereld verandert er niets
// aan de Werkplaats. De werelden: 'maan', 'ijs' (spekglad), 'blub' en 'heelal' (niets valt). Nieuw, naast alles uit werk.js:
//   { s: 'laser', x, y, h, k }     een lichtstraal naar h; met een kleur gaat hij pas aan met de knop
//   { s: 'spiegel', x, y, h }      kaatst licht terug, en ballen ook
//   { s: 'kristal', x, y }         verdeelt een lichtstraal: links en rechts komt er een uit
//   { s: 'paneel', x, y, h, k }    een zonnepaneel: schijnt er licht op, dan werkt het als een knop
//   { s: 'ijs', x, y, b }          een ijsblok; smelt in het licht. b = de bal die erin bevroren zit
//   { s: 'poort', x, y, h, k }     sterrenpoorten met dezelfde kleur horen bij elkaar; een bal houdt zijn vaart, en licht kan er ook door
//   { s: 'planeet', x, y }         trekt alles naar zich toe
//   { s: 'turbo', x, y, h }        een ring die een bal vaart geeft naar h
//   { s: 'omkeer', x, y, h, k }    de knop met die kleur laat alles naar h vallen
//   { s: 'bubbel', x, y }          een bellenblazer: een bal die erin valt, zweeft omhoog in een bel
//   { s: 'ufo', x, y, f }          tilt een bal op en zet hem een eind verderop neer
//   { s: 'kussen', x, y, h }       een scheetkussen: blaast een bal weg, met veel lawaai
//   { s: 'vuurwerk', x, y, k }     knalt met de knop van die kleur; daar wordt iedereen wakker van
//   { s: 'vriend', x, y, n, k, b } een ruimtevriendje dat vastzit (een doel). Zonder kleur zit het in een glazen stolp: tik hem stuk
//                                  met een bal. Met een kleur in een kooi, en met b = 'ijs' in een blok ijs.
//   { s: 'bal', b: 'robot', f, k } een robotje dat zelf loopt; met een kleur wacht het op de knop
//   { s: 'bal', b: 'koe' }         een koe. Boe.
'use strict';
const Ruimte = (() => {
  const N = typeof Natuur !== 'undefined' ? Natuur : require('./natuur.js');
  const DT = N.DT, rad = N.rad, PI2 = Math.PI * 2;
  const WERELD = { maan: { G: 420 }, ijs: { G: 800, glad: .04 }, blub: { G: 900 }, heelal: { G: 0 } };
  const SOORTEN = ['laser', 'spiegel', 'kristal', 'paneel', 'ijs', 'poort', 'planeet', 'turbo', 'omkeer', 'bubbel', 'ufo', 'kussen', 'vuurwerk', 'vriend'];
  const eigen = new Set(SOORTEN);
  const LASER = 24, SPIEGEL = 52, PANEEL = 42, KRISTAL = 26, POORT = 56, PLANEET = 56, BEREIK = 350;
  const TURBO = 44, TURBOSNEL = 850, UFOVER = 480, STRAAL = 240, BUBBEL = 36, BEL = 15, KUSSEN = 46, STOLP = 46;
  const SMELT = .8, LAAD = .6, LOOPT = 150, STAPPEN = 8;
  const lijn = (x1, y1, x2, y2, extra) => ({ t: 'lijn', x1, y1, x2, y2, d: N.DIK, ...extra });
  const rondje = (x, y, d, extra) => ({ t: 'boog', x, y, r: 0, van: 0, hoek: PI2, d, ...extra });
  const schuin = (s, half) => { const c = Math.cos(rad(s.h || 0)), z = Math.sin(rad(s.h || 0)); return [s.x - half * c, s.y - half * z, s.x + half * c, s.y + half * z]; };

  // ---------- vormen ----------
  // `tot` = het nummer van een stuk dat kan verdwijnen (gesmolten, of een stolp die openging)
  function vormen(s, nr) {
    switch (s.s) {
      case 'laser': return [rondje(s.x, s.y, LASER, { laser: nr })];
      case 'spiegel': return [lijn(...schuin(s, SPIEGEL), { d: 6, spiegel: nr })];
      case 'kristal': return [rondje(s.x, s.y, KRISTAL, { kristal: nr })];
      case 'paneel': return [lijn(...schuin(s, PANEEL), { d: 9, paneel: nr })];
      case 'ijs': return [lijn(s.x - 26, s.y - 16, s.x + 26, s.y - 16, { d: 28, ijs: nr, tot: nr }), lijn(s.x - 26, s.y + 16, s.x + 26, s.y + 16, { d: 28, ijs: nr, tot: nr })];
      case 'planeet': return [rondje(s.x, s.y, PLANEET, { planeet: nr })];
      case 'bubbel': return [lijn(s.x - 26, s.y + 40, s.x + 26, s.y + 40, { d: 8 }), lijn(s.x - 44, s.y - 6, s.x - 34, s.y + 34, { d: 5 }), lijn(s.x + 44, s.y - 6, s.x + 34, s.y + 34, { d: 5 })];
      case 'kussen': { const c = Math.cos(rad(s.h || 0)), z = Math.sin(rad(s.h || 0)); return [lijn(...schuin(s, KUSSEN), { d: 13, kussen: nr, naar: [z, -c] })]; }
      case 'vriend': return [rondje(s.x, s.y - STOLP, STOLP, { vriend: nr, tot: nr })];
      default: return []; // een poort, ring, ufo of omkeermachine hangt erachter: daar botst niets tegenaan
    }
  }
  function afstand(s, x, y) {
    const blok = (x1, y1, x2, y2) => Math.hypot(Math.max(x1 - x, 0, x - x2), Math.max(y1 - y, 0, y - y2)), rond = (r, dy = 0) => Math.max(0, Math.hypot(x - s.x, y - s.y - dy) - r);
    switch (s.s) {
      case 'laser': return rond(36);
      case 'poort': { const [qx, qy] = N.dichtstbij(lijn(...schuin(s, POORT)), x, y); return Math.max(0, Math.hypot(x - qx, y - qy) - 16); }
      case 'turbo': return rond(46);
      case 'omkeer': case 'vuurwerk': return rond(38);
      case 'bubbel': return blok(s.x - 48, s.y - 12, s.x + 48, s.y + 48);
      case 'ufo': return blok(s.x - 74, s.y - 42, s.x + 74, s.y + 24);
      case 'kristal': return rond(30);
      default: { let af = Infinity; for (const v of vormen(s, 0)) { const [qx, qy] = N.dichtstbij(v, x, y); af = Math.min(af, Math.hypot(x - qx, y - qy) - v.d); } return Math.max(0, af); }
    }
  }
  const punten = () => [];

  // ---------- licht ----------
  // Alles waar licht op kan vallen, als dikke lijntjes. Een boog wordt een rij korte stukjes.
  function schermen(vormen) {
    const uit = [];
    for (const v of vormen) {
      if (v.t === 'lijn') { uit.push({ x1: v.x1, y1: v.y1, x2: v.x2, y2: v.y2, d: v.spiegel === undefined ? v.d : 0, v }); continue; }
      if (!v.r) { uit.push({ x1: v.x, y1: v.y, x2: v.x, y2: v.y, d: v.d, v }); continue; }
      const n = Math.max(6, Math.ceil(v.hoek / .22)), p = i => [v.x + v.r * Math.cos(v.van + v.hoek * i / n), v.y + v.r * Math.sin(v.van + v.hoek * i / n)];
      for (let i = 0; i < n; i++) { const [x1, y1] = p(i), [x2, y2] = p(i + 1); uit.push({ x1, y1, x2, y2, d: v.d, v }); }
    }
    return uit;
  }
  // Hoe ver komt een straal vanaf (ox, oy) in de richting (dx, dy) voor hij dit lijntje raakt?
  function straalLijn(ox, oy, dx, dy, x1, y1, x2, y2) {
    const ex = x2 - x1, ey = y2 - y1, det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) return Infinity;
    const wx = x1 - ox, wy = y1 - oy, t = (wx * ey - wy * ex) / det, u = (wx * dy - wy * dx) / det;
    return t > .01 && u >= 0 && u <= 1 ? t : Infinity;
  }
  function straalRond(ox, oy, dx, dy, x, y, r) {
    const wx = x - ox, wy = y - oy, langs = wx * dx + wy * dy, naast = wx * wx + wy * wy - langs * langs; if (naast > r * r) return Infinity;
    const t = langs - Math.sqrt(r * r - naast); return t > .01 ? t : Infinity;
  }
  function straalScherm(ox, oy, dx, dy, c) {
    if (!c.d) return straalLijn(ox, oy, dx, dy, c.x1, c.y1, c.x2, c.y2);
    const ex = c.x2 - c.x1, ey = c.y2 - c.y1, l = Math.hypot(ex, ey);
    let t = straalRond(ox, oy, dx, dy, c.x1, c.y1, c.d); if (!l) return t;
    const nx = -ey / l * c.d, ny = ex / l * c.d;
    t = Math.min(t, straalRond(ox, oy, dx, dy, c.x2, c.y2, c.d), straalLijn(ox, oy, dx, dy, c.x1 + nx, c.y1 + ny, c.x2 + nx, c.y2 + ny), straalLijn(ox, oy, dx, dy, c.x1 - nx, c.y1 - ny, c.x2 - nx, c.y2 - ny));
    return t;
  }
  const maatPoort = (poorten, p) => { const m = poorten.filter(q => (q.k || 0) === (p.k || 0)); return m.length < 2 ? null : m[(m.indexOf(p) + 1) % m.length]; };
  // Volgt alle lichtstralen. ballen houden het licht tegen. Geeft de stralen, en wat er geraakt is.
  function licht({ stukken, schermen: sch, ballen = [], brandt, door = () => false }) {
    const stralen = [], raak = new Set(), geraakt = new Set(), poorten = stukken.filter(s => s.s === 'poort'), rij = [];
    stukken.forEach((s, nr) => { if (s.s === 'laser' && brandt(s)) { const c = Math.cos(rad(s.h || 0)), z = Math.sin(rad(s.h || 0)); rij.push({ x: s.x + 34 * c, y: s.y + 34 * z, c, z, los: nr }); } });
    while (rij.length && stralen.length < 60) {
      const r = rij.shift(); let t = 2600, w = null, wat = '';
      for (const q of sch) { if (q.v === r.v || q.v.laser === r.los && r.los !== undefined || door(q.v)) continue; const d = straalScherm(r.x, r.y, r.c, r.z, q); if (d < t) { t = d; w = q; wat = 'scherm'; } }
      for (const p of poorten) { if (p === r.v) continue; const d = straalLijn(r.x, r.y, r.c, r.z, ...schuin(p, POORT)); if (d < t && maatPoort(poorten, p)) { t = d; w = p; wat = 'poort'; } }
      for (const b of ballen) { const d = straalRond(r.x, r.y, r.c, r.z, b.x, b.y, b.r); if (d < t) { t = d; w = b; wat = 'bal'; } }
      const x = r.x + r.c * t, y = r.y + r.z * t; stralen.push([r.x, r.y, x, y]);
      if (wat === 'bal') geraakt.add(w);
      else if (wat === 'poort') {
        const u = maatPoort(poorten, w), a = rad((u.h || 0) - (w.h || 0)) + Math.PI, c = Math.cos(a), z = Math.sin(a), ox = x - w.x, oy = y - w.y;
        rij.push({ x: u.x + ox * c - oy * z, y: u.y + ox * z + oy * c, c: r.c * c - r.z * z, z: r.c * z + r.z * c, v: u });
      } else if (w) {
        const v = w.v;
        if (v.spiegel !== undefined) { const l = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), nx = -(w.y2 - w.y1) / l, ny = (w.x2 - w.x1) / l, p = 2 * (r.c * nx + r.z * ny); rij.push({ x, y, c: r.c - p * nx, z: r.z - p * ny, v }); } else if (v.kristal !== undefined) { const s = stukken[v.kristal]; raak.add(v.kristal); rij.push({ x: s.x, y: s.y, c: -r.z, z: r.c, v }, { x: s.x, y: s.y, c: r.z, z: -r.c, v }); } else for (const k of ['paneel', 'ijs', 'vriend']) if (v[k] !== undefined) raak.add(v[k]);
      }
    }
    return { stralen, raak, ballen: geraakt };
  }

  // ---------- meedoen met een rit van werk.js ----------
  // o = wat werk.js deelt: stukken, vast (de vormen), lijven, BAL, en de functies meld, gehaald, lawaai, drukOp, knal, ijsbal
  function maak(o) {
    const { stukken, vast, lijven, BAL, aan, open, weg, meld } = o, W = WERELD[o.wereld] || WERELD.maan;
    const soort = wat => stukken.map((s, nr) => ({ ...s, nr })).filter(s => s.s === wat);
    const kracht = W.G || 600, val = { x: 0, y: W.G }; // val = waar alles heen valt
    const poorten = soort('poort'), planeten = soort('planeet'), ringen = soort('turbo'), blazers = soort('bubbel').map(s => ({ ...s, vol: null, tot: 0 }));
    const ufos = soort('ufo').map(s => ({ nr: s.nr, x0: s.x, y0: s.y, x: s.x, y: s.y, f: s.f || 1, naar: Math.max(90, Math.min(1510, s.x + UFOVER * (s.f || 1))), stand: 'wacht', t: 0, bal: null }));
    const smelt = new Map(), laad = new Map(), stil = schermen(vast);
    const heeftLicht = stukken.some(s => s.s === 'laser');
    const brandt = s => s.k === undefined || aan.has(s.k), door = v => (v.tot !== undefined && weg.has(v.tot)) || (v.luik !== undefined && open.has(v.luik)) || (v.raket !== undefined && weg.has(v.raket));
    let beeld = { stralen: [], raak: new Set(), ballen: new Set() }, beurt = 0;

    function bevrijd(nr) { if (weg.has(nr)) return; weg.add(nr); const s = stukken[nr]; o.gehaald(nr, 'vrij', { x: s.x, y: s.y }); }
    function plop(b) { b.bubbel = false; b.r = BAL[b.b].r; meld('plop', { x: b.x, y: b.y }); }

    // Een knop of zonnepaneel met kleur k ging aan.
    function kleur(k) {
      stukken.forEach((s, nr) => {
        if (s.k !== k) return;
        if (s.s === 'vriend' && s.b !== 'ijs') bevrijd(nr);
        if (s.s === 'vuurwerk') { meld('vuurwerk', { nr, x: s.x, y: s.y }); o.lawaai(s.x, s.y); }
        if (s.s === 'omkeer') { const h = rad(s.h === undefined ? -90 : s.h); val.x = kracht * Math.cos(h); val.y = kracht * Math.sin(h); if (Math.abs(val.x) < 1e-6) val.x = 0; if (Math.abs(val.y) < 1e-6) val.y = 0; meld('omkeer', { nr, x: s.x, y: s.y }); }
      });
    }

    const uit = { x: 0, y: 0 };
    // Waar wordt deze bal heen getrokken?
    function trek(b, e) {
      const g = Math.hypot(val.x, val.y); uit.x = val.x; uit.y = val.y;
      if (b.bubbel) { uit.x = (g ? -val.x / g * 330 : 0) - 1.9 * b.vx; uit.y = (g ? -val.y / g * 330 : 0) - 1.9 * b.vy; } else if (e.rem) { uit.x = g ? -val.x / g * e.stijgt : 0; uit.y = g ? -val.y / g * e.stijgt : 0; }
      if (!e.rem && !b.bubbel) for (const p of planeten) {
        const dx = p.x - b.x, dy = p.y - b.y, ver = Math.hypot(dx, dy);
        if (ver < BEREIK && ver > 1) { const t = 1500 * (1 - .72 * ver / BEREIK); uit.x += t * dx / ver; uit.y += t * dy / ver; }
      }
      if (e.loopt && !b.bubbel && tijd() - b.grond < .06 && (b.k === undefined || aan.has(b.k))) {
        // Het robotje loopt langs de grond: haaks op waar alles heen valt.
        const tx = g ? val.y / g : 1, ty = g ? -val.x / g : 0, snel = (b.vx - (b.mee || 0)) * tx + b.vy * ty, a = Math.max(-1100, Math.min(1100, (b.kant * LOOPT - snel) * 14));
        uit.x += a * tx; uit.y += a * ty;
      }
      return uit;
    }
    const tijd = o.tijd;

    // Een bal raakt iets. Geeft true als de gewone botsing niet meer hoeft.
    function raakt(b, v, nx, ny, diep) {
      if (v.prik && b.bubbel) { plop(b); return true; }
      if (v.vriend !== undefined) { const s = stukken[v.vriend]; if (s.k === undefined && s.b !== 'ijs' && !BAL[b.b].rem) { bevrijd(v.vriend); b.vx *= .7; b.vy *= .7; return true; } }
      if (v.kussen !== undefined && nx * v.naar[0] + ny * v.naar[1] > .5) {
        const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return false;
        b.x += nx * diep; b.y += ny * diep; const kracht = BAL[b.b].rem ? 200 : Math.max(430, -vn * .7);
        b.vx += (kracht - vn) * v.naar[0]; b.vy += (kracht - vn) * v.naar[1]; b.raakt = tijd();
        meld('scheet', { nr: v.kussen, x: b.x, y: b.y }); o.lawaai(stukken[v.kussen].x, stukken[v.kussen].y); return true;
      }
      return false;
    }
    // Het robotje voelt grond onder zich, of een muur: dan draait het om.
    function voelt(b, nx, ny, mee, mvx) {
      const g = Math.hypot(val.x, val.y); if (!g) { b.grond = tijd(); return; }
      const op = -(nx * val.x + ny * val.y) / g, zij = nx * val.y / g - ny * val.x / g;
      if (op > .5) { b.grond = tijd(); b.mee = mvx; } else if (!mee && Math.abs(zij) > .8 && zij * b.kant < 0) draaiOm(b);
    }
    function draaiOm(b) { if (tijd() - (b.draai || -1) > .3) { b.kant = -b.kant; b.draai = tijd(); meld('draai', { x: b.x, y: b.y }); } }
    // Twee robotjes die tegen elkaar botsen: wie naar de ander toe loopt, draait om (n wijst van a naar b).
    function tegen(a, b, nx, ny) {
      const g = Math.hypot(val.x, val.y); if (!g || !BAL[a.b].loopt || !BAL[b.b].loopt) return;
      const naar = (nx * val.y - ny * val.x) / g;
      if (naar * a.kant > .6) draaiOm(a);
      if (-naar * b.kant > .6) draaiOm(b);
    }

    // Wat er per bal gebeurt nadat hij bewogen heeft: poorten, ringen, de bellenblazer en de ufo.
    function bal(b) {
      const e = BAL[b.b], x0 = b.px === undefined ? b.x : b.px, y0 = b.py === undefined ? b.y : b.py;
      for (const p of poorten) {
        if (b.poort && b.poort.nr === p.nr && tijd() < b.poort.tot) continue;
        const c = Math.cos(rad(p.h || 0)), z = Math.sin(rad(p.h || 0)), voor = -(x0 - p.x) * z + (y0 - p.y) * c, na = -(b.x - p.x) * z + (b.y - p.y) * c, langs = (b.x - p.x) * c + (b.y - p.y) * z;
        if (voor * na > 0 || voor === na || Math.abs(langs) > POORT) continue;
        const u = maatPoort(poorten, p); if (!u) continue;
        const a = rad((u.h || 0) - (p.h || 0)) + Math.PI, ca = Math.cos(a), za = Math.sin(a), l = Math.hypot(b.vx, b.vy) || 1, ox = b.x - p.x, oy = b.y - p.y, vx = b.vx * ca - b.vy * za, vy = b.vx * za + b.vy * ca;
        meld('poortin', { nr: p.nr, x: b.x, y: b.y });
        Object.assign(b, { x: u.x + ox * ca - oy * za + vx / l * 5, y: u.y + ox * za + oy * ca + vy / l * 5, vx, vy, lus: {}, poort: { nr: u.nr, tot: tijd() + .25 }, sprong: true });
        meld('poortuit', { nr: u.nr, x: b.x, y: b.y }); break;
      }
      b.px = b.x; b.py = b.y;
      for (const r of ringen) {
        if (Math.hypot(b.x - r.x, b.y - r.y) > TURBO - 6 || (b.ring && b.ring.nr === r.nr && tijd() < b.ring.tot)) continue;
        const c = Math.cos(rad(r.h || 0)), z = Math.sin(rad(r.h || 0)), snel = e.rem || b.bubbel ? 420 : Math.max(TURBOSNEL, Math.hypot(b.vx, b.vy));
        Object.assign(b, { vx: snel * c, vy: snel * z, ring: { nr: r.nr, tot: tijd() + .4 } }); meld('turbo', { nr: r.nr, x: r.x, y: r.y });
      }
      if (e.rem || b.bubbel) return;
      for (const s of blazers) if (!s.vol && tijd() > s.tot && Math.hypot(b.x - s.x, b.y - s.y - 6) < BUBBEL) { s.vol = b; s.tot = tijd() + .7; b.in = { bubbel: s.nr }; b.x = s.x; b.y = s.y; meld('blaas', { nr: s.nr }); return; }
      for (const u of ufos) if (u.stand === 'wacht' && tijd() > (b.ufo || 0)) {
        const dy = b.y - u.y; if (dy < 10 || dy > STRAAL || Math.abs(b.x - u.x) > 34 + dy * .16) continue;
        u.stand = 'tilt'; u.t = 0; u.bal = b; u.vx = b.x; u.vy = b.y; b.in = { ufo: u.nr }; b.vx = b.vy = 0; meld('ufo', { nr: u.nr, x: b.x, y: b.y, b: b.b }); return;
      }
    }

    const zacht = t => t * t * (3 - 2 * t);
    function stap() {
      for (const s of blazers) if (s.vol && tijd() >= s.tot) {
        const b = s.vol, g = Math.hypot(val.x, val.y); s.vol = null; s.tot = tijd() + .8;
        Object.assign(b, { in: null, bubbel: true, r: BAL[b.b].r + BEL, x: s.x, y: s.y - 34, vx: 0, vy: g ? -60 : -160, w: 0, px: undefined }); meld('bubbel', { nr: s.nr, x: b.x, y: b.y });
      }
      for (const u of ufos) {
        if (u.stand === 'wacht') continue;
        u.t += DT; const b = u.bal;
        if (u.stand === 'tilt') { const t = zacht(Math.min(1, u.t / .7)); b.x = u.vx + (u.x - u.vx) * t; b.y = u.vy + (u.y + 34 - u.vy) * t; if (u.t >= .7) { u.stand = 'vliegt'; u.t = 0; } } else if (u.stand === 'vliegt') {
          const t = zacht(Math.min(1, u.t / 1.6)); u.x = u.x0 + (u.naar - u.x0) * t; u.y = u.y0 - 26 * Math.sin(t * Math.PI); b.x = u.x; b.y = u.y + 34;
          if (u.t >= 1.6) { Object.assign(b, { in: null, vx: 0, vy: 40, w: 0, ufo: tijd() + 2.5, px: undefined }); u.bal = null; u.stand = 'terug'; u.t = 0; meld('ufolos', { nr: u.nr, x: b.x, y: b.y }); }
        } else { const t = zacht(Math.max(0, Math.min(1, (u.t - .8) / 1.6))); u.x = u.naar + (u.x0 - u.naar) * t; u.y = u.y0; if (t >= 1) { u.stand = 'wacht'; u.x = u.x0; } }
      }
      if (heeftLicht && beurt++ % STAPPEN === 0) schijn();
    }
    function schijn() {
      const dt = DT * STAPPEN, los = lijven.flatMap(l => { const c = Math.cos(l.a), z = Math.sin(l.a); return l.segs.map(s => ({ x1: l.x + s[0] * c - s[1] * z, y1: l.y + s[0] * z + s[1] * c, x2: l.x + s[2] * c - s[3] * z, y2: l.y + s[2] * z + s[3] * c, d: l.d, v: l })); });
      beeld = licht({ stukken, schermen: los.length ? [...stil, ...los] : stil, ballen: o.ballen().filter(b => !b.in && !b.weg), brandt, door });
      for (const b of beeld.ballen) if (b.bubbel) plop(b); else if (BAL[b.b].rem) o.knal(b);
      stukken.forEach((s, nr) => {
        const op = beeld.raak.has(nr);
        if (s.s === 'paneel' && !aan.has(s.k || 0)) { const t = Math.max(0, Math.min(1, (laad.get(nr) || 0) + (op ? dt / LAAD : -dt * 2))); if (op && !laad.get(nr)) meld('laadt', { nr }); laad.set(nr, t); if (t >= 1) o.drukOp(s.k || 0, nr); }
        if ((s.s === 'ijs' || (s.s === 'vriend' && s.b === 'ijs')) && !weg.has(nr)) {
          if (!op) { const t = smelt.get(nr); if (t) smelt.set(nr, Math.max(0, t - dt * .5)); } else { // zonder licht bevriest het weer een beetje
            const t = (smelt.get(nr) || 0) + dt / SMELT; if (!smelt.get(nr)) meld('sis', { nr }); smelt.set(nr, t);
            if (t >= 1) { if (s.s === 'vriend') bevrijd(nr); else { weg.add(nr); meld('gesmolten', { nr, x: s.x, y: s.y }); if (s.b) o.erbij(s.x, s.y, s.b, nr); } }
          }
        }
      });
    }

    return { glad: W.glad, val, ufos, blazers, smelt, laad, kleur, trek, raakt, voelt, tegen, bal, stap, plop, get stralen() { return beeld.stralen; }, get geraakt() { return beeld.raak; } };
  }

  // De lichtstralen als er nog niets loopt: zo zie je tijdens het bouwen al waar het licht heen gaat.
  function voorbeeld({ stukken, vast, ballen }) {
    if (!stukken.some(s => s.s === 'laser')) return { stralen: [], raak: new Set() };
    return licht({ stukken, schermen: schermen(vast), ballen, brandt: s => s.k === undefined });
  }

  return { WERELD, SOORTEN, eigen, LASER, SPIEGEL, PANEEL, KRISTAL, POORT, PLANEET, BEREIK, TURBO, UFOVER, STRAAL, BUBBEL, BEL, KUSSEN, STOLP, vormen, punten, afstand, maak, voorbeeld, licht, schermen, straalScherm };
})();
if (typeof module !== 'undefined') module.exports = Ruimte;
