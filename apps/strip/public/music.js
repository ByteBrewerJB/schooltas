/* Stripmaker – achtergrondmuziekjes.
   Alle liedjes zijn zelf gemaakt en worden live in de browser gespeeld (Web Audio), dus er zijn geen geluidsbestanden nodig. */
(function () {
'use strict';
// Melodie: 4 maten van 8 achtste noten. "." = stil, "-" = vorige noot langer laten klinken, "|" = alleen voor de leesbaarheid.
const TUNES = [
  { id: 'vrolijk', n: 'Vrolijk', e: '😄', bpm: 120, lead: 'square', chords: ['C', 'F', 'G', 'C'], bass: 'pop', drums: 'pop',
    mel: 'C5 E5 G5 E5 C5 - D5 E5 | F5 A5 F5 C5 A4 - C5 F5 | G5 F5 E5 D5 B4 D5 G5 - | E5 G5 C6 G5 C5 - - .' },
  { id: 'avontuur', n: 'Avontuur', e: '🗺️', bpm: 132, lead: 'square', chords: ['D', 'G', 'A', 'D'], bass: 'pop', drums: 'pop', arp: true,
    mel: 'D5 - A4 D5 F#5 - E5 D5 | B4 - D5 G5 B5 - A5 G5 | A5 - E5 C#5 A4 C#5 E5 A5 | D6 - A5 F#5 D5 - - .' },
  { id: 'superheld', n: 'Superheld', e: '🦸', bpm: 138, lead: 'sawtooth', chords: ['Cm', 'Ab', 'Bb', 'C'], bass: 'ostinato', drums: 'march',
    mel: 'C5 . C5 G5 - - Eb5 . | Eb5 . Eb5 C5 - - Ab4 . | Bb4 . D5 F5 - - Bb5 . | C6 - - G5 C6 - - .' },
  { id: 'spannend', n: 'Spannend', e: '😮', bpm: 104, lead: 'triangle', chords: ['Am', 'Am', 'F', 'E'], bass: 'ostinato', drums: 'soft',
    mel: 'A4 . . C5 B4 . A4 . | A4 . . E5 D5 . C5 . | F4 . A4 C5 F5 . E5 . | E5 . G#4 . B4 . E5 .' },
  { id: 'griezelig', n: 'Griezelig', e: '👻', bpm: 76, lead: 'sine', vib: true, chords: ['Dm', 'Dm', 'Bb', 'A'], bass: 'long', drums: 'none', pad: true,
    mel: 'D5 - F5 - E5 - C#5 - | D5 - A4 - G#4 - A4 - | Bb4 - D5 - F5 - E5 D5 | C#5 - - - A4 - - .' },
  { id: 'piraat', n: 'Piraten', e: '🏴‍☠️', bpm: 150, lead: 'square', chords: ['Dm', 'Gm', 'A', 'Dm'], bass: 'oom', drums: 'pop',
    mel: 'D5 . D5 F5 . A5 . D6 | D6 . C6 Bb5 . G5 . Bb5 | A5 . E5 C#5 . A4 . E5 | D5 . F5 A5 . D5 - .' },
  { id: 'ruimte', n: 'Ruimte', e: '🚀', bpm: 84, lead: 'sine', chords: ['C', 'Am', 'F', 'G'], bass: 'long', drums: 'none', arp: true, pad: true,
    mel: 'E5 - - - G5 - - - | C6 - - - B5 - A5 - | A5 - - - C6 - - - | B5 - - - D6 - - .' },
  { id: 'grappig', n: 'Grappig', e: '🤪', bpm: 116, lead: 'square', chords: ['F', 'C7', 'F', 'C'], bass: 'oom', drums: 'soft',
    mel: 'F4 . A4 . C5 . A4 . | E4 . G4 . Bb4 . C5 C#5 | D5 C5 A4 F4 C5 A4 F4 C4 | E4 . G4 . F4 . . .' },
  { id: 'dromerig', n: 'Slaapliedje', e: '🌙', bpm: 72, lead: 'box', chords: ['C', 'G', 'Am', 'F'], bass: 'long', drums: 'none', pad: true,
    mel: 'E6 . G6 . C6 . G5 . | D6 . G6 . B5 . G5 . | C6 . E6 . A5 . E5 . | F5 . A5 . C6 . A5 .' },
];

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(tok) { const m = /^([A-G])([#b]?)(\d)$/.exec(tok); if (!m) return null; return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
function chord(name) { // geeft grondtoon (rond C3) en akkoordtonen
  const m = /^([A-G])([#b]?)(m?)(7?)$/.exec(name);
  let root = 48 + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); if (root > 54) root -= 12;
  const tones = [0, m[3] ? 3 : 4, 7]; if (m[4]) tones.push(10);
  return { root, tones: tones.map(t => root + t) };
}
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function parse(t) {
  const toks = t.mel.replace(/\|/g, ' ').split(/\s+/).filter(Boolean), out = [];
  toks.forEach((tok, i) => { if (tok === '.' || tok === '-') return; let len = 1; while (toks[i + len] === '-') len++; out.push({ step: i, len, note: midi(tok) }); });
  return out;
}

let ctx = null, master = null, sfxBus = null, timer = null, cur = null, noiseBuf = null, volume = 0.5;
function ensure() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = volume; master.connect(comp);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(comp);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(t, freq, dur, type, vol, o = {}) {
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type === 'box' ? 'sine' : type; osc.frequency.setValueAtTime(freq, t);
  if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = freq * 0.012; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.3); }
  let node = osc;
  if (o.lp) { const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = o.lp; osc.connect(flt); node = flt; }
  node.connect(g); g.connect(master);
  const a = o.attack || 0.01, rel = o.rel != null ? o.rel : 0.08;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a);
  if (type === 'box') g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, 0.6));
  else { g.gain.setValueAtTime(vol, t + Math.max(a, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel); }
  osc.start(t); osc.stop(t + Math.max(dur, 0.6) + rel + 0.05);
}
function noise(t, dur, vol, hp) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp; s.connect(f); f.connect(g); g.connect(master);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.start(t); s.stop(t + dur + 0.02);
}
function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15); g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.25); }

const BASS = { pop: [[0, 0], [3, 0], [4, 0], [6, 0]], oom: [[0, 0], [2, 7], [4, 0], [6, 7]], ostinato: [[0, 0], [1, 0], [2, 7], [3, 0], [4, 12], [5, 0], [6, 7], [7, 0]], long: [[0, 0]] };
const DRUMS = { pop: { k: [0, 4], s: [2, 6], h: [0, 1, 2, 3, 4, 5, 6, 7] }, march: { k: [0, 4], s: [2, 3, 6, 7], h: [] }, soft: { k: [0], s: [], h: [2, 6] }, none: { k: [], s: [], h: [] } };

function scheduleStep(t, step, tune) {
  const bar = Math.floor(step / 8) % 4, s = step % 8, e = 60 / tune.bpm / 2, c = chord(tune.chords[bar]);
  // melodie
  for (const n of tune._notes) if (n.step === step % 32 && n.note) tune.lead === 'box'
    ? tone(t, hz(n.note), n.len * e, 'box', 0.22)
    : tone(t, hz(n.note), n.len * e * 0.92, tune.lead, tune.lead === 'sine' ? 0.22 : tune.lead === 'triangle' ? 0.2 : 0.07, { vib: tune.vib, lp: tune.lead === 'sawtooth' ? 2200 : 0 });
  // bas
  for (const [st, iv] of BASS[tune.bass]) if (st === s) tone(t, hz(c.root - 12 + iv), tune.bass === 'long' ? 8 * e : e * 0.8, 'triangle', 0.32, { lp: 900, rel: 0.05 });
  // akkoorden
  if (tune.pad && s === 0) c.tones.forEach(n => tone(t, hz(n + 12), 8 * e, 'sine', 0.05, { attack: 0.3, rel: 0.4 }));
  if (tune.arp) tone(t, hz(c.tones[s % c.tones.length] + 24), e * 0.9, 'sine', 0.05, { rel: 0.1 });
  // drums
  const d = DRUMS[tune.drums];
  if (d.k.includes(s)) kick(t);
  if (d.s.includes(s)) noise(t, tune.drums === 'march' && (s % 2) ? 0.06 : 0.14, tune.drums === 'march' && (s % 2) ? 0.12 : 0.25, 1200);
  if (d.h.includes(s)) noise(t, 0.03, 0.06, 7000);
}
function play(id) {
  stop(); const tune = TUNES.find(t => t.id === id); if (!tune) return;
  ensure(); if (ctx.state === 'suspended') ctx.resume();
  tune._notes = tune._notes || parse(tune);
  const e = 60 / tune.bpm / 2; let step = 0, next = ctx.currentTime + 0.08;
  master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(volume, ctx.currentTime);
  cur = id;
  timer = setInterval(() => { while (next < ctx.currentTime + 0.15) { scheduleStep(next, step, tune); step++; next += e; } }, 25);
}
function stop() {
  if (timer) clearInterval(timer); timer = null; cur = null;
  if (ctx && master) { const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 0.15); }
}
// Muziek even zachter zetten als er een geluidje klinkt.
function duck(sec) {
  if (!ctx || !cur) return; const t = ctx.currentTime, g = master.gain;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(volume * 0.35, t + 0.1);
  g.setValueAtTime(volume * 0.35, t + sec); g.linearRampToValueAtTime(volume, t + sec + 0.6);
}
function audio() { ensure(); if (ctx.state === 'suspended') ctx.resume(); return { ctx, out: sfxBus, noise: noiseBuf }; }
window.MUSIC = { TUNES, play, stop, playing: () => cur, duck, audio };
})();
