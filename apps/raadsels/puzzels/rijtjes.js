// Raadsels – rijtjes: "Wat komt er op het vraagteken?" Vormen, kleuren, draaiende pijlen, stippen en getallen.
// De server maakt het rijtje (met een seed), de browser krijgt het rijtje met een gat en vier knoppen met
// willekeurige id's. Welke knop goed is, weet alleen de server.
'use strict';
const { rng, keuzes, gelijk } = require('./hulp');

const VORMEN = ['cirkel', 'vierkant', 'driehoek', 'ster', 'hart', 'ruit'];
const KLEUREN = ['rood', 'blauw', 'geel', 'groen', 'paars', 'oranje'];
// Kleuren die je goed uit elkaar kunt houden (dus niet rood naast oranje, of blauw naast paars).
const VER = { rood: ['blauw', 'geel', 'groen'], blauw: ['rood', 'geel', 'oranje', 'groen'], geel: ['rood', 'blauw', 'groen', 'paars'],
  groen: ['rood', 'blauw', 'geel', 'paars', 'oranje'], paars: ['geel', 'groen', 'oranje'], oranje: ['blauw', 'groen', 'paars'] };
function contrast(r, n) {
  for (;;) { const uit = []; for (const k of r.schud(KLEUREN)) if (uit.every(x => VER[x].includes(k))) uit.push(k); if (uit.length >= n) return uit.slice(0, n); }
}

// Een patroon herhalen: patroon = lijst items, lengte = hoeveel er in het rijtje staan.
const herhaal = (patroon, lengte) => Array.from({ length: lengte }, (_, i) => patroon[i % patroon.length]);
const items = (r, n, maak) => { const uit = []; while (uit.length < n) { const it = maak(); if (!uit.some(x => gelijk(x, it))) uit.push(it); } return uit; };
const vormKleur = r => ({ v: r.kies(VORMEN), k: r.kies(KLEUREN) });

// Elk soort rijtje: { rij, gat (plek van het vraagteken), fout (foute keuzes), hint }.
const SOORTEN = {
  kleur(r) { const v = r.kies(VORMEN), [a, b] = contrast(r, 2); const rij = herhaal([{ v, k: a }, { v, k: b }], 6);
    return { rij, gat: 5, fout: r.neem(KLEUREN.filter(k => k !== a && k !== b), 2).map(k => ({ v, k })).concat([{ v: r.kies(VORMEN.filter(x => x !== v)), k: b }]), hint: 'rijKleur' }; },
  aab(r) { const [a, b] = items(r, 2, () => vormKleur(r)); const rij = herhaal([a, a, b], 6);
    return { rij, gat: 5, fout: [a, { v: a.v, k: b.k }, { v: b.v, k: a.k }], hint: 'rijGroep' }; },
  abc(r) { const p = items(r, 3, () => vormKleur(r)); const rij = herhaal(p, 6);
    return { rij, gat: 5, fout: [p[0], p[1], { v: p[2].v, k: p[0].k }], hint: 'rijGroep' }; },
  abb(r) { const [a, b] = items(r, 2, () => vormKleur(r)); const rij = herhaal([a, b, b], 7);
    return { rij, gat: 6, fout: [b, { v: a.v, k: b.k }, { v: b.v, k: a.k }], hint: 'rijGroep' }; },
  plus1(r) { const s = r.int(1, 5); const rij = Array.from({ length: 6 }, (_, i) => ({ n: s + i }));
    return { rij, gat: 5, fout: [{ n: s + 4 }, { n: s + 6 }, { n: s + 7 }], hint: 'rijGetal' }; },
  draai(r) { const s = r.kies([0, 90, 180, 270]), d = r.kies([90, -90]), k = r.kies(KLEUREN);
    const rij = Array.from({ length: 6 }, (_, i) => ({ v: 'pijl', k, r: ((s + d * i) % 360 + 360) % 360 }));
    const goed = rij[5].r; return { rij, gat: 5, fout: [0, 90, 180, 270].filter(x => x !== goed).map(x => ({ v: 'pijl', k, r: x })), hint: 'rijDraai' }; },
  stap(r) { const stap = r.kies([2, 5, 10]), s = stap * r.int(0, 2) + (stap === 2 ? r.int(0, 1) : 0); const rij = Array.from({ length: 5 }, (_, i) => ({ n: s + stap * i }));
    const g = rij[4].n; return { rij, gat: 4, fout: [{ n: g + 1 }, { n: g - 1 }, { n: g + stap }], hint: 'rijGetal' }; },
  twee(r) { const [v1, v2] = r.neem(VORMEN, 2), [k1, k2, k3] = contrast(r, 3);
    const rij = Array.from({ length: 7 }, (_, i) => ({ v: [v1, v2][i % 2], k: [k1, k2, k3][i % 3] }));
    const g = rij[6]; return { rij, gat: 6, fout: [{ v: g.v, k: k2 }, { v: v2, k: g.k }, { v: v2, k: k3 }], hint: 'rijTwee' }; },
  stippen(r) { const s = r.int(1, 2); const rij = Array.from({ length: 5 }, (_, i) => ({ s: s + i, k: 'rood' }));
    const gat = r.int(1, 3); const g = rij[gat].s; return { rij, gat, fout: [g - 1, g + 1, g + 2].filter(x => x >= 1 && x <= 6 && x !== g).concat([g === 6 ? 4 : g + 3 <= 6 ? g + 3 : 1]).slice(0, 3).map(x => ({ s: x, k: 'rood' })), hint: 'rijGetal' }; },
  terug(r) { const stap = r.kies([2, 3]), s = r.int(15, 20); const rij = Array.from({ length: 6 }, (_, i) => ({ n: s - stap * i }));
    const gat = r.int(2, 5); const g = rij[gat].n; return { rij, gat, fout: [{ n: g + 1 }, { n: g - 1 }, { n: g + stap * 2 }], hint: 'rijTerug' }; },
  verschil(r) { const s = r.int(1, 3); const rij = []; let n = s; for (let i = 0; i < 6; i++) { rij.push({ n }); n += i + 1; }
    const g = rij[5].n; return { rij, gat: 5, fout: [{ n: g - 1 }, { n: g + 1 }, { n: rij[4].n + 4 === g ? g + 2 : rij[4].n + 4 }], hint: 'rijVerschil' }; },
  dubbel(r) { const s = r.int(1, 3); const rij = Array.from({ length: 5 }, (_, i) => ({ n: s * 2 ** i }));
    const g = rij[4].n; return { rij, gat: 4, fout: [{ n: rij[3].n + (rij[3].n - rij[2].n) }, { n: g + 2 }, { n: g - 1 }], hint: 'rijDubbel' }; },
  draaiKleur(r) { const s = r.kies([0, 90, 180, 270]), d = r.kies([45, -45]), [k1, k2] = contrast(r, 2);
    const rij = Array.from({ length: 7 }, (_, i) => ({ v: 'pijl', k: i % 2 ? k2 : k1, r: ((s + d * i) % 360 + 360) % 360 }));
    const g = rij[6]; return { rij, gat: 6, fout: [{ v: 'pijl', k: k2, r: g.r }, { v: 'pijl', k: g.k, r: (g.r + 45) % 360 }, { v: 'pijl', k: g.k, r: (g.r + 180) % 360 }], hint: 'rijTwee' }; },
  spiegel(r) { const p = items(r, 3, () => vormKleur(r)); const rij = herhaal([p[0], p[1], p[2], p[1]], 8);
    const gat = r.kies([3, 5, 7]); const g = rij[gat]; return { rij, gat, fout: p.filter(x => !gelijk(x, g)).concat([{ v: g.v, k: r.kies(KLEUREN.filter(k => k !== g.k)) }]), hint: 'rijGroep' }; },
};
const LEVELS = ['kleur', 'aab', 'abc', 'abb', 'plus1', 'draai', 'stap', 'twee', 'stippen', 'terug'];
const MEESTER = ['dubbel', 'draaiKleur', 'verschil', 'spiegel'];

function maak(level, seed, { meester = false } = {}) {
  const r = rng(seed);
  const lijst = meester ? MEESTER : LEVELS;
  const soort = lijst[(Math.max(level, 1) - 1) % lijst.length];
  const p = SOORTEN[soort](r);
  const goed = p.rij[p.gat];
  const fout = []; const erbij = f => { if (f && !gelijk(f, goed) && !fout.some(x => gelijk(x, f))) fout.push(f); };
  p.fout.forEach(erbij);
  // Te weinig verschillende foute keuzes? Vul aan met iets dat erop lijkt.
  for (let i = 0; fout.length < 3 && i < 200; i++) {
    if (goed.n != null) erbij({ n: Math.max(0, goed.n + r.kies([-3, -2, 2, 3, 4])) });
    else if (goed.s != null) erbij({ s: r.int(1, 6), k: goed.k });
    else if (goed.v === 'pijl') erbij({ v: 'pijl', k: goed.k, r: r.kies([0, 45, 90, 135, 180, 225, 270, 315]) });
    else erbij(r() < 0.5 ? { v: goed.v, k: r.kies(KLEUREN) } : { v: r.kies(VORMEN), k: goed.k });
  }
  const { opties, goedId } = keuzes(r, goed, fout.slice(0, 3));
  const rij = p.rij.map((it, i) => (i === p.gat ? null : it));
  return {
    publiek: { soort: 'rijtjes', rij, opties },
    geheim: { goedId, ids: opties.map(o => o.id), hint: p.hint },
  };
}

module.exports = { soort: 'rijtjes', maak, controleer: (g, a) => a === g.goedId, hint: keuzeHint, maxHints: 2, varianten: true, VORMEN, KLEUREN, SOORTEN, contrast };

// Hint 1: waar je op moet letten. Hint 2: één foute knop gaat weg.
function keuzeHint(geheim, nr) {
  if (nr === 0) return { sleutel: geheim.hint };
  return { sleutel: 'weg', weg: geheim.ids.filter(id => id !== geheim.goedId).slice(0, 1) };
}
module.exports.keuzeHint = keuzeHint;
