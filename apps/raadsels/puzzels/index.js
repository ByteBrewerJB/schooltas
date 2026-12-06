// Raadsels – de werelden en hun levels. Elke wereld heeft 10 levels die steeds moeilijker worden.
// De Meesterberg gaat open bij genoeg sterren en mengt moeilijke puzzels uit alle werelden.
// Een puzzelsoort (lucifers.js, muntjes.js, ...) heeft: maak(level, seed, opties) -> { publiek, geheim },
// controleer(geheim, antwoord) -> true/false, hint(geheim, nr) en maxHints. Alleen `publiek` gaat naar de browser.
'use strict';
const SOORTEN = {
  lucifers: require('./lucifers'),
  muntjes: require('./muntjes'),
  rijtjes: require('./rijtjes'),
  vreemd: require('./vreemd'),
  uil: require('./uil'),
};

const WERELDEN = [
  { id: 'lucifers', icoon: '🔥', kleur: ['#ff8a3d', '#e0452f'] },
  { id: 'muntjes', icoon: '🪙', kleur: ['#f7c331', '#e08e0b'] },
  { id: 'rijtjes', icoon: '🔷', kleur: ['#3fb6ff', '#3a6cf0'] },
  { id: 'vreemd', icoon: '🔍', kleur: ['#2fd39a', '#11998e'] },
  { id: 'uil', icoon: '🦉', kleur: ['#c06cf5', '#7b3fe0'] },
  { id: 'meester', icoon: '🏰', kleur: ['#ff5e8a', '#8e2de2'], nodig: 60,
    // Per level: [soort, meester-level]
    plan: [['lucifers', 1], ['rijtjes', 1], ['muntjes', 1], ['vreemd', 1], ['rijtjes', 3], ['lucifers', 5], ['muntjes', 2], ['uil', 1], ['rijtjes', 4], ['muntjes', 3]] },
];
const LEVELS = 10;

// Welke puzzelsoort en welk level hoort bij wereld/level?
function soortVan(wereld, level) {
  const w = WERELDEN.find(x => x.id === wereld);
  if (!w) return null;
  if (w.plan) { const [s, l] = w.plan[level - 1]; return { mod: SOORTEN[s], soort: s, level: l, meester: true }; }
  return { mod: SOORTEN[w.id], soort: w.id, level, meester: false };
}

module.exports = { SOORTEN, WERELDEN, LEVELS, soortVan };
