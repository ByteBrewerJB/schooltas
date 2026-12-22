// Knikkerbaan – het bos om de baan heen, in drie werelden: 'dag', 'avond' en 'nacht'. Alles zelf getekend (SVG).
// Het bos is veel breder en hoger dan het speelveld (1000 x 800), zodat het elk scherm vult. De twee dikke bomen
// staan precies op de rand van het speelveld: daar stuitert de knikker tegenaan.
'use strict';
const Bos = (() => {
  const N = typeof Natuur !== 'undefined' ? Natuur : require('./natuur.js');
  const f = n => Math.round(n * 10) / 10;
  const L = -1500, R = 2500, ONDER = 2600;
  const WERELD = {
    dag: { lucht: ['#79c9f5', '#bfe8fb', '#eefaf6'], zon: ['#fff8d8', '#ffe58a'], wolk: '#fff', ver: ['#cdeadf', '#b5dfcd'], midden: ['#aedcb9', '#8fcaa0'], dicht: ['#8acb93', '#62b07a'], water: ['#bfe8f8', '#fff'], gras: ['#86d268', '#5cb350', '#b4ec8b', '#3f9a48'], stam: ['#7d5236', '#b98456', '#6a432c'], blad: ['#4fae5f', '#79cc6d', '#3b9355'] },
    avond: { lucht: ['#f58d8a', '#ffc08f', '#ffecc2'], zon: ['#fff6d6', '#ffc65c'], wolk: '#ffe3d6', ver: ['#f3bfa2', '#e6a596'], midden: ['#dd9a90', '#c8828a'], dicht: ['#b57489', '#96607f'], water: ['#ffd6ae', '#fff3d2'], gras: ['#a9b257', '#7d9148', '#d6d179', '#5f7a43'], stam: ['#5d3547', '#97604f', '#4a2a3d'], blad: ['#c0653f', '#e58f4a', '#9a4a42'] },
    nacht: { lucht: ['#4a56ac', '#7f86d8', '#c5b9f2'], zon: ['#fffbe6', '#f3ecc4'], wolk: '#a9b0ea', ver: ['#939ce0', '#828cd4'], midden: ['#7682cc', '#6673bf'], dicht: ['#5e6cb6', '#4c5aa4'], water: ['#aeb9f5', '#fff'], gras: ['#4fa694', '#38877f', '#7fcdb0', '#276a6d'], stam: ['#3a3a78', '#646bb0', '#2d2d63'], blad: ['#3f6fa3', '#5b93b8', '#315a8c'] },
  };
  // Steeds dezelfde "willekeurige" getallen, zodat het bos er elke keer hetzelfde uitziet.
  const dobbel = z => () => (z = z * 16807 % 2147483647) / 2147483647;

  const den = (x, y, h, c, licht) => {
    const p = [[.18, .32], [.26, .62], [.34, .94]].map(([b, o], i) => `M${f(x)} ${f(y - h + i * h * .2)}L${f(x + b * h)} ${f(y - h + o * h)}Q${f(x)} ${f(y - h + o * h + h * .06)} ${f(x - b * h)} ${f(y - h + o * h)}Z`).join('');
    return `<path d="M${f(x - h * .035)} ${f(y - h * .1)}h${f(h * .07)}v${f(h * .13)}h${f(-h * .07)}z" fill="${licht}"/><path d="${p}" fill="${c}"/><path d="M${f(x)} ${f(y - h)}L${f(x + .18 * h)} ${f(y - h * .68)}L${f(x + h * .06)} ${f(y - h * .66)}ZM${f(x)} ${f(y - h * .8)}L${f(x + .26 * h)} ${f(y - h * .38)}L${f(x + h * .1)} ${f(y - h * .35)}ZM${f(x)} ${f(y - h * .6)}L${f(x + .34 * h)} ${f(y - h * .06)}L${f(x + h * .14)} ${f(y - h * .03)}Z" fill="${licht}" opacity=".38"/>`;
  };
  // Een golvende heuvelrij over de hele breedte.
  function heuvel(y, hoog, breed, fase, c, onder = ONDER) {
    let d = `M${L} ${y}`;
    for (let x = L, i = 0; x < R; x += breed, i++) { const h = hoog * (.6 + .4 * Math.sin(i * 2.3 + fase)); d += `Q${x + breed / 2} ${f(y - h * 2)} ${x + breed} ${y}`; }
    return `<path d="${d}V${onder}H${L}Z" fill="${c}"/>`;
  }
  const wolk = (x, y, s, c, i) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><g class="wolk" style="animation-delay:${-i * 13}s"><circle r="28"/><circle cx="34" cy="8" r="21"/><circle cx="-32" cy="9" r="20"/><rect x="-52" y="4" width="107" height="25" rx="12"/><path d="M-20 -14Q-8 -26 8 -20" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/></g></g>`;
  const tros = (punten, c) => punten.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');

  // Een dikke boom langs het speelveld. kant: -1 = links (de stam ligt links van x = 0), 1 = rechts.
  function boom(kant, w, naam) {
    const x = kant < 0 ? 0 : N.B, g = N.GROND, k = kant, p = n => f(x + k * n);
    const schors = [[16, 40, 90], [40, 130, 70], [22, 250, 110], [46, 330, 60], [14, 450, 80], [34, 520, 110], [50, 640, 50]].map(([a, y, h]) => `M${p(a)} ${y}q${k * 5} ${h / 2} 0 ${h}`).join('');
    return `<path d="M${p(0)} -70V${g - 60}Q${p(0)} ${g - 8} ${p(-22)} ${g + 12}H${p(108)}Q${p(74)} ${g - 10} ${p(66)} ${g - 90}V-70Z" fill="url(#kbStam${naam})"/>
      <path d="${schors}" stroke="${w.stam[2]}" stroke-width="4" stroke-linecap="round" fill="none" opacity=".55"/>
      <g fill="${w.stam[2]}"><ellipse cx="${p(36)}" cy="206" rx="13" ry="20"/><ellipse cx="${p(36)}" cy="206" rx="7" ry="13" fill="#2a1a2c" opacity=".6"/></g>
      ${kant < 0 ? `<g transform="translate(-6 590)"><path d="M-30 0Q0 -34 32 0Z" fill="#ff7a6b"/><path d="M-30 0Q0 9 32 0Q0 20 -30 0Z" fill="#fff0dc"/><circle cx="-10" cy="-9" r="4" fill="#fff"/><circle cx="8" cy="-13" r="3.4" fill="#fff"/></g>` : ''}
      <g class="kroon">${tros([[p(40), -44, 84], [p(130), -14, 80], [p(-14), -70, 62], [p(210), -60, 90]], w.blad[2])}${tros([[p(56), -62, 78], [p(142), -40, 72], [p(0), -88, 56]], w.blad[0])}${tros([[p(74), -84, 50], [p(150), -66, 44]], w.blad[1])}</g>`;
  }

  // stil: zonder bewegende dingen (voor wie dat liever heeft)
  function maak(naam, stil = false) {
    const w = WERELD[naam] || WERELD.dag, rnd = dobbel(naam.length * 977 + 5), nacht = naam === 'nacht', g = N.GROND;
    const zon = nacht ? [770, 150, 58] : naam === 'avond' ? [640, 420, 84] : [800, 150, 66];
    let s = `<defs><radialGradient id="kbStraal${naam}" cx="0" cy="0" r="430" gradientUnits="userSpaceOnUse"><stop offset=".2" stop-color="${w.zon[0]}" stop-opacity=".42"/><stop offset="1" stop-color="${w.zon[0]}" stop-opacity="0"/></radialGradient><linearGradient id="kbLucht${naam}" x1="0" y1="-300" x2="0" y2="620" gradientUnits="userSpaceOnUse">${w.lucht.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join('')}</linearGradient>
      <radialGradient id="kbZon${naam}"><stop offset="0" stop-color="${w.zon[1]}" stop-opacity=".85"/><stop offset="1" stop-color="${w.zon[1]}" stop-opacity="0"/></radialGradient>
      <linearGradient id="kbStam${naam}"><stop offset="0" stop-color="${w.stam[0]}"/><stop offset=".42" stop-color="${w.stam[1]}"/><stop offset="1" stop-color="${w.stam[0]}"/></linearGradient>
      <linearGradient id="kbMist${naam}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w.lucht[2]}" stop-opacity="0"/><stop offset=".62" stop-color="${w.lucht[2]}" stop-opacity=".6"/><stop offset="1" stop-color="${w.lucht[2]}" stop-opacity="0"/></linearGradient>
      <linearGradient id="kbGras${naam}" x1="0" y1="${g}" x2="0" y2="${g + 260}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${w.gras[0]}"/><stop offset="1" stop-color="${w.gras[1]}"/></linearGradient></defs>`;
    s += `<rect x="${L}" y="-2500" width="${R - L}" height="${ONDER + 2500}" fill="url(#kbLucht${naam})"/>`;
    if (nacht) for (let i = 0; i < 90; i++) s += `<circle class="${i % 3 ? '' : 'twinkel'}" style="animation-delay:${-i % 7}s" cx="${f(L + rnd() * (R - L))}" cy="${f(-600 + rnd() * 950)}" r="${f(1.4 + rnd() * 2.4)}" fill="#fff" opacity="${f(.5 + rnd() * .5)}"/>`;
    // zon of maan, met stralen
    s += `<circle cx="${zon[0]}" cy="${zon[1]}" r="${zon[2] * 4.2}" fill="url(#kbZon${naam})"/>`;
    if (!nacht) s += `<g transform="translate(${zon[0]} ${zon[1]})"><g class="stralen" fill="url(#kbStraal${naam})">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M-9 ${-zon[2] - 16}L-34 -430H34L9 ${-zon[2] - 16}Z"/>`).join('')}</g></g>`;
    s += `<circle cx="${zon[0]}" cy="${zon[1]}" r="${zon[2]}" fill="${w.zon[0]}"/>` + (nacht ? `<g fill="${w.zon[1]}"><circle cx="752" cy="136" r="11"/><circle cx="786" cy="166" r="15"/><circle cx="780" cy="122" r="7"/></g>` : `<circle cx="${zon[0]}" cy="${zon[1]}" r="${zon[2] - 12}" fill="${w.zon[1]}" opacity=".6"/>`);
    [[-940, 60, 1.6], [-560, 210, 1.2], [-180, 90, 1.4], [240, 150, 1.25], [520, 70, .9], [900, 300, 1.1], [1260, 110, 1.5], [1640, 230, 1.2], [2100, 80, 1.7], [330, -260, 1.6], [900, -420, 1.3]].forEach((p, i) => { s += wolk(...p, w.wolk, i); });
    // verre heuvels, elk stukje dichterbij iets donkerder
    s += heuvel(500, 80, 430, 1, w.ver[0]);
    for (let x = L; x < R; x += 58) s += den(x + rnd() * 30, 520 + rnd() * 22, 86 + rnd() * 50, w.ver[1], w.ver[0]);
    s += heuvel(585, 58, 520, 3, w.midden[0]) + `<rect x="${L}" y="430" width="${R - L}" height="230" fill="url(#kbMist${naam})"/>`;
    for (let x = L + 20; x < R; x += 104) s += den(x + rnd() * 60, 640 + rnd() * 24, 128 + rnd() * 66, w.midden[1], w.midden[0]);
    s += heuvel(690, 46, 620, 5, w.dicht[0]);
    s += `<path d="M330 ${g + 4}Q400 706 520 698Q590 692 610 672Q640 690 632 712T700 ${g + 4}Z" fill="${w.water[0]}"/><path class="glinster" d="M440 736h70M520 706h44M560 744h60" stroke="${w.water[1]}" stroke-width="4" stroke-linecap="round" opacity=".8"/>`;
    for (const x of [-1330, -1130, -960, -760, -560, -400, -250, -120, 60, 180, 800, 930, 1110, 1230, 1400, 1580, 1760, 1950, 2170, 2360]) s += den(x + rnd() * 40, 742 + rnd() * 16, (x > 0 && x < 1000 ? 120 : 210) + rnd() * 80, w.dicht[1], w.dicht[0]);
    // twee bomen aan de rand, en het gras
    s += boom(-1, w, naam) + boom(1, w, naam);
    s += `<path d="M${L} ${g}H${R}V${ONDER}H${L}Z" fill="url(#kbGras${naam})"/><path d="M${L} ${g}H${R}v9H${L}Z" fill="${w.gras[2]}"/>`;
    let pol = '', donker = '';
    for (let x = L; x < R; x += 30) { const px = f(x + rnd() * 20), y = f(g + 5 + rnd() * 10); pol += `M${px - 7} ${y}l-5 -15 9 12 1 -21 5 20 8 -13 -4 17z`; }
    for (let i = 0; i < 150; i++) { const px = f(L + rnd() * (R - L)), y = f(g + 40 + rnd() * rnd() * 900); donker += `M${px} ${y}l-4 -10M${px + 4} ${y}l1 -12M${px + 8} ${y}l6 -9`; }
    s += `<path d="${pol}" fill="${w.gras[2]}"/><path d="${donker}" stroke="${w.gras[3]}" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>`;
    const bloem = ['#ff7f9f', '#fff', '#ffd23f', '#c7a1ff'];
    for (let i = 0; i < 70; i++) { const x = f(L + (i + rnd() * .8) * (R - L) / 70), y = f(g + 20 + (i % 3 ? rnd() * 12 : rnd() * 420)), c = bloem[i % 4]; s += [0, 72, 144, 216, 288].map(a => `<circle cx="${f(x + 5 * Math.cos(N.rad(a)))}" cy="${f(y + 5 * Math.sin(N.rad(a)))}" r="3.8" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="3" fill="#ff9b3d"/>`; }
    // leven: vlinders overdag, vuurvliegjes in het donker
    if (!stil && !nacht) for (const [i, c, pad, t] of [[0, '#ff8fb8', 'M60 560C180 420 260 640 400 520S640 420 760 560 980 480 900 640 300 700 60 560Z', 34], [1, '#ffd84d', 'M930 420C800 300 700 520 560 380S300 300 180 420 60 600 300 600 820 560 930 420Z', 43]]) {
      s += `<g><animateMotion dur="${t}s" repeatCount="indefinite" path="${pad}"/><g class="vlinder" style="animation-delay:${-i * .1}s"><path d="M0 0Q-15 -17 -17 -4T0 3Q-13 6 -9 13T0 4Z" fill="${c}"/><path d="M0 0Q15 -17 17 -4T0 3Q13 6 9 13T0 4Z" fill="${c}"/></g><path d="M0 -5V8" stroke="#4a3558" stroke-width="3" stroke-linecap="round"/></g>`;
    }
    if (nacht) for (let i = 0; i < 26; i++) s += `<g transform="translate(${f(-500 + rnd() * 2000)} ${f(430 + rnd() * 330)})"><g class="vuurvlieg" style="animation-delay:${f(-rnd() * 9)}s;animation-duration:${f(6 + rnd() * 6)}s"><circle r="11" fill="#fff6a0" opacity=".28"/><circle r="3.6" fill="#fffbd0"/></g></g>`;
    return s;
  }
  return { WERELD, maak };
})();
if (typeof module !== 'undefined') module.exports = Bos;
