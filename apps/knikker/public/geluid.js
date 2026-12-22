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
    start: met(() => { toon(392, 0, .1, .15, 'triangle'); toon(587, .08, .16, .15, 'triangle'); plof(1800, .1, .12, .16, 'bandpass'); }),
  };
})();
