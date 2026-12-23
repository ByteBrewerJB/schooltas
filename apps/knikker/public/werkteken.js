// Knikkerbaan – de tekeningen van de Werkplaats (fase 2). Alles zelf getekend (SVG), in dezelfde stijl als teken.js.
// De maten komen uit werk.js: wat je ziet is precies waar een bal tegenaan komt.
// WerkTeken.deel(s) geeft een stuk in twee lagen. Wat kan bewegen heeft een class (arm, steen, bak, deur, dop ...);
// WerkTeken.beweeg() zet die delen tijdens een rit op hun plek.
'use strict';
const WerkTeken = (() => {
  const W = typeof Werk !== 'undefined' ? Werk : require('./werk.js');
  const N = typeof Natuur !== 'undefined' ? Natuur : require('./natuur.js');
  const T = typeof Teken !== 'undefined' ? Teken : require('./teken.js');
  const RT = () => (typeof RuimteTeken !== 'undefined' ? RuimteTeken : require('./ruimteteken.js')); // de onderdelen van de ruimte (fase 3)
  const ET = () => (typeof EilandTeken !== 'undefined' ? EilandTeken : require('./eilandteken.js')); // en van het Vulkaaneiland (fase 4)
  const { INK, f, lijn, vlak, rond, ei, blok, ster5, STEEN, STAPPEN, VOOR } = T;
  const graden = r => f(r * 180 / Math.PI);
  const KLEUREN = [{ c: '#ff5a6e', d: '#c52b4f', l: '#ffb3bd' }, { c: '#38a9f0', d: '#1a6fae', l: '#b5e1ff' }, { c: '#ffcb2e', d: '#c98a10', l: '#fff0b3' }, { c: '#3ec97a', d: '#1f8f55', l: '#b9f2d0' }, { c: '#a55cf0', d: '#7334b8', l: '#dcc2ff' }]; // paars (4) is er alleen voor het slot in opdracht 75: een kind kiest uit de eerste vier
  const kl = s => KLEUREN[(s.k || 0) % 5];
  const ROOD = { voor: '#f0475f', boven: '#ff9aa6', licht: '#ffd3d8', donker: '#b52742' };
  const op = (v, inhoud) => `<g transform="translate(${v[0]} ${v[1]})">${inhoud}</g>`;
  const zet = (s, inhoud, h) => `<g transform="translate(${f(s.x)} ${f(s.y)})${h ? ` rotate(${f(h)})` : ''}">${inhoud}</g>`;
  const schim = d => `<path class="schim" transform="translate(6 9)" d="${d}"/>`;

  // Elke kleur heeft ook een eigen vorm, voor wie kleuren slecht uit elkaar houdt.
  function merk(k, x, y, r = 8) {
    const vorm = [`M${f(x - r)} ${f(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`, `M${f(x)} ${f(y - r * 1.15)}L${f(x + r * 1.1)} ${f(y + r * .8)}H${f(x - r * 1.1)}Z`, ster5(x, y, r * 1.3, r * .62), `M${f(x - r * .85)} ${f(y - r * .85)}h${f(r * 1.7)}v${f(r * 1.7)}h${f(-r * 1.7)}Z`, `M${f(x)} ${f(y - r * 1.25)}L${f(x + r)} ${f(y)}L${f(x)} ${f(y + r * 1.25)}L${f(x - r)} ${f(y)}Z`][k % 5];
    return `<path d="${vorm}" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  }
  const stekker = (s, x, y) => (s.k === undefined ? '' : `<g>${rond(x, y, 12.5, kl(s).c, 2.6)}${merk(s.k, x, y, 5.2)}</g>`);

  // ---------- de onderdelen ----------
  function wip(s, a = (s.f || 1) * W.WIPHOEK) {
    const L = W.WIP, p = blok(`M${-L - 4} ${-W.LIP}L${-L} 0H${L}L${L + 4} ${-W.LIP}`, s.vast ? STEEN : ROOD, 14);
    const arm = laag => `<g class="arm" transform="rotate(${graden(a)})">${laag}</g>`;
    const poot = 'M-30 58Q-10 40 -5 0H5Q10 40 30 58Z';
    return {
      achter: zet(s, schim(poot) + vlak(poot, '#c98410') + op([-2, 3], vlak(poot, '#ffc23c') + lijn('M-16 50Q-5 34 -1 14', 3, '#fff0b8')) + arm(p.achter)),
      voor: zet(s, arm(p.voor + op(VOOR, lijn('M-70 0H-34M34 0H70', 3, '#fff', 'opacity=".55"'))) + op(VOOR, rond(0, 0, 9, '#ffd23f', 2.8) + rond(0, 0, 3, INK, 0))),
    };
  }
  const OGEN = [[1, 2], [2, 3], [3, 1], [2, 2], [1, 3]];
  function domino(s) {
    const b = blok(`M${f(s.x - W.RIJ)} ${f(s.y)}H${f(s.x + W.RIJ)}`, s.vast ? STEEN : T.HOUT);
    const plek = { 1: [[0, 0]], 2: [[0, -6], [0, 6]], 3: [[0, -8], [0, 0], [0, 8]] };
    const steen = j => {
      const x = s.x + (j - (W.STENEN - 1) / 2) * W.TUSSEN, h = W.STEEN, c = T.TONEN[(j + 3) % 6];
      return `<g transform="translate(${f(x)} ${f(s.y - N.DIK)})"><g class="steen"><path d="M-3 ${-h - 6}h14v${h}h-5v5h-9z" fill="#cfd4ea" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><rect x="-7" y="${-h}" width="13" height="${h}" rx="3" fill="#fffdf6" stroke="${INK}" stroke-width="2.8"/><path d="M-6 ${-h / 2}H5" stroke="${INK}" stroke-width="1.8"/>${[[-h * .75, 0], [-h * .25, 1]].map(([y, i]) => plek[OGEN[j][i]].map(([dx, dy]) => `<circle cx="${-.5 + dx}" cy="${f(y + dy)}" r="2.9" fill="${c}"/>`).join('')).join('')}</g></g>`;
    };
    return { achter: b.achter + b.voor + Array.from({ length: W.STENEN }, (_, j) => steen(j)).join(''), voor: '' };
  }
  function band(s) {
    const L = W.BAND, d = W.BANDDIK, pad = `M${-L} ${-d}H${L}A${d} ${d} 0 0 1 ${L} ${d}H${-L}A${d} ${d} 0 0 1 ${-L} ${-d}Z`, kant = s.f || 1;
    const rol = x => `<g transform="translate(${x} 0)">${rond(0, 0, 9.5, '#dfe4f7', 2.4)}<g class="rol"><path d="M-6 0H6M0 -6V6" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g></g>`;
    const pijl = Array.from({ length: 9 }, (_, i) => `M${-96 + i * 24 - 4 * kant} -5l${7 * kant} 5l${-7 * kant} 5`).join('');
    return {
      achter: zet(s, schim(pad) + STAPPEN.slice(0, 3).map(v => op(v, vlak(pad, '#3d3a5c'))).join('')),
      voor: zet(s, op(VOOR, vlak(pad, s.vast ? '#6d759c' : '#4b4878') + `<g class="pijlen"><path d="${pijl}" fill="none" stroke="#ffd23f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>` + rol(-L) + rol(L) + stekker(s, 0, 0))),
    };
  }
  const touw = (s, q) => { const y = s.y - W.HEF - 85, r = 20; return `M${f(s.x - W.KATROL)} ${f(s.y + q - 62)}V${f(y)}A${r} ${r} 0 0 1 ${f(s.x - W.KATROL + r)} ${f(y - r)}H${f(s.x + W.KATROL - r)}A${r} ${r} 0 0 1 ${f(s.x + W.KATROL)} ${f(y)}V${f(s.y - q - 62)}`; };
  function katrol(s, q = -(s.f || 1) * W.HEF) {
    const y = s.y - W.HEF - 85, balk = blok(`M${f(s.x - W.KATROL - 22)} ${f(y - 6)}H${f(s.x + W.KATROL + 22)}`, s.vast ? STEEN : T.HOUT, 18);
    const bak = kant => {
      const b = W.BAK, p = blok(`M${-b} -25V0H${b}V-25`, s.vast ? STEEN : T.TURKOOIS, 12), hang = `M${-b} -26L0 -62L${b} -26`;
      return [`<g class="bak bak${kant < 0 ? 0 : 1}" transform="translate(${f(s.x + kant * W.KATROL)} ${f(s.y - kant * q)})">${lijn(hang, 5)}${lijn(hang, 2, '#ffe2a8')}<g class="kiep">${p.achter}</g></g>`, `<g class="bak bak${kant < 0 ? 0 : 1}" transform="translate(${f(s.x + kant * W.KATROL)} ${f(s.y - kant * q)})"><g class="kiep">${p.voor}</g></g>`];
    };
    const wiel = x => `<g transform="translate(${f(x)} ${f(y)})">${rond(0, 0, 20, '#ffd23f')}${rond(0, 0, 12, '#fff3c9', 2)}<g class="wiel"><path d="M-9 0H9M0 -9V9" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>${rond(0, 0, 4, INK, 0)}</g>`;
    const l = bak(-1), r = bak(1), t = touw(s, q);
    return {
      achter: balk.achter + balk.voor + `<path class="touw" d="${t}" fill="none" stroke="${INK}" stroke-width="6"/><path class="touw" d="${t}" fill="none" stroke="#e9b872" stroke-width="2.6"/>` + wiel(s.x - W.KATROL) + wiel(s.x + W.KATROL) + l[0] + r[0],
      voor: l[1] + r[1],
    };
  }
  function kanon(s) {
    const loop = 'M-24 -26Q-38 0 -24 26L66 21V-21Z', c = s.vast ? '#7d87b5' : '#8d63e8', d = s.vast ? '#626a97' : '#6841bd';
    const wiel = `${rond(0, 32, 21, '#e8994a')}${lijn('M0 13V51M-19 32H19M-13 19L13 45M13 19L-13 45', 3, '#bd7430')}${rond(0, 32, 21, 'none')}${rond(0, 32, 6, '#ffd23f', 2.4)}`;
    return {
      achter: zet(s, `<ellipse class="schim" cx="8" cy="44" rx="40" ry="16"/>`) + zet(s, `<g class="loop">${op([4, -6], vlak(loop, d))}</g>`, s.h),
      voor: zet(s, `<g class="loop">${vlak(loop, c)}${vlak('M58 -27H78Q83 0 78 27H58Q63 0 58 -27Z', '#ffd23f')}<ellipse cx="78" cy="0" rx="7" ry="21" fill="#2f2650" stroke="${INK}" stroke-width="3"/>${lijn('M-14 -15L48 -13', 5, '#fff', 'opacity=".45"')}<path d="${ster5(12, 0, 13, 6)}" fill="#fff3d6" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>${lijn('M-31 0q-12 -4 -14 -14', 3.4, '#fff3d6')}<circle class="lontvuur" cx="-45" cy="-15" r="7" fill="#ffb52e"/></g>`, s.h) + zet(s, wiel),
    };
  }
  // De opening van een buis; de glazen buis ertussen tekent buizen().
  function buis(s) {
    const k = kl(s), mond = 'M-34 -27H6V27H-34Z';
    return {
      achter: zet(s, `${schim(mond)}${op([3, -5], vlak(mond, k.d))}${vlak(mond, k.c)}<ellipse cx="6" cy="0" rx="12" ry="31" fill="#2f2650" stroke="${INK}" stroke-width="3"/>`, s.h),
      voor: zet(s, `<path d="M6 -31A12 31 0 0 0 6 31" fill="none" stroke="${INK}" stroke-width="9"/><path d="M6 -31A12 31 0 0 0 6 31" fill="none" stroke="${k.l}" stroke-width="4"/>${vlak('M-34 -27H-8Q-15 0 -8 27H-34Z', k.c)}${lijn('M-28 -17H-16', 4, '#fff', 'opacity=".7"')}`, s.h) + merk(s.k || 0, s.x - 18 * Math.cos(N.rad(s.h)), s.y - 18 * Math.sin(N.rad(s.h)), 7),
    };
  }
  function magneet(s) {
    const c = s.vast ? '#8790bd' : '#f0475f', hoef = 'M-26 22V-2A26 26 0 0 1 26 -2V22H9V-2A9 9 0 0 0 -9 -2V22Z';
    return {
      achter: zet(s, `<g class="veldlijn">${[60, 100, 140].map(r => `<circle r="${r}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round" opacity=".7"/>`).join('')}</g>${schim(hoef)}${op([3, -5], vlak(hoef, '#a8233f'))}`),
      voor: zet(s, `${vlak(hoef, c)}${vlak('M-26 10H-9V24H-26ZM9 10H26V24H9Z', '#eef1fb')}${lijn('M-18 -8Q-14 -19 -4 -21', 4, '#fff', 'opacity=".6"')}${stekker(s, 0, 2)}`),
    };
  }
  function cactus(s) {
    const lijf = 'M-16 24V-34A16 16 0 0 1 16 -34V24Z', arm = 'M-14 -6H-26Q-31 -6 -31 -12V-22M14 4H26Q31 4 31 -2V-14', pot = 'M-24 18H24L19 48H-19Z';
    return {
      achter: zet(s, `${schim(pot)}${lijn(arm, 17)}${lijn(arm, 11, '#3ec97a')}${vlak(lijf, '#3ec97a')}<path d="M4 -47Q14 -46 14 -34V20H6Q10 -20 4 -47Z" fill="#23915a" opacity=".5"/>
        ${lijn('M-16 -28l-8 -4M-16 -12l-8 2M16 -26l8 -4M16 -14l8 1M-6 -50l-3 -8M7 -50l3 -8M-31 -26l-6 -5M31 -18l6 -5M-31 -16l-8 1M31 -8l8 1', 2.4)}
        <circle cx="-6" cy="-24" r="2.8" fill="${INK}"/><circle cx="7" cy="-24" r="2.8" fill="${INK}"/>${lijn('M-4 -15q4.500 4 9 0', 2.4)}<ellipse cx="-10" cy="-17" rx="3" ry="2" fill="#ff8fa3"/><ellipse cx="11" cy="-17" rx="3" ry="2" fill="#ff8fa3"/>`),
      voor: zet(s, `${vlak(pot, '#e0784a')}${vlak('M-28 14H28V25H-28Z', '#f59a68')}${lijn('M-13 32L-11 42', 3.4, '#ffc9a8')}${[0, 72, 144, 216, 288].map(a => `<ellipse transform="translate(0 -52) rotate(${a})" cx="0" cy="-6" rx="4" ry="6" fill="#ff7fb0" stroke="${INK}" stroke-width="1.6"/>`).join('')}${rond(0, -52, 3.4, '#ffd23f', 1.6)}`),
    };
  }
  function knop(s) {
    const k = kl(s);
    return {
      achter: zet(s, `<g class="dop"><path d="M-22 0V-7Q-22 -20 0 -20T22 -7V0Z" transform="translate(3 -5)" fill="${k.d}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`, s.h),
      voor: zet(s, `<g class="dop">${vlak('M-23 0V-6Q-23 -19 0 -19T23 -6V0Z', k.c)}${lijn('M-14 -9Q-10 -14 -2 -14', 3.4, '#fff', 'opacity=".75"')}</g>${vlak('M-34 -2H34Q38 -2 38 3T34 9H-34Q-38 9 -38 3T-34 -2Z', '#dfe4f7')}${rond(-28, 3.5, 2, INK, 0)}${rond(28, 3.5, 2, INK, 0)}`, s.h) + merk(s.k || 0, s.x + 8 * Math.sin(N.rad(s.h || 0)), s.y - 8 * Math.cos(N.rad(s.h || 0)), 5),
    };
  }
  function luik(s) {
    const k = kl(s), L = W.LUIK, b = blok(`M0 0H${2 * L}`, { voor: k.c, boven: k.l, licht: '#fff', donker: k.d }, 16);
    const deur = i => `<g transform="translate(${-L} 0)"><g class="deur">${i}</g></g>`;
    const strepen = Array.from({ length: 5 }, (_, i) => `M${20 + i * 24} 5l7 -10`).join('');
    return { achter: zet(s, deur(b.achter), s.h), voor: zet(s, deur(b.voor + op(VOOR, lijn(strepen, 5, '#fff', 'opacity=".75"'))) + op([-L - 3, 5], rond(0, 0, 9.5, '#dfe4f7', 2.8) + rond(0, 0, 3, INK, 0)), s.h) + op(VOOR, merk(s.k || 0, s.x, s.y, 6.5)) };
  }
  function raket(s) {
    const k = kl(s), romp = 'M0 -128Q30 -98 26 -46L20 -18H-20L-26 -46Q-30 -98 0 -128Z';
    return {
      achter: zet(s, `${schim(romp)}${vlak('M-44 0H44L36 -10H-36Z', '#9aa3c7')}`) + zet(s, `<g class="raketlijf"><g class="vlam"><path d="M-15 -14Q-24 20 0 52Q24 20 15 -14Z" fill="#ff8a3d" stroke="${INK}" stroke-width="3"/><path d="M-8 -12Q-11 10 0 28Q11 10 8 -12Z" fill="#ffe98a"/></g>${vlak('M-24 -52Q-48 -36 -42 -8L-20 -22ZM24 -52Q48 -36 42 -8L20 -22Z', k.d)}${vlak('M-11 -20H11L15 -8H-15Z', '#6b7399')}${vlak(romp, '#fffdf6')}<path d="M8 -119Q30 -96 26 -46L20 -18H8Q20 -70 8 -119Z" fill="#c6cdec" opacity=".75"/>${vlak('M0 -128Q17 -111 23 -88H-23Q-17 -111 0 -128Z', k.c)}${rond(0, -62, 13.5, '#dfe4f7')}${rond(0, -62, 9, '#5cc4f5', 2.4)}${lijn('M-5 -65q2 -4 5 -4', 2.6, '#fff')}${merk(s.k || 0, 0, -34, 7)}</g>`),
      voor: '',
    };
  }
  function lamp(s) {
    return {
      achter: zet(s, `<circle class="gloei" r="92" fill="url(#kbGloei)"/>${lijn('M0 -40V-74', 4)}${rond(0, -76, 5, '#9aa3c7', 2.4)}${vlak('M-24 6A26 26 0 1 1 24 6Q15 16 13 26H-13Q-15 16 -24 6Z', '#f2f5ff', 3, 'transform="rotate(180)"')}`),
      voor: zet(s, `<path class="bol" d="M-24 -6A26 26 0 1 0 24 -6Q15 -16 13 -26H-13Q-15 -16 -24 -6Z" fill="#eaf1ff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${lijn('M-8 -20L-5 2L0 -7L5 2L8 -20', 2.4, '#8a91b8', 'class="draadje"')}${lijn('M-14 12Q-19 4 -15 -4', 4, '#fff')}${vlak('M-14 -42H14V-24H-14Z', kl(s).c)}${lijn('M-14 -36H14M-14 -30H14', 2, INK, 'opacity=".4"')}${merk(s.k || 0, 0, -48, 5.4)}`),
    };
  }
  function egel(s) {
    const bed = blok(`M${f(s.x - 52)} ${f(s.y - 9)}H${f(s.x + 52)}`, T.TURKOOIS, 18), hoofd = blok(`M${f(s.x - 58)} ${f(s.y - 5)}V${f(s.y - 42)}`, T.TURKOOIS, 9), voet = blok(`M${f(s.x + 58)} ${f(s.y - 5)}V${f(s.y - 26)}`, T.TURKOOIS, 9);
    const stekels = (cx, cy, r, van, tot, n) => 'M' + Array.from({ length: n * 2 + 1 }, (_, i) => { const a = N.rad(van + (tot - van) * i / (n * 2)), q = i % 2 ? r + 9 : r; return f(cx + q * Math.cos(a)) + ' ' + f(cy + q * Math.sin(a)); }).join('L') + 'Z';
    const kop = (x, y, wakker) => `${vlak(stekels(x, y, 21, 130, 385, 9), '#7a5240')}${ei(x + 2, y + 3, 16, 14, '#f4cfa4', 2.6)}${wakker ? `<circle cx="${x - 3}" cy="${y}" r="3.4" fill="${INK}"/><circle cx="${x + 9}" cy="${y}" r="3.4" fill="${INK}"/><circle cx="${x - 2}" cy="${y - 1.4}" r="1.2" fill="#fff"/><circle cx="${x + 10}" cy="${y - 1.4}" r="1.2" fill="#fff"/>${vlak(`M${x - 3} ${y + 7}Q${x + 3} ${y + 15} ${x + 9} ${y + 7}Z`, '#8a2b3a', 2)}` : lijn(`M${x - 7} ${y}q3.500 3.500 7 0M${x + 5} ${y}q3.500 3.500 7 0M${x} ${y + 9}q3 2.500 6 0`, 2.4)}${ei(x + 3, y + 4.5, 3.6, 2.8, INK, 0)}<ellipse cx="${x - 8}" cy="${y + 7}" rx="3.4" ry="2.300" fill="#f08a78" opacity=".7"/><ellipse cx="${x + 14}" cy="${y + 7}" rx="3" ry="2.300" fill="#f08a78" opacity=".7"/>`;
    const z = (x, y, g, i) => `<path class="zzz" style="animation-delay:${-i * .7}s" transform="translate(${x} ${y}) scale(${g})" d="M-6 -6H6L-6 6H6" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    return {
      achter: hoofd.achter + hoofd.voor + bed.achter + zet(s, `${ei(-38, -26, 19, 10, '#fff', 2.8)}<g class="slaapt">${kop(-28, -34, false)}${vlak('M-14 -18Q-10 -46 18 -44T54 -18Z', '#ff9fb5')}${lijn('M4 -38Q2 -26 6 -19M26 -41Q24 -28 28 -19M44 -33Q42 -26 45 -19', 3, '#fff', 'opacity=".8"')}${z(-6, -70, 1, 0)}${z(12, -86, .8, 1)}${z(26, -99, .6, 2)}</g><g class="wakker">${lijn('M-22 -50L-36 -68M14 -50L30 -70', 8)}${lijn('M-22 -50L-36 -68M14 -50L30 -70', 4, '#f4cfa4')}${ei(-4, -36, 19, 22, '#f4cfa4', 2.8)}${kop(-4, -64, true)}${vlak('M-30 -18Q-26 -34 4 -33T54 -18Z', '#ff9fb5')}</g>`),
      voor: bed.voor + voet.achter + voet.voor,
    };
  }
  function emmer(s) {
    const e = T.emmerVoor(s.x, s.y);
    return { achter: T.emmerAchter(s.x, s.y), voor: s.b ? e.replace(/<path d="[^"]*" fill="#ffd23f"[^>]*>/, `<circle cx="4" cy="-42" r="27" fill="#fff" stroke="${INK}" stroke-width="3"/>${`<g transform="translate(4 -42) scale(.82)">${bol(s.b)}</g>`}`) : e };
  }

  // ---------- ballen ----------
  function bol(b, kleur = 0) {
    if (b === 'robot') return RT().robot();
    if (b === 'koe') return RT().koe;
    if (ET().BOL[b]) return ET().BOL[b];
    if (b === 'kogel') return `<circle r="20.6" fill="#5a6080" stroke="${INK}" stroke-width="2.8"/><g class="draai"><path d="M-12 -7a14 14 0 0 1 8 -7M9 12a15 15 0 0 0 6 -8" stroke="#8b92b8" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="0" cy="0" r="4.500" fill="#3c4160"/></g><circle r="19.5" fill="url(#kbGlas)"/><ellipse cx="-7" cy="-9" rx="6" ry="3.8" transform="rotate(-38 -7 -9)" fill="#fff" opacity=".9"/>`;
    if (b === 'stuiter') return `<circle r="18.8" fill="#ff8a3d" stroke="${INK}" stroke-width="2.8"/><g class="draai"><path d="M-18.500 0Q0 -9 18.500 0M0 -18.500Q9 0 0 18.500" stroke="#fff" stroke-width="4.500" fill="none"/><circle r="4" fill="#ffd23f"/></g><circle r="18" fill="url(#kbGlas)" opacity=".8"/><ellipse cx="-6" cy="-9" rx="5" ry="3" transform="rotate(-38 -6 -9)" fill="#fff" opacity=".85"/>`;
    if (b === 'ballon' || b === 'post') {
      const c = b === 'post' ? '#5bbcf5' : ['#ff5a6e', '#ffb52e', '#a874f0', '#3ec97a'][kleur % 4];
      return `${b === 'post' ? `${lijn('M0 34L-13 44M0 34L13 44', 2)}<g transform="translate(0 54)">${T.knikker(0, 0, 0, 1)}</g>${lijn('M-19 50Q0 80 19 50', 3)}` : lijn('M0 34q7 8 0 16t0 16', 2.4)}<path d="M-6 38L0 30L6 38Z" fill="${c}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M0 32Q-29 16 -29 -4A29 28 0 0 1 29 -4Q29 16 0 32Z" fill="${c}" stroke="${INK}" stroke-width="2.8"/><path d="M8 -30Q26 -22 26 -3Q26 14 5 27Q20 0 8 -30Z" fill="${INK}" opacity=".14"/><ellipse cx="-12" cy="-14" rx="6" ry="9.500" transform="rotate(28 -12 -14)" fill="#fff" opacity=".8"/>`;
    }
    const m = T.knikker(0, 0, 0, kleur); return m.replace(/^<g class="knikker"[^>]*>/, '').replace(/<\/g>$/, '');
  }
  const bal = s => ({ achter: '', voor: zet(s, s.b === 'robot' ? `<g transform="scale(${s.f || 1} 1)">${RT().robot(s.k)}</g>` : bol(s.b, s.kleur || 0)) });

  // ---------- snoeren en buizen: die lopen achter alles langs ----------
  const stopcontact = s => ({ luik: [s.x, s.y], raket: [s.x, s.y - 14], lamp: [s.x, s.y - 40], band: [s.x, s.y + 6], wind: [s.x, s.y], magneet: [s.x, s.y] }[s.s] || RT().stopcontact(s));
  function snoer(a, b, k) {
    const [x1, y1] = [a.x, a.y], [x2, y2] = b, hang = Math.min(150, 40 + Math.hypot(x2 - x1, y2 - y1) * .22), c = KLEUREN[k % 5];
    const d = `M${f(x1)} ${f(y1)}C${f(x1 + (x2 - x1) * .25)} ${f(Math.max(y1, y2) + hang * .6)} ${f(x1 + (x2 - x1) * .75)} ${f(Math.max(y1, y2) + hang * .6)} ${f(x2)} ${f(y2)}`;
    return `<g class="snoer" data-kleur="${k}">${lijn(d, 7.5)}${lijn(d, 3.8, c.c)}${lijn(d, 3.8, '#fff', 'class="stroom" stroke-dasharray="3 22"')}</g>`;
  }
  // De weg van een bal door een glazen buis: een gladde bocht van opening naar opening.
  function buisPad(a, b) {
    const d = Math.max(90, Math.hypot(b.x - a.x, b.y - a.y) * .42), r = N.rad;
    return [[a.x, a.y], [a.x - d * Math.cos(r(a.h)), a.y - d * Math.sin(r(a.h))], [b.x - d * Math.cos(r(b.h)), b.y - d * Math.sin(r(b.h))], [b.x, b.y]];
  }
  const opBuis = (p, t) => { const u = 1 - t, m = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(i => m.reduce((s, q, j) => s + q * p[j][i], 0)); };
  function achtergrond(stukken) {
    let uit = '';
    const buizen = stukken.filter(s => s.s === 'buis');
    for (const k of [0, 1, 2, 3]) {
      const maten = buizen.filter(s => (s.k || 0) === k);
      maten.forEach((a, i) => { if (maten.length < 2 || (maten.length === 2 && i)) return; const p = buisPad(a, maten[(i + 1) % maten.length]).map(q => q.map(f).join(' ')), d = `M${p[0]}C${p.slice(1).join(' ')}`; uit += `<g class="glasbuis">${lijn(d, 50, INK, 'opacity=".34"')}${lijn(d, 44, '#f3fbff', 'opacity=".78"')}${lijn(d, 34, KLEUREN[k].l, 'opacity=".5"')}<g transform="translate(-9 -9)">${lijn(d, 5, '#fff', 'opacity=".9"')}</g></g>`; });
    }
    for (const a of stukken.filter(s => s.s === 'knop' || s.s === 'paneel')) for (const b of stukken) if (stopcontact(b) && (b.k === undefined ? ['luik', 'raket', 'lamp', 'omkeer', 'vuurwerk'].includes(b.s) ? 0 : -1 : b.k) === (a.k || 0)) uit += snoer(a, stopcontact(b), a.k || 0);
    return uit + ET().snoeren(stukken, snoer);
  }

  // ---------- bewegen ----------
  // el = alle groepjes met data-nr van dit bord; r = de rit
  function beweeg(vind, r, stukken) {
    const elk = (nr, kies, doe) => vind(nr).forEach(g => g.querySelectorAll(kies).forEach(doe));
    for (const l of r.lijven) {
      if (l.vorig === l.a) continue; l.vorig = l.a; const h = `rotate(${graden(l.a)})`;
      if (l.t === 'steen') vind(l.nr).forEach(g => { const e = g.querySelectorAll('.steen')[l.j]; if (e) e.setAttribute('transform', h); });
      else elk(l.nr, l.t === 'wip' ? '.arm' : '.rad', e => e.setAttribute('transform', h));
    }
    for (const l of r.liften) {
      if (l.vorig === l.q && l.vk === l.kiep) continue; l.vorig = l.q; l.vk = l.kiep; const s = stukken[l.nr], t = touw(s, l.q);
      elk(l.nr, '.touw', e => e.setAttribute('d', t)); elk(l.nr, '.wiel', e => e.setAttribute('transform', `rotate(${f(-l.q * 3)})`));
      for (const kant of [-1, 1]) elk(l.nr, '.bak' + (kant < 0 ? 0 : 1), e => { const q = -kant * l.q; e.setAttribute('transform', `translate(${f(s.x + kant * W.KATROL)} ${f(s.y + q)})`); e.querySelectorAll('.kiep').forEach(k => k.setAttribute('transform', `rotate(${q < 0 ? graden(W.KIEP * kant * l.kiep) : 0})`)); });
    }
    for (const [nr, t] of r.open) elk(nr, '.deur', e => e.setAttribute('transform', `rotate(${f(100 * t * (2 - t))})`));
  }

  // ---------- voor op een knop, en om iets heen ----------
  // Een ventilator met een kleur hoort bij een knop: dan krijgt hij een stekker in die kleur.
  const wind = s => { const d = T.deel(s); return { achter: d.achter, voor: d.voor + stekker(s, s.x, s.y) }; };
  // De bever met zijn uitvindersbril
  const bever = stand => T.bever(stand) + lijn('M-37 -124Q0 -139 37 -124', 6) + [-15, 15].map(x => rond(x, -134, 12.5, '#d9964a') + rond(x, -134, 8, '#bdeaff', 2.2) + lijn(`M${x - 4} -137q2 -4 6 -4`, 2.2, '#fff')).join('') + lijn('M-3 -134H3', 4);
  const EIGEN = { wind, wip, domino, band, katrol, kanon, buis, magneet, cactus, knop, luik, raket, lamp, egel, emmer, bal };
  const deel = s => (EIGEN[s.s] ? EIGEN[s.s](s) : RT().EIGEN[s.s] ? RT().deel(s) : ET().EIGEN[s.s] ? ET().deel(s) : T.deel(s));
  const stuk = s => { const d = deel(s); return d.achter + d.voor; };
  // Hoe groot is iets? [links, boven, rechts, onder] vanaf het midden. Voor de icoontjes en de lichte rand.
  const DOOS = { wip: [-150, -92, 150, 78], domino: [-112, -94, 112, 26], band: [-146, -38, 146, 34], katrol: [-190, -218, 190, 120], kanon: [-62, -52, 98, 66], buis: [-48, -44, 34, 44], magneet: [-40, -42, 42, 40], cactus: [-48, -74, 48, 60], knop: [-48, -36, 48, 22], luik: [-88, -26, 82, 26], raket: [-54, -138, 58, 16], lamp: [-40, -90, 42, 40], egel: [-76, -112, 80, 18], emmer: [-78, -190, 82, 10] };
  const VOORBEELD = { wip: { f: -1 }, band: { f: 1 }, katrol: { f: 1 }, kanon: { h: -38 }, buis: { h: -35, k: 1 }, knop: { h: 0, k: 0 }, luik: { h: 0, k: 0 }, raket: { k: 1 }, lamp: { k: 2 } };
  const BALDOOS = { knikker: [-26, -26, 28, 30], kogel: [-30, -30, 32, 34], stuiter: [-28, -28, 30, 32], ballon: [-40, -40, 42, 76], post: [-40, -40, 42, 82], robot: [-36, -44, 38, 36], koe: [-38, -38, 40, 38], hart: [-34, -34, 36, 36] };
  function icoon(soort, extra) {
    if (BALDOOS[soort] || ET().BOL[soort]) { const [a, b, c, d] = BALDOOS[soort] || BALDOOS.knikker; return `<svg class="ding" viewBox="${a} ${b} ${c - a} ${d - b}" aria-hidden="true">${bol(soort, 0)}</svg>`; }
    if (ET().EIGEN[soort]) return ET().icoon(soort, extra);
    const doos = DOOS[soort] || RT().DOOS[soort]; if (!doos) return T.icoon(soort);
    const [a, b, c, d] = doos;
    return `<svg class="ding" viewBox="${a} ${b} ${c - a} ${d - b}" aria-hidden="true">${stuk({ s: soort, x: 0, y: 0, ...(VOORBEELD[soort] || RT().VOORBEELD[soort]), ...extra })}</svg>`;
  }
  function omtrek(s) {
    if (RT().EIGEN[s.s]) return RT().omtrek(s);
    if (ET().EIGEN[s.s]) return ET().omtrek(s);
    if (s.s === 'wip') { const c = W.WIP * Math.cos(W.WIPHOEK), z = W.WIP * Math.sin(W.WIPHOEK) * (s.f || 1); return `M${f(s.x - c)} ${f(s.y - z)}L${f(s.x + c)} ${f(s.y + z)}M${f(s.x)} ${f(s.y)}V${f(s.y + 50)}`; }
    if (s.s === 'domino') return `M${f(s.x - W.RIJ)} ${f(s.y)}H${f(s.x + W.RIJ)}V${f(s.y - W.STEEN)}H${f(s.x - W.RIJ)}Z`;
    if (s.s === 'band') return `M${f(s.x - W.BAND)} ${f(s.y)}H${f(s.x + W.BAND)}`;
    if (s.s === 'luik' || s.s === 'knop') { const l = s.s === 'luik' ? W.LUIK : 30, c = l * Math.cos(N.rad(s.h || 0)), z = l * Math.sin(N.rad(s.h || 0)); return `M${f(s.x - c)} ${f(s.y - z)}L${f(s.x + c)} ${f(s.y + z)}`; }
    if (s.s === 'bal') { const r = W.BAL[s.b].r; return `M${f(s.x - r)} ${f(s.y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`; }
    if (DOOS[s.s]) { const [a, b, c, d] = DOOS[s.s].map(v => v * .8), r = 16; return `M${f(s.x + a + r)} ${f(s.y + b)}H${f(s.x + c - r)}q${r} 0 ${r} ${r}V${f(s.y + d - r)}q0 ${r} ${-r} ${r}H${f(s.x + a + r)}q${-r} 0 ${-r} ${-r}V${f(s.y + b + r)}q0 ${-r} ${r} ${-r}Z`; }
    return T.omtrek(s);
  }
  const smal = s => !!DOOS[s.s] && !['wip', 'band', 'luik', 'knop'].includes(s.s) || s.s === 'bal' || s.s === 'bel' || s.s === 'wind' || (!!RT().DOOS[s.s] && !['spiegel', 'paneel', 'kussen'].includes(s.s)) || (!!ET().EIGEN[s.s] && ET().smal(s));
  const gloed = s => lijn(omtrek(s), smal(s) ? 14 : 38, '#fff', 'opacity=".85"') + lijn(omtrek(s), smal(s) ? 8 : 30, '#ffe14d', 'opacity=".95"');
  // De hint laat het stuk zelf zien, doorzichtig: met zoveel soorten zegt een stippellijn alleen niet genoeg.
  const hint = s => `<g class="hint"><g opacity=".5">${stuk(s)}</g>${lijn(omtrek(s), 5, '#ff2f6a', 'stroke-dasharray="1 13"')}</g>`;

  const verlopen = '<defs><radialGradient id="kbGloei"><stop offset="0" stop-color="#fff3a8" stop-opacity=".95"/><stop offset=".45" stop-color="#ffe14d" stop-opacity=".5"/><stop offset="1" stop-color="#ffe14d" stop-opacity="0"/></radialGradient></defs>';
  function bordje({ stukken = [], eiland }, kleuren = ['#dff0ee', '#c9e2df']) {
    const d = stukken.map(deel), M = W.maat(eiland);
    return `<svg class="bordje" viewBox="0 0 ${M.B} ${M.H}" aria-hidden="true"><rect width="${M.B}" height="${M.H}" fill="${kleuren[0]}"/><path d="M0 ${M.GROND}H${M.B}V${M.H}H0Z" fill="${kleuren[2] || '#c98a50'}"/>${achtergrond(stukken)}${d.map(q => q.achter).join('')}${d.map(q => q.voor).join('')}</svg>`;
  }
  return { KLEUREN, DOOS, bever, deel, stuk, icoon, bol, bal, gloed, hint, omtrek, merk, achtergrond, buisPad, opBuis, beweeg, bordje, verlopen };
})();
if (typeof module !== 'undefined') module.exports = WerkTeken;
