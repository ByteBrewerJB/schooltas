// Raadsels – lucifersommen. "6 + 4 = 4: leg één lucifer ergens anders neer, zodat de som klopt."
// Elk cijfer heeft 7 plekken (a t/m g, zoals een digitale klok), het rekenteken 2 (h = liggend, v = staand);
// het =-teken ligt vast. De browser krijgt alleen de plekken en welke er een lucifer hebben, nooit de
// oplossing. De server controleert de eindstand: elke goede som telt, ook een oplossing die wij niet bedachten.
'use strict';
const { rng } = require('./hulp');

const CIJFERS = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const VAN = {}; for (const [c, s] of Object.entries(CIJFERS)) VAN[s] = Number(c);
const SEG = 'abcdefg';

// Opbouw: getallen als lijst cijfers, bijvoorbeeld [[6], '+', [4], '=', [1, 0]].
// Tokens: 'c' (cijfer), 'o' (rekenteken), '=' (vast). Plek: "<token>:<letter>".
function tokens(som) {
  const t = [];
  for (const deel of som) {
    if (Array.isArray(deel)) for (const _ of deel) t.push('c');
    else t.push(deel === '=' ? '=' : 'o');
  }
  return t;
}
function plekkenVan(som) {
  const aan = []; let i = 0;
  for (const deel of som) {
    if (Array.isArray(deel)) for (const c of deel) { for (const s of CIJFERS[c]) aan.push(i + ':' + s); i++; }
    else { if (deel === '+') aan.push(i + ':h', i + ':v'); if (deel === '-') aan.push(i + ':h'); i++; }
  }
  return aan;
}
const allePlekken = toks => toks.flatMap((t, i) => t === 'c' ? [...SEG].map(s => i + ':' + s) : t === 'o' ? [i + ':h', i + ':v'] : []);

// Lees een stand: { goed, som } of null als het geen geldige som is (een cijfer dat niet bestaat, enz.).
function lees(toks, aan) {
  const per = toks.map(() => '');
  for (const p of aan) { const [i, s] = p.split(':'); per[+i] += s; }
  const getallen = [], tekens = []; let huidig = [];
  for (let i = 0; i < toks.length; i++) {
    const s = [...per[i]].sort().join('');
    if (toks[i] === 'c') { if (!(s in VAN)) return null; huidig.push(VAN[s]); continue; }
    getallen.push(huidig); huidig = [];
    if (toks[i] === 'o') { if (s === 'hv') tekens.push('+'); else if (s === 'h') tekens.push('-'); else return null; }
  }
  getallen.push(huidig);
  if (getallen.length !== 3 || getallen.some(g => !g.length || (g.length > 1 && g[0] === 0))) return null;
  const [a, b, c] = getallen.map(g => Number(g.join('')));
  const uitkomst = tekens[0] === '+' ? a + b : a - b;
  return { goed: uitkomst === c, tekst: `${a} ${tekens[0]} ${b} = ${c}` };
}

// Alle standen die je bereikt door precies één lucifer te verleggen.
function zetten(toks, aan) {
  const set = new Set(aan), leeg = allePlekken(toks).filter(p => !set.has(p)), uit = [];
  for (const van of aan) for (const naar of leeg) uit.push({ van, naar, aan: aan.filter(p => p !== van).concat(naar) });
  return uit;
}

// Alle goede sommen: a + b = c en a - b = c, met a en b van 0 tot 9.
function goedeSommen() {
  const l = [];
  const cijfers = n => String(n).split('').map(Number);
  for (let a = 0; a <= 9; a++) for (let b = 0; b <= 9; b++) {
    l.push([cijfers(a), '+', cijfers(b), '=', cijfers(a + b)]);
    if (a >= b) l.push([cijfers(a), '-', cijfers(b), '=', cijfers(a - b)]);
  }
  return l;
}

// Puzzels met één zet, één keer berekend: verleg in een goede som één lucifer zodat er een foute
// (maar wel leesbare) som staat. Dan is terugleggen altijd een oplossing.
let POOL = null;
function pool() {
  if (POOL) return POOL;
  const gezien = new Map();
  for (const som of goedeSommen()) {
    const toks = tokens(som), aan = plekkenVan(som);
    for (const z of zetten(toks, aan)) {
      const r = lees(toks, z.aan);
      if (!r || r.goed) continue;
      const sleutel = toks.join('') + '|' + z.aan.slice().sort().join(',');
      if (gezien.has(sleutel)) continue;
      // Hoeveel oplossingen heeft deze puzzel (meer = makkelijker), en welke soort zet was het?
      const opl = zetten(toks, z.aan).filter(x => { const q = lees(toks, x.aan); return q && q.goed; });
      const ti = p => +p.split(':')[0];
      const soort = toks[ti(z.van)] === 'o' || toks[ti(z.naar)] === 'o' ? 'teken' : ti(z.van) === ti(z.naar) ? 'binnen' : 'tussen';
      gezien.set(sleutel, { toks, aan: z.aan, oplossing: { van: z.naar, naar: z.van }, soort, aantalOplossingen: opl.length, lang: toks.length, min: som[1] === '-' });
    }
  }
  POOL = [...gezien.values()];
  return POOL;
}

// Moeilijkheid per level (1 t/m 10); meester: twee lucifers verleggen.
const LEVELS = [
  p => p.soort === 'binnen' && p.lang === 5 && !p.min,
  p => p.soort === 'binnen' && p.lang === 5,
  p => p.soort === 'tussen' && p.lang === 5 && !p.min && p.aantalOplossingen >= 2,
  p => p.soort === 'tussen' && p.lang === 5 && !p.min,
  p => p.soort === 'teken' && p.lang === 5,
  p => p.soort === 'tussen' && p.lang === 5 && p.min,
  p => p.soort === 'binnen' && p.lang === 6,
  p => p.soort === 'tussen' && p.lang === 6,
  p => p.soort === 'teken' && p.lang === 6,
  p => p.lang === 5 && p.aantalOplossingen === 1,
];

function maak(level, seed, { meester = false } = {}) {
  const r = rng(seed);
  if (meester) return maakTwee(r, level);
  const filter = LEVELS[Math.min(Math.max(level, 1), LEVELS.length) - 1];
  let kandidaten = pool().filter(filter);
  if (!kandidaten.length) kandidaten = pool();
  const p = r.kies(kandidaten);
  return {
    publiek: { soort: 'lucifers', tokens: p.toks, aan: r.schud(p.aan), zetten: 1 },
    geheim: { tokens: p.toks, start: p.aan, zetten: 1, oplossing: p.oplossing },
  };
}

// Meester: twee lucifers. Vanuit een goede som twee keer verleggen, en alleen houden als het niet met één kan.
function maakTwee(r, level) {
  const sommen = goedeSommen().filter(s => level >= 5 ? s[4].length === 2 || s[1] === '-' : s[4].length === 1);
  for (let poging = 0; poging < 400; poging++) {
    const som = r.kies(sommen), toks = tokens(som), aan = plekkenVan(som);
    const z1 = r.kies(zetten(toks, aan)), z2 = r.kies(zetten(toks, z1.aan));
    if (z2.naar === z1.van || z2.van === z1.naar) continue;
    const q = lees(toks, z2.aan);
    if (!q || q.goed) continue;
    if (zetten(toks, z2.aan).some(x => { const k = lees(toks, x.aan); return k && k.goed; })) continue;
    return {
      publiek: { soort: 'lucifers', tokens: toks, aan: r.schud(z2.aan), zetten: 2 },
      geheim: { tokens: toks, start: z2.aan, zetten: 2, oplossing: { van: z1.naar, naar: z1.van } },
    };
  }
  return maak(3, Math.floor(r() * 1e9));
}

// Klopt het antwoord? antwoord = lijst plekken met een lucifer.
function controleer(geheim, antwoord) {
  if (!Array.isArray(antwoord) || antwoord.length !== geheim.start.length || antwoord.length > 60) return false;
  const geldig = new Set(allePlekken(geheim.tokens));
  const eind = [...new Set(antwoord.map(String))];
  if (eind.length !== antwoord.length || !eind.every(p => geldig.has(p))) return false;
  const start = new Set(geheim.start);
  if (eind.filter(p => !start.has(p)).length > geheim.zetten) return false;
  const r = lees(geheim.tokens, eind);
  return !!(r && r.goed);
}

// Hints: eerst waar je een lucifer pakt, dan waar je hem neerlegt (alleen het getal of teken, niet de plek).
function hint(geheim, nr) {
  const tok = p => +p.split(':')[0];
  const waar = i => {
    const t = geheim.tokens;
    if (t[i] === 'o') return { sleutel: 'teken' };
    const eqi = t.indexOf('='), opi = t.indexOf('o');
    return { sleutel: i < opi ? 'eerste' : i < eqi ? 'tweede' : 'uitkomst' };
  };
  if (nr === 0) return { sleutel: 'lucifersPak', plek: waar(tok(geheim.oplossing.van)).sleutel, markeer: [tok(geheim.oplossing.van)] };
  return { sleutel: 'lucifersLeg', plek: waar(tok(geheim.oplossing.naar)).sleutel, markeer: [tok(geheim.oplossing.naar)] };
}

module.exports = { soort: 'lucifers', maak, controleer, hint, maxHints: 2, varianten: true, _test: { pool, lees, LEVELS, plekkenVan, tokens } };
