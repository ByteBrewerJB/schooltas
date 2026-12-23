// Knikkerbaan – de geluiden. Alles wordt ter plekke gemaakt met Web Audio, er zijn geen geluidsbestanden.
// Geluid.rol(snelheid) zolang de knikker ergens overheen rolt; de rest zijn losse geluidjes.
'use strict';
const Geluid = (() => {
  const TOON = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; // de zes belletjes
  let ctx = null, uit = null, rolGain = null, rolFilter = null, ruis = null;
  let aan = true;
  try { aan = localStorage.getItem('knikker-geluid') !== 'uit'; } catch { }

  function klaar() {
    if (!aan) return false;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        uit = ctx.createDynamicsCompressor(); uit.connect(ctx.destination);
        ruis = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = ruis.getChannelData(0); let v = 0;
        for (let i = 0; i < d.length; i++) { v = v * .82 + (Math.random() * 2 - 1) * .18; d[i] = v * 2.4; }
        const bron = ctx.createBufferSource(); bron.buffer = ruis; bron.loop = true;
        rolFilter = ctx.createBiquadFilter(); rolFilter.type = 'bandpass'; rolFilter.Q.value = 1.4;
        rolGain = ctx.createGain(); rolGain.gain.value = 0;
        bron.connect(rolFilter); rolFilter.connect(rolGain); rolGain.connect(uit); bron.start();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    } catch { return false; }
  }
  // Eén toon die snel begint en uitdooft. naar = waar de toon naartoe glijdt.
  function toon(freq, wanneer, duur, hard = .2, soort = 'sine', naar = 0) {
    const t = ctx.currentTime + wanneer, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = soort; o.frequency.setValueAtTime(freq, t); if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + duur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(hard, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
    o.connect(g); g.connect(uit); o.start(t); o.stop(t + duur + .05);
  }
  function plof(freq, wanneer, duur, hard, soort = 'lowpass') {
    const t = ctx.currentTime + wanneer, b = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    b.buffer = ruis; f.type = soort; f.frequency.value = freq; g.gain.setValueAtTime(hard, t); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
    b.connect(f); f.connect(g); g.connect(uit); b.start(t, Math.random() * .5, duur + .05);
  }
  // Grapjes: een koe, een eend en een scheetkussen
  function boe(t) { toon(150, t, .75, .2, 'sawtooth', 105); toon(300, t + .03, .7, .09, 'triangle', 205); plof(420, t, .5, .1, 'bandpass'); }
  function kwak(t) { toon(620, t, .12, .13, 'sawtooth', 330); plof(1400, t, .1, .3, 'bandpass'); }
  function prrt(t, duur) { const n = Math.round(duur / .028); for (let i = 0; i < n; i++) toon(105 - 45 * i / n + Math.random() * 16, t + i * .028, .032, .3, 'sawtooth', 62); plof(300, t, duur, .35); }
  const met = f => (...a) => { if (klaar()) f(...a); };
  return {
    get aan() { return aan; },
    wissel() { aan = !aan; if (!aan && rolGain) rolGain.gain.value = 0; try { localStorage.setItem('knikker-geluid', aan ? 'aan' : 'uit'); } catch { } return aan; },
    rol(snel) { if (!ctx || !rolGain) return; const s = aan ? Math.min(1, snel / 900) : 0; rolGain.gain.setTargetAtTime(s < .02 ? 0 : .03 + s * .16, ctx.currentTime, .04); rolFilter.frequency.setTargetAtTime(240 + s * 1300, ctx.currentTime, .05); },
    tik: met((hard, glas) => { const h = Math.min(1, hard / 700); if (glas) { toon(2100 + h * 500, 0, .07, .05 + h * .1); return; } toon(300 + h * 180, 0, .09, .08 + h * .22, 'triangle', 170); plof(1500, 0, .05, .1 + h * .25); }),
    veer: met(() => { toon(150, 0, .16, .3, 'triangle', 620); toon(620, .13, .3, .14, 'sine', 260); }),
    bel: met(k => { const f = TOON[k] || TOON[0]; toon(f, 0, 1.5, .24); toon(f * 2.76, 0, .7, .08); toon(f * 5.4, 0, .25, .04); }),
    molen: met(() => { toon(210, 0, .06, .12, 'square', 150); plof(900, 0, .05, .12); }),
    lus: met(() => { toon(420, 0, .34, .1, 'sine', 1250); plof(2600, 0, .35, .1, 'bandpass'); }),
    ster: met(n => { const f = [784, 988, 1318][n] || 1318; toon(f, 0, .16, .16, 'triangle'); toon(f * 1.5, .08, .4, .14, 'triangle'); }),
    emmer: met(() => { toon(190, 0, .22, .35, 'sine', 80); plof(700, 0, .16, .4); toon(95, .05, .3, .22, 'triangle', 60); }),
    feest: met(() => { [[523, 0], [659, .12], [784, .24], [1047, .36], [784, .52], [1047, .64], [1319, .78]].forEach(([f, t]) => { toon(f, t, .3, .15, 'triangle'); toon(f / 2, t, .3, .08); }); }),
    oei: met(() => { toon(330, 0, .2, .13, 'triangle', 280); toon(247, .2, .38, .13, 'triangle', 185); }),
    pak: met(() => toon(520, 0, .07, .09, 'triangle', 760)),
    leg: met(() => { toon(250, 0, .09, .2, 'triangle', 170); plof(1100, 0, .05, .18); }),
    klik: met(() => { toon(980, 0, .06, .13, 'square'); toon(1480, .04, .06, .08); }),
    weg: met(() => toon(480, 0, .2, .14, 'triangle', 130)),
    // De Werkplaats
    knop: met(() => { toon(620, 0, .05, .16, 'square', 420); toon(880, .07, .16, .12, 'triangle'); }),
    luik: met(() => { toon(240, 0, .28, .12, 'sawtooth', 110); plof(900, .1, .1, .22); }),
    lont: met(() => { plof(5200, 0, .75, .16, 'highpass'); }),
    schot: met(() => { plof(420, 0, .4, .9); toon(120, 0, .35, .42, 'sine', 42); plof(2200, 0, .12, .25); }),
    buis: met(erin => { toon(erin ? 300 : 900, 0, .28, .13, 'sine', erin ? 1000 : 340); plof(1800, 0, .26, .14, 'bandpass'); }),
    domino: met(j => { toon(760 + j * 70, 0, .05, .13, 'triangle', 520); plof(2400, 0, .04, .16); }),
    wip: met(hard => { const h = Math.min(1, hard / 6); toon(170, 0, .14, .14 + h * .16, 'triangle', 90); plof(600, 0, .09, .15 + h * .2); }),
    lift: met(() => { toon(520, 0, .09, .07, 'triangle', 700); toon(640, .1, .1, .07, 'triangle', 820); plof(700, .02, .08, .16); }),
    knal: met(() => { plof(3200, 0, .09, .7, 'highpass'); plof(900, 0, .14, .6); toon(420, 0, .1, .2, 'square', 90); }),
    raket: met(() => { plof(380, 0, .9, .9); plof(900, .15, .8, .5); toon(70, 0, 1.3, .3, 'sawtooth', 190); toon(300, .4, 1, .08, 'sine', 1300); }),
    lamp: met(() => { toon(1318, 0, .12, .12, 'triangle'); toon(1760, .09, .5, .14, 'sine'); }),
    wakker: met(() => { toon(392, 0, .16, .13, 'triangle', 523); toon(523, .18, .12, .14, 'triangle'); toon(784, .3, .28, .14, 'triangle'); }),
    // De ruimte
    laadt: met(() => toon(330, 0, .5, .07, 'triangle', 990)),
    sis: met(() => { plof(6200, 0, .8, .2, 'highpass'); }),
    smelt: met(() => { [900, 1300, 1100, 1700].forEach((f, i) => toon(f, i * .07, .1, .1, 'sine', f * .6)); plof(1400, 0, .3, .3); }),
    glas: met(() => { [2600, 3400, 2900, 4100].forEach((f, i) => toon(f, i * .035, .2, .07)); plof(5000, 0, .18, .35, 'highpass'); }),
    vrij: met(() => { [523, 659, 784, 1047].forEach((f, i) => toon(f, .1 + i * .08, .2, .12, 'triangle')); }),
    plop: met(() => toon(240, 0, .1, .3, 'sine', 900)),
    blaas: met(() => { [300, 380, 340, 460, 420, 560].forEach((f, i) => toon(f, i * .1, .1, .12, 'sine', f * 1.5)); }),
    bubbel: met(() => toon(360, 0, .22, .2, 'sine', 1100)),
    poort: met(() => { toon(180, 0, .45, .13, 'sawtooth', 1400); toon(1400, .1, .4, .1, 'sine', 260); plof(2400, 0, .4, .14, 'bandpass'); }),
    turbo: met(() => { toon(140, 0, .4, .16, 'sawtooth', 900); plof(1500, 0, .35, .35, 'bandpass'); }),
    omkeer: met(() => { toon(700, 0, .7, .16, 'sine', 90); toon(90, .25, .7, .16, 'triangle', 700); }),
    ufo: met(() => { for (let i = 0; i < 9; i++) toon(i % 2 ? 820 : 560, i * .1, .12, .09, 'sine', i % 2 ? 560 : 820); }),
    bliep: met(() => { toon(1200, 0, .06, .08, 'square'); toon(800, .09, .06, .08, 'square'); toon(1500, .18, .09, .08, 'square'); }),
    boe: met(() => boe(0)),
    kwak: met(() => { kwak(0); kwak(.17); }),
    scheet: met(() => prrt(0, .5)),
    vuurwerk: met(() => { toon(500, 0, .5, .08, 'sine', 2400); for (let i = 0; i < 4; i++) { plof(700, .35 + i * .23, .35, .8); plof(5200, .42 + i * .23, .45, .14, 'highpass'); } }),
    // Het Vulkaaneiland
    plons: met(hard => { const h = Math.min(1, (hard || 300) / 900); plof(900, 0, .3, .3 + h * .5); toon(420, .02, .16, .12 + h * .12, 'sine', 150); [700, 980, 820].forEach((f, i) => toon(f, .1 + i * .06, .08, .06, 'sine', f * 1.5)); }),
    druppel: met(() => { [880, 1240].forEach((f, i) => toon(f, i * .11, .09, .13, 'sine', f * 1.7)); }),
    kraan: met(() => { toon(700, 0, .1, .07, 'square', 1100); plof(2200, .06, .9, .22, 'bandpass'); }),
    spuit: met(() => { plof(700, 0, .8, .5); plof(3000, .04, .8, .2, 'highpass'); toon(160, 0, .5, .16, 'sine', 420); }),
    borrel: met(() => { [190, 260, 220, 310].forEach((f, i) => toon(f, i * .09, .12, .18, 'sine', f * 1.9)); }),
    spuug: met(() => { toon(110, 0, .3, .3, 'sine', 520); plof(800, .02, .25, .5); }),
    oven: met(() => { plof(260, 0, 1, .55); toon(75, 0, 1, .14, 'sawtooth', 110); [420, 380, 440].forEach((f, i) => plof(f * 6, .15 + i * .28, .06, .2)); }),
    ting: met(() => { toon(1568, 0, .5, .12, 'triangle'); toon(2349, .07, .6, .08); }),
    brandt: met(() => { plof(1800, 0, .5, .4, 'bandpass'); toon(500, 0, .45, .1, 'triangle', 110); }),
    puin: met(() => { plof(300, 0, .5, .9); [0, .07, .15, .24, .36].forEach((t, i) => { plof(900 - i * 90, t, .12, .5); toon(150 - i * 16, t, .12, .16, 'triangle', 60); }); }),
    kriebel: met(() => { [900, 1100, 950, 1200, 1000].forEach((f, i) => toon(f, i * .09, .07, .09, 'triangle', f * 1.2)); }),
    hatsjoe: met(() => { toon(420, 0, .22, .1, 'triangle', 760); plof(1500, .24, .5, .9, 'bandpass'); plof(420, .24, .8, .7); toon(700, .24, .3, .14, 'sawtooth', 160); }),
    vries: met(() => { [2093, 2637, 3136, 3951].forEach((f, i) => toon(f, i * .06, .35, .06)); plof(6500, 0, .4, .1, 'highpass'); }),
    stoom: met(() => { plof(4200, 0, 1, .32, 'highpass'); plof(1200, 0, .5, .2, 'bandpass'); toon(900, .1, .6, .06, 'sine', 1500); }),
    bonk: met(() => { plof(500, 0, .16, .8); toon(150, 0, .22, .4, 'triangle', 55); plof(3800, .05, .5, .22, 'highpass'); }),
    toet: met(() => { [0, .34].forEach(t => { [523, 659, 784].forEach(f => toon(f, t, t ? .7 : .26, .07, 'square', f * 1.01)); plof(3600, t, t ? .7 : .26, .16, 'highpass'); }); }),
    ratel: met(() => { for (let i = 0; i < 7; i++) { toon(300 + (i % 2) * 90, i * .07, .04, .09, 'square', 220); plof(2000, i * .07, .03, .16); } }),
    rad: met(() => { [0, .16, .32].forEach((t, i) => { toon(170 + i * 24, t, .12, .13, 'triangle', 120); plof(1100, t, .12, .26, 'bandpass'); }); }),
    zwaai: met(() => { plof(420, 0, .7, .5, 'bandpass'); toon(90, 0, .8, .2, 'sine', 210); toon(620, 0, .08, .1, 'square', 300); }),
    hebbes: met(() => { toon(880, 0, .07, .1, 'square', 520); toon(520, .08, .08, .14, 'triangle', 880); plof(1500, .07, .07, .25); }),
    boing: met(() => { toon(120, 0, .5, .3, 'triangle', 780); toon(240, .04, .4, .1, 'sawtooth', 900); }),
    vonk: met(() => { for (let i = 0; i < 5; i++) { plof(5200, i * .045, .035, .4, 'highpass'); toon(1800 - i * 220, i * .045, .04, .06, 'sawtooth', 900); } }),
    tel: met(n => { const f = 440 * 2 ** ((n || 1) * 2 / 12); toon(f, 0, .16, .15, 'triangle'); toon(f * 2, .05, .2, .06); plof(1800, 0, .03, .2); }),
    zand: met(() => { for (let i = 0; i < 6; i++) plof(6800, i * .12, .1, .09, 'highpass'); }),
    nee: met(() => { toon(300, 0, .1, .12, 'triangle', 240); toon(230, .11, .16, .12, 'triangle', 170); }),
    slot: met(() => { plof(1300, 0, .06, .5); toon(330, .02, .08, .2, 'square', 260); [784, 988, 1175].forEach((f, i) => toon(f, .12 + i * .08, .3, .11, 'triangle')); }),
    kopie: met(() => { [660, 660].forEach((f, i) => toon(f, i * .14, .11, .13, 'triangle', f * 1.4)); }),
    ontdek: met(() => { [1047, 1319, 1568, 2093].forEach((f, i) => toon(f, i * .055, .22, .07, 'triangle')); }),
    hart: met(() => { [0, .22, .62, .84].forEach((t, i) => { toon(i % 2 ? 62 : 78, t, .2, .5, 'sine', 40); }); [523, 784, 1047, 1568].forEach((f, i) => toon(f, .9 + i * .1, .5, .1, 'triangle')); }),
    brul: met(() => { toon(95, 0, 1.3, .3, 'sawtooth', 58); toon(143, .05, 1.2, .16, 'sawtooth', 80); plof(500, 0, 1.3, .8); plof(1700, .2, 1, .3, 'bandpass'); }),
    plank: met(i => { const f = 392 * 2 ** (((i || 0) % 15) / 12); toon(f, 0, .12, .1, 'triangle'); plof(1400, 0, .04, .14); }),
    // Elk vriendje heeft een eigen stemmetje: drie gekke lettergrepen.
    stem: met(n => { const f = 260 + (n * 137) % 520, s = ['triangle', 'square', 'sawtooth'][n % 3]; [0, .13, .27].forEach((t, i) => toon(f * [1, 1.35, 1.12][(i + n) % 3], t, .13, s === 'triangle' ? .2 : .07, s, f * [1.4, .8, 1.25][(i + n) % 3])); }),
    // Voor de band op de maanbasis: één noot precies op tijd. toon = 0 tot 9 (vijf tonen die altijd bij elkaar passen).
    nu: () => (klaar() ? ctx.currentTime : 0),
    noot: met((soort, nr, t) => {
      const f = [261.6, 293.7, 329.6, 392, 440][nr % 5] * 2 ** Math.floor(nr / 5);
      ({ bas: () => { toon(f / 4, t, .3, .26, 'triangle'); toon(f / 2, t, .2, .08); }, bel: () => { toon(f * 2, t, .9, .09); toon(f * 5.5, t, .25, .02); }, blok: () => { toon(f, t, .09, .13, 'triangle', f * .9); plof(2600, t, .03, .1); },
        oeh: () => { toon(f / 2, t, .5, .13, 'sine', f / 2 * 1.02); toon(f, t, .5, .04); }, boem: () => { toon(130, t, .2, .5, 'sine', 45); }, drup: () => toon(f, t, .12, .15, 'sine', f * 2.1), tsj: () => plof(7000, t, .06, .17, 'highpass'),
        prrt: () => prrt(t, .16), pling: () => { toon(f, t, .35, .1, 'triangle'); toon(f * 2, t, .2, .03); }, oeps: () => toon(f, t, .3, .13, 'triangle', f * .55), bubbel: () => toon(f / 2, t, .14, .16, 'sine', f * 1.4),
        toeter: () => { toon(f / 2, t, .22, .06, 'sawtooth'); toon(f / 2 * 1.005, t, .22, .06, 'sawtooth'); }, klap: () => { plof(1700, t, .09, .5, 'bandpass'); plof(1900, t + .02, .12, .4, 'bandpass'); }, fluit: () => { toon(f, t, .24, .1); toon(f * 1.01, t + .02, .2, .05); },
        miauw: () => { toon(f, t, .14, .07, 'sawtooth', f * 1.5); toon(f * 1.5, t + .13, .22, .07, 'sawtooth', f * .9); }, harp: () => toon(f, t, .4, .07, 'triangle'), orgel: () => { [1, 2, 3].forEach(q => toon(f / 2 * q, t, .45, .05 / q, 'square')); }, brom: () => toon(f / 4, t, 1, .13, 'sawtooth', f / 4 * 1.01) })[soort]();
    }),
    start: met(() => { toon(392, 0, .1, .15, 'triangle'); toon(587, .08, .16, .15, 'triangle'); plof(1800, .1, .12, .16, 'bandpass'); }),
  };
})();
