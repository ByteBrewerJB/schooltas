// Knikkerbaan – de Werkplaats om het bord heen (fase 2), in drie kamers: 'atelier', 'machines' en 'sterren'.
// Alles zelf getekend (SVG). Het werkbord is het speelveld uit werk.js (1600 x 1000); de kamer loopt ver door, zodat
// hij elk scherm vult. Het bord zelf blijft rustig: daar moeten de onderdelen opvallen.
'use strict';
const Werkplaats = (() => {
  const W = typeof Werk !== 'undefined' ? Werk : require('./werk.js');
  const INK = '#262143', L = -1700, R = W.B + 1700, BOVEN = -2600, ONDER = 5400;
  const f = n => Math.round(n * 10) / 10;
  const KAMER = {
    atelier: { bord: ['#e6f4f1', '#d3e9e6'], gaatje: '#a9cdc9', vaag: '#b7d8d4', muur: ['#e7b678', '#d9a262', '#c48b4c'], lijst: ['#b9713a', '#8d4f26', '#e29c5c'], vloer: ['#c98a50', '#a96d39', '#e2aa70'], licht: '#fff3cf' },
    machines: { bord: ['#fdeedd', '#f7dcc2'], gaatje: '#dfb58f', vaag: '#edcaa6', muur: ['#b4604e', '#a35343', '#8c4437'], lijst: ['#6f7ba6', '#4d5880', '#a8b3d9'], vloer: ['#7d86ad', '#5f6890', '#a9b2d6'], licht: '#ffd9a0' },
    sterren: { bord: ['#dfe2fb', '#c9cdf3'], gaatje: '#9ea5dd', vaag: '#b1b7ea', muur: ['#3b3f7d', '#33376f', '#2a2d5f'], lijst: ['#c99a3a', '#94691c', '#f0cb72'], vloer: ['#5a5fa8', '#454a8c', '#7f85cc'], licht: '#fff6c8' },
  };
  const dobbel = z => () => (z = z * 16807 % 2147483647) / 2147483647;
  function tandwiel(x, y, r, n, kleur, duur, stil, gat = .38, lijn = '') {
    const p = [], d = Math.min(18, r * .16);
    for (let i = 0; i < n; i++) for (const [q, s] of [[-.27, r - d], [-.17, r], [.17, r], [.27, r - d]]) { const a = (i + q) * 2 * Math.PI / n; p.push(f(s * Math.cos(a)) + ' ' + f(s * Math.sin(a))); }
    const spaak = [0, 1, 2, 3, 4].map(i => { const a = i * 72 * Math.PI / 180, q = r * .62, g = r * .15; return `M${f(q * Math.cos(a) + g)} ${f(q * Math.sin(a))}a${f(g)} ${f(g)} 0 1 0 ${f(-2 * g)} 0a${f(g)} ${f(g)} 0 1 0 ${f(2 * g)} 0Z`; }).join('');
    const g = r * gat * .5;
    return `<g transform="translate(${x} ${y})"><g${stil ? '' : ` class="tandwiel" style="animation-duration:${Math.abs(duur)}s;animation-direction:${duur < 0 ? 'reverse' : 'normal'}"`}><path fill-rule="evenodd" d="M${p.join('L')}Z${spaak}M${f(g)} 0a${f(g)} ${f(g)} 0 1 0 ${f(-2 * g)} 0a${f(g)} ${f(g)} 0 1 0 ${f(2 * g)} 0Z" fill="${kleur}" ${lijn}/></g></g>`;
  }
  const om = 'stroke="#262143" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const plankje = (x, y, b, w) => `<path d="M${x} ${y}h${b}v18h${-b}z" fill="${w.lijst[2]}" ${om}/><path d="M${x + 18} ${y + 18}v26l22 -26zM${x + b - 18} ${y + 18}v26l-22 -26z" fill="${w.lijst[1]}" ${om}/>`;
  const pot = (x, y, b, h, c, d) => `<path d="M${x} ${y}v${-h}q0 -8 8 -8h${b - 16}q8 0 8 8v${h}z" fill="#eefaff" ${om}/><path d="M${x + 5} ${y - 4}v${-h * .55}h${b - 10}v${h * .55}z" fill="${c}"/><path d="M${x - 3} ${y - h - 20}h${b + 6}v14h${-b - 6}z" fill="${d}" ${om}/><path d="M${x + 11} ${y - h + 4}v${h - 18}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>`;
  const boek = (x, y, b, h, c, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0v${-h}h${b}v${h}z" fill="${c}" ${om}/><path d="M4 ${-h + 16}h${b - 8}M4 -14h${b - 8}" stroke="#fff" stroke-width="4" opacity=".6"/></g>`;
  const sleutel = (x, y, a, s) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M-9 -30V52a9 9 0 0 0 18 0V-30a25 25 0 0 0 12 -40l-12 18h-18l-12 -18a25 25 0 0 0 12 40z" fill="#c9d1ee" ${om}/></g>`;
  const hamer = (x, y, a, s) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M-7 -20h14v96q-7 8 -14 0z" fill="#f0b05e" ${om}/><path d="M-34 -48h52q20 2 24 18l-22 -4v14h-54z" fill="#8f99c2" ${om}/></g>`;
  const lampje = (x, y, l, c) => `<g transform="translate(${x} ${y})"><path d="M0 0V${l}" stroke="${INK}" stroke-width="5"/><circle cx="0" cy="${l + 46}" r="190" fill="${c}" opacity=".16"/><path d="M-52 ${l + 44}Q-48 ${l} 0 ${l - 4}Q48 ${l} 52 ${l + 44}Z" fill="#ee5a62" ${om}/><path d="M-22 ${l + 44}a22 20 0 0 0 44 0z" fill="#fff6c8" ${om}/></g>`;

  // Wat er links en rechts van het bord aan de muur hangt. x = de kant van het bord, k = -1 (links) of 1 (rechts).
  function zijkant(naam, w, k, stil) {
    const x = k < 0 ? -40 : W.B + 40, p = (n, b = 0) => (k < 0 ? x - n - b : x + n);
    if (naam === 'atelier') return lampje(p(330), BOVEN, -BOVEN + 40, w.licht) + (k < 0
      ? plankje(p(40, 380), 360, 380, w) + pot(p(320, 74), 358, 74, 88, '#ffb52e', '#ee5a62') + pot(p(226, 60), 358, 60, 62, '#5cc4f5', '#8d63e8') + boek(p(170, 30), 358, 30, 104, '#3ec97a') + boek(p(134, 26), 358, 26, 88, '#ff5a6e') + boek(p(98, 34), 358, 34, 112, '#8d63e8') + boek(p(46, 26), 360, 26, 92, '#ffcb2e', 8) + sleutel(p(300), 560, 12, 1.2) + hamer(p(190), 560, -8, 1.2) + sleutel(p(90), 550, -10, .9)
      : `<g><rect x="${p(60)}" y="150" width="330" height="330" rx="20" fill="#9fdcf7" ${om}/><path d="M${p(62)} 400q80 -90 160 -30t166 -40v130q0 16 -16 16h-294q-16 0 -16 -16z" fill="#7cc98a"/><circle cx="${p(300)}" cy="220" r="32" fill="#fff3a8"/><path d="M${p(100)} 250q10 -30 38 -20q20 -24 42 0q26 -4 24 20z" fill="#fff"/><path d="M${p(60)} 315h330M${p(225)} 150v330" stroke="#fffdf6" stroke-width="20"/><rect x="${p(60)}" y="150" width="330" height="330" rx="20" fill="none" stroke="#8d4f26" stroke-width="22"/><rect x="${p(48)}" y="484" width="354" height="26" rx="8" fill="${w.lijst[2]}" ${om}/></g>` + pot(p(90), 482, 58, 50, '#3ec97a', '#ffb52e'));
    if (naam === 'machines') return tandwiel(p(190), 260, 150, 14, '#d9964a', 30 * k, stil, .4, om) + tandwiel(p(370), 440, 96, 10, '#8b95bf', -20 * k, stil, .4, om) + tandwiel(p(120), 470, 70, 9, '#ffc23c', -15 * k, stil, .4, om)
      + [[60, 24], [120, 18]].map(([n, b]) => `<path d="M${p(n + 330)} ${BOVEN}V${620 + n}H${p(-20)}" fill="none" stroke="${INK}" stroke-width="${b * 2 + 8}"/><path d="M${p(n + 330)} ${BOVEN}V${620 + n}H${p(-20)}" fill="none" stroke="#e08a4a" stroke-width="${b * 2}"/><path d="M${p(n + 330) - 7} ${BOVEN}V${614 + n}" stroke="#ffc08a" stroke-width="7"/>`).join('')
      + `<g transform="translate(${p(210)} 680)"><circle r="46" fill="#fffdf6" stroke="${INK}" stroke-width="6"/><path d="M-28 12A31 31 0 1 1 28 12" fill="none" stroke="#3ec97a" stroke-width="8"/><path d="M12 -28A31 31 0 0 1 28 12" fill="none" stroke="#ff5a6e" stroke-width="8"/><g class="${stil ? '' : 'wijzer'}"><path d="M0 0L-12 -26" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></g><circle r="6" fill="${INK}"/></g>`;
    const planeet = (px, py, r, c, ring) => `<g transform="translate(${px} ${py})">${ring ? `<path d="M${-r * 1.75} 12Q0 ${-r * .7} ${r * 1.75} -12" fill="none" stroke="${INK}" stroke-width="15"/><path d="M${-r * 1.75} 12Q0 ${-r * .7} ${r * 1.75} -12" fill="none" stroke="#ffe08a" stroke-width="8"/>` : ''}<circle r="${r}" fill="${c}" ${om}/><path d="M${-r * .5} ${-r * .4}q${r * .3} ${-r * .3} ${r * .6} ${-r * .2}" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".6"/>${ring ? `<path d="M${-r * 1.75} 12Q0 ${r * .95} ${r * 1.75} -12" fill="none" stroke="${INK}" stroke-width="15"/><path d="M${-r * 1.75} 12Q0 ${r * .95} ${r * 1.75} -12" fill="none" stroke="#ffe08a" stroke-width="8"/>` : ''}</g>`;
    return k < 0 ? planeet(p(210), 270, 74, '#ff8f6b', true) + planeet(p(80), 520, 36, '#5cc4f5') + planeet(p(330), 560, 26, '#ffcb2e')
      : planeet(p(100), 180, 40, '#a874f0') + `<g transform="translate(${p(200)} 470)"><path d="M-6 40L-70 260M6 40L70 260M0 40V250" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M-6 40L-70 260M6 40L70 260M0 40V250" stroke="#e29c5c" stroke-width="11" stroke-linecap="round"/><g transform="rotate(-34)"><path d="M-110 -30H70V30H-110Z" fill="#f0cb72" ${om}/><path d="M70 -42H130V42H70Z" fill="#ee5a62" ${om}/><path d="M-110 -20H-150V20H-110Z" fill="#8f99c2" ${om}/><path d="M-96 -16H56" stroke="#fff8d8" stroke-width="8" stroke-linecap="round"/></g></g>`;
  }

  function maak(naam, stil = false) {
    const w = KAMER[naam] || KAMER.atelier, rnd = dobbel(naam.length * 313 + 11), { B, GROND } = W;
    let s = `<defs><linearGradient id="kwBord${naam}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w.bord[0]}"/><stop offset="1" stop-color="${w.bord[1]}"/></linearGradient>
      <pattern id="kwGaatjes${naam}" width="50" height="50" patternUnits="userSpaceOnUse"><circle cx="0" cy="0" r="3.600" fill="${w.gaatje}"/><circle cx="50" cy="0" r="3.600" fill="${w.gaatje}"/><circle cx="0" cy="50" r="3.600" fill="${w.gaatje}"/><circle cx="50" cy="50" r="3.600" fill="${w.gaatje}"/></pattern>
      <radialGradient id="kwLicht${naam}" cx="${B / 2}" cy="120" r="1500" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${w.licht}" stop-opacity=".55"/><stop offset="1" stop-color="${w.licht}" stop-opacity="0"/></radialGradient>
      <radialGradient id="kbGloei"><stop offset="0" stop-color="#fff3a8" stop-opacity=".95"/><stop offset=".45" stop-color="#ffe14d" stop-opacity=".5"/><stop offset="1" stop-color="#ffe14d" stop-opacity="0"/></radialGradient></defs>`;
    // de muur
    s += `<rect x="${L}" y="${BOVEN}" width="${R - L}" height="${ONDER - BOVEN}" fill="${w.muur[0]}"/>`;
    let vakken = '', naden = '';
    if (naam === 'atelier') for (let x = L, i = 0; x < R; x += 92, i++) { if (i % 3 === 1) vakken += `M${x} ${BOVEN}h92V${GROND + 40}h-92z`; naden += `M${x} ${BOVEN}V${GROND + 40}`; } else if (naam === 'machines') for (let y = BOVEN, i = 0; y < GROND + 40; y += 46, i++) { naden += `M${L} ${y}H${R}`; for (let x = L + (i % 2) * 55; x < R; x += 110) { naden += `M${x} ${y}v46`; if (rnd() < .13) vakken += `M${x} ${y}h110v46h-110z`; } } else for (let i = 0; i < 150; i++) s += `<circle class="${stil || i % 4 ? '' : 'twinkel'}" style="animation-delay:${-i % 7}s" cx="${f(L + rnd() * (R - L))}" cy="${f(-900 + rnd() * 1800)}" r="${f(2 + rnd() * 3.4)}" fill="#fff" opacity="${f(.4 + rnd() * .6)}"/>`;
    s += `<path d="${vakken}" fill="${w.muur[1]}"/><path d="${naden}" stroke="${w.muur[2]}" stroke-width="4" opacity=".5"/>`;
    s += zijkant(naam, w, -1, stil) + zijkant(naam, w, 1, stil);
    // de vloer, met planken in de verte
    s += `<path d="M${L} ${GROND + 26}H${R}V${ONDER}H${L}Z" fill="${w.vloer[0]}"/>`;
    let voeg = ''; for (let i = -26; i < 46; i++) voeg += `M${B / 2 + i * 70} ${GROND + 26}L${f(B / 2 + i * 190)} ${ONDER}`;
    s += `<path d="${voeg}" stroke="${w.vloer[1]}" stroke-width="5" opacity=".6"/><path d="M${L} ${GROND + 26}H${R}v16H${L}Z" fill="${w.vloer[1]}"/>`;
    // het werkbord
    s += `<rect x="-38" y="-38" width="${B + 76}" height="${GROND + 76}" rx="26" fill="#1a1440" opacity=".22" transform="translate(12 18)"/>
      <rect x="-34" y="-34" width="${B + 68}" height="${GROND + 68}" rx="24" fill="${w.lijst[0]}" stroke="${INK}" stroke-width="6"/><rect x="-26" y="-26" width="${B + 52}" height="${GROND + 52}" rx="16" fill="none" stroke="${w.lijst[2]}" stroke-width="6" opacity=".8"/>
      <rect x="0" y="0" width="${B}" height="${GROND}" fill="url(#kwBord${naam})"/>`;
    // vage tekeningen op het bord: raderen en maatstrepen
    const v = w.vaag;
    s += `<g opacity=".5">${tandwiel(1330, 230, 190, 16, v, 90, stil)}${tandwiel(1090, 90, 92, 10, v, -56, stil)}${tandwiel(210, 720, 150, 13, v, -80, stil)}${tandwiel(415, 835, 88, 9, v, 54, stil)}</g>`;
    s += `<rect x="0" y="0" width="${B}" height="${GROND}" fill="url(#kwGaatjes${naam})"/><rect x="0" y="0" width="${B}" height="${GROND}" fill="url(#kwLicht${naam})"/>`;
    s += `<rect x="0" y="0" width="${B}" height="${GROND}" fill="none" stroke="${INK}" stroke-width="5"/><path d="M4 9H${B - 4}M9 4V${GROND}" stroke="${INK}" stroke-width="12" opacity=".1"/>`;
    // de richel onderaan: hierop rollen de ballen
    s += `<path d="M-34 ${GROND}H${B + 34}v30q0 8 -8 8H-26q-8 0 -8 -8z" fill="${w.lijst[0]}" stroke="${INK}" stroke-width="5"/><path d="M-28 ${GROND + 7}H${B + 28}" stroke="${w.lijst[2]}" stroke-width="7"/>`;
    s += [[-17, -17], [B + 17, -17], [-17, GROND + 18], [B + 17, GROND + 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#ffe08a" stroke="${INK}" stroke-width="3.500"/><path d="M${x - 4} ${y - 4}l8 8" stroke="${INK}" stroke-width="3"/>`).join('');
    return s;
  }
  return { KAMER, maak, tandwiel };
})();
if (typeof module !== 'undefined') module.exports = Werkplaats;
