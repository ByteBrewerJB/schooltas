// Knikkerbaan – de natuurkunde. Rekent uit hoe een knikker valt, rolt, stuitert en een looping haalt.
// Dit bestand tekent niets en weet niets van het scherm: app.js laat het zien, en tools/test-knikker.js speelt
// er alle opdrachten mee na. Steeds dezelfde kleine tijdstapjes, dus dezelfde baan geeft altijd dezelfde rit.
//
// Het speelveld is 1000 breed en 800 hoog (y loopt naar beneden). Een baan is een lijst stukken:
//   { s: 'plank', x1, y1, x2, y2 }        een plankje van punt naar punt
//   { s: 'bocht', x, y, h }               een kwart cirkel; x, y = het midden van de boog, h = hoek in graden
//   { s: 'veer', x, y, h }                een trampoline
//   { s: 'lus', x, y }                    een looping; x, y = het midden van de cirkel
//   { s: 'molen', x, y }                  een rad met vier schoepen dat meedraait als de knikker ertegenaan komt
//   { s: 'wind', x, y, h }                een ventilator die naar h blaast
//   { s: 'bel', x, y, k }                 een belletje; k = welke toon (0 t/m 5)
// `vast: true` hoort bij een opdracht: dat stuk kan het kind niet verzetten.
'use strict';
const Natuur = (() => {
  const B = 1000, H = 800, GROND = 764;
  const R = 18;            // straal van de knikker
  const DIK = 8;           // halve dikte van een plankje
  const G = 1000;          // zwaartekracht
  const DT = 1 / 480;      // één tijdstapje
  const BOCHT = 120, LUS = 95, LUSVOET = 135, VEER = 60, MOLEN = 66, BLAAS = 330, BLAASBREED = 58, WINDKAST = 34, BEL = 30, STER = 26;
  const EMMER = { boven: 66, onder: 50, hoog: 104 };
  const VEERKRACHT = 700;  // zo hard schiet een trampoline de knikker weg
  const WRIJVING = 0.55, STUITER = 0.28;
  const MAXSNEL = 1700;
  const rad = g => g * Math.PI / 180;

  // ---------- vormen: waar kan de knikker tegenaan? ----------
  // Een lijn of een boog, met een dikte. De knikker raakt altijd het dichtstbijzijnde punt.
  const lijn = (x1, y1, x2, y2, extra) => ({ t: 'lijn', x1, y1, x2, y2, d: DIK, ...extra });
  const boog = (x, y, r, van, hoek, extra) => ({ t: 'boog', x, y, r, van, hoek, d: DIK, ...extra });
  const bochtMidden = s => ({ x: s.x - BOCHT * Math.cos(rad(s.h + 45)), y: s.y - BOCHT * Math.sin(rad(s.h + 45)) });

  function vormen(s, nr) {
    if (s.s === 'plank') return [lijn(s.x1, s.y1, s.x2, s.y2)];
    if (s.s === 'bocht') { const m = bochtMidden(s); return [boog(m.x, m.y, BOCHT, rad(s.h), Math.PI / 2)]; }
    if (s.s === 'veer') {
      const c = Math.cos(rad(s.h)), z = Math.sin(rad(s.h));
      return [lijn(s.x - VEER * c, s.y - VEER * z, s.x + VEER * c, s.y + VEER * z, { veer: [z, -c], nr })];
    }
    if (s.s === 'lus') {
      return [lijn(s.x - LUSVOET, s.y + LUS, s.x + LUSVOET, s.y + LUS),
        boog(s.x, s.y, LUS, -Math.PI / 2, Math.PI, { lus: nr, kant: 'rechts' }),
        boog(s.x, s.y, LUS, Math.PI / 2, Math.PI, { lus: nr, kant: 'links' })];
    }
    if (s.s === 'wind') return [{ t: 'boog', x: s.x, y: s.y, r: 0, van: 0, hoek: Math.PI * 2, d: WINDKAST }];
    return []; // een bel houdt niets tegen, de molen draait en rekent apart
  }
  function emmerVormen(e) {
    const { boven, onder, hoog } = EMMER, d = 5;
    return [lijn(e.x - boven, e.y - hoog, e.x - onder, e.y - d, { d }), lijn(e.x + boven, e.y - hoog, e.x + onder, e.y - d, { d }),
      lijn(e.x - onder, e.y - d, e.x + onder, e.y - d, { d, zacht: true })];
  }

  function dichtstbij(v, px, py) {
    if (v.t === 'lijn') {
      const dx = v.x2 - v.x1, dy = v.y2 - v.y1, l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((px - v.x1) * dx + (py - v.y1) * dy) / l2)) : 0;
      return [v.x1 + t * dx, v.y1 + t * dy, t > 0 && t < 1];
    }
    if (!v.r) return [v.x, v.y, false];
    let a = Math.atan2(py - v.y, px - v.x) - v.van;
    a -= Math.floor(a / (2 * Math.PI)) * 2 * Math.PI; // 0 .. 2 pi vanaf het begin van de boog
    const op = a <= v.hoek;
    if (!op) a = a - v.hoek < 2 * Math.PI - a ? v.hoek : 0;
    return [v.x + v.r * Math.cos(v.van + a), v.y + v.r * Math.sin(v.van + a), op];
  }

  // Waar kan een ander stuk precies op aansluiten? (voor het vastklikken bij het bouwen)
  function punten(s) {
    if (s.s === 'plank') return [[s.x1, s.y1], [s.x2, s.y2]];
    if (s.s === 'bocht') { const m = bochtMidden(s); return [0, 90].map(g => [m.x + BOCHT * Math.cos(rad(s.h + g)), m.y + BOCHT * Math.sin(rad(s.h + g))]); }
    if (s.s === 'lus') return [[s.x - LUSVOET, s.y + LUS], [s.x + LUSVOET, s.y + LUS]];
    return [];
  }

  // ---------- een rit ----------
  // op(wat, gegevens): 'tik' (botsing), 'veer', 'bel', 'molen', 'ster', 'emmer'
  function rit({ stukken, emmer, sterren = [] }, op = () => {}) {
    const vast = [];
    stukken.forEach((s, i) => vast.push(...vormen(s, i)));
    if (emmer) vast.push(...emmerVormen(emmer));
    vast.push({ t: 'lijn', x1: -200, y1: GROND + 30, x2: B + 200, y2: GROND + 30, d: 30, gras: true },
      { t: 'lijn', x1: -30, y1: -2000, x2: -30, y2: H, d: 30 }, { t: 'lijn', x1: B + 30, y1: -2000, x2: B + 30, y2: H, d: 30 });
    const lussen = stukken.map((s, i) => ({ s, i })).filter(l => l.s.s === 'lus');
    const winden = stukken.filter(s => s.s === 'wind').map(s => ({ x: s.x, y: s.y, c: Math.cos(rad(s.h)), z: Math.sin(rad(s.h)) }));
    const molens = stukken.map((s, i) => ({ s, i })).filter(m => m.s.s === 'molen').map(({ s, i }) => ({ x: s.x, y: s.y, nr: i, hoek: Math.PI / 4, w: 0, tik: 0 }));
    const bellen = stukken.map((s, i) => ({ s, i })).filter(b => b.s.s === 'bel');
    const ballen = [], gehad = new Set();
    let tijd = 0;

    // Botsing van bal b met een punt (qx, qy). `mee` = snelheid van dat punt en hoe zwaar het meegeeft (de molen).
    function bots(b, qx, qy, dik, v, mee) {
      let nx = b.x - qx, ny = b.y - qy;
      const af = Math.hypot(nx, ny), diep = R + dik - af;
      if (diep <= 0) return;
      if (af > 1e-6) { nx /= af; ny /= af; } else { nx = 0; ny = -1; }
      b.x += nx * diep; b.y += ny * diep;
      const mvx = mee ? mee.vx : 0, mvy = mee ? mee.vy : 0;
      const rvx = b.vx - mvx, rvy = b.vy - mvy;
      const vn = rvx * nx + rvy * ny;
      if (vn >= 0) return;
      b.raakt = tijd;
      if (v.gras) b.gras = true;
      if (v.veer && nx * v.veer[0] + ny * v.veer[1] > 0.5) {
        // Een trampoline geeft altijd dezelfde zet, recht omhoog vanaf het doek: zo kun je leren mikken.
        const uit = Math.max(VEERKRACHT, -vn * 0.8);
        b.vx += (uit - vn) * v.veer[0]; b.vy += (uit - vn) * v.veer[1];
        op('veer', { nr: v.nr, x: qx, y: qy });
        return;
      }
      const hard = -vn;
      if (hard > 90 && tijd - b.tik > 0.05) { b.tik = tijd; op('tik', { hard, x: qx, y: qy }); }
      const e = v.zacht ? 0.05 : hard > 70 ? (v.gras ? 0.2 : STUITER) : 0;
      const k = mee ? mee.k(nx, ny) : 0;         // hoeveel het ding zelf meegeeft
      const jn = -(1 + e) * vn / (1 + k);
      const snel0 = Math.hypot(b.vx, b.vy);
      b.vx += jn * nx; b.vy += jn * ny;
      if (mee) mee.zet(-jn * nx, -jn * ny);
      // In een bocht verandert alleen de richting, niet de snelheid (anders remt elk stapje een beetje).
      if (v.t === 'boog' && v.r && !e && hard < snel0 * 0.12 && snel0 > 90) {
        const snel1 = Math.hypot(b.vx, b.vy); if (snel1 > 1) { b.vx *= snel0 / snel1; b.vy *= snel0 / snel1; }
      }
      // Wrijving laat de knikker rollen in plaats van glijden (een massieve bol: 2/7).
      const tx = -ny, ty = nx;
      const vt = (b.vx - mvx) * tx + (b.vy - mvy) * ty - b.w * R;
      const jt = Math.max(-WRIJVING * jn, Math.min(WRIJVING * jn, -vt * 2 / 7));
      b.vx += jt * tx; b.vy += jt * ty; b.w -= jt * 2.5 / R;
      const rem = 1 - (v.gras ? 1.6 : v.zacht ? 6 : 0.05) * DT; // rolweerstand
      b.vx *= rem; b.vy *= rem; b.w *= rem;
    }

    function stap() {
      tijd += DT;
      for (const m of molens) { m.hoek += m.w * DT; m.w *= 1 - 0.5 * DT; }
      for (const b of ballen) {
        let ax = 0, ay = G;
        for (const w of winden) {
          const dx = b.x - w.x, dy = b.y - w.y, ver = dx * w.c + dy * w.z, naast = -dx * w.z + dy * w.c;
          if (ver > 0 && ver < BLAAS && Math.abs(naast) < BLAASBREED) {
            // Vooruit geblazen, en een beetje naar het midden van de straal getrokken: zo kan een knikker blijven zweven.
            const kracht = 1900 * (1 - 0.65 * ver / BLAAS), midden = -14 * naast;
            ax += kracht * w.c - midden * w.z - 1.1 * b.vx; ay += kracht * w.z + midden * w.c - 1.1 * b.vy;
          }
        }
        b.vx += ax * DT; b.vy += ay * DT;
        const snel = Math.hypot(b.vx, b.vy); if (snel > MAXSNEL) { b.vx *= MAXSNEL / snel; b.vy *= MAXSNEL / snel; }
        b.x += b.vx * DT; b.y += b.vy * DT; b.hoek += b.w * DT;
        b.gras = false;

        // Een looping kruist zichzelf. Daarom telt steeds alleen de helft waar de knikker naartoe rolt:
        // eerst de ene kant, en zodra hij over de top is de andere. Van bovenaf is de looping gewoon dicht.
        for (const { s, i } of lussen) {
          const dx = b.x - s.x, dy = b.y - s.y;
          if (Math.hypot(dx, dy) > LUS + R + DIK + 6) { delete b.lus[i]; continue; }
          if (!b.lus[i]) b.lus[i] = dy < -LUS * 0.3 ? 'dicht' : dx < 0 ? 'rechts' : 'links';
          else if (b.lus[i] === 'rechts' && dy < 0 && dx < 0) { b.lus[i] = 'links'; op('lus', { nr: i }); }
          else if (b.lus[i] === 'links' && dy < 0 && dx > 0) { b.lus[i] = 'rechts'; op('lus', { nr: i }); }
        }
        for (const v of vast) {
          if (v.lus !== undefined && b.lus[v.lus] !== 'dicht' && b.lus[v.lus] !== v.kant) continue;
          const [qx, qy] = dichtstbij(v, b.x, b.y);
          const dx = b.x - qx, dy = b.y - qy, m = R + v.d;
          if (dx * dx + dy * dy < m * m) bots(b, qx, qy, v.d, v);
        }
        for (const m of molens) {
          if (Math.hypot(b.x - m.x, b.y - m.y) > MOLEN + R + DIK) continue;
          for (let i = 0; i < 4; i++) {
            const a = m.hoek + i * Math.PI / 2;
            const [qx, qy] = dichtstbij({ t: 'lijn', x1: m.x, y1: m.y, x2: m.x + MOLEN * Math.cos(a), y2: m.y + MOLEN * Math.sin(a) }, b.x, b.y);
            const rx = qx - m.x, ry = qy - m.y, traag = 2600; // hoe zwaar het rad draait
            bots(b, qx, qy, 6, { t: 'lijn' }, {
              vx: -m.w * ry, vy: m.w * rx,
              k: (nx, ny) => { const h = rx * ny - ry * nx; return h * h / traag; },
              zet: (ix, iy) => { m.w += (rx * iy - ry * ix) / traag; if (tijd - m.tik > 0.12 && Math.abs(m.w) > 0.8) { m.tik = tijd; op('molen', { nr: m.nr }); } },
            });
          }
        }
        for (const { s, i } of bellen) {
          const binnen = Math.hypot(b.x - s.x, b.y - s.y) < BEL + R;
          if (binnen && !b.bel[i]) op('bel', { nr: i, k: s.k || 0 });
          b.bel[i] = binnen;
        }
        sterren.forEach((s, i) => { if (!gehad.has(i) && Math.hypot(b.x - s[0], b.y - s[1]) < STER + R) { gehad.add(i); op('ster', { nr: i }); } });
        if (emmer && Math.abs(b.x - emmer.x) < EMMER.boven && b.y > emmer.y - EMMER.hoog + 16 && b.y < emmer.y) {
          b.binnen += DT; if (b.binnen > 0.22 && !b.klaar) { b.klaar = true; op('emmer', { bal: b }); }
        } else b.binnen = 0;
      }
      // knikkers onderling
      for (let i = 0; i < ballen.length; i++) for (let j = i + 1; j < ballen.length; j++) {
        const a = ballen[i], b = ballen[j], dx = b.x - a.x, dy = b.y - a.y, af = Math.hypot(dx, dy);
        if (af >= 2 * R || af < 1e-6) continue;
        const nx = dx / af, ny = dy / af, diep = (2 * R - af) / 2;
        a.x -= nx * diep; a.y -= ny * diep; b.x += nx * diep; b.y += ny * diep;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          const jn = -(1 + 0.6) * vn / 2;
          a.vx -= jn * nx; a.vy -= jn * ny; b.vx += jn * nx; b.vy += jn * ny;
          if (-vn > 90 && tijd - a.tik > 0.05) { a.tik = tijd; op('tik', { hard: -vn, x: a.x, y: a.y, glas: true }); }
        }
      }
    }

    return {
      ballen, molens, gehad,
      get tijd() { return tijd; },
      laatLos(x, y) { const b = { x, y, vx: 0, vy: 0, w: 0, hoek: 0, lus: {}, bel: {}, binnen: 0, tik: -1, klaar: false, gras: false, raakt: 0 }; ballen.push(b); return b; },
      stap,
    };
  }

  // Hoe ver ligt (x, y) van een stuk af? 0 = erop. Om iets vast te pakken bij het bouwen.
  function afstand(s, x, y) {
    if (s.s === 'bel') return Math.max(0, Math.hypot(x - s.x, y - s.y) - BEL);
    if (s.s === 'molen') return Math.max(0, Math.hypot(x - s.x, y - s.y) - MOLEN);
    let af = Infinity;
    for (const v of vormen(s, 0)) { const [qx, qy] = dichtstbij(v, x, y); af = Math.min(af, Math.hypot(x - qx, y - qy) - v.d); }
    if (s.s === 'veer') { const h = rad(s.h), dx = x - s.x, dy = y - s.y, langs = dx * Math.cos(h) + dy * Math.sin(h), onder = dy * Math.cos(h) - dx * Math.sin(h); if (Math.abs(langs) < VEER && onder > 0 && onder < 50) af = 0; }
    if (s.s === 'lus' && Math.hypot(x - s.x, y - s.y) < LUS) af = Math.min(af, 12);
    return Math.max(0, af);
  }

  // Speelt een hele opdracht in één keer na: haalt de knikker de emmer, en welke sterren pakt hij?
  // `pad` is elke 1/60 tel een punt. Voor de test, niet voor het scherm.
  function speel(baan, seconden = 40) {
    const wat = [];
    const r = rit(baan, (soort, g) => wat.push(soort === 'bel' || soort === 'ster' ? soort + g.nr : soort));
    const b = r.laatLos(baan.start.x, baan.start.y), pad = [];
    let stil = 0, gras = 0;
    for (let i = 0; i < seconden * 480 && !b.klaar; i++) {
      r.stap();
      if (i % 8 === 0) pad.push([b.x, b.y]);
      stil = Math.hypot(b.vx, b.vy) < 5 ? stil + DT : 0; gras = b.gras ? gras + DT : 0;
      if (stil > 1.2 || gras > 1.5) break;
    }
    return { gelukt: b.klaar, sterren: r.gehad.size, tijd: r.tijd, pad, wat, bal: b };
  }

  return { B, H, GROND, R, DIK, DT, BOCHT, LUS, LUSVOET, VEER, MOLEN, BLAAS, BLAASBREED, WINDKAST, BEL, STER, EMMER, VEERKRACHT, rad, vormen, emmerVormen, dichtstbij, bochtMidden, punten, afstand, rit, speel };
})();
if (typeof module !== 'undefined') module.exports = Natuur;
