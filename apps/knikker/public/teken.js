// Knikkerbaan – de tekeningen. Alles zelf getekend (SVG), geen plaatjes van buiten.
// De maten komen uit natuur.js: wat je ziet is precies waar de knikker tegenaan rolt.
// Teken.deel(s) geeft een onderdeel in twee lagen (achter en voor de knikker), Teken.icoon(soort) hetzelfde ding
// voor op een knop, Teken.bever(stand) de bever. Het bos eromheen staat in bos.js.
'use strict';
const Teken = (() => {
  const N = typeof Natuur !== 'undefined' ? Natuur : require('./natuur.js');
  const INK = '#262143';
  const TONEN = ['#ff5a6e', '#ff9b3d', '#ffd23f', '#3ec97a', '#38a9f0', '#a874f0'];
  const KNIKKERS = [['#2f9bff', '#fff', '#ffd23f'], ['#ff5470', '#fff', '#ffb43d'], ['#2fc98a', '#fff', '#fff27a'], ['#9b6bff', '#fff', '#5ee6e0'], ['#ff9234', '#fff', '#ff4f7b'], ['#20c4d6', '#fff', '#ff6fb0']];
  const f = n => Math.round(n * 10) / 10;
  const lijn = (d, w = 3, c = INK, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const vlak = (d, c, w = 3, x = '') => `<path d="${d}" fill="${c}"${w ? ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''} ${x}/>`;
  const rond = (x, y, r, c, w = 3) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
  const ei = (x, y, rx, ry, c, w = 3, a = 0) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${rx}" ry="${ry}" fill="${c}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}${a ? ` transform="rotate(${a} ${f(x)} ${f(y)})"` : ''}/>`;
  const SCHADUW = 'translate(6 10)';
  const ster5 = (x, y, r1, r2) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * Math.PI / 180, r = i % 2 ? r2 : r1; return f(x + r * Math.cos(a)) + ' ' + f(y + r * Math.sin(a)); }).join('L') + 'Z';

  // ---------- onderdelen ----------
  // Elk onderdeel is een dik blok dat schuin naar achteren loopt. De knikker rolt over het midden van dat blok.
  // Daarom bestaat een onderdeel uit twee lagen: achter(s) komt onder de knikker, voor(s) eroverheen.
  const VOOR = [-3, 5], ACHTER = [4, -7];
  const STAPPEN = [0, 0.34, 0.67, 1].map(t => [f(ACHTER[0] + (VOOR[0] - ACHTER[0]) * t), f(ACHTER[1] + (VOOR[1] - ACHTER[1]) * t)]);
  const op = (v, inhoud) => `<g transform="translate(${v[0]} ${v[1]})">${inhoud}</g>`;
  const HOUT = { voor: '#e8994a', boven: '#ffd79b', licht: '#ffe9c4', donker: '#bd7430' };
  const TURKOOIS = { voor: '#22b3a1', boven: '#9af0de', licht: '#d3fff5', donker: '#17877a' };
  const PAARS = { voor: '#8d63e8', boven: '#cbb1ff', licht: '#ece0ff', donker: '#6841bd' };
  const ROZE = { voor: '#ff4f7b', boven: '#ffa9bf', licht: '#ffdbe4', donker: '#c92d57' };
  const GEEL = { voor: '#ffb52e', boven: '#ffe08a', licht: '#fff3c9', donker: '#c98410' };
  const STEEN = { voor: '#8790bd', boven: '#c6cdec', licht: '#e6eafb', donker: '#626a97' };
  // d = het pad door het midden, dik = de hele dikte
  function blok(d, kl, dik = 2 * N.DIK) {
    const lagen = (c, w) => `<g fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${STAPPEN.map(v => `<path d="${d}" transform="translate(${v[0]} ${v[1]})"/>`).join('')}</g>`;
    return {
      achter: `<g transform="${SCHADUW}">${lijn(d, dik, '#1a1440', 'class="schimlijn"')}</g>` + lagen(INK, dik) + lagen(kl.boven, dik - 5.5),
      voor: op(VOOR, lijn(d, dik) + lijn(d, dik - 5.5, kl.voor) + lijn(d, 2.2, kl.donker, 'transform="translate(.6 2.4)" opacity=".55"') + lijn(d, 2.4, kl.licht, 'transform="translate(-.8 -2.6)"')),
    };
  }
  const bouten = (punten, kl) => op(VOOR, punten.map(p => rond(p[0], p[1], 3.4, kl.licht, 1.8)).join(''));
  const kleur = (s, kl) => (s.vast ? STEEN : kl);

  function plank(s) {
    const kl = kleur(s, HOUT), b = blok(`M${f(s.x1)} ${f(s.y1)}L${f(s.x2)} ${f(s.y2)}`, kl);
    const l = Math.hypot(s.x2 - s.x1, s.y2 - s.y1), a = f(Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180 / Math.PI);
    let nerf = '';
    for (let x = 24; x < l - 34; x += 58) nerf += s.vast ? `M${f(x)} -2l7 3 5-4` : `M${f(x)} .5h${f(Math.min(24, l - x - 14))}`;
    return { achter: b.achter, voor: b.voor + op(VOOR, `<g transform="translate(${f(s.x1)} ${f(s.y1)}) rotate(${a})">${nerf ? lijn(nerf, 1.6, kl.donker) : ''}</g>`) + bouten(N.punten(s), kl) };
  }
  function boogPad(x, y, r, van, tot) {
    const p = g => f(x + r * Math.cos(N.rad(g))) + ' ' + f(y + r * Math.sin(N.rad(g)));
    return `M${p(van)}A${r} ${r} 0 ${tot - van > 180 ? 1 : 0} 1 ${p(tot)}`;
  }
  const bochtPad = s => { const m = N.bochtMidden(s); return boogPad(m.x, m.y, N.BOCHT, s.h, s.h + 90); };
  function bocht(s) {
    const kl = kleur(s, TURKOOIS), b = blok(bochtPad(s), kl);
    return { achter: b.achter, voor: b.voor + bouten(N.punten(s), kl) };
  }
  function veer(s) {
    const b = N.VEER, c = Math.cos(N.rad(s.h)), z = Math.sin(N.rad(s.h));
    const p = (x, y) => `${f(s.x + x * c - y * z)} ${f(s.y + x * z + y * c)}`; // van "op het doek" naar het bord
    const doek = blok(`M${p(-b, 0)}L${p(b, 0)}`, kleur(s, ROZE)), voet = blok(`M${p(-b + 16, 43)}L${p(b - 16, 43)}`, kleur(s, GEEL), 13);
    const veertje = x => 'M' + [[0, 8], [9, 13], [-9, 19], [9, 25], [-9, 31], [0, 36]].map(q => p(x + q[0], q[1])).join('L');
    const poten = `M${p(-b + 12, 6)}L${p(-b + 24, 40)}M${p(b - 12, 6)}L${p(b - 24, 40)}`;
    const golf = `<g class="doek" style="--nx:${f(-z * 10)}px;--ny:${f(c * 10)}px">`;
    return {
      achter: voet.achter + op(ACHTER, lijn(poten, 7) + lijn(poten, 2.8, '#ffd23f')) + golf + doek.achter + '</g>',
      voor: voet.voor + op(VOOR, lijn(veertje(-17) + veertje(17), 6) + lijn(veertje(-17) + veertje(17), 2.6, '#e8edff') + lijn(poten, 7.5) + lijn(poten, 3, '#ffd23f'))
        + golf + doek.voor + op(VOOR, lijn([-36, -6, 24].map(x => `M${p(x, 1)}L${p(x + 12, 1)}`).join(''), 2.6, '#fff')) + '</g>',
    };
  }
  // Een looping kruist zichzelf: de rechterhelft staat achter de knikker, de linkerhelft ervoor.
  function lus(s) {
    const { x, y } = s, r = N.LUS, v = N.LUSVOET, onder = y + r, kl = kleur(s, PAARS);
    const rechts = blok(boogPad(x, y, r, -90, 90), kl), links = blok(boogPad(x, y, r, 90, 270), kl);
    const voet = plank({ s: 'plank', x1: x - v, y1: onder, x2: x + v, y2: onder, vast: s.vast });
    const steun = `M${x - 84} ${onder}L${x - 36} ${y - r + 8}M${x + 84} ${onder}L${x + 36} ${y - r + 8}`;
    return {
      achter: op(ACHTER, lijn(steun, 9) + lijn(steun, 4, s.vast ? '#c6cdec' : '#ffd9a0')) + rechts.achter + rechts.voor + links.achter + voet.achter,
      voor: links.voor + voet.voor + op(VOOR, rond(x, y - r, 10, '#ffd23f', 2.8) + `<path d="${ster5(x, y - r, 6, 2.7)}" fill="#fff"/>`),
    };
  }

  const blad = (i, licht) => { const c = i % 2 ? ['#ffd23f', '#d99a13'] : ['#38b6f0', '#1c7fb5']; return `<g transform="rotate(${i * 90})">${vlak(`M8 -6H${N.MOLEN - 14}Q${N.MOLEN + 5} -9 ${N.MOLEN + 5} 0T${N.MOLEN - 14} 6H8Z`, licht ? c[0] : c[1])}${licht ? lijn(`M18 -2H${N.MOLEN - 12}`, 2.2, '#fff', 'opacity=".75"') : ''}</g>`; };
  const rad = (s, hoek, licht) => `<g transform="translate(${f(s.x)} ${f(s.y)})"><g class="rad" transform="rotate(${f(hoek)})">${[0, 1, 2, 3].map(i => blad(i, licht)).join('')}</g></g>`;
  const molen = s => ({
    achter: `<g transform="${SCHADUW}"><circle class="schim" cx="${f(s.x)}" cy="${f(s.y)}" r="16"/></g>` + op(ACHTER, rad(s, 45, false)) + op([1, -1], rad(s, 45, false)),
    voor: op(VOOR, rad(s, 45, true) + rond(s.x, s.y, 14, '#ff6f59') + `<path d="${ster5(s.x, s.y, 8, 3.6)}" fill="#fff3d6"/>`),
  });

  function wind(s) {
    const schoep = [0, 120, 240].map(a => `<path transform="rotate(${a})" d="M0 0Q-13 -9 -7 -21Q3 -25 8 -14Q8 -5 0 0Z" fill="#fff" stroke="${INK}" stroke-width="2"/>`).join('');
    const straal = [[-36, 0], [0, 40], [36, 18]].map(([y, x], i) => lijn(`M${62 + x} ${y}q22 -11 44 0t44 0t44 0`, 5, '#fff', `class="vlaag" style="animation-delay:${-i * 0.27}s"`)).join('');
    const plek = `<g transform="translate(${f(s.x)} ${f(s.y)}) rotate(${s.h})">`;
    return {
      achter: `${plek}<rect class="bereik" x="30" y="${-N.BLAASBREED}" width="${N.BLAAS - 30}" height="${2 * N.BLAASBREED}" rx="26"/>${straal}</g>
        <circle class="schim" cx="${f(s.x + 7)}" cy="${f(s.y + 11)}" r="${N.WINDKAST}"/>${STAPPEN.slice(0, 3).map(v => op(v, rond(s.x, s.y, N.WINDKAST - 1.5, '#1a78b4'))).join('')}`,
      voor: op(VOOR, `${plek}${vlak('M20 -25L46 -34Q50 0 46 34L20 25Z', '#1c8fce')}${lijn('M44 -20V20', 2.4, '#8bdcff')}
        ${rond(0, 0, N.WINDKAST - 1.5, '#38b6f0')}${rond(0, 0, 25, '#17679c', 2.4)}<g class="schoep">${schoep}</g>${rond(0, 0, 5.5, '#ffd23f', 2.2)}</g>${lijn(`M${f(s.x - 24)} ${f(s.y - 15)}q5 -8 13 -10`, 3, '#c8f0ff')}`),
    };
  }
  function bel(s) {
    const c = TONEN[s.k || 0];
    const vorm = 'M-24 19Q-16 10 -16 -5Q-14 -25 0 -25T16 -5Q16 10 24 19Q0 26 -24 19Z';
    return {
      achter: `<g transform="translate(${f(s.x)} ${f(s.y)})"><path class="schim" d="${vorm}" transform="${SCHADUW}"/><g class="klok">
        ${lijn('M0 -25V-33', 4)}${rond(0, -31, 5, '#fff3d6', 2.6)}${rond(0, 22, 6, '#fff3d6', 2.6)}${vlak(vorm, c)}<path d="M4 -23Q12 -20 12 -5Q12 9 18 18Q20 19 22 18Q14 8 14 -5Q13 -22 4 -23Z" fill="${INK}" opacity=".18"/>
        ${lijn('M-9 -9Q-8 -17 -2 -19', 4, '#fff', 'opacity=".8"')}${lijn('M-17 12Q0 17 17 12', 2.4, INK, 'opacity=".35"')}</g></g>`,
      voor: '',
    };
  }
  const ster = (x, y, i = 0) => `<g transform="translate(${x} ${y})" data-ster="${i}" class="ster"><g class="zweef" style="animation-delay:${-i * 0.7}s"><path d="${ster5(3, 6, 27, 13)}" class="schim"/><path d="${ster5(0, 0, 27, 13.5)}" fill="#ffd23f" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
      ${lijn('M-7 -7L-3 -15', 3.6, '#fff8d0')}<circle cx="-5.5" cy="1" r="2.4" fill="${INK}"/><circle cx="5.5" cy="1" r="2.4" fill="${INK}"/>${lijn('M-3.5 6q3.5 3.5 7 0', 2.2)}</g></g>`;

  // Het startbuisje: de knikker zit erin te wachten, achter glas.
  const startAchter = (x, y) => `<g transform="translate(${f(x)} ${f(y)})"><rect class="schim" x="-18" y="-46" width="52" height="86" rx="10"/><rect x="-25" y="-52" width="50" height="78" rx="8" fill="#e4f7ff" stroke="${INK}" stroke-width="3"/></g>`;
  const startVoor = (x, y) => `<g transform="translate(${f(x)} ${f(y)})"><path d="M-17 -40V12" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>${vlak('M-31 -58H31V-44H-31Z', '#ff6f59')}${vlak('M-31 18H31V30H-31Z', '#ff6f59')}${lijn('M-25 -53.5H20M-25 22.5H20', 2.4, '#ffc2b5')}
      ${vlak('M-9 38H9L0 48Z', '#ffd23f', 2.4)}</g>`;

  function knikker(x, y, hoek = 0, soort = 0) {
    const [c, wit, streep] = KNIKKERS[soort % KNIKKERS.length], r = N.R;
    return `<g class="knikker" transform="translate(${f(x)} ${f(y)})"><circle r="${r - 1.2}" fill="${c}"/>
      <g class="draai" transform="rotate(${f(hoek * 180 / Math.PI)})"><path d="M-14 -5Q-4 -15 4 -3T14 6Q6 14 -2 3T-14 -5Z" fill="${wit}" opacity=".92"/><path d="M-11 -4Q-3 -9 2 -1T11 5Q4 8 -1 2T-11 -4Z" fill="${streep}"/><circle cx="8" cy="-9" r="2.6" fill="${wit}" opacity=".7"/></g>
      <circle r="${r - 1.4}" fill="url(#kbGlas)" stroke="${INK}" stroke-width="2.8"/><ellipse cx="-6" cy="-8" rx="5.5" ry="3.4" transform="rotate(-38 -6 -8)" fill="#fff" opacity=".95"/><circle cx="6.5" cy="9" r="1.8" fill="#fff" opacity=".6"/></g>`;
  }

  // ---------- emmer en bever ----------
  const E = N.EMMER;
  const emmerAchter = (x, y) => `<g transform="translate(${f(x)} ${f(y)})"><path class="schim" transform="translate(8 6)" d="M${-E.boven} ${-E.hoog}H${E.boven}L${E.onder} 0H${-E.onder}Z"/>
      ${lijn(`M${-E.boven} ${-E.hoog + 4}Q0 ${-E.hoog - 74} ${E.boven} ${-E.hoog + 4}`, 7)}${lijn(`M${-E.boven} ${-E.hoog + 4}Q0 ${-E.hoog - 74} ${E.boven} ${-E.hoog + 4}`, 2.6, '#dfe6ff')}
      ${vlak(`M${-E.boven} ${-E.hoog}Q0 ${-E.hoog - 18} ${E.boven} ${-E.hoog}L${E.boven - 4} ${-E.hoog + 26}H${-E.boven + 4}Z`, '#8d2742')}</g>`;
  const emmerVoor = (x, y) => `<g transform="translate(${f(x)} ${f(y)})">${vlak(`M${-E.boven} ${-E.hoog}Q0 ${-E.hoog + 20} ${E.boven} ${-E.hoog}L${E.onder} -4Q0 8 ${-E.onder} -4Z`, '#f0475f')}
      <path d="M${-E.boven + 9} ${-E.hoog + 14}L${-E.onder + 8} -10Q${-E.onder + 20} -6 ${-E.onder + 26} -5L${-E.boven + 34} ${-E.hoog + 20}Z" fill="#ff8d98"/>
      ${lijn(`M${-E.boven + 5} ${-E.hoog + 28}Q0 ${-E.hoog + 48} ${E.boven - 5} ${-E.hoog + 28}`, 3, INK, 'opacity=".35"')}
      <path d="${ster5(6, -40, 20, 10)}" fill="#ffd23f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${rond(-E.boven + 3, -E.hoog + 6, 5, '#dfe6ff', 2.4)}${rond(E.boven - 3, -E.hoog + 6, 5, '#dfe6ff', 2.4)}</g>`;

  // De bever, met zijn voeten op (0, 0). stand: 'kijk', 'blij' of 'oei'. De pupillen hebben class "oog": app.js laat ze meekijken.
  function bever(stand = 'kijk') {
    const V = '#b06f3f', D = '#6f4630', L = '#f2cfa0';
    const arm = d => lijn(d, 17) + lijn(d, 11, V);
    const armen = stand === 'blij' ? arm('M-27 -52Q-48 -66 -50 -92') + arm('M27 -52Q48 -66 50 -92')
      : stand === 'oei' ? arm('M-27 -48Q-44 -52 -30 -72') + arm('M27 -48Q44 -52 30 -72')
      : arm('M-27 -50Q-44 -40 -36 -24') + arm('M27 -50Q46 -58 54 -76');
    const oog = x => stand === 'blij' ? lijn(`M${x - 8} -98Q${x} -109 ${x + 8} -98`, 4)
      : ei(x, -101, 9.5, 10.5, '#fff', 2.6) + `<g class="oog"><circle cx="${x}" cy="-100" r="5.2" fill="${INK}"/><circle cx="${x + 1.8}" cy="-102.5" r="1.8" fill="#fff"/></g>`;
    const mond = stand === 'blij' ? vlak('M-13 -76Q0 -72 13 -76Q11 -56 0 -56T-13 -76Z', '#8a2b3a', 2.6) + vlak('M-7 -75H7V-66H-7Z', '#fff', 2.2) + lijn('M0 -75V-66', 1.8)
      : stand === 'oei' ? ei(0, -67, 6, 7, '#8a2b3a', 2.6) + vlak('M-5 -75H5V-69H-5Z', '#fff', 2)
      : lijn('M-15 -77Q-7 -70 0 -76Q7 -70 15 -77', 2.8) + vlak('M-7 -74.5H7V-62Q0 -60 -7 -62Z', '#fff', 2.4) + lijn('M0 -74V-62', 1.8);
    return `${ei(-46, -19, 32, 16, D, 3, 28)}${lijn('M-66 -34L-36 -8M-55 -37L-28 -14M-69 -20L-52 -6M-62 -13L-44 -36M-49 -5L-31 -27', 1.8, '#4c2e20')}
      ${ei(-17, -5, 16, 8, D)}${ei(17, -5, 16, 8, D)}${vlak('M-33 -30Q-36 -70 0 -72T33 -30Q34 -6 0 -6T-33 -30Z', V)}<ellipse cx="0" cy="-32" rx="20" ry="22" fill="${L}"/>${armen}
      ${rond(-33, -112, 11, V)}${rond(33, -112, 11, V)}${rond(-33, -112, 4.6, '#e79a83', 0)}${rond(33, -112, 4.6, '#e79a83', 0)}
      ${vlak('M-40 -90Q-42 -124 0 -125T40 -90Q40 -58 0 -58T-40 -90Z', V)}<ellipse cx="0" cy="-79" rx="25" ry="16" fill="${L}"/><ellipse cx="-28" cy="-84" rx="6.5" ry="4.5" fill="#f08a78" opacity=".6"/><ellipse cx="28" cy="-84" rx="6.5" ry="4.5" fill="#f08a78" opacity=".6"/>
      ${oog(-15)}${oog(15)}${mond}${vlak('M-9 -90Q0 -95 9 -90Q7 -80 0 -80T-9 -90Z', '#3b2430', 2)}<ellipse cx="-3" cy="-89" rx="2.6" ry="1.6" fill="#fff" opacity=".8"/>
      ${vlak('M-36 -116Q-36 -152 0 -153T36 -116Z', '#ffc928')}${vlak('M-7 -152Q0 -160 7 -152L8 -117H-8Z', '#ffe27a', 2.4)}${lijn('M-27 -124Q-26 -138 -15 -144', 4, '#fff6c8')}${vlak('M-46 -118Q0 -130 46 -118Q48 -108 42 -109Q0 -119 -42 -109Q-48 -108 -46 -118Z', '#f5ab12')}`;
  }

  // ---------- hulp bij het bouwen ----------
  // Het pad langs een onderdeel: voor de lichte rand om wat je vasthebt en voor de stippellijn van een hint.
  function omtrek(s) {
    if (s.s === 'plank') return `M${f(s.x1)} ${f(s.y1)}L${f(s.x2)} ${f(s.y2)}`;
    if (s.s === 'bocht') return bochtPad(s);
    if (s.s === 'veer') { const c = N.VEER * Math.cos(N.rad(s.h)), z = N.VEER * Math.sin(N.rad(s.h)); return `M${f(s.x - c)} ${f(s.y - z)}L${f(s.x + c)} ${f(s.y + z)}`; }
    const r = s.s === 'lus' ? N.LUS : s.s === 'molen' ? N.MOLEN : s.s === 'wind' ? N.WINDKAST : N.BEL;
    return `M${f(s.x - r)} ${f(s.y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0` + (s.s === 'lus' ? `M${f(s.x - N.LUSVOET)} ${f(s.y + r)}H${f(s.x + N.LUSVOET)}` : '');
  }
  const gloed = s => lijn(omtrek(s), s.s === 'bel' || s.s === 'wind' ? 16 : 36, '#fff', 'opacity=".85"') + lijn(omtrek(s), s.s === 'bel' || s.s === 'wind' ? 10 : 29, '#ffe14d', 'opacity=".9"');
  const hint = s => `<g class="hint">${lijn(omtrek(s), 24, '#fff', 'opacity=".75"')}${lijn(omtrek(s), 5, '#ff4f7b', 'stroke-dasharray="1 14"')}${s.s === 'wind' ? lijn(`M${f(s.x + 50 * Math.cos(N.rad(s.h)))} ${f(s.y + 50 * Math.sin(N.rad(s.h)))}l${f(90 * Math.cos(N.rad(s.h)))} ${f(90 * Math.sin(N.rad(s.h)))}`, 5, '#ff4f7b', 'stroke-dasharray="1 14"') : ''}</g>`;

  const SOORT = { plank, bocht, veer, lus, molen, wind, bel };
  const VAK = { plank: [2, 2, 144, 92], bocht: [18, -2, 142, 146], veer: [-8, 2, 160, 84], lus: [-8, 0, 312, 226], molen: [-6, -4, 156, 156], wind: [0, 0, 110, 86], bel: [0, 0, 78, 74] };
  const VOORBEELD = { plank: { x1: 18, y1: 28, x2: 128, y2: 66 }, bocht: { x: 60, y: 98, h: 90 }, veer: { x: 72, y: 22, h: 0 }, lus: { x: 147, y: 112 }, molen: { x: 72, y: 74 }, wind: { x: 42, y: 42, h: 0 }, bel: { x: 38, y: 38, k: 2 } };
  const deel = s => (SOORT[s.s] ? SOORT[s.s](s) : { achter: '', voor: '' });
  const stuk = s => { const d = deel(s); return d.achter + d.voor; };
  // Deze kleurverlopen horen één keer op de pagina te staan (index.html zet ze neer).
  const verlopen = '<defs><radialGradient id="kbGlas" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a1440" stop-opacity=".5"/></radialGradient></defs>';
  // Een heel bord als klein plaatje, voor "Mijn banen".
  function bordje({ stukken = [], start, emmer, sterren = [] }) {
    const delen = stukken.map(deel);
    return `<svg class="bordje" viewBox="0 0 ${N.B} ${N.H}" aria-hidden="true"><rect width="1000" height="800" fill="#cfeefb"/><circle cx="830" cy="140" r="80" fill="#fff0b0"/><path d="M0 560Q250 430 520 540T1000 480V800H0Z" fill="#c3e8d0"/><path d="M0 680Q300 590 560 660T1000 630V800H0Z" fill="#a5dcae"/><rect y="${N.GROND}" width="1000" height="40" fill="#7ecb62"/>
      ${start ? startAchter(start.x, start.y) : ''}${emmer ? emmerAchter(emmer.x, emmer.y) : ''}${delen.map(d => d.achter).join('')}${start ? knikker(start.x, start.y) + startVoor(start.x, start.y) : ''}${delen.map(d => d.voor).join('')}${emmer ? emmerVoor(emmer.x, emmer.y) : ''}${sterren.map((p, i) => ster(p[0], p[1], i)).join('')}</svg>`;
  }

  return {
    INK, TONEN, KNIKKERS, deel, stuk, gloed, hint, omtrek, blok, HOUT, TURKOOIS, PAARS, ROZE, GEEL, STEEN, STAPPEN, VOOR, ster, ster5, startAchter, startVoor, knikker, emmerAchter, emmerVoor, bever, bordje, verlopen, f, lijn, vlak, rond, ei, boogPad,
    icoon: soort => `<svg class="ding" viewBox="${VAK[soort].join(' ')}" aria-hidden="true">${stuk({ s: soort, ...VOORBEELD[soort] })}</svg>`,
  };
})();
if (typeof module !== 'undefined') module.exports = Teken;
