// Raadsels – muntjes (en kruisjes) verschuiven tot een nieuwe vorm, met zo min mogelijk zetten.
// De vormen staan hieronder als tekeningetjes: X = een muntje. Rooster 'hex': muntjes liggen schuin tegen
// elkaar (een plek telt alleen als kolom + rij even is); rooster 'vierkant': gewone hokjes.
// De doelvorm mag de browser zien (dat is de opdracht); het aantal zetten is de puzzel. De server berekent
// het kleinste aantal zetten zelf en controleert de eindstand (de vorm mag overal op het bord liggen).
'use strict';
const { rng } = require('./hulp');

// Elk level: van -> naar. Het aantal zetten volgt uit de vormen (zie minZetten).
const LEVELS = [
  { rooster: 'hex', stijl: 'munt', van: ['.X.', 'X.X'], naar: ['X.X', '.X.'] },
  { rooster: 'vierkant', stijl: 'kruis', van: ['X.XX.XXX.XXXX'], naar: ['XXXX.XXX.XX.X'] },
  { rooster: 'vierkant', stijl: 'munt', van: ['..X.', 'XXXX', '..X.'], naar: ['.X..', 'XXXX', '.X..'] },
  { rooster: 'vierkant', stijl: 'munt', van: ['XXXXX'], naar: ['.X.', 'XXX', '.X.'] },
  { rooster: 'hex', stijl: 'munt', van: ['..X..', '.X.X.', 'X.X.X'], naar: ['X.X.X', '.X.X.', '..X..'] },
  { rooster: 'vierkant', stijl: 'kruis', van: ['X.XX.XXX'], naar: ['XXX.XX.X'] },
  { rooster: 'vierkant', stijl: 'munt', van: ['.X.', 'XXX', 'X.X'], naar: ['X.X', 'XXX', '.X.'] },
  { rooster: 'vierkant', stijl: 'munt', van: ['XXX', 'X.X', 'XXX'], naar: ['.X.', 'XXX', 'XXX', '.X.'] },
  { rooster: 'vierkant', stijl: 'munt', van: ['X..', 'XX.', 'XXX'], naar: ['XXX', '.XX', '..X'] },
  { rooster: 'hex', stijl: 'munt', van: ['...X...', '..X.X..', '.X.X.X.', 'X.X.X.X'], naar: ['X.X.X.X', '.X.X.X.', '..X.X..', '...X...'] },
];
const MEESTER = [
  { rooster: 'vierkant', stijl: 'kruis', van: ['X', 'XX', 'XXX', 'XXXX'], naar: ['XXXX', 'XXX', 'XX', 'X'] },
  { rooster: 'hex', stijl: 'munt', van: ['.X.X.X.', 'X.X.X.X', '.X.X.X.'], naar: ['...X...', '..X.X..', '.X.X.X.', 'X.X.X.X'] },
  { rooster: 'vierkant', stijl: 'munt', van: ['XXXX', 'X...', 'X...'], naar: ['XXXX', '...X', '...X'] },
];

// Op een hex-rooster schuift de tekening zo nodig één kolom op, zodat alle plekken even zijn.
function punten(tekening, rooster) {
  let p = tekening.flatMap((rij, y) => [...rij].map((c, x) => c === 'X' ? [x, y] : null).filter(Boolean));
  if (rooster === 'hex' && p.some(([x, y]) => (x + y) % 2)) p = p.map(([x, y]) => [x + 1, y]);
  if (rooster === 'hex' && p.some(([x, y]) => (x + y) % 2)) throw new Error('hex-vorm klopt niet: ' + tekening.join('/')); // i18n-ok: melding voor de maker
  return p;
}
const k = ([x, y]) => x + ',' + y;
const spiegel = pts => { const m = Math.max(...pts.map(p => p[0])); return pts.map(([x, y]) => [m - x, y]); };
const normaal = pts => { const mx = Math.min(...pts.map(p => p[0])), my = Math.min(...pts.map(p => p[1])); return pts.map(([x, y]) => [x - mx, y - my]); };

// Kleinste aantal zetten = aantal muntjes min de grootste overlap, over alle verschuivingen van de doelvorm.
function besteOverlap(start, doel, rooster) {
  const s = new Set(start.map(k));
  let best = { overlap: -1, dx: 0, dy: 0 };
  for (const a of start) for (const b of doel) {
    const dx = a[0] - b[0], dy = a[1] - b[1];
    if (rooster === 'hex' && (dx + dy) % 2) continue;
    const o = doel.filter(([x, y]) => s.has(k([x + dx, y + dy]))).length;
    if (o > best.overlap) best = { overlap: o, dx, dy };
  }
  return best;
}
const minZetten = (start, doel, rooster) => start.length - besteOverlap(start, doel, rooster).overlap;

function maak(level, seed, { meester = false } = {}) {
  const r = rng(seed);
  const lijst = meester ? MEESTER : LEVELS;
  const def = lijst[(Math.max(level, 1) - 1) % lijst.length];
  let start = punten(def.van, def.rooster), doel = punten(def.naar, def.rooster);
  if (r() < 0.5) { start = spiegel(start); doel = spiegel(doel); } // variant: gespiegeld
  start = normaal(start); doel = normaal(doel);
  if (def.rooster === 'hex') { if ((start[0][0] + start[0][1]) % 2) start = start.map(([x, y]) => [x + 1, y]); if ((doel[0][0] + doel[0][1]) % 2) doel = doel.map(([x, y]) => [x + 1, y]); }
  // Het bord: ruim om de startvorm heen, zodat de doelvorm erop past.
  const breed = Math.max(...start.map(p => p[0]), ...doel.map(p => p[0])) + 1;
  const hoog = Math.max(...start.map(p => p[1]), ...doel.map(p => p[1])) + 1;
  // Een rand eromheen (bij een lange rij niet opzij: die moet ook op een telefoon passen).
  // Op een hex-rooster schuiven we met een even aantal, zodat de plekken blijven kloppen.
  const sx = def.rooster === 'hex' ? 3 : breed >= 9 ? 0 : 1, sy = 1;
  start = start.map(([x, y]) => [x + sx, y + sy]);
  const veld = { breed: breed + sx * 2, hoog: hoog + sy * 2 };
  const zetten = minZetten(start, doel, def.rooster);
  return {
    publiek: { soort: 'muntjes', rooster: def.rooster, stijl: def.stijl, start, doel, zetten, veld },
    geheim: { rooster: def.rooster, start, doel, zetten, veld },
  };
}

function controleer(geheim, antwoord) {
  if (!Array.isArray(antwoord) || antwoord.length !== geheim.start.length) return false;
  const pts = [];
  for (const p of antwoord) {
    if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isInteger)) return false;
    const [x, y] = p;
    if (x < 0 || y < 0 || x >= geheim.veld.breed || y >= geheim.veld.hoog) return false;
    if (geheim.rooster === 'hex' && (x + y) % 2) return false;
    pts.push([x, y]);
  }
  if (new Set(pts.map(k)).size !== pts.length) return false;
  const s = new Set(geheim.start.map(k));
  if (pts.filter(p => !s.has(k(p))).length > geheim.zetten) return false;
  const a = normaal(pts).map(k).sort().join(' '), b = normaal(geheim.doel).map(k).sort().join(' ');
  if (geheim.rooster === 'hex') {
    // Normaal maken kan de pariteit veranderen; vergelijk daarom via de beste overlap.
    return besteOverlap(pts, geheim.doel, 'hex').overlap === pts.length;
  }
  return a === b;
}

// Hint 1: een muntje dat moet verhuizen. Hint 2: een plek waar een muntje heen moet.
function hint(geheim, nr) {
  const b = besteOverlap(geheim.start, geheim.doel, geheim.rooster);
  const doelOpBord = geheim.doel.map(([x, y]) => [x + b.dx, y + b.dy]);
  const s = new Set(geheim.start.map(k)), d = new Set(doelOpBord.map(k));
  if (nr === 0) return { sleutel: 'muntjesPak', muntje: geheim.start.find(p => !d.has(k(p))) };
  return { sleutel: 'muntjesLeg', plek: doelOpBord.find(p => !s.has(k(p))) };
}

module.exports = { soort: 'muntjes', maak, controleer, hint, maxHints: 2, varianten: false, _test: { LEVELS, MEESTER, punten, minZetten, besteOverlap } };
