// Raadsels – gedeelde hulpjes voor de puzzels (alleen op de server).
'use strict';

// Voorspelbaar toeval: dezelfde seed geeft dezelfde puzzel (de seed staat alleen op de server).
function rng(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (min, max) => min + Math.floor(r() * (max - min + 1));
  r.kies = l => l[Math.floor(r() * l.length)];
  r.schud = l => { const c = l.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
  r.neem = (l, n) => r.schud(l).slice(0, n);
  return r;
}

// Antwoordknoppen krijgen willekeurige id's: de goede knop is niet te herkennen aan zijn plek of naam.
function keuzes(r, goed, fout) {
  const ids = r.schud(['a', 'b', 'c', 'd', 'e', 'f']);
  const alles = r.schud([{ goed: true, item: goed }, ...fout.map(item => ({ goed: false, item }))]);
  const opties = alles.map((o, i) => ({ id: ids[i], item: o.item }));
  return { opties, goedId: opties[alles.findIndex(o => o.goed)].id };
}

const gelijk = (a, b) => JSON.stringify(a) === JSON.stringify(b);

module.exports = { rng, keuzes, gelijk };
