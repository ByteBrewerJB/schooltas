// Raadsels – wie hoort er niet bij? Vier plaatjes, één is anders. Eerst zie je het (kleur, vorm, richting),
// later moet je nadenken (kan het vliegen? is het fruit?). Na het goede antwoord legt de uil uit waarom.
// De groepen staan hieronder; de "anderen" zijn zo gekozen dat er maar één antwoord goed kan zijn.
'use strict';
const { rng, keuzes } = require('./hulp');
const { VORMEN, KLEUREN, contrast } = require('./rijtjes');

// Groepen: leden lijken op elkaar, een ander hoort er niet bij. De anderen hebben hun lidwoord erbij (voor de uitleg);
// op de knop staat de naam zonder lidwoord. uitleg: {Naam} = de naam van de ander, met hoofdletter.
const GROEPEN = {
  kleding: { leden: [['👕', 'shirt'], ['👖', 'broek'], ['🧦', 'sokken'], ['🧢', 'pet'], ['👗', 'jurk'], ['🧣', 'sjaal'], ['🧤', 'handschoenen']],
    anderen: [['🍕', 'de pizza'], ['⚽', 'de bal'], ['📚', 'de boeken'], ['🔨', 'de hamer'], ['🚗', 'de auto']], uitleg: '{Naam} kun je niet aantrekken.' },
  muziek: { leden: [['🎸', 'gitaar'], ['🥁', 'trommel'], ['🎺', 'trompet'], ['🎹', 'piano'], ['🎻', 'viool']],
    anderen: [['🔨', 'de hamer'], ['🍳', 'de pan'], ['✏️', 'het potlood'], ['🧸', 'de knuffelbeer']], uitleg: 'Op {naam} kun je geen muziek maken.' },
  fruit: { leden: [['🍎', 'appel'], ['🍌', 'banaan'], ['🍐', 'peer'], ['🍇', 'druiven'], ['🍓', 'aardbei'], ['🍒', 'kersen'], ['🍊', 'sinaasappel']],
    anderen: [['🥕', 'de wortel'], ['🥦', 'de broccoli'], ['🥔', 'de aardappel'], ['🧅', 'de ui']], uitleg: '{Naam} is groente, geen fruit.' },
  water: { leden: [['🐟', 'vis'], ['🐳', 'walvis'], ['🐙', 'octopus'], ['🦀', 'krab'], ['🐬', 'dolfijn'], ['🦈', 'haai']],
    anderen: [['🐴', 'het paard'], ['🐰', 'het konijn'], ['🦁', 'de leeuw'], ['🐔', 'de kip'], ['🐘', 'de olifant']], uitleg: '{Naam} woont niet in het water.' },
  vliegen: { leden: [['🐦', 'vogel'], ['🦋', 'vlinder'], ['🐝', 'bij'], ['🦅', 'arend'], ['🐞', 'lieveheersbeestje'], ['🦉', 'uil'], ['🦆', 'eend']],
    anderen: [['🐶', 'de hond'], ['🐱', 'de kat'], ['🐮', 'de koe'], ['🐷', 'het varken'], ['🐌', 'de slak'], ['🐢', 'de schildpad']], uitleg: '{Naam} kan niet vliegen.' },
  poten: { leden: [['🐶', 'hond'], ['🐱', 'kat'], ['🐮', 'koe'], ['🐷', 'varken'], ['🐴', 'paard'], ['🐘', 'olifant'], ['🦁', 'leeuw']],
    anderen: [['🐔', 'de kip'], ['🐧', 'de pinguïn'], ['🦆', 'de eend']], uitleg: '{Naam} heeft twee poten, geen vier.' },
  geel: { leden: [['🍌', 'banaan'], ['🍋', 'citroen'], ['🧀', 'kaas'], ['🌽', 'maïs']],
    anderen: [['🍓', 'de aardbei'], ['🥦', 'de broccoli'], ['🍆', 'de aubergine'], ['🍇', 'de druif']], uitleg: '{Naam} is niet geel.' },
  motor: { leden: [['🚗', 'auto'], ['🚌', 'bus'], ['🚜', 'tractor'], ['🚒', 'brandweerauto'], ['🚑', 'ambulance'], ['🚚', 'vrachtwagen'], ['🚓', 'politieauto']],
    anderen: [['⛵', 'de zeilboot'], ['🛶', 'de kano']], uitleg: '{Naam} rijdt niet op wielen, maar vaart op het water.' },
  ballen: { leden: [['⚽', 'voetbal'], ['🏀', 'basketbal'], ['🎾', 'tennisbal'], ['🏐', 'volleybal'], ['🎱', 'biljartbal']],
    anderen: [['🏈', 'de rugbybal']], uitleg: '{Naam} is niet rond, maar ovaal.' },
  koud: { leden: [['⛄', 'sneeuwpop'], ['🧊', 'ijsblokje'], ['🍦', 'ijsje'], ['❄️', 'sneeuwvlok']],
    anderen: [['🔥', 'het vuur'], ['☀️', 'de zon'], ['☕', 'de warme thee']], uitleg: '{Naam} is niet koud, maar warm.' },
};

// Level 1-3: zien (kleur, vorm, richting). Daarna: nadenken, steeds lastiger.
const LEVELS = [['kleur'], ['vorm'], ['richting'], ['kleding', 'muziek'], ['fruit'], ['water'], ['vliegen'], ['poten'], ['geel', 'motor'], ['ballen', 'koud']];
const MEESTER = [['vliegen', 'poten', 'geel'], ['motor', 'ballen', 'koud']];

function zien(r, soort) {
  if (soort === 'kleur') { const v = r.kies(VORMEN), [a, b] = contrast(r, 2); return { leden: [{ v, k: a }], ander: { v, k: b }, uitleg: 'kleur' }; }
  if (soort === 'vorm') { const [a, b] = r.neem(VORMEN, 2), k = r.kies(KLEUREN); return { leden: [{ v: a, k }], ander: { v: b, k }, uitleg: 'vorm' }; }
  const k = r.kies(KLEUREN), a = r.kies([0, 90, 180, 270]), b = r.kies([0, 90, 180, 270].filter(x => x !== a));
  return { leden: [{ v: 'pijl', k, r: a }], ander: { v: 'pijl', k, r: b }, uitleg: 'richting' };
}

function maak(level, seed, { meester = false } = {}) {
  const r = rng(seed);
  const lijst = meester ? MEESTER : LEVELS;
  const soort = r.kies(lijst[(Math.max(level, 1) - 1) % lijst.length]);
  let goed, fout, uitleg;
  if (GROEPEN[soort]) {
    const g = GROEPEN[soort], a = r.kies(g.anderen);
    goed = { e: a[0], naam: a[1].replace(/^(de|het) /, '') };
    fout = r.neem(g.leden, 3).map(([e, naam]) => ({ e, naam }));
    uitleg = { tekst: g.uitleg.replace('{Naam}', a[1][0].toUpperCase() + a[1].slice(1)).replace('{naam}', a[1]) };
  } else {
    const z = zien(r, soort);
    goed = z.ander; fout = [z.leden[0], z.leden[0], z.leden[0]]; uitleg = { sleutel: z.uitleg };
  }
  const { opties, goedId } = keuzes(r, goed, fout);
  return {
    publiek: { soort: 'vreemd', opties },
    geheim: { goedId, ids: opties.map(o => o.id), hint: GROEPEN[soort] ? 'vreemdDenk' : 'vreemdKijk', uitleg },
  };
}

module.exports = { soort: 'vreemd', maak, controleer: (g, a) => a === g.goedId, hint: require('./rijtjes').keuzeHint, maxHints: 2, varianten: true, GROEPEN };
