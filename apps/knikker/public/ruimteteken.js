// Knikkerbaan – de tekeningen van de ruimte (fase 3): de nieuwe onderdelen, het robotje, de koe en de twintig
// ruimtevriendjes. Alles zelf getekend (SVG). De maten komen uit ruimte.js. werkteken.js haalt hier op wat het zelf
// niet kent. RuimteTeken.beweeg() zet tijdens een rit alles op zijn plek, en licht() tekent de laserstralen.
'use strict';
const RuimteTeken = (() => {
  const R = typeof Ruimte !== 'undefined' ? Ruimte : require('./ruimte.js');
  const N = typeof Natuur !== 'undefined' ? Natuur : require('./natuur.js');
  const T = typeof Teken !== 'undefined' ? Teken : require('./teken.js');
  const WT = () => (typeof WerkTeken !== 'undefined' ? WerkTeken : require('./werkteken.js'));
  const { INK, f, lijn, vlak, rond, ei, ster5 } = T;
  const kl = s => WT().KLEUREN[(s.k || 0) % 4];
  const op = (v, inhoud) => `<g transform="translate(${v[0]} ${v[1]})">${inhoud}</g>`;
  const zet = (s, inhoud, h) => `<g transform="translate(${f(s.x)} ${f(s.y)})${h ? ` rotate(${f(h)})` : ''}">${inhoud}</g>`;
  const schim = d => `<path class="schim" transform="translate(6 9)" d="${d}"/>`;
  const cirkel = r => `M${-r} 0a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
  const stekker = (s, x, y) => (s.k === undefined ? '' : `<g>${rond(x, y, 12.5, kl(s).c, 2.6)}${WT().merk(s.k, x, y, 5.2)}</g>`);
  const GLAS = 'fill="#dff6ff" fill-opacity=".34"';

  // ---------- licht ----------
  function laser(s) {
    const lijf = 'M-26 -19Q-26 -25 -20 -25H14Q20 -25 20 -19V19Q20 25 14 25H-20Q-26 25 -26 19Z', c = s.vast ? '#8790bd' : '#ff5f8d', d = s.vast ? '#626a97' : '#c92d5f';
    return {
      achter: zet(s, schim(lijf) + op([4, -6], vlak(lijf, d)) + vlak('M18 -11H34V11H18Z', '#dfe4f7') + vlak('M32 -15H38V15H32Z', '#ffd23f', 2.6), s.h),
      voor: zet(s, `${vlak(lijf, c)}${lijn('M-18 -16H8', 4, '#fff', 'opacity=".6"')}<circle class="oogje" cx="-2" cy="2" r="9" fill="#fff" stroke="${INK}" stroke-width="2.600"/><circle cx="1" cy="2" r="4" fill="${INK}"/>`, s.h) + stekker(s, s.x - 18 * Math.cos(N.rad(s.h || 0)), s.y - 18 * Math.sin(N.rad(s.h || 0))),
    };
  }
  function spiegel(s) {
    const L = R.SPIEGEL, glas = `M${-L} -6H${L}V6H${-L}Z`;
    return {
      achter: zet(s, `${schim(glas)}${op([4, -6], vlak(glas, s.vast ? '#626a97' : '#c98410'))}`, s.h),
      voor: zet(s, `${vlak(glas, '#bfeeff')}${lijn(`M${-L + 8} -2H${L - 30}M${L - 20} -2H${L - 12}`, 3, '#fff')}${vlak(`M${-L - 5} -10H${-L + 5}V10H${-L - 5}ZM${L - 5} -10H${L + 5}V10H${L - 5}Z`, s.vast ? '#8790bd' : '#ffc23c')}${rond(0, 0, 5.5, s.vast ? '#c6cdec' : '#ffd23f', 2.4)}`, s.h),
    };
  }
  function kristal(s) {
    const v = 'M0 -34L26 -12L20 24L0 34L-20 24L-26 -12Z';
    return {
      achter: zet(s, `<circle class="twinkel" r="46" fill="#fff" opacity=".16"/>${schim(v)}`),
      voor: zet(s, `${vlak(v, '#c9a7ff')}<path d="M0 -34L26 -12L6 -8Z" fill="#8ff0ff"/><path d="M26 -12L20 24L6 -8Z" fill="#7c9bff"/><path d="M0 34L20 24L6 -8L-8 6Z" fill="#ff9fd0"/><path d="M-26 -12L0 -34L6 -8L-8 6Z" fill="#fff" opacity=".75"/><path d="M-20 24L-26 -12L-8 6L0 34Z" fill="#ffe08a"/>${vlak(v, 'none')}${lijn('M-14 -14L-4 -22', 3.4, '#fff')}`),
    };
  }
  function paneel(s) {
    const L = R.PANEEL, plaat = `M${-L - 3} -9H${L + 3}V9H${-L - 3}Z`, k = kl(s);
    return {
      achter: zet(s, `${schim(plaat)}${op([4, -7], vlak(plaat, '#26406f'))}<path class="gloed" d="${plaat}" fill="none" stroke="${k.l}" stroke-width="16" stroke-linejoin="round"/>`, s.h),
      voor: zet(s, `${vlak(plaat, '#3f6fc4')}${lijn([-27, -9, 9, 27].map(x => `M${x} -8V8`).join(''), 2, '#9fc4ff')}<path class="lading" d="M${-L + 2} 0H${L - 2}" stroke="${k.c}" stroke-width="7" stroke-linecap="round" fill="none" pathLength="100" stroke-dasharray="0 200"/>${vlak('M-14 9H14V18H-14Z', k.c, 2.6)}`, s.h) + op([-13 * Math.sin(N.rad(s.h || 0)), 13 * Math.cos(N.rad(s.h || 0))], WT().merk(s.k || 0, s.x, s.y, 4.6)),
    };
  }

  // ---------- ijs ----------
  const BLOK = 'M-54 -34Q-54 -44 -44 -44H44Q54 -44 54 -34V34Q54 44 44 44H-44Q-54 44 -54 34Z';
  const ijsblok = binnen => `${schim(BLOK)}${op([5, -8], vlak(BLOK, '#7cc6ee'))}${vlak(BLOK, '#c6efff')}${binnen}<path d="${BLOK}" fill="#a5e2ff" opacity=".5"/>${lijn('M-42 -24V-32H-26M-40 -10V-14', 5, '#fff')}${lijn('M22 30L38 14M6 32L12 26', 4, '#fff', 'opacity=".8"')}${lijn('M10 -44L0 -26L10 -16M54 8L40 4', 2.4, '#5fb2e0')}${vlak(BLOK, 'none')}<path class="druppels" d="M-34 44q-5 14 0 18q5 -4 0 -18M4 44q-6 20 0 26q6 -6 0 -26M38 44q-5 12 0 16q5 -4 0 -16" fill="#a5e2ff" stroke="${INK}" stroke-width="2.200"/>`;
  const ijs = s => ({ achter: '', voor: zet(s, `<g class="smelt">${ijsblok(s.b ? `<g transform="scale(.95)">${WT().bol(s.b, 1)}</g>` : '')}</g>`) });

  // ---------- poorten, planeten en machines ----------
  function poort(s) {
    const L = R.POORT, k = kl(s), ov = `M${-L} 0a${L} 15 0 1 1 ${2 * L} 0a${L} 15 0 1 1 ${-2 * L} 0Z`;
    return {
      achter: zet(s, `<g class="poort"><path d="${ov}" fill="none" stroke="${k.c}" stroke-width="26" opacity=".28"/>${vlak(ov, k.d, 10)}<path d="${ov}" fill="#2b1f5e" stroke="${k.c}" stroke-width="5"/><path class="draaikolk" d="M${-L + 16} 2q${L - 16} 14 ${2 * L - 32} 0M${-L + 30} -5q${L - 30} 9 ${2 * L - 60} 0" fill="none" stroke="${k.l}" stroke-width="3" stroke-linecap="round"/></g>`, s.h),
      voor: zet(s, `<path d="M${-L} 0a${L} 15 0 0 0 ${2 * L} 0" fill="none" stroke="${INK}" stroke-width="11"/><path d="M${-L} 0a${L} 15 0 0 0 ${2 * L} 0" fill="none" stroke="${k.c}" stroke-width="5.500"/>${[-L, L].map(x => vlak(`M${x - 8} -10H${x + 8}V10H${x - 8}Z`, s.vast ? '#8790bd' : '#ffc23c', 2.8)).join('')}<path d="M-8 -24L0 -33L8 -24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`, s.h) + op([20 * Math.sin(N.rad(s.h || 0)), 0], WT().merk(s.k || 0, s.x - 36 * Math.sin(N.rad(s.h || 0)), s.y + 16 * Math.cos(N.rad(s.h || 0)), 6)),
    };
  }
  function planeet(s) {
    const r = R.PLANEET, c = s.vast ? ['#ff9d6b', '#e0703f', '#ffd0ad'] : ['#5fd0c0', '#2f9c92', '#c4fff2'];
    return {
      achter: zet(s, `<g class="veldlijn"><circle r="${R.BEREIK - 6}" fill="#fff" fill-opacity=".05" stroke="#fff" stroke-width="4" stroke-dasharray="2 18" stroke-linecap="round" opacity=".55"/><circle r="${R.BEREIK * .62}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 18" stroke-linecap="round" opacity=".4"/></g><path d="M-92 20Q-60 -34 92 -20" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M-92 20Q-60 -34 92 -20" fill="none" stroke="#ffe08a" stroke-width="7" stroke-linecap="round"/>${schim(cirkel(r))}`),
      voor: zet(s, `<circle r="${r - 1}" fill="${c[0]}"/><path d="M-50 -22Q-10 -8 20 -22T54 -14L55 4Q30 -6 4 4T-54 2ZM-46 28Q-14 16 12 28T47 28L38 41Q12 34 -8 42T-34 43Z" fill="${c[1]}" opacity=".7"/><path d="M22 -51A${r} ${r} 0 0 1 10 54Q48 14 22 -51Z" fill="${INK}" opacity=".16"/><ellipse cx="-22" cy="-32" rx="13" ry="7" transform="rotate(-36 -22 -32)" fill="${c[2]}"/><circle r="${r - 1}" fill="none" stroke="${INK}" stroke-width="3.500"/><circle cx="-12" cy="-2" r="4.500" fill="${INK}"/><circle cx="14" cy="-2" r="4.500" fill="${INK}"/><circle cx="-10.500" cy="-3.500" r="1.500" fill="#fff"/><circle cx="15.500" cy="-3.500" r="1.500" fill="#fff"/>${lijn('M-6 10Q1 17 8 10', 3)}<path d="M-92 20Q-76 48 92 -20" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M-92 20Q-76 48 92 -20" fill="none" stroke="#ffe08a" stroke-width="7" stroke-linecap="round"/>`),
    };
  }
  function turbo(s) {
    const r = R.TURBO, ring = `M0 ${-r}a15 ${r} 0 1 1 0 ${2 * r}a15 ${r} 0 1 1 0 ${-2 * r}Z`, pijl = x => `M${x} -13L${x + 13} 0L${x} 13`;
    return {
      achter: zet(s, `<path d="${ring}" fill="#fff" fill-opacity=".14"/><path d="M0 ${-r}a15 ${r} 0 0 0 0 ${2 * r}" fill="none" stroke="${INK}" stroke-width="15"/><path d="M0 ${-r}a15 ${r} 0 0 0 0 ${2 * r}" fill="none" stroke="${s.vast ? '#626a97' : '#e0641f'}" stroke-width="8.500"/><g class="pijlen">${lijn(pijl(-30) + pijl(-10) + pijl(10), 9)}${lijn(pijl(-30) + pijl(-10) + pijl(10), 4.6, '#ffe14d')}</g>`, s.h),
      voor: zet(s, `<path d="M0 ${-r}a15 ${r} 0 0 1 0 ${2 * r}" fill="none" stroke="${INK}" stroke-width="15"/><path d="M0 ${-r}a15 ${r} 0 0 1 0 ${2 * r}" fill="none" stroke="${s.vast ? '#aab2da' : '#ff9234'}" stroke-width="8.500"/><path d="M6 ${-r + 5}Q13 -18 13 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`, s.h),
    };
  }
  function omkeer(s) {
    const k = kl(s), h = s.h === undefined ? -90 : s.h;
    return {
      achter: zet(s, `<path class="schim" transform="translate(6 9)" d="${cirkel(40)}"/>${rond(0, 0, 40, s.vast ? '#8790bd' : '#8d63e8', 3.4)}${rond(0, 0, 31, '#fffdf6', 2.6)}`) + zet(s, `<g class="grotepijl">${vlak('M-20 -8H4V-20L25 0L4 20V8H-20Z', k.c)}</g>`, h),
      voor: zet(s, [45, 135, 225, 315].map(a => rond(35.5 * Math.cos(N.rad(a)), 35.5 * Math.sin(N.rad(a)), 3, '#ffe08a', 1.8)).join('')) + stekker({ ...s, k: s.k || 0 }, s.x - 28 * Math.cos(N.rad(h)), s.y - 28 * Math.sin(N.rad(h))),
    };
  }
  function bubbel(s) {
    const kom = 'M-48 -10L-37 36Q-36 48 -24 48H24Q36 48 37 36L48 -10H39L30 28H-30L-39 -10Z', c = s.vast ? '#8790bd' : '#3ec9b0';
    return {
      achter: zet(s, `${schim('M-44 -8L-34 46H34L44 -8Z')}<path d="M-42 -8L-31 32H31L42 -8Z" fill="#fff" fill-opacity=".45"/><ellipse class="sop" cx="0" cy="14" rx="34" ry="9" fill="#bff3ff" stroke="${INK}" stroke-width="2.600"/>${[[-16, 6, 8], [0, 1, 10], [17, 7, 7]].map(([x, y, r]) => `<circle class="sop" cx="${x}" cy="${y}" r="${r}" ${GLAS} stroke="#fff" stroke-width="2.500"/>`).join('')}`),
      voor: zet(s, `${vlak(kom, c)}${lijn('M-41 0L-34 30', 3, '#fff', 'opacity=".6"')}${rond(0, 38, 6, '#ffd23f', 2.2)}`),
    };
  }
  function ufoTekening(vast) {
    const schotel = 'M-74 -4Q-40 -26 0 -26T74 -4Q44 22 0 22T-74 -4Z';
    return `<path d="M-32 -20Q-32 -58 0 -58T32 -20Z" fill="#c4f4ff" stroke="${INK}" stroke-width="3"/><g class="piloot"><path d="M-13 -20Q-15 -44 0 -44T13 -20Z" fill="#8be36b" stroke="${INK}" stroke-width="2.600"/><circle cx="-5" cy="-32" r="4" fill="#fff" stroke="${INK}" stroke-width="1.600"/><circle cx="6" cy="-32" r="4" fill="#fff" stroke="${INK}" stroke-width="1.600"/><circle cx="-4" cy="-31" r="1.700" fill="${INK}"/><circle cx="7" cy="-31" r="1.700" fill="${INK}"/>${lijn('M-3 -24Q1 -21 5 -24', 2)}</g><path d="M-20 -30Q-18 -48 -5 -51" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>
      ${vlak(schotel, vast ? '#aab2da' : '#b48cff')}<path d="M-74 -4Q-40 10 0 10T74 -4Q44 22 0 22T-74 -4Z" fill="${INK}" opacity=".18"/>${lijn('M-52 -9Q-28 -18 -8 -19', 4, '#fff', 'opacity=".6"')}${[-48, -24, 0, 24, 48].map((x, i) => `<circle class="lichtje" style="animation-delay:${-i * .2}s" cx="${x}" cy="${f(4 - Math.abs(x) * .09)}" r="5.500" fill="#ffe14d" stroke="${INK}" stroke-width="2.200"/>`).join('')}`;
  }
  function ufo(s) {
    const S = R.STRAAL, F = R.UFOVER, kant = s.f || 1, tot = Math.max(90, Math.min(1510, s.x + F * kant)) - s.x;
    return {
      achter: zet(s, `<g class="route"><path d="M${84 * kant} -4H${tot - 84 * kant}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="2 16" stroke-linecap="round" opacity=".75"/><path d="M${tot - 74} -4Q${tot - 40} -26 ${tot} -26T${tot + 74} -4Q${tot + 44} 22 ${tot} 22T${tot - 74} -4Z" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-width="3.500" stroke-dasharray="8 9" opacity=".75"/></g><g class="vlieg"><path class="straal" d="M-26 14L${-34 - S * .16} ${S}H${34 + S * .16}L26 14Z" fill="#e9ff9b"/></g>`),
      voor: zet(s, `<g class="vlieg"><g class="zweef">${ufoTekening(s.vast)}</g></g>`),
    };
  }
  function kussen(s) {
    const L = R.KUSSEN, d = `M${-L - 6} 6Q${-L - 8} -14 ${-L + 12} -14H${L - 12}Q${L + 8} -14 ${L + 6} 6Q${L + 2} 15 ${L - 10} 14H${-L + 10}Q${-L - 2} 15 ${-L - 6} 6Z`, c = s.vast ? '#8790bd' : '#ff86a8';
    return {
      achter: zet(s, `<g class="kussen">${schim(d)}${vlak(`M${L} 2L${L + 24} -7Q${L + 30} 3 ${L + 24} 12Z`, s.vast ? '#aab2da' : '#ffb3c8')}${op([3, -5], vlak(d, s.vast ? '#626a97' : '#d64f78'))}</g>`, s.h),
      voor: zet(s, `<g class="kussen">${vlak(d, c)}${lijn(`M${-L + 14} -7H${-6}`, 4.6, '#fff', 'opacity=".65"')}<circle cx="-11" cy="1" r="3" fill="${INK}"/><circle cx="11" cy="1" r="3" fill="${INK}"/><ellipse cx="0" cy="6" rx="4.500" ry="3.500" fill="${INK}"/></g>`, s.h),
    };
  }
  function vuurwerk(s) {
    const k = kl(s);
    return {
      achter: zet(s, `<g class="pijltje">${lijn('M0 4V44', 7)}${lijn('M0 4V44', 3.4, '#e9b872')}</g>`),
      voor: zet(s, `<g class="pijltje">${[-15, 15].map(x => `<g transform="translate(${x} 6) scale(.8)">${vlak('M-9 -22H9V20H-9Z', '#fffdf6')}${vlak('M0 -40L12 -21H-12Z', k.l)}</g>`).join('')}${vlak('M-11 -26H11V22H-11Z', k.c)}${lijn('M-9 -12L9 -20M-9 2L9 -6M-9 16L9 8', 4, '#fff', 'opacity=".8"')}${vlak('M0 -48L15 -25H-15Z', '#ffd23f')}${WT().merk(s.k || 0, 0, 6, 5)}</g>`),
    };
  }

  // ---------- de twintig ruimtevriendjes ----------
  // Elk vriendje: vorm, kleur, schaduwkleur, ogen, wat er boven op zit, mond, tekening op het lijf
  const VRIENDEN = [
    ['peer', '#7ee081', '#46a85a', 2, 'veren', 'lach', 'buik'], ['ster', '#ffd84a', '#d99b16', 2, '', 'lach', 'wang'], ['blok', '#79c9ff', '#3a8fce', 3, 'antenne', 'tand', 'stip'], ['bol', '#b48cff', '#7a52cc', 1, 'steel', 'oo', 'streep'], ['bol', '#ffb14a', '#d97a1c', 2, 'stralen', 'lach', 'wang'],
    ['druppel', '#7fe3ee', '#37a5b8', 2, '', 'tong', 'buik'], ['wolk', '#e9f3ff', '#a9bfe0', 2, 'muts', 'bibber', 'wang'], ['lang', '#ff9ec4', '#d25f92', 2, 'hoorns', 'snor', 'streep'], ['ster', '#c9a7ff', '#8d63e8', 1, 'antenne', 'lach', 'stip'], ['peer', '#c3e85c', '#87ab27', 2, 'pluk', 'oeps', 'buik'],
    ['kwal', '#5fd8c6', '#2a9c8e', 2, '', 'oo', 'stip'], ['lang', '#ff8f6b', '#cf5a38', 3, 'steel', 'lach', 'buik'], ['bol', '#8fa8ff', '#5a72d6', 1, 'wenkbrauw', 'tand', 'wang'], ['druppel', '#ffc3e6', '#dd82b8', 2, 'propeller', 'lach', 'wang'], ['blok', '#ff7a8a', '#c9465a', 2, 'poten', 'tong', 'streep'],
    ['kwal', '#d9b3ff', '#9a6bd6', 3, 'antenne', 'lach', ''], ['bol', '#66d6a0', '#2f9c6b', 2, 'ring', 'lach', 'stip'], ['ster', '#ff9ad5', '#d45ba3', 2, 'veren', 'tand', 'wang'], ['peer', '#8b95bf', '#5d6790', 1, 'hoorns', 'oeps', 'buik'], ['wolk', '#ffe08a', '#d9a63a', 3, 'kroon', 'lach', 'stip'],
  ];
  function wolkPad() { const p = [], n = 9; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2; p.push([31 * Math.cos(a), -32 + 28 * Math.sin(a)]); } return `M${p[0].map(f).join(' ')}` + p.slice(1).map(q => `A13 13 0 0 1 ${q.map(f).join(' ')}`).join('') + 'Z'; }
  const LIJF = { bol: 'M-32 -30C-32 -68 32 -68 32 -30C32 -5 18 0 0 0S-32 -5 -32 -30Z', peer: 'M-32 -21C-32 -42 -19 -44 -17 -56C-13 -76 13 -76 17 -56C19 -44 32 -42 32 -21C32 -4 18 0 0 0S-32 -4 -32 -21Z', blok: 'M-29 -9V-52Q-29 -63 -18 -63H18Q29 -63 29 -52V-9Q29 0 18 0H-18Q-29 0 -29 -9Z', lang: 'M-21 -11V-62Q-21 -82 0 -82T21 -62V-11Q21 0 0 0T-21 -11Z', druppel: 'M0 -82Q32 -38 32 -25C32 -6 17 0 0 0S-32 -6 -32 -25Q-32 -38 0 -82Z', ster: ster5(0, -34, 43, 24), wolk: wolkPad(), kwal: 'M-33 -28C-33 -74 33 -74 33 -28Q25 -18 17 -28Q8 -18 0 -28Q-8 -18 -17 -28Q-25 -18 -33 -28Z' };
  const HOOFD = { bol: [-35, -58], peer: [-51, -70], blok: [-41, -62], lang: [-58, -81], druppel: [-33, -76], ster: [-38, -72], wolk: [-38, -66], kwal: [-44, -62] }; // hoogte van de ogen, en van de kruin
  function vriend(n, { hoed = false, zit = false } = {}) {
    const [vorm, c, d, ogen, top, mond, patroon] = VRIENDEN[((n || 0) % 20 + 20) % 20], [oy, ty] = HOOFD[vorm];
    const uit = [];
    if (vorm === 'kwal') uit.push(lijn('M-20 -26Q-28 -14 -18 -4M-6 -24Q-12 -12 -5 0M8 -24Q14 -12 7 0M21 -26Q29 -14 20 -4', 9) + lijn('M-20 -26Q-28 -14 -18 -4M-6 -24Q-12 -12 -5 0M8 -24Q14 -12 7 0M21 -26Q29 -14 20 -4', 4.6, c)); else if (vorm !== 'ster') uit.push(ei(-13, 0, 10, 5.500, d, 2.6) + ei(13, 0, 10, 5.500, d, 2.6));
    // boven op het hoofd (achter het lijf)
    if (top === 'antenne') uit.push(lijn(`M0 ${ty + 6}Q-3 ${ty - 10} 5 ${ty - 20}`, 3.4) + rond(6, ty - 23, 6, '#ff5a6e', 2.4));
    if (top === 'steel') uit.push(lijn(`M-9 ${ty + 8}L-15 ${ty - 14}M9 ${ty + 8}L15 ${ty - 14}`, 6) + lijn(`M-9 ${ty + 8}L-15 ${ty - 14}M9 ${ty + 8}L15 ${ty - 14}`, 2.4, c) + rond(-15, ty - 17, 6, d, 2.4) + rond(15, ty - 17, 6, d, 2.4));
    if (top === 'veren') uit.push([-24, 0, 24].map(a => `<ellipse transform="translate(0 ${ty + 6}) rotate(${a})" cx="0" cy="-15" rx="5.500" ry="14" fill="${d}" stroke="${INK}" stroke-width="2.600"/>`).join(''));
    if (top === 'hoorns') uit.push(vlak(`M-18 ${ty + 14}Q-30 ${ty + 2} -22 ${ty - 12}Q-14 ${ty} -6 ${ty + 6}ZM18 ${ty + 14}Q30 ${ty + 2} 22 ${ty - 12}Q14 ${ty} 6 ${ty + 6}Z`, '#fff3d6', 2.6));
    if (top === 'stralen') uit.push(lijn([-70, -42, -14, 14, 42, 70].map(a => { const q = N.rad(a - 90); return `M${f(33 * Math.cos(q))} ${f(-32 + 34 * Math.sin(q))}L${f(45 * Math.cos(q))} ${f(-32 + 46 * Math.sin(q))}`; }).join(''), 7) + lijn([-70, -42, -14, 14, 42, 70].map(a => { const q = N.rad(a - 90); return `M${f(33 * Math.cos(q))} ${f(-32 + 34 * Math.sin(q))}L${f(45 * Math.cos(q))} ${f(-32 + 46 * Math.sin(q))}`; }).join(''), 3, '#ffe14d'));
    if (top === 'propeller') uit.push(lijn(`M0 ${ty + 2}V${ty - 10}`, 4) + `<g class="wentel">${ei(-13, ty - 12, 13, 4.500, '#5cc4f5', 2.4)}${ei(13, ty - 12, 13, 4.500, '#ffd23f', 2.4)}</g>`);
    const arm = 'M-28 -24Q-40 -28 -41 -40M28 -24Q40 -28 41 -40';
    if (vorm !== 'ster' && !zit) uit.push(`<g class="armpjes">${lijn(arm, 8.5)}${lijn(arm, 4, c)}</g>`);
    uit.push(vlak(LIJF[vorm], c, 3.2));
    if (patroon === 'buik') uit.push(`<ellipse cx="0" cy="-15" rx="17" ry="12" fill="#fff" opacity=".45"/>`);
    if (patroon === 'stip') uit.push([[-19, -18, 4], [17, -13, 5], [-9, -10, 3], [20, -28, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${d}" opacity=".7"/>`).join(''));
    if (patroon === 'streep') uit.push(lijn('M-18 -9Q0 -4 18 -9M-19 -19Q0 -14 19 -19', 4, d, 'opacity=".65"'));
    if (patroon === 'wang') uit.push(`<ellipse cx="-18" cy="${oy + 11}" rx="5" ry="3.400" fill="#ff7f9c" opacity=".65"/><ellipse cx="18" cy="${oy + 11}" rx="5" ry="3.400" fill="#ff7f9c" opacity=".65"/>`);
    const oog = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.200"/><g class="oog"><circle cx="${x + 1}" cy="${y + 1}" r="${f(r * .5)}" fill="${INK}"/><circle cx="${f(x + 1 - r * .18)}" cy="${f(y + 1 - r * .2)}" r="${f(r * .18)}" fill="#fff"/></g>`;
    uit.push(ogen === 1 ? oog(0, oy, 12) : ogen === 3 ? oog(-14, oy, 6.500) + oog(14, oy, 6.500) + oog(0, oy - 7, 7.500) : oog(-10, oy, 8) + oog(10, oy, 8));
    const my = oy + (ogen === 1 ? 17 : 14);
    uit.push({ lach: vlak(`M-8 ${my - 2}Q0 ${my + 11} 8 ${my - 2}Z`, '#8a2b3a', 2.2), tand: lijn(`M-9 ${my}Q0 ${my + 7} 9 ${my}`, 2.6) + vlak(`M-3 ${my + 2.500}H3V${my + 9}H-3Z`, '#fff', 1.6), oo: ei(0, my + 1, 4.500, 5.500, '#8a2b3a', 2.2), tong: vlak(`M-8 ${my - 2}Q0 ${my + 9} 8 ${my - 2}Z`, '#8a2b3a', 2.2) + vlak(`M-1 ${my + 2}H6V${my + 9}Q2.500 ${my + 13} -1 ${my + 9}Z`, '#ff8fa3', 1.8), bibber: lijn(`M-9 ${my + 1}l4 -4l4 5l4 -5l4 5l4 -4`, 2.6), snor: vlak(`M0 ${my - 3}Q-6 ${my - 9} -15 ${my - 2}Q-20 ${my + 5} -11 ${my + 4}Q-4 ${my + 5} 0 ${my}Q4 ${my + 5} 11 ${my + 4}Q20 ${my + 5} 15 ${my - 2}Q6 ${my - 9} 0 ${my - 3}Z`, '#6b4a3a', 2), oeps: lijn(`M-6 ${my + 4}Q0 ${my - 3} 6 ${my + 4}`, 2.8) }[mond]);
    if (top === 'pluk') uit.push(lijn(`M-3 ${ty + 4}Q-14 ${ty - 8} -8 ${ty - 14}M2 ${ty + 3}Q1 ${ty - 10} 8 ${ty - 16}M6 ${ty + 5}Q15 ${ty - 4} 17 ${ty - 6}`, 3.6));
    if (top === 'muts') uit.push(vlak(`M-23 ${ty + 13}Q-22 ${ty - 14} 0 ${ty - 14}T23 ${ty + 13}Z`, '#ff5a6e', 2.8) + vlak(`M-26 ${ty + 8}H26V${ty + 17}H-26Z`, '#fff', 2.6) + rond(0, ty - 17, 6.500, '#fff', 2.4));
    if (top === 'wenkbrauw') uit.push(lijn(`M-13 ${oy - 16}Q0 ${oy - 24} 13 ${oy - 16}`, 5));
    if (top === 'poten') uit.push(vlak(`M-26 ${ty + 2}l5 -13l8 11ZM26 ${ty + 2}l-5 -13l-8 11Z`, d, 2.6));
    if (top === 'ring') uit.push(lijn('M-46 -24Q0 -2 46 -36', 10) + lijn('M-46 -24Q0 -2 46 -36', 5, '#ffe08a'));
    if (top === 'kroon') uit.push(vlak(`M-18 ${ty + 6}L-21 ${ty - 14}L-9 ${ty - 4}L0 ${ty - 18}L9 ${ty - 4}L21 ${ty - 14}L18 ${ty + 6}Z`, '#ff9234', 2.8) + rond(0, ty - 1, 3, '#5cc4f5', 1.6));
    if (hoed) { const y = ty + (top === 'muts' ? -14 : top === 'kroon' ? -8 : 5); uit.push(`<g transform="rotate(10 0 ${y})">${vlak(`M-14 ${y}L0 ${y - 32}L14 ${y}Z`, '#38a9f0', 2.8)}${lijn(`M-10 ${y - 8}L7 ${y - 14}M-5 ${y - 20}L4 ${y - 23}`, 3, '#ffe14d')}${rond(0, y - 33, 5, '#ff5a6e', 2.2)}</g>`); }
    return uit.join('');
  }
  // Vastgezet: in een glazen stolp, in een kooi (met kleur) of in het ijs. Class "dicht" verdwijnt als het vriendje vrij is.
  function vriendStuk(s) {
    const n = s.n || 0, S = R.STOLP, koepel = `M${-S + 2} -8V${-S - 6}A${S - 2} ${S - 6} 0 0 1 ${S - 2} ${-S - 6}V-8Z`, voet = `M${-S - 6} -10H${S + 6}V0H${-S - 6}Z`;
    const pop = `<g class="pop"><g transform="translate(0 -9) scale(.86)">${vriend(n, { zit: true })}</g></g>`, los = `<g class="los">${lijn('M-62 -92l-10 -10M0 -112V-126M62 -92l10 -10', 5, '#ffe14d')}<g transform="scale(1.04)">${vriend(n)}</g></g>`;
    let dicht;
    if (s.b === 'ijs') dicht = `<g class="smelt" transform="translate(0 -46)">${ijsblok(`<g transform="translate(0 36) scale(.84)" opacity=".8">${vriend(n, { zit: true })}</g>`)}</g>`;
    else if (s.k !== undefined) { const k = kl(s); dicht = `${schim(koepel)}<path d="${koepel}" fill="#1a1440" opacity=".3"/>${pop}${lijn([-30, -10, 10, 30].map(x => `M${x} -10V${-S - 6 - Math.sqrt(Math.max(0, 1 - (x / S) ** 2)) * (S - 8)}`).join(''), 8)}${lijn([-30, -10, 10, 30].map(x => `M${x} -10V${-S - 6 - Math.sqrt(Math.max(0, 1 - (x / S) ** 2)) * (S - 8)}`).join(''), 3.6, k.l)}<path d="${koepel}" fill="none" stroke="${INK}" stroke-width="9"/><path d="${koepel}" fill="none" stroke="${k.c}" stroke-width="4.500"/>${vlak(voet, k.d)}${rond(0, -6, 11, k.c, 2.6)}${WT().merk(s.k, 0, -6, 5)}`; } else dicht = `${schim(koepel)}<path d="${koepel}" ${GLAS}/>${pop}<path d="${koepel}" fill="#e8faff" opacity=".22"/><path d="${koepel}" fill="none" stroke="${INK}" stroke-width="3.400"/>${lijn(`M${-S + 13} -30V${-S - 6}A${S - 14} ${S - 18} 0 0 1 -14 ${-2 * S + 10}`, 5, '#fff', 'opacity=".9"')}${rond(0, -2 * S - 1, 6, '#ffd23f', 2.6)}${vlak(voet, s.vast ? '#8790bd' : '#ffb52e')}`;
    return { achter: '', voor: zet(s, `<g class="dicht">${dicht}</g>${los}`) };
  }

  // ---------- robot en koe ----------
  const robot = kleur => `<g class="kijkt"><g class="benen">${lijn('M-10 14V25M10 14V25', 9)}${lijn('M-10 14V25M10 14V25', 4, '#9aa3c7')}${ei(-12, 25, 9, 5, '#5d6790', 2.4)}${ei(12, 25, 9, 5, '#5d6790', 2.4)}</g>${lijn('M0 -22V-33', 3.4)}<circle class="lichtje" cx="0" cy="-35" r="4.500" fill="#ff5a6e" stroke="${INK}" stroke-width="2.200"/>${vlak('M-24 -14Q-24 -23 -15 -23H15Q24 -23 24 -14V9Q24 18 15 18H-15Q-24 18 -24 9Z', '#ffc23c')}${vlak('M-17 -11Q-17 -16 -12 -16H14Q19 -16 19 -11V2Q19 7 14 7H-12Q-17 7 -17 2Z', '#26406f', 2.4)}<circle cx="-4" cy="-6" r="4" fill="#8ff0ff"/><circle cx="10" cy="-6" r="4" fill="#8ff0ff"/>${lijn('M-2 1Q3 5 8 1', 2.4, '#8ff0ff')}${kleur === undefined ? rond(-13, 12.5, 2.4, '#fff3c9', 1.6) + rond(-5, 12.5, 2.4, '#ff8a99', 1.6) : `<g>${rond(-12, 12, 7, WT().KLEUREN[kleur % 4].c, 2)}${WT().merk(kleur, -12, 12, 3.2)}</g>`}</g>`;
  const koe = `<circle r="30" fill="${INK}" opacity="0"/><g class="draai">${vlak('M-24 -18L-34 -27L-18 -27ZM24 -18L34 -27L18 -27Z', '#fff3d6', 2.4)}${ei(-28, -11, 8, 5, '#ffb3c8', 2.4, 24)}${ei(28, -11, 8, 5, '#ffb3c8', 2.4, -24)}<circle r="27.500" fill="#fffdf6" stroke="${INK}" stroke-width="3"/><path d="M-26 -8Q-14 -6 -11 -16T-4 -27A27 27 0 0 0 -26 -8ZM12 -24Q8 -12 17 -9T27 0A27 27 0 0 0 12 -24ZM-24 14Q-16 10 -12 18T-6 27A27 27 0 0 1 -24 14Z" fill="#4a4468"/><circle cx="-9" cy="-6" r="4.500" fill="#fff" stroke="${INK}" stroke-width="1.800"/><circle cx="10" cy="-6" r="4.500" fill="#fff" stroke="${INK}" stroke-width="1.800"/><circle cx="-7.500" cy="-5" r="2.200" fill="${INK}"/><circle cx="8.500" cy="-5" r="2.200" fill="${INK}"/>${ei(0, 10, 15, 9.500, '#ffb3c8', 2.6)}<ellipse cx="-5" cy="8" rx="2" ry="2.600" fill="#c45a7c"/><ellipse cx="5" cy="8" rx="2" ry="2.600" fill="#c45a7c"/>${lijn('M-5 14Q0 17 5 14', 2.2, '#c45a7c')}</g>`;
  const bel = r => `<g class="bel"><circle r="${r}" fill="#dff6ff" fill-opacity=".28" stroke="#fff" stroke-width="3.500"/><path d="M${f(-r * .68)} ${f(-r * .3)}A${f(r * .74)} ${f(r * .74)} 0 0 1 ${f(-r * .2)} ${f(-r * .71)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M${f(r * .5)} ${f(r * .56)}A${f(r * .75)} ${f(r * .75)} 0 0 1 ${f(r * .1)} ${f(r * .74)}" fill="none" stroke="#ffb3f0" stroke-width="4" stroke-linecap="round" opacity=".9"/></g>`;

  // ---------- de bever als astronaut ----------
  const bever = stand => `${T.bever(stand)}<circle cx="0" cy="-107" r="56" fill="#dff6ff" fill-opacity=".2" stroke="${INK}" stroke-width="3.500"/><circle cx="0" cy="-107" r="52.500" fill="none" stroke="#fff" stroke-width="3.500" opacity=".85"/><path d="M-41 -120Q-36 -143 -15 -150" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M36 -84Q31 -74 22 -68" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>${vlak('M-36 -64Q0 -46 36 -64L33 -51Q0 -35 -33 -51Z', '#eef1fb')}${rond(-20, -53, 3.4, '#ff5a6e', 2)}${rond(20, -53, 3.4, '#38a9f0', 2)}`;

  // ---------- samen ----------
  const EIGEN = { laser, spiegel, kristal, paneel, ijs, poort, planeet, turbo, omkeer, bubbel, ufo, kussen, vuurwerk, vriend: vriendStuk };
  const deel = s => EIGEN[s.s](s);
  const DOOS = { laser: [-38, -40, 46, 40], spiegel: [-66, -26, 68, 30], kristal: [-36, -42, 38, 44], paneel: [-56, -28, 58, 34], ijs: [-64, -58, 66, 60], poort: [-72, -44, 74, 36], planeet: [-102, -64, 104, 68], turbo: [-46, -56, 52, 60], omkeer: [-48, -48, 52, 54], bubbel: [-58, -26, 60, 62], ufo: [-84, -68, 86, 34], kussen: [-62, -30, 84, 28], vuurwerk: [-38, -56, 40, 52], vriend: [-62, -106, 64, 12] };
  const VOORBEELD = { laser: { h: 0 }, spiegel: { h: -20 }, paneel: { h: -20, k: 0 }, poort: { h: -30, k: 1 }, turbo: { h: 0 }, omkeer: { h: -90, k: 0 }, ufo: { f: 1 }, vuurwerk: { k: 0 }, vriend: { n: 0 }, kussen: { h: 0 } };
  const stopcontact = s => ({ laser: [s.x, s.y], omkeer: [s.x, s.y], vuurwerk: [s.x, s.y + 40], vriend: [s.x, s.y - 6] }[s.s]);
  function omtrek(s) {
    const recht = { spiegel: R.SPIEGEL, paneel: R.PANEEL, poort: R.POORT, kussen: R.KUSSEN }[s.s];
    if (recht) { const c = recht * Math.cos(N.rad(s.h || 0)), z = recht * Math.sin(N.rad(s.h || 0)); return `M${f(s.x - c)} ${f(s.y - z)}L${f(s.x + c)} ${f(s.y + z)}`; }
    if (s.s === 'planeet') return `M${f(s.x - 60)} ${f(s.y)}a60 60 0 1 1 120 0a60 60 0 1 1 -120 0`;
    const [a, b, c, d] = DOOS[s.s].map(v => v * .86), r = 18;
    return `M${f(s.x + a + r)} ${f(s.y + b)}H${f(s.x + c - r)}q${r} 0 ${r} ${r}V${f(s.y + d - r)}q0 ${r} ${-r} ${r}H${f(s.x + a + r)}q${-r} 0 ${-r} ${-r}V${f(s.y + b + r)}q0 ${-r} ${r} ${-r}Z`;
  }

  // Een laserstraal: één pad, drie keer getekend (gloed, kleur, witte kern). Aan het eind van elke straal zit een lichtvlek.
  const straalPad = stralen => stralen.map(q => `M${f(q[0])} ${f(q[1])}L${f(q[2])} ${f(q[3])}`).join(''), vlekPad = stralen => stralen.map(q => `M${f(q[2])} ${f(q[3])}h.1`).join('');
  const licht = '<path class="gloeistraal" fill="none" stroke="#ff2f7a" stroke-width="17" stroke-linecap="round" opacity=".28"/><path class="gloeistraal" fill="none" stroke="#ff3d80" stroke-width="7.500" stroke-linecap="round"/><path class="gloeistraal kern" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/><path class="vlek" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" opacity=".85"/>';
  function zetLicht(g, stralen) {
    const d = straalPad(stralen); if (g.dataset.d === d) return; g.dataset.d = d;
    if (!d) { g.innerHTML = ''; return; } if (!g.firstChild) g.innerHTML = licht;
    g.querySelectorAll('.gloeistraal').forEach(p => p.setAttribute('d', d)); g.querySelector('.vlek').setAttribute('d', vlekPad(stralen));
  }
  function beweeg(vind, X) {
    const elk = (nr, kies, doe) => vind(nr).forEach(g => g.querySelectorAll(kies).forEach(doe));
    for (const u of X.ufos) { const p = f(u.x - u.x0) + ' ' + f(u.y - u.y0); if (u.p !== p) { u.p = p; elk(u.nr, '.vlieg', e => e.setAttribute('transform', `translate(${p})`)); } }
    for (const [nr, t] of X.smelt) elk(nr, '.smelt > *:not(.druppels)', e => { e.style.opacity = f(1 - .55 * t); });
    for (const [nr, t] of X.laad) elk(nr, '.lading', e => e.setAttribute('stroke-dasharray', `${f(t * 100)} 200`));
  }
  return { EIGEN, VRIENDEN, DOOS, VOORBEELD, deel, omtrek, stopcontact, vriend, robot, koe, bel, bever, zetLicht, beweeg, straalPad, ufoTekening };
})();
if (typeof module !== 'undefined') module.exports = RuimteTeken;
