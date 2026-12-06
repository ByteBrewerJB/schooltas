/* Stripmaker – achtergrondmuziekjes.
   Alle liedjes zijn zelf gemaakt en worden live in de browser gespeeld (Web Audio), met zelfgemaakte galm, echo en stereo.
   Er zijn geen muziekbestanden nodig. */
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
const rnd = (a, b) => a + Math.random() * (b - a);
function parse(t) {
  const toks = t.mel.replace(/\|/g, ' ').split(/\s+/).filter(Boolean), out = [];
  toks.forEach((tok, i) => { if (tok === '.' || tok === '-') return; let len = 1; while (toks[i + len] === '-') len++; out.push({ step: i, len, note: midi(tok) }); });
  return out;
}

// ---------- de "studio": muziek en geluidjes gaan allebei door een galm en een compressor ----------
// master = muziek (wordt zachter gezet als er een geluidje klinkt), sfxBus = geluidjes.
let ctx = null, master = null, sfxBus = null, echo = null, echoIn = null, timer = null, cur = null, noiseBuf = null, volume = 0.5;
function galm(sec) { // zelfgemaakte galm: ruis die langzaam wegsterft, links en rechts net iets anders
  const len = Math.round(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * (i < 200 ? i / 200 : 1); }
  return b;
}
function ensure() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
  const verb = ctx.createConvolver(); verb.buffer = galm(2.2);
  const verbUit = ctx.createGain(); verbUit.gain.value = 0.9; verb.connect(verbUit); verbUit.connect(comp);
  master = ctx.createGain(); master.gain.value = volume; master.connect(comp);
  const mSend = ctx.createGain(); mSend.gain.value = 0.22; master.connect(mSend); mSend.connect(verb);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(comp);
  const sSend = ctx.createGain(); sSend.gain.value = 0.12; sfxBus.connect(sSend); sSend.connect(verb);
  // echo voor de melodie (in de maat van het liedje, zie play)
  echoIn = ctx.createGain(); echo = ctx.createDelay(2); const fb = ctx.createGain(), ef = ctx.createBiquadFilter(), ep = ctx.createStereoPanner();
  fb.gain.value = 0.3; ef.type = 'lowpass'; ef.frequency.value = 2500; ep.pan.value = -0.3;
  echoIn.connect(echo); echo.connect(ef); ef.connect(fb); fb.connect(echo); ef.connect(ep); ep.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function uit(pan) { // een plekje links of rechts in de muziek
  if (!pan || !ctx.createStereoPanner) return master;
  const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(master); return p;
}

// ---------- instrumenten ----------
// o: vib (trillen), lp (filter), attack, rel, pan, echo (hoeveel echo)
function tone(t, freq, dur, type, vol, o = {}) {
  const g = ctx.createGain(), dest = uit(o.pan), end = t + Math.max(dur, 0.6) + (o.rel || 0.1) + 0.1;
  g.connect(dest); if (o.echo) { const s = ctx.createGain(); s.gain.value = o.echo; g.connect(s); s.connect(echoIn); }
  const oscs = [];
  const osc = (f, tp, det = 0, gain = 1) => {
    const x = ctx.createOscillator(); x.type = tp; x.frequency.setValueAtTime(f, t); x.detune.value = det;
    const xg = ctx.createGain(); xg.gain.value = gain; x.connect(xg); oscs.push(x); return xg;
  };
  if (type === 'box') { // speeldoos / klokje: FM-klank
    const c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain();
    c.frequency.value = freq; m.frequency.value = freq * 3.5; mg.gain.setValueAtTime(freq * 1.6, t); mg.gain.exponentialRampToValueAtTime(freq * 0.05, t + 0.9);
    m.connect(mg); mg.connect(c.frequency); c.connect(g); oscs.push(c, m);
    osc(freq * 2, 'sine', 0, 0.15).connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, 1.2));
    oscs.forEach(x => { x.start(t); x.stop(t + Math.max(dur, 1.2) + 0.1); }); return;
  }
  let node;
  if (type === 'square' || type === 'sawtooth' || type === 'pad') { // twee net iets verstemde oscillators = vollere klank
    const sum = ctx.createGain(), tp = type === 'pad' ? 'sawtooth' : type, det = type === 'pad' ? 9 : 6;
    osc(freq, tp, -det, 0.6).connect(sum); osc(freq, tp, det, 0.6).connect(sum);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.8; const lp = o.lp || (type === 'pad' ? 1300 : 3200);
    f.frequency.setValueAtTime(type === 'pad' ? lp : lp * 1.8, t); f.frequency.exponentialRampToValueAtTime(lp, t + 0.25);
    sum.connect(f); node = f;
  } else {
    const sum = ctx.createGain(); osc(freq, type).connect(sum);
    if (type === 'triangle' && !o.bass) osc(freq * 2, 'sine', 0, 0.12).connect(sum); // beetje glans
    if (o.bass) osc(freq / 2, 'sine', 0, 0.5).connect(sum); // diepe ondertoon
    node = sum;
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; sum.connect(f); node = f; }
  }
  if (o.vib) { // trillen dat er pas na een tijdje bij komt, zoals bij een zanger
    const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5;
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq * 0.012, t + Math.min(0.4, dur));
    l.connect(lg); oscs.forEach(x => x.frequency && lg.connect(x.frequency)); l.start(t); l.stop(end);
  }
  node.connect(g);
  const a = o.attack || 0.01, rel = o.rel != null ? o.rel : 0.08, sus = o.bass ? 0.75 : 0.85;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a);
  g.gain.exponentialRampToValueAtTime(vol * sus, t + a + 0.12);
  g.gain.setValueAtTime(vol * sus, t + Math.max(a + 0.12, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
  oscs.forEach(x => { x.start(t); x.stop(end); });
}
function noise(t, dur, vol, o) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = o.type || 'highpass'; f.frequency.value = o.f; if (o.q) f.Q.value = o.q;
  s.connect(f); f.connect(g); g.connect(uit(o.pan));
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
}
function kick(t, v = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.14);
  g.gain.setValueAtTime(0.75 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.3);
  noise(t, 0.012, 0.15 * v, { f: 2500 }); // tikje van de klopper
}
function snare(t, dur, v) {
  noise(t, dur, v, { type: 'bandpass', f: 2200, q: 0.6, pan: 0.05 });
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle';
  o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.06);
  g.gain.setValueAtTime(v * 0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.12);
}

const BASS = { pop: [[0, 0], [3, 0], [4, 0], [6, 0]], oom: [[0, 0], [2, 7], [4, 0], [6, 7]], ostinato: [[0, 0], [1, 0], [2, 7], [3, 0], [4, 12], [5, 0], [6, 7], [7, 0]], long: [[0, 0]] };
const DRUMS = { pop: { k: [0, 4], s: [2, 6], h: [0, 1, 2, 3, 4, 5, 6, 7] }, march: { k: [0, 4], s: [2, 3, 6, 7], h: [] }, soft: { k: [0], s: [], h: [2, 6] }, none: { k: [], s: [], h: [] } };

// Het liedje is 4 maten lang en speelt steeds opnieuw. Om het niet saai te maken verandert elke ronde iets:
// ronde 1 zoals het is, ronde 2 met een klokje erbij, ronde 3 speelt een ander instrument de melodie,
// ronde 4 met een roffel aan het eind. Daarna begint het weer van voren.
function scheduleStep(t, step, tune) {
  const bar = Math.floor(step / 8) % 4, s = step % 8, ronde = Math.floor(step / 32) % 4, e = 60 / tune.bpm / 2, c = chord(tune.chords[bar]);
  const echoAmt = tune.pad ? 0.35 : tune.lead === 'triangle' || tune.lead === 'sine' ? 0.2 : 0.1;
  // melodie
  for (const n of tune._notes) if (n.step === step % 32 && n.note) {
    const tt = t + rnd(0, 0.006), v = rnd(0.88, 1.08);
    if (ronde === 2) { // ander instrument
      if (tune.lead === 'box') tone(tt, hz(n.note - 12), n.len * e * 0.92, 'triangle', 0.18 * v, { echo: echoAmt, pan: -0.1 });
      else tone(tt, hz(n.note + (n.note < 76 ? 12 : 0)), n.len * e, 'box', 0.16 * v, { echo: echoAmt, pan: -0.1 });
    } else if (tune.lead === 'box') tone(tt, hz(n.note), n.len * e, 'box', 0.2 * v, { echo: echoAmt });
    else tone(tt, hz(n.note), n.len * e * 0.92, tune.lead, (tune.lead === 'sine' ? 0.22 : tune.lead === 'triangle' ? 0.2 : 0.075) * v, { vib: tune.vib || tune.lead === 'sine', lp: tune.lead === 'sawtooth' ? 2200 : 0, echo: echoAmt });
  }
  // bas
  for (const [st, iv] of BASS[tune.bass]) if (st === s) tone(t, hz(c.root - 12 + iv), tune.bass === 'long' ? 8 * e : e * 0.8, 'triangle', 0.3, { lp: 800, rel: 0.05, bass: 1 });
  // akkoorden: een warme laag in twee kanten
  if (tune.pad && s === 0) c.tones.forEach((n, i) => tone(t, hz(n + 12), 8 * e, 'pad', 0.022, { attack: 0.4, rel: 0.5, pan: [-0.5, 0.5, 0][i % 3] }));
  if (tune.arp) tone(t, hz(c.tones[s % c.tones.length] + 24), e * 0.9, 'triangle', 0.035, { rel: 0.1, pan: 0.4, echo: 0.15 });
  if (ronde === 1 && s % 2 === 0) tone(t, hz(c.tones[(s / 2) % c.tones.length] + 36), e, 'box', 0.035, { pan: 0.45 }); // klokje
  // drums
  const d = DRUMS[tune.drums];
  if (tune.drums !== 'none' && ronde === 3 && bar === 3 && s >= 4) { snare(t, 0.1, 0.12 + (s - 4) * 0.05); if (s === 7) snare(t + e / 2, 0.1, 0.32); if (s === 4) kick(t); return; } // roffel
  if (d.k.includes(s)) kick(t);
  if (d.s.includes(s)) { const zacht = tune.drums === 'march' && (s % 2); snare(t, zacht ? 0.06 : 0.14, zacht ? 0.12 : 0.25); }
  if (d.h.includes(s)) noise(t, 0.03, (s % 2 ? 0.035 : 0.055) * rnd(0.8, 1.1), { f: 7500, pan: 0.3 });
  if (tune.drums !== 'none' && step % 32 === 0 && step > 0) noise(t, 1.2, 0.05, { f: 5000, pan: -0.2 }); // bekken bij elke nieuwe ronde
}
function play(id) {
  stop(); const tune = TUNES.find(t => t.id === id); if (!tune) return;
  ensure(); if (ctx.state === 'suspended') ctx.resume();
  tune._notes = tune._notes || parse(tune);
  const e = 60 / tune.bpm / 2; let step = 0, next = ctx.currentTime + 0.08;
  echo.delayTime.value = Math.min(1.9, e * 3);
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
