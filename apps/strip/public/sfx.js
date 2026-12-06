/* Stripmaker – geluidseffecten.
   De meeste geluidjes worden live in de browser gemaakt (Web Audio). Een paar die je moeilijk kunt
   namaken (dieren, lachen, juichen, donder, water, vuur, natuur) zijn echte opnames (CC0, zie geluiden/BRONNEN.md).
   SFX.suggest(vakje) bedenkt welke geluiden bij een vakje passen; het kind kan dat daarna zelf veranderen. */
(function () {
'use strict';
let A = null; // { ctx, out, noise }
const ac = () => (A = A || MUSIC.audio(), A.ctx.state === 'suspended' && A.ctx.resume(), A);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- bouwstenen ----------
// Toon: f = [[tijd, frequentie], ...]; o.perc = meteen wegsterven; o.filt = {type, f, f1, q}; o.lfo = {rate, depth, depth1}
function T(out, t, type, f, dur, vol, o = {}) {
  const { ctx } = A, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(f[0][1], t);
  for (let i = 1; i < f.length; i++) osc.frequency.exponentialRampToValueAtTime(f[i][1], t + f[i][0]);
  let node = osc;
  if (o.filt) node = filt(node, t, dur, o.filt);
  if (o.lfo) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.lfo.rate; lg.gain.setValueAtTime(o.lfo.depth, t); if (o.lfo.depth1 != null) lg.gain.linearRampToValueAtTime(o.lfo.depth1, t + dur); l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.1); }
  node.connect(g); g.connect(out); env(g.gain, t, dur, vol, o);
  osc.start(t); osc.stop(t + dur + 0.1);
}
function N(out, t, dur, vol, o = {}) {
  const { ctx, noise } = A, s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; s.playbackRate.value = o.rate || 1;
  let node = s; if (o.filt) node = filt(node, t, dur, o.filt);
  node.connect(g); g.connect(out); env(g.gain, t, dur, vol, o);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1);
}
function filt(src, t, dur, f) {
  const b = A.ctx.createBiquadFilter(); b.type = f.type || 'lowpass'; b.Q.value = f.q || 1;
  b.frequency.setValueAtTime(f.f, t); if (f.f1) b.frequency.exponentialRampToValueAtTime(f.f1, t + (f.t1 || dur));
  src.connect(b); return b;
}
function env(g, t, dur, vol, o) {
  const a = o.a || 0.005; g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(vol, t + a);
  if (o.perc) g.exponentialRampToValueAtTime(0.0001, t + dur);
  else { g.setValueAtTime(vol, t + Math.max(a, dur - (o.r || 0.08))); g.exponentialRampToValueAtTime(0.0001, t + dur); }
}
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function sirene(out, t0, stap, n, toon = 1) {
  const { ctx } = A, uit = ctx.createGain(), piek = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
  piek.type = 'peaking'; piek.frequency.value = 1800; piek.Q.value = 0.8; piek.gain.value = 8;
  lp.type = 'lowpass'; lp.frequency.value = 5000; piek.connect(lp); lp.connect(uit); uit.connect(out);
  const zaag = ctx.createOscillator(), blok = ctx.createOscillator(), bg = ctx.createGain();
  zaag.type = 'sawtooth'; blok.type = 'square'; bg.gain.value = 0.5; zaag.connect(piek); blok.connect(bg); bg.connect(piek);
  const eind = t0 + stap * n;
  for (let i = 0; i < n; i++) {
    const t = t0 + i * stap, f = (i % 2 ? 500 : 375) * toon;
    zaag.frequency.setValueAtTime(f, t); blok.frequency.setValueAtTime(f, t);
  }
  uit.gain.setValueAtTime(0.0001, t0); uit.gain.exponentialRampToValueAtTime(0.09, t0 + 0.01);
  uit.gain.setValueAtTime(0.09, eind - 0.08); uit.gain.exponentialRampToValueAtTime(0.0001, eind);
  zaag.start(t0); blok.start(t0); zaag.stop(eind + 0.05); blok.stop(eind + 0.05);
}

// ---------- de geluiden ----------
// d = hoe lang het ongeveer duurt (voor het achter elkaar afspelen); amb = achtergrondgeluid dat blijft klinken (p = om de hoeveel seconden opnieuw)
const S = {
  boem: { n: 'Boem', e: '💥', d: 1.3, f: (o, t) => { T(o, t, 'sine', [[0, 120], [0.8, 30]], 0.9, 0.9, { perc: 1 }); N(o, t, 1.3, 0.8, { perc: 1, filt: { f: 1200, f1: 90 } }); } },
  pow: { n: 'Pats', e: '👊', d: 0.4, f: (o, t) => { N(o, t, 0.14, 0.9, { perc: 1, filt: { type: 'bandpass', f: 1600, q: 0.8 } }); T(o, t, 'sine', [[0, 220], [0.15, 60]], 0.18, 0.8, { perc: 1 }); } },
  krak: { n: 'Krak', e: '🪵', d: 0.5, f: (o, t) => { [0, 0.04, 0.1, 0.17, 0.22].forEach((x, i) => N(o, t + x, 0.05 + i * 0.01, 0.7, { perc: 1, filt: { type: 'highpass', f: 1800 } })); N(o, t, 0.4, 0.3, { perc: 1, filt: { f: 500 } }); } },
  zoef: { n: 'Zoef', e: '💨', d: 0.6, f: (o, t) => N(o, t, 0.6, 1.3, { a: 0.25, perc: 1, filt: { type: 'bandpass', f: 400, f1: 3500, q: 2 } }) },
  plons: { n: 'Plons', e: '💦', d: 0.9, f: (o, t) => { N(o, t, 0.7, 0.7, { perc: 1, filt: { f: 3000, f1: 250 } }); for (let i = 0; i < 4; i++) T(o, t + rnd(0.1, 0.5), 'sine', [[0, rnd(500, 800)], [0.07, rnd(1200, 1800)]], 0.08, 0.2, { perc: 1 }); } },
  toet: { n: 'Toeter', e: '📯', d: 0.9, f: (o, t) => [0, 0.4].forEach(x => { T(o, t + x, 'square', [[0, 330]], 0.3, 0.12, { filt: { f: 1400 } }); T(o, t + x, 'square', [[0, 415]], 0.3, 0.12, { filt: { f: 1400 } }); }) },
  vroem: { n: 'Vroem', e: '🚗', d: 1.3, f: (o, t) => T(o, t, 'sawtooth', [[0, 55], [0.4, 150], [1.2, 90]], 1.3, 0.35, { a: 0.1, filt: { f: 700 }, lfo: { rate: 30, depth: 15 } }) },
  woef: { n: 'Woef', e: '🐶', d: 0.6, f: (o, t) => [0, 0.28].forEach(x => { T(o, t + x, 'sawtooth', [[0, 520], [0.13, 260]], 0.15, 0.8, { perc: 1, filt: { type: 'bandpass', f: 950, q: 2 } }); N(o, t + x, 0.08, 0.6, { perc: 1, filt: { type: 'bandpass', f: 1300, q: 1 } }); }) },
  miauw: { n: 'Miauw', e: '🐱', d: 0.8, f: (o, t) => T(o, t, 'sawtooth', [[0, 520], [0.3, 820], [0.75, 430]], 0.8, 0.55, { a: 0.06, r: 0.2, filt: { type: 'bandpass', f: 800, f1: 1900, t1: 0.3, q: 3 } }) },
  brul: { n: 'Brul', e: '🦁', d: 1.4, f: (o, t) => { T(o, t, 'sawtooth', [[0, 110], [0.3, 140], [1.3, 65]], 1.4, 0.45, { a: 0.08, r: 0.4, filt: { f: 900 }, lfo: { rate: 28, depth: 20 } }); N(o, t, 1.3, 0.4, { a: 0.1, r: 0.4, filt: { f: 700 } }); } },
  tjilp: { n: 'Tjilp', e: '🐦', d: 0.5, f: (o, t) => [0, 0.11, 0.22].forEach(x => T(o, t + x, 'sine', [[0, 3000], [0.06, 4600]], 0.07, 0.26, { perc: 1 })) },
  oehoe: { n: 'Oehoe', e: '🦉', d: 1.2, f: (o, t) => { T(o, t, 'sine', [[0, 390], [0.3, 360]], 0.32, 0.35, { a: 0.05 }); T(o, t + 0.5, 'sine', [[0, 400], [0.6, 340]], 0.65, 0.35, { a: 0.05, r: 0.2 }); } },
  kwak: { n: 'Kwak', e: '🦆', d: 0.6, f: (o, t) => [0, 0.25].forEach(x => T(o, t + x, 'sawtooth', [[0, 620], [0.15, 420]], 0.17, 0.55, { filt: { type: 'bandpass', f: 1100, q: 3 } })) },
  blub: { n: 'Blub', e: '🫧', d: 0.6, f: (o, t) => [0, 0.17, 0.3].forEach(x => T(o, t + x, 'sine', [[0, rnd(250, 400)], [0.09, rnd(800, 1100)]], 0.1, 0.3, { perc: 1 })) },
  robot: { n: 'Robot', e: '🤖', d: 0.8, f: (o, t) => { for (let i = 0; i < 7; i++) T(o, t + i * 0.1, 'square', [[0, [600, 900, 1200, 800, 1400, 700, 1000][i]]], 0.07, 0.18); } },
  spook: { n: 'Spook', e: '👻', d: 1.7, f: (o, t) => T(o, t, 'sine', [[0, 280], [0.7, 520], [1.6, 240]], 1.7, 0.3, { a: 0.3, r: 0.5, lfo: { rate: 6, depth: 14 } }) },
  alien: { n: 'Alien', e: '👽', d: 1.2, f: (o, t) => T(o, t, 'sine', [[0, 600], [1.1, 900]], 1.2, 0.25, { a: 0.05, lfo: { rate: 9, depth: 250 } }) },
  ufo: { n: 'Ufo', e: '🛸', d: 1.6, f: (o, t) => T(o, t, 'sine', [[0, 400], [1.5, 1200]], 1.6, 0.25, { a: 0.1, r: 0.3, lfo: { rate: 12, depth: 300 } }) },
  raket: { n: 'Raket', e: '🚀', d: 1.9, f: (o, t) => { N(o, t, 1.9, 0.7, { a: 0.3, r: 0.6, filt: { f: 300, f1: 2000 } }); T(o, t, 'sine', [[0, 45], [1.8, 70]], 1.9, 0.4, { a: 0.3, r: 0.6 }); } },
  vliegtuig: { n: 'Vliegtuig', e: '✈️', d: 2.2, f: (o, t) => { T(o, t, 'sawtooth', [[0, 100], [2, 120]], 2.2, 0.15, { a: 0.6, r: 0.8, filt: { f: 500 } }); N(o, t, 2.2, 0.25, { a: 0.6, r: 0.8, filt: { f: 350 } }); } },
  donder: { n: 'Donder', e: '⚡', d: 2.4, f: (o, t) => { N(o, t, 0.15, 0.8, { perc: 1, filt: { type: 'highpass', f: 800 } }); N(o, t + 0.1, 2.4, 1, { a: 0.05, perc: 1, filt: { f: 250, f1: 80 } }); N(o, t + 0.5, 1.5, 0.6, { a: 0.2, perc: 1, filt: { f: 180 } }); } },
  pling: { n: 'Toverij', e: '✨', d: 1, f: (o, t) => [84, 88, 91, 96, 100].forEach((n, i) => T(o, t + i * 0.07, 'triangle', [[0, hz(n)]], 0.7, 0.14, { perc: 1 })) },
  tada: { n: 'Tadaa', e: '🎉', d: 1.2, f: (o, t) => { [72, 76].forEach(n => T(o, t, 'square', [[0, hz(n)]], 0.12, 0.07, { filt: { f: 2500 } })); [72, 76, 79, 84].forEach(n => T(o, t + 0.16, 'square', [[0, hz(n)]], 0.9, 0.07, { r: 0.3, filt: { f: 2500 } })); } },
  hartjes: { n: 'Verliefd', e: '💕', d: 1, f: (o, t) => [[0, 76, 83], [0.35, 79, 88]].forEach(([x, a, b]) => T(o, t + x, 'sine', [[0, hz(a)], [0.3, hz(b)]], 0.5, 0.22, { a: 0.05, r: 0.2, lfo: { rate: 6, depth: 8 } })) },
  muziek: { n: 'Liedje', e: '🎵', d: 1.4, f: (o, t) => [72, 74, 76, 79, 76, 84].forEach((n, i) => T(o, t + i * 0.2, 'triangle', [[0, hz(n)]], 0.22, 0.2)) },
  snurk: { n: 'Snurk', e: '😴', d: 2.2, f: (o, t) => { T(o, t, 'sawtooth', [[0, 70], [1, 85]], 1.1, 0.25, { a: 0.5, r: 0.3, filt: { f: 450 }, lfo: { rate: 22, depth: 10 } }); T(o, t + 1.2, 'sine', [[0, 900], [0.8, 1300]], 0.9, 0.08, { a: 0.2, r: 0.3 }); } },
  knisper: { n: 'Knisper', e: '🔥', d: 2, f: (o, t) => { N(o, t, 2, 0.15, { a: 0.3, r: 0.4, filt: { f: 300 } }); for (let i = 0; i < 18; i++) N(o, t + rnd(0, 1.9), 0.02, rnd(0.2, 0.6), { perc: 1, filt: { type: 'highpass', f: 1500 } }); } },
  boing: { n: 'Boing', e: '🏀', d: 0.8, f: (o, t) => T(o, t, 'sine', [[0, 180], [0.15, 420], [0.7, 300]], 0.75, 0.35, { perc: 1, lfo: { rate: 16, depth: 120, depth1: 0 } }) },
  lachen: { n: 'Hahaha', e: '😂', d: 0.9, f: (o, t) => [0, 0.17, 0.34, 0.51].forEach((x, i) => T(o, t + x, 'sawtooth', [[0, 300 - i * 15], [0.1, 270 - i * 15]], 0.12, 0.6, { filt: { type: 'bandpass', f: 900, q: 2 } })) },
  juichen: { n: 'Gejuich', e: '🙌', d: 2.2, f: (o, t) => { N(o, t, 2.2, 0.45, { a: 0.3, r: 0.8, filt: { type: 'bandpass', f: 1100, q: 0.7 } }); for (let i = 0; i < 8; i++) { const s = rnd(0, 0.6), f0 = rnd(260, 480); T(o, t + s, 'sawtooth', [[0, f0], [0.3, f0 * 1.3], [1.4, f0 * 1.1]], 1.5, 0.05, { a: 0.1, r: 0.5, filt: { type: 'bandpass', f: 900, q: 2 }, lfo: { rate: rnd(5, 7), depth: 10 } }); } T(o, t + 0.3, 'sine', [[0, 1600], [0.3, 2300]], 0.4, 0.08); } },
  au: { n: 'Au', e: '🤕', d: 0.5, f: (o, t) => T(o, t, 'sawtooth', [[0, 620], [0.35, 300]], 0.4, 0.5, { a: 0.02, r: 0.15, filt: { type: 'bandpass', f: 800, q: 2 } }) },
  oeps: { n: 'Oeps', e: '😬', d: 0.6, f: (o, t) => T(o, t, 'sine', [[0, 1300], [0.5, 380]], 0.55, 0.3, { a: 0.02 }) },
  huh: { n: 'Huh?', e: '🤔', d: 0.5, f: (o, t) => T(o, t, 'sawtooth', [[0, 190], [0.3, 340]], 0.35, 0.55, { a: 0.04, filt: { type: 'bandpass', f: 700, q: 2 } }) },
  wauw: { n: 'Ooooh', e: '🤩', d: 1, f: (o, t) => T(o, t, 'sawtooth', [[0, 260], [0.8, 340]], 0.9, 0.55, { a: 0.15, r: 0.3, filt: { type: 'bandpass', f: 500, q: 3 }, lfo: { rate: 5, depth: 6 } }) },
  schrik: { n: 'Spannend!', e: '😱', d: 1.8, f: (o, t) => [[0, 0.3], [0.38, 0.3], [0.76, 1]].forEach(([x, d]) => { T(o, t + x, 'sawtooth', [[0, 110]], d, 0.35, { r: 0.3, filt: { f: 600 } }); T(o, t + x, 'square', [[0, 55]], d, 0.2, { r: 0.3, filt: { f: 400 } }); }) },
  verdrietig: { n: 'Jammer', e: '😢', d: 2, f: (o, t) => [[0, 67, 0.35], [0.4, 66, 0.35], [0.8, 65, 0.35], [1.2, 64, 0.9]].forEach(([x, n, d], i) => T(o, t + x, 'square', [[0, hz(n)]], d, 0.12, { a: 0.03, r: 0.2, filt: { f: 1000 }, lfo: i === 3 ? { rate: 5, depth: 8 } : null })) },
  ding: { n: 'Tring', e: '🔔', d: 1.2, f: (o, t) => [0, 0.2].forEach(x => { T(o, t + x, 'sine', [[0, 1320]], 1, 0.25, { perc: 1 }); T(o, t + x, 'sine', [[0, 2640]], 0.6, 0.1, { perc: 1 }); }) },
  zwaard: { n: 'Zwiing', e: '⚔️', d: 0.6, f: (o, t) => { N(o, t, 0.3, 0.4, { a: 0.05, perc: 1, filt: { type: 'highpass', f: 3000 } }); T(o, t + 0.05, 'sine', [[0, 2400], [0.4, 3600]], 0.5, 0.12, { perc: 1 }); } },
  // Sirene van politie, brandweer en ambulance, zoals in Nederland (Regeling optische en geluidssignalen 2009):
  // een tweetonige hoorn, lage toon ca. 375 Hz en hoge toon ca. 500 Hz om en om. Gewoon ca. 0,65 s per toon,
  // snel ca. 0,38 s per toon (gemeten aan echte opnames van brandweerauto's). Een hoorn heeft veel boventonen.
  // Meestal klinkt een echte opname (zie OPNAME); dit is de reserve.
  sirene: { n: 'Sirene', e: '🚒', d: 3.9, f: (o, t) => sirene(o, t, 0.65, 6) },
  sirenesnel: { n: 'Snelle sirene', e: '🚓', d: 3, f: (o, t) => sirene(o, t, 0.38, 8) },
  sireneambulance: { n: 'Ambulance', e: '🚑', d: 3.9, f: (o, t) => sirene(o, t, 0.62, 6, 1.04) },
  stap: { n: 'Stappen', e: '👣', d: 1.4, f: (o, t) => [0, 0.35, 0.7, 1.05].forEach(x => { N(o, t + x, 0.09, 0.45, { perc: 1, filt: { f: 900 } }); T(o, t + x, 'sine', [[0, 120], [0.08, 60]], 0.1, 0.35, { perc: 1 }); }) },
  // ---- achtergrondgeluiden (blijven klinken zolang je het vakje bekijkt) ----
  vogels: { n: 'Vogeltjes', e: '🌳', amb: 1, p: 2, f: (o, t) => { for (let k = 0; k < (Math.random() < 0.6 ? 1 : 2); k++) { const s = t + rnd(0, 1.6), b = rnd(2600, 3800); for (let i = 0; i < 3 + (Math.random() * 3 | 0); i++) T(o, s + i * 0.09, 'sine', [[0, b], [0.05, b * rnd(1.2, 1.5)]], 0.06, 0.07, { perc: 1 }); } } },
  wind: { n: 'Wind', e: '🌬️', amb: 1, p: 3, f: (o, t) => N(o, t, 3.6, 0.3, { a: 1.2, r: 1.2, filt: { type: 'bandpass', f: rnd(350, 600), f1: rnd(500, 900), q: 1.5 } }) },
  golven: { n: 'Golven', e: '🌊', amb: 1, p: 4, f: (o, t) => N(o, t, 4.4, 0.3, { a: 1.8, r: 2, filt: { f: 400, f1: 1500, t1: 2 } }) },
  regen: { n: 'Regen', e: '🌧️', amb: 1, p: 2, f: (o, t) => { N(o, t, 2.4, 0.16, { a: 0.4, r: 0.4, filt: { type: 'bandpass', f: 3500, q: 0.4 } }); for (let i = 0; i < 6; i++) T(o, t + rnd(0, 2), 'sine', [[0, rnd(1500, 2500)], [0.03, rnd(800, 1200)]], 0.04, 0.05, { perc: 1 }); } },
  ruimte: { n: 'Ruimte', e: '🌌', amb: 1, p: 4, f: (o, t) => { [45, 52, 57].forEach(n => T(o, t, 'sine', [[0, hz(n)]], 4.6, 0.06, { a: 1.5, r: 1.5 })); if (Math.random() < 0.6) T(o, t + rnd(0.5, 3), 'sine', [[0, hz(96 + (Math.random() * 7 | 0))]], 1, 0.04, { perc: 1 }); } },
  krekels: { n: 'Krekels', e: '🌙', amb: 1, p: 1.5, f: (o, t) => [0, 0.75].forEach(x => [0, 0.05, 0.1].forEach(y => T(o, t + x + y, 'sine', [[0, 4300]], 0.03, 0.08, { perc: 1 }))) },
  stad: { n: 'Stad', e: '🏙️', amb: 1, p: 3, f: (o, t) => { N(o, t, 3.5, 0.22, { a: 0.8, r: 0.8, filt: { f: 350 } }); if (Math.random() < 0.25) [0, 0.3].forEach(x => T(o, t + 1.5 + x, 'square', [[0, 370]], 0.2, 0.025, { filt: { f: 1200 } })); } },
  onderwater: { n: 'Onderwater', e: '🐠', amb: 1, p: 2, f: (o, t) => { N(o, t, 2.4, 0.2, { a: 0.6, r: 0.6, filt: { f: 250 } }); for (let i = 0; i < 3; i++) T(o, t + rnd(0, 1.8), 'sine', [[0, rnd(300, 500)], [0.08, rnd(900, 1300)]], 0.09, 0.12, { perc: 1 }); } },
};

// ---------- echte opnames ----------
// Deze geluiden zijn echte opnames uit geluiden/*.mp3. Zolang een opname nog laadt, of als hij niet te laden is,
// klinkt het zelfgemaakte geluid hierboven. v = volume, x = hoe vaak achter elkaar (s = tussenpauze),
// p = hoeveel de toonhoogte elke keer een beetje anders is, b = de opname van een ander geluid gebruiken.
const OPNAME = {
  woef: { v: 0.9 }, miauw: { v: 1 }, brul: { v: 0.9 }, oehoe: { v: 0.8 }, kwak: { v: 0.9, x: 2, s: 0.32, p: 0.05 },
  tjilp: { v: 0.55, x: 3, s: 0.13, p: 0.12 }, lachen: { v: 0.9 }, juichen: { v: 0.8 }, applaus: { v: 0.8 },
  donder: { v: 1 }, plons: { v: 0.9 }, knisper: { v: 0.7 },
  sirene: { v: 0.8 }, sirenesnel: { v: 0.8 }, sireneambulance: { v: 0.8, b: 'sirene' }, // b = ander bestand gebruiken
  vogels: { v: 0.5 }, golven: { v: 0.6 }, regen: { v: 0.6 }, krekels: { v: 0.9 }, wind: { v: 0.6 },
};
const BASIS = 'geluiden/', ruw = {}, buf = {};
// In het losse filmpje (zonder server) staan de opnames die nodig zijn in window.SFX_OPNAMES (data-URL's).
const bestand = id => OPNAME[id].b || id;
const bronVan = id => window.SFX_OPNAMES ? window.SFX_OPNAMES[bestand(id)] : BASIS + bestand(id) + '.mp3';
// Meteen downloaden (dat mag zonder geluid aan), pas omzetten als er geluid aan gaat.
for (const id of Object.keys(OPNAME)) if (bronVan(id)) ruw[id] = fetch(bronVan(id)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => null);
let laden = null;
function laadOpnames() {
  if (laden) return laden;
  const { ctx } = A;
  laden = Promise.all(Object.keys(ruw).map(id => ruw[id].then(ab => ab && new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej))).then(b => { if (b) buf[id] = b; }).catch(() => {})));
  laden.klaar = false; laden.then(() => { laden.klaar = true; });
  return laden;
}
const isOpname = id => !!(OPNAME[id] && buf[id]);
function speelOpname(id, out, t) {
  const o = OPNAME[id], { ctx } = A;
  for (let i = 0; i < (o.x || 1); i++) {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[id];
    if (o.p) s.playbackRate.value = 1 + rnd(-o.p, o.p);
    g.gain.value = o.v; s.connect(g); g.connect(out); s.start(t + i * (o.s || 0));
  }
}
// Eén geluid laten klinken op tijdstip t: de opname als die er is, anders het zelfgemaakte geluid.
const klink = (id, out, t) => isOpname(id) ? speelOpname(id, out, t) : S[id].f(out, t);
const duur = id => isOpname(id) ? buf[id].duration + ((OPNAME[id].x || 1) - 1) * (OPNAME[id].s || 0) : S[id].d;
const periode = id => isOpname(id) ? Math.max(1, buf[id].duration - 1.6) : S[id].p; // achtergrond: stukjes overlappen in de fade
// Voor het losse filmpje: de opnames die deze geluiden nodig hebben, als script.
async function ingebakken(ids) {
  const uit = {};
  for (const id of new Set(ids.filter(id => OPNAME[id]).map(bestand))) if (ruw[id]) {
    const ab = await ruw[id]; if (!ab) continue;
    let b = ''; const u8 = new Uint8Array(ab); for (let i = 0; i < u8.length; i += 0x8000) b += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    uit[id] = 'data:audio/mpeg;base64,' + btoa(b);
  }
  return 'window.SFX_OPNAMES=' + JSON.stringify(uit) + ';';
}

// ---------- slim voorstel ----------
const SCENE = { heuvels: 'vogels', park: 'vogels', speeltuin: 'vogels', boerderij: 'vogels', bos: 'vogels', jungle: 'vogels', zee: 'golven', strand: 'golven', bergen: 'wind', woestijn: 'wind', kasteelberg: 'wind', ruimte: 'ruimte', onderwater: 'onderwater', nacht: 'krekels', stad: 'stad', straat: 'stad', regen: 'regen' };
const OBJ = { knal: 'boem', bliksem: 'donder', ufo: 'ufo', raket: 'raket', auto: 'vroem', bus: 'toet', fiets: 'ding', boot: 'toet', vliegtuig: 'vliegtuig', toverstaf: 'pling', glans: 'pling', ster: 'pling', idee: 'pling', hart: 'hartjes', hartjes: 'hartjes', muziek: 'muziek', zzz: 'snurk', kampvuur: 'knisper', cadeau: 'tada', taart: 'tada', schatkist: 'tada', voetbal: 'boing', strandbal: 'boing', duizelig: 'boing', snel: 'zoef', stof: 'zoef', zwaard: 'zwaard', telefoon: 'ding', vraag: 'huh', regenwolk: 'regen', zweet: 'oeps', uitroep: 'schrik', boos: 'brul' };
const ANI = { hond: 'woef', kat: 'miauw', konijn: 'boing', beer: 'brul', leeuw: 'brul', dino: 'brul', draak: 'brul', monster: 'brul', vogel: 'tjilp', uil: 'oehoe', pinguin: 'kwak', vis: 'blub', robot: 'robot', spook: 'spook', alien: 'alien' };
// Woorden in wolkjes en knalwoorden (alles in kleine letters, zonder leestekens)
const WORDS = [
  [/\b(boe+m|bam+|knal|ontplof\w*|kaboe+m)\b/, 'boem'], [/\b(pow|pats|klets|stomp|bonk|beng)\b/, 'pow'], [/\b(kra+k|kapot|gebroken|breekt?)\b/, 'krak'],
  [/\b(zoe+f|wroe+m|snel|vlieg\w*|rennen|ren)\b/, 'zoef'], [/\b(plons|splash|splets|water|zwemmen)\b/, 'plons'], [/\b(toe+t|tuu+t|toeter)\b/, 'toet'],
  [/\b(woe+f|wa+f|blaf\w*)\b/, 'woef'], [/\b(mia+u+w?|miauw)\b/, 'miauw'], [/\b(gr+|brul\w*|roar)\b/, 'brul'], [/\b(kwa+k)\b/, 'kwak'],
  [/\b((ha){2,}|(hi){2,}|(ho){2,}|lol|grappig|lachen)\b/, 'lachen'], [/\b(je+e+h?|ja{3,}|hoera+|joepie|yes+|gewonnen|feest|super)\b/, 'juichen'],
  [/\b(au+w?|pijn|ai+)\b/, 'au'], [/\b(oeps|oei+|oh oh)\b/, 'oeps'], [/\b(hu+h)\b/, 'huh'], [/\b(wa+uw|wo+w|o{3,}h?|mooi)\b/, 'wauw'],
  [/\b(help+|aa+h+|nee+|eng|bang|schrik\w*)\b/, 'schrik'], [/\b(z{3,}|slaap\w*|welterusten|moe)\b/, 'snurk'], [/\b(abracadabra|hocus|pocus|magie|tover\w*)\b/, 'pling'],
  [/\b(tada+|klaar|gelukt|verrassing|cadeau)\b/, 'tada'], [/\b(verdrietig|huil\w*|snik|jammer|boehoe)\b/, 'verdrietig'], [/\b(lief|liefde|hou van)\b/, 'hartjes'],
  [/\b(la{2,}|lalala|zing\w*|liedje)\b/, 'muziek'], [/\b(tri+ng|ring|bel)\b/, 'ding'], [/\b(spook|boe+)\b/, 'spook'], [/\b(bliep|biep|piep)\b/, 'robot'],
  [/\b(ta+tu+|tu+ta+|ta+ta+|nino|sirene|politie|ambulance|brandweer|112)\b/, 'sirene'],
];
function textOf(it) { return String(it.text || '').toLowerCase().replace(/[^a-z0-9à-ÿ ]+/g, ' ').replace(/\s+/g, ' '); }
function suggest(panel) {
  const amb = [], words = [], things = [];
  if (panel.bg && panel.bg.type === 'scene') { const id = SCENE[panel.bg.id] || KLANK['s:' + panel.bg.id]; if (id && S[id]) amb.push(id); } // pakketten: klank { 's:achtergrond': id }
  for (const it of panel.items || []) {
    if (/bubble|pow|text/.test(it.type)) { const tx = textOf(it); for (const [re, id] of WORDS) if (re.test(tx)) words.push(id); }
    // een spul dat 'uit' staat (kampvuur, raket, lamp, kaarsjes, scherm) maakt geen geluid
    // Pakketten kunnen per spul of houding zelf zeggen welk geluid er past, afhankelijk van de opties
    // (een stil drumstel maakt geen geluid, een spelend drumstel wel).
    const k = it.type === 'object' ? 'o:' + it.kind : it.type === 'person' ? 'houding:' + ((it.p || {}).pose || '') : null;
    if (it.type === 'object' && it.kind === 'auto' && ['politie', 'brandweer', 'ambulance'].includes((it.opt || {}).soort)) {
      // elke hulpdienst zijn eigen opname; 'snel' = de snelle sirene
      const o = it.opt || {}; if (o.sirene !== 'uit') { things.push(o.sirene === 'snel' || o.soort === 'politie' ? 'sirenesnel' : o.soort === 'ambulance' ? 'sireneambulance' : 'sirene'); continue; }
    }
    if (k && KLANK[k]) { const id = typeof KLANK[k] === 'function' ? KLANK[k](it.opt || {}, it) : KLANK[k]; if (id && S[id]) (S[id].amb ? amb : things).push(id); continue; }
    if (it.type === 'object' && OBJ[it.kind] && !['vuur', 'lamp', 'kaarsjes', 'scherm'].some(k => (it.opt || {})[k] === 'uit')) { const id = OBJ[it.kind]; (S[id].amb ? amb : things).push(id); }
    if (it.type === 'animal') {
      if (it.pose === 'slapen') things.push('snurk'); else if (ANI[it.kind]) things.push(ANI[it.kind]);
      const ps = { springen: 'boing', rennen: 'zoef', lopen: 'stap' }[it.pose]; if (ps) things.push(ps);
    }
  }
  const shots = [...new Set([...things, ...words])].slice(0, 3);
  return [...new Set(amb)].slice(0, 1).concat(shots);
}
// Wat er echt klinkt: wat het kind koos, anders het voorstel van de app.
const soundsFor = panel => Array.isArray(panel.sfx) ? panel.sfx.filter(id => S[id]) : suggest(panel);

// ---------- afspelen ----------
let group = null, ambTimer = null, beurt = 0;
function stopAll() {
  beurt++;
  if (ambTimer) clearInterval(ambTimer); ambTimer = null;
  if (group && A) { const g = group, t = A.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.25); setTimeout(() => g.disconnect(), 400); }
  group = null;
}
function newGroup() { stopAll(); ac(); group = A.ctx.createGain(); group.connect(A.out); return group; }
// Eerst (heel even) wachten tot de opnames klaar zijn, zodat je niet de ene keer de nagemaakte en de andere keer de echte hoort.
function straks(fn) {
  ac(); const p = laadOpnames(); if (p.klaar) return fn();
  const mijn = ++beurt; Promise.race([p, new Promise(r => setTimeout(r, 1500))]).then(() => { if (mijn === beurt) fn(); });
}
function play(id) { // één geluid (om te luisteren)
  if (!S[id]) return;
  straks(() => {
    const g = newGroup(), t = A.ctx.currentTime + 0.03;
    if (S[id].amb) { const p = periode(id); for (let k = 0; k < Math.ceil(4 / p); k++) klink(id, g, t + k * p); }
    else { klink(id, g, t); MUSIC.duck(duur(id)); }
  });
}
function playList(ids, delay = 0.35) { // alles van een vakje: achtergrondgeluid blijft doorgaan, de rest één voor één
  ids = (ids || []).filter(id => S[id]); if (!ids.length) { stopAll(); return; }
  straks(() => {
    const g = newGroup(), t0 = A.ctx.currentTime + delay;
    let t = t0, total = 0;
    for (const id of ids.filter(id => !S[id].amb)) { klink(id, g, t); t += duur(id) + 0.15; total += duur(id) + 0.15; }
    if (total) setTimeout(() => group === g && MUSIC.duck(total), delay * 1000);
    const ambs = ids.filter(id => S[id].amb);
    if (ambs.length) {
      const next = {}; ambs.forEach(id => next[id] = t0 - 0.2);
      const tick = () => { if (group !== g) return; for (const id of ambs) while (next[id] < A.ctx.currentTime + 1) { klink(id, g, Math.max(next[id], A.ctx.currentTime)); next[id] += periode(id); } };
      tick(); ambTimer = setInterval(tick, 250);
    }
  });
}
// ---------- pakketten ----------
// Een pakket (pakketten/*.js) kan geluiden toevoegen (zelfde vorm als hierboven, met SFX.bouw) en zeggen
// welk geluid bij een spul of houding hoort: klankBij('o:drumstel', opt => opt.toestand === 'spelen' ? 'drumroffel' : null).
const KLANK = {};
function voegToe(id, g) { if (!S[id]) S[id] = g; }
function klankBij(sleutel, wat) { KLANK[sleutel] = wat; }
const bouw = { T, N, hz, rnd, filt };
window.SFX = { get LIST() { return Object.keys(S).map(id => ({ id, n: S[id].n, e: S[id].e, amb: !!S[id].amb })); }, get: id => S[id], suggest, soundsFor, play, playList, stop: stopAll, voegToe, klankBij, bouw, ingebakken };
})();
