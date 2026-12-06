// Seizoen Kerst & Oud en Nieuw: staat als knop vooraan van 6 december tot en met 6 januari (zie seizoen in
// pakket.js). De spullen blijven het hele jaar te vinden met zoeken. Alles zelf getekend, geluiden met Web Audio.
(function () {
'use strict';
const ART_ = window.ART || {}, OL = ART_.OL || '#2b2536', shade = ART_.shade || (c => c), f = ART_.f || (n => n);
const H = ART_.hulp || {};
const S = (w = 3.5) => H.S ? H.S(w) : '';
const lijn = (d, w, col, op) => H.lijn(d, w, col, op);
const D = H.D || ((n, s) => s), delen = H.delen || ((n, l) => l.join('')); // bewegende delen, zie art.js
const ster = (x, y, R, r, n) => ART_.starD ? ART_.starD(x, y, R, r, n) : '';
const KLEUREN = ['#e74c3c', '#3498db', '#ffd23f', '#ff6fae', '#7ed957'];

// ---------- tekeningen ----------
function kerstboom(c, v) {
  let s = `<rect x="88" y="232" width="24" height="28" fill="#8d5a3b" ${S()}/><path d="M62,256 L138,256 L130,296 L70,296Z" fill="#c0392b" ${S()}/><path d="M66,270 H134" stroke="#ffd23f" stroke-width="6"/>`;
  s += `<path d="M100,118 L188,232 Q144,246 100,232 Q56,246 12,232Z" fill="${c}" ${S()}/>`
    + `<path d="M100,70 L162,164 Q131,176 100,164 Q69,176 38,164Z" fill="${c}" ${S()}/>`
    + `<path d="M100,24 L136,104 Q118,112 100,104 Q82,112 64,104Z" fill="${c}" ${S()}/>`;
  s += lijn('M70,96 Q102,112 128,90 M50,154 Q100,174 150,148 M28,222 Q100,246 172,216', 4, '#ffd23f');
  s += [[84, 82], [118, 132], [62, 140], [140, 200], [44, 206], [96, 200], [100, 148]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="8" fill="${KLEUREN[i % 4]}" ${S(2.5)}/><circle cx="${x - 3}" cy="${y - 3}" r="2.2" fill="#fff" opacity=".8"/>`).join('');
  const lampjes = [[78, 64], [112, 74], [94, 120], [70, 130], [128, 116], [56, 178], [84, 184], [116, 174], [148, 176], [30, 228], [70, 222], [130, 226], [166, 218]];
  s += lampjes.map(([x, y], i) => v.lichtjes === 'aan'
    ? D('lamp', `<circle cx="${x}" cy="${y}" r="9" fill="${['#fff59d', '#ffb3d9', '#b3e5ff'][i % 3]}" opacity=".55"/><circle cx="${x}" cy="${y}" r="4" fill="${['#ffd23f', '#ff6fae', '#5ab4f0'][i % 3]}" ${S(1.5)}/>`, null, i % 3 + 1)
    : `<circle cx="${x}" cy="${y}" r="4" fill="#9aa5b1" ${S(1.5)}/>`).join('');
  if (v.piek === 'ster') s += `<path d="${ster(100, 22, 22, 9)}" fill="#ffd23f" ${S(3)}/>` + (v.lichtjes === 'aan' ? lijn('M100,-12 L100,-20 M128,0 L136,-6 M72,0 L64,-6', 3, '#ffd23f') : '');
  return s;
}
function pakje(x, y, w, h, col, lint) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${col}" ${S()}/><rect x="${f(x + w / 2 - 6)}" y="${y}" width="12" height="${h}" fill="${lint}" ${S(2)}/>`
    + `<rect x="${x}" y="${f(y + h * 0.4 - 5)}" width="${w}" height="10" fill="${lint}" ${S(2)}/>`
    + `<ellipse cx="${f(x + w / 2 - 12)}" cy="${y - 6}" rx="13" ry="8" transform="rotate(-25 ${f(x + w / 2 - 12)} ${y - 6})" fill="${lint}" ${S(2.5)}/><ellipse cx="${f(x + w / 2 + 12)}" cy="${y - 6}" rx="13" ry="8" transform="rotate(25 ${f(x + w / 2 + 12)} ${y - 6})" fill="${lint}" ${S(2.5)}/><circle cx="${f(x + w / 2)}" cy="${y - 3}" r="6" fill="${lint}" ${S(2.5)}/>`;
}
function sneeuwpop(c, v) {
  let s = lijn('M44,110 L8,82 M16,88 L4,92 M116,110 L152,80 M144,86 L154,72', 5, '#8d5a3b');
  s += `<circle cx="80" cy="184" r="54" fill="#fff" ${S()}/><circle cx="80" cy="114" r="40" fill="#fff" ${S()}/><circle cx="80" cy="58" r="32" fill="#fff" ${S()}/>`;
  s += [100, 122, 168, 192].map(y => `<circle cx="80" cy="${y}" r="5" fill="${OL}"/>`).join('');
  s += `<circle cx="69" cy="52" r="4.5" fill="${OL}"/><circle cx="91" cy="52" r="4.5" fill="${OL}"/><path d="M80,60 L112,66 L80,68Z" fill="#f39c12" ${S(2.5)}/>`
    + [[66, 74], [73, 78], [80, 79], [87, 78], [94, 74]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="${OL}"/>`).join('');
  s += `<path d="M50,84 Q80,98 110,84 L112,96 Q80,110 48,96Z" fill="${c}" ${S(3)}/><path d="M96,96 L104,132 L90,134 L86,100Z" fill="${c}" ${S(3)}/>`;
  if (v.hoed === 'hoed') s += `<rect x="46" y="26" width="68" height="9" rx="3" fill="#333" ${S(3)}/><rect x="58" y="-6" width="44" height="34" rx="3" fill="#333" ${S(3)}/><rect x="58" y="18" width="44" height="7" fill="${c}"/>`;
  if (v.hoed === 'muts') s += `<path d="M50,40 Q52,6 84,4 Q110,6 122,22 L110,30 Q104,22 98,20 Q108,34 110,40Z" fill="${c}" ${S(3)}/><rect x="46" y="32" width="68" height="12" rx="6" fill="#fff" ${S(3)}/><circle cx="124" cy="22" r="9" fill="#fff" ${S(3)}/>`;
  return s;
}
function rendier(c, v) {
  let s = lijn('M70,150 L66,208 M92,152 L94,208 M136,152 L132,208 M156,148 L162,208', 9) + lijn('M70,150 L66,208 M92,152 L94,208 M136,152 L132,208 M156,148 L162,208', 5, shade(c, -0.1));
  s += [66, 94, 132, 162].map(x => `<rect x="${x - 6}" y="204" width="12" height="8" rx="2" fill="${OL}"/>`).join('');
  s += `<path d="M44,118 Q36,100 48,104" fill="${c}" ${S(3)}/><ellipse cx="112" cy="128" rx="66" ry="34" fill="${c}" ${S()}/><ellipse cx="112" cy="144" rx="44" ry="14" fill="${shade(c, 0.35)}"/>`;
  s += `<path d="M150,108 Q156,80 170,62 L188,72 Q176,94 172,118Z" fill="${c}" ${S()}/>`;
  s += lijn('M170,44 L160,10 M164,24 L150,18 M162,14 L168,2 M184,44 L194,10 M190,24 L204,18 M193,14 L188,2', 5, '#8d5a3b');
  s += `<ellipse cx="164" cy="48" rx="11" ry="6" transform="rotate(-30 164 48)" fill="${c}" ${S(3)}/><ellipse cx="186" cy="60" rx="28" ry="21" transform="rotate(18 186 60)" fill="${c}" ${S()}/>`;
  s += `<circle cx="186" cy="54" r="4.5" fill="${OL}"/><circle cx="187.5" cy="52.5" r="1.5" fill="#fff"/>`;
  s += v.neus === 'rood' ? D('licht', `<circle cx="210" cy="70" r="15" fill="#ff6b6b" opacity=".35"/>`) + `<circle cx="210" cy="70" r="9" fill="#e74c3c" ${S(3)}/><circle cx="207" cy="67" r="2.5" fill="#fff"/>` : `<circle cx="210" cy="70" r="7" fill="${OL}"/>`;
  s += `<path d="M154,104 Q166,116 176,104" fill="none" stroke="#c0392b" stroke-width="7" stroke-linecap="round"/><circle cx="166" cy="116" r="7" fill="#ffd23f" ${S(2.5)}/>`;
  return s;
}
function oliebollen(c, v) {
  const bollen = [[60, 66, 28], [150, 68, 26], [106, 60, 30], [82, 36, 25], [130, 34, 24], [106, 14, 22]];
  let s = '';
  for (const [x, y, r] of bollen) {
    s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#b5651d" ${S()}/><path d="M${x - r * 0.6},${y + r * 0.3} Q${x},${y + r * 0.8} ${x + r * 0.6},${y + r * 0.3}" fill="none" stroke="#8e4a12" stroke-width="2.5"/>`;
    s += [[-0.35, -0.1], [0.3, 0.15], [-0.05, 0.35]].map(([dx, dy]) => `<ellipse cx="${f(x + dx * r)}" cy="${f(y + dy * r)}" rx="3.5" ry="2.5" fill="#4a2410"/>`).join('');
    if (v.suiker === 'ja') s += `<path d="M${f(x - r * 0.8)},${f(y - r * 0.4)} Q${x},${f(y - r * 1.3)} ${f(x + r * 0.8)},${f(y - r * 0.4)} Q${f(x + r * 0.3)},${f(y - r * 0.15)} ${x},${f(y - r * 0.35)} Q${f(x - r * 0.4)},${f(y - r * 0.1)} ${f(x - r * 0.8)},${f(y - r * 0.4)}Z" fill="#fff" opacity=".92"/>`;
  }
  s += `<path d="M6,72 L194,72 Q186,126 100,126 Q14,126 6,72Z" fill="${c}" ${S()}/><path d="M24,90 Q100,104 176,90" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/>`;
  if (v.suiker === 'ja') s += [[30, 60], [176, 52], [70, 6], [150, 12], [40, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff" ${S(1)}/>`).join('');
  return s;
}
function vuurpijl(c, v) {
  if (v.stand === 'knal') return pijlKnal(40, 70, 74, ['#ffd23f', c, '#5ab4f0', '#ff6fae']);
  const dy = v.stand === 'vliegen' ? -20 : 0;
  let s = lijn(`M40,${120 + dy} L40,${236 + dy}`, 5, '#8d5a3b');
  if (v.stand === 'vliegen') s += D('vlamo', `<path d="M28,106 Q20,140 32,170 L40,150 L48,170 Q60,140 52,106Z" fill="#ffb020" ${S(2.5)}/><path d="M34,106 Q32,128 40,142 Q48,128 46,106Z" fill="#fff59d"/>`) + delen('glim', [[22, 182], [58, 176], [30, 206], [52, 214], [40, 192]].map(([x, y], i) => `<path d="${ster(x, y, 6, 2.2, 4)}" fill="${['#ffd23f', '#ff9f43', '#fff59d'][i % 3]}"/>`));
  s += `<rect x="26" y="${46 + dy}" width="28" height="80" rx="4" fill="${c}" ${S()}/><path d="M24,${48 + dy} L40,${8 + dy} L56,${48 + dy}Z" fill="#ffd23f" ${S()}/>`
    + `<path d="M26,${70 + dy} H54 M26,${100 + dy} H54" stroke="#fff" stroke-width="6"/><path d="M26,${126 + dy} L14,${142 + dy} L26,${140 + dy}Z M54,${126 + dy} L66,${142 + dy} L54,${140 + dy}Z" fill="${shade(c, -0.25)}" ${S(2.5)}/>`;
  return s;
}
// een uitbarsting van vuurwerk: stralen met bolletjes aan het eind
function pijlKnal(x, y, r, kleuren, n = 14) {
  let s = `<circle cx="${x}" cy="${y}" r="${f(r * 0.25)}" fill="#fff59d" opacity=".7"/>`;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, k = kleuren[i % kleuren.length], x1 = x + Math.cos(a) * r * 0.3, y1 = y + Math.sin(a) * r * 0.3, x2 = x + Math.cos(a) * r, y2 = y + Math.sin(a) * r;
    s += `<path d="M${f(x1)},${f(y1)} L${f(x2)},${f(y2)}" stroke="${k}" stroke-width="${f(r / 18)}" stroke-linecap="round"/><circle cx="${f(x + Math.cos(a) * r * 1.12)}" cy="${f(y + Math.sin(a) * r * 1.12)}" r="${f(r / 14)}" fill="${k}"/>`;
  }
  return D('glim', s, null, Math.round(x / 30) % 5 + 1);
}
function fontein(c, v) {
  let s = '';
  if (v.vuur === 'aan') {
    s += D('licht', `<path d="M70,96 Q40,40 20,20 Q60,30 70,6 Q80,30 120,20 Q100,40 70,96Z" fill="#fff59d" opacity=".55"/>`);
    let stralen = '';
    for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (i / 15 - 0.5) * 1.6, l = 50 + (i * 37) % 40; stralen += `<path d="M70,96 L${f(70 + Math.cos(a) * l)},${f(96 + Math.sin(a) * l)}" stroke="${['#ffd23f', '#ff9f43', '#fff'][i % 3]}" stroke-width="3" stroke-linecap="round"/>`; }
    s += D('vlam', stralen) + delen('glim', [[30, 18], [110, 14], [54, 2], [92, 4], [20, 52], [122, 48]].map(([x, y], i) => `<path d="${ster(x, y, 7, 2.5, 4)}" fill="${['#ffd23f', '#ff6fae', '#5ab4f0'][i % 3]}"/>`));
  }
  s += `<path d="M44,96 L96,96 L104,194 L36,194Z" fill="${c}" ${S()}/><path d="M40,140 L100,140 L102,160 L38,160Z" fill="#ffd23f" ${S(2.5)}/><path d="${ster(70, 176, 9, 4)}" fill="#fff" ${S(2)}/>`
    + `<ellipse cx="70" cy="96" rx="26" ry="7" fill="${shade(c, -0.3)}" ${S(3)}/>`;
  return s;
}
function champagne(c, v) {
  let s = `<path d="M28,214 L28,110 Q28,86 44,74 L44,36 L64,36 L64,74 Q80,86 80,110 L80,214Z" fill="${c}" ${S()}/>`
    + `<path d="M42,22 L66,22 L66,58 L42,58Z" fill="#ffd23f" ${S(3)}/><rect x="32" y="124" width="44" height="54" rx="4" fill="#fff8d6" ${S(2.5)}/><path d="${ster(54, 150, 13, 5.5)}" fill="#e74c3c" ${S(2)}/>`
    + `<path d="M36,100 Q38,90 46,84" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/>`;
  if (v.bubbels === 'ja') s += `<rect x="46" y="-6" width="16" height="22" rx="5" fill="#d9a066" ${S(2.5)}/>` + lijn('M40,6 L30,-4 M68,6 L78,-4 M54,-12 L54,-22', 3, '#ffd23f');
  else s += `<rect x="46" y="10" width="16" height="14" rx="4" fill="#d9a066" ${S(2.5)}/>`;
  s += `<path d="M98,100 L146,100 L132,150 Q122,160 112,150Z" fill="#fff59d" opacity=".85"/><path d="M96,92 L148,92 L134,150 Q122,164 110,150Z" fill="#dff3ff" fill-opacity=".35" ${S(3)}/>`
    + lijn('M122,158 L122,204 M104,210 L140,210', 5);
  if (v.bubbels === 'ja') s += delen('bel', [[112, 130], [126, 118], [118, 108], [132, 136], [124, 84], [114, 70], [130, 60]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${3 + i % 3}" fill="#fff" ${S(1.5)}/>`));
  return s;
}
function klok(c, v) {
  let s = `<circle cx="80" cy="84" r="70" fill="${c}" ${S()}/><circle cx="80" cy="84" r="58" fill="#fffdf4" ${S(3)}/>`;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, groot = i % 3 === 0; s += `<path d="M${f(80 + Math.sin(a) * (groot ? 44 : 49))},${f(84 - Math.cos(a) * (groot ? 44 : 49))} L${f(80 + Math.sin(a) * 54)},${f(84 - Math.cos(a) * 54)}" stroke="${OL}" stroke-width="${groot ? 5 : 3}" stroke-linecap="round"/>`; }
  const wijzer = (graden, l, w) => { const a = graden * Math.PI / 180; return lijn(`M80,84 L${f(80 + Math.sin(a) * l)},${f(84 - Math.cos(a) * l)}`, w); };
  s += v.tijd === 'bijna' ? D('wijzer2', wijzer(-2.5, 30, 7), [80, 84]) + D('wijzer', wijzer(-30, 46, 5), [80, 84]) : D('wijzer2', wijzer(0, 30, 7), [80, 84]) + D('wijzer', wijzer(0, 46, 5), [80, 84]);
  s += `<circle cx="80" cy="84" r="6" fill="#e74c3c" ${S(2)}/>`;
  if (v.tijd === 'twaalf') s += D('licht', lijn('M10,20 L-2,10 M150,20 L162,10 M4,52 L-10,50 M156,52 L170,50', 4, '#ffd23f'));
  return s;
}
const JAREN = Array.from({ length: 10 }, (_, i) => String(2027 + i)); // vaste lijst: een bewaard jaartal blijft altijd geldig
function jaarballonnen(c, v) {
  const cijfers = String(v.jaar).split(''), kleur = ['#e74c3c', '#ffd23f', '#5ab4f0', '#7ed957'];
  let s = '';
  cijfers.forEach((n, i) => {
    const x = 40 + i * 60, y = 60 + (i % 2) * 14;
    s += D('dans', lijn(`M${x},${y + 44} Q${x + (i % 2 ? 8 : -8)},${y + 100} ${130 + (i - 1.5) * 6},212`, 2.5, OL)
      + `<ellipse cx="${x}" cy="${y}" rx="28" ry="42" fill="${i === 0 ? c : kleur[i]}" ${S()}/><path d="M${x - 6},${y + 48} L${x + 6},${y + 48} L${x},${y + 40}Z" fill="${i === 0 ? c : kleur[i]}" ${S(2.5)}/>`
      + `<ellipse cx="${x - 10}" cy="${y - 18}" rx="6" ry="11" fill="#fff" opacity=".55"/>`
      + `<text x="${x}" y="${y + 15}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="44" fill="#fff" stroke="${OL}" stroke-width="2.5" paint-order="stroke">${n}</text>`, null, i + 1);
  });
  return s;
}

const spullen = [
  { id: 'kerstboom', n: 'Kerstboom', vb: [200, 300], k: 0.85, c: '#2e8b57', opts: [['lichtjes', 'Lichtjes', [['aan', 'Lichtjes aan'], ['uit', 'Lichtjes uit']]], ['piek', 'Piek', [['ster', 'Ster'], ['geen', 'Geen piek']]]], svg: (c, v = {}) => kerstboom(c, v) },
  { id: 'cadeaus', n: 'Cadeautjes', vb: [230, 150], k: 0.4, c: '#e74c3c', svg: c => pakje(10, 50, 110, 96, c, '#ffd23f') + pakje(128, 74, 92, 72, '#3498db', '#fff') + pakje(52, 6, 56, 44, '#7ed957', '#e74c3c') },
  { id: 'sneeuwpop', n: 'Sneeuwpop', vb: [160, 240], k: 0.6, c: '#e74c3c', opts: [['hoed', 'Op zijn hoofd', [['hoed', 'Hoge hoed'], ['muts', 'Muts'], ['geen', 'Niets']]]], svg: (c, v = {}) => sneeuwpop(c, v) },
  { id: 'kerstbal', n: 'Kerstbal', vb: [100, 130], k: 0.18, c: '#e74c3c', svg: c => lijn('M50,0 L50,14', 2.5) + `<rect x="40" y="14" width="20" height="14" rx="3" fill="#ffd23f" ${S(3)}/><circle cx="50" cy="76" r="46" fill="${c}" ${S()}/>`
    + `<path d="M6,70 L18,60 L30,72 L42,60 L54,72 L66,60 L78,72 L90,60 L94,70" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M10,92 Q50,104 90,92" fill="none" stroke="#ffd23f" stroke-width="5"/><ellipse cx="32" cy="50" rx="8" ry="13" transform="rotate(30 32 50)" fill="#fff" opacity=".6"/>` },
  { id: 'kaars', n: 'Kaars', vb: [80, 190], k: 0.3, c: '#e74c3c', opts: [['vlam', 'Vlam', [['aan', 'Aan'], ['uit', 'Uit']]]], svg: (c, v = {}) => (v.vlam === 'aan'
      ? D('licht', `<circle cx="40" cy="34" r="24" fill="#fff59d" opacity=".5"/>`) + D('vlam', `<path d="M40,6 Q56,30 48,44 Q40,54 32,44 Q24,30 40,6Z" fill="#ffb020" ${S(2.5)}/><path d="M40,24 Q48,38 44,44 Q40,48 36,44 Q32,38 40,24Z" fill="#fff59d"/>`)
      : lijn('M40,46 Q30,34 42,24 Q52,14 40,2', 3, '#9aa5b1')) + lijn('M40,50 L40,62', 3)
    + `<rect x="22" y="60" width="36" height="112" rx="4" fill="${c}" ${S()}/><path d="M22,66 Q22,60 28,60 L52,60 Q58,60 58,66 L58,84 Q52,90 50,80 L50,72 Q44,84 40,72 Q34,92 30,74 Q26,80 22,78Z" fill="${shade(c, 0.35)}"/>`
    + `<ellipse cx="40" cy="176" rx="36" ry="10" fill="#ffd23f" ${S(3)}/>` },
  { id: 'kerstkrans', n: 'Kerstkrans', vb: [180, 190], k: 0.36, c: '#2e8b57', svg: c => `<circle cx="90" cy="90" r="60" fill="none" stroke="${OL}" stroke-width="40"/><circle cx="90" cy="90" r="60" fill="none" stroke="${c}" stroke-width="33"/>`
    + Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2, x = 90 + Math.cos(a) * 60, y = 90 + Math.sin(a) * 60; return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="13" ry="6" transform="rotate(${f(a * 180 / Math.PI + 60)} ${f(x)} ${f(y)})" fill="${shade(c, i % 2 ? -0.2 : 0.2)}"/>`; }).join('')
    + [[40, 52], [52, 40], [140, 56], [130, 44], [44, 130], [146, 122], [136, 134]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#e74c3c" ${S(2)}/>`).join('')
    + `<path d="M90,150 L70,186 L82,186 L90,162 L98,186 L110,186Z" fill="#e74c3c" ${S(2.5)}/><ellipse cx="72" cy="146" rx="20" ry="11" fill="#e74c3c" ${S(3)}/><ellipse cx="108" cy="146" rx="20" ry="11" fill="#e74c3c" ${S(3)}/><circle cx="90" cy="148" r="8" fill="#c0392b" ${S(3)}/>` },
  { id: 'rendier', n: 'Rendier', vb: [230, 214], k: 0.55, c: '#a0673a', opts: [['neus', 'Neus', [['rood', 'Rode neus'], ['gewoon', 'Gewone neus']]]], svg: (c, v = {}) => rendier(c, v) },
  { id: 'oliebollen', n: 'Oliebollen', vb: [200, 130], k: 0.3, c: '#5dade2', opts: [['suiker', 'Poedersuiker', [['ja', 'Met poedersuiker'], ['nee', 'Zonder']]]], svg: (c, v = {}) => oliebollen(c, v) },
  { id: 'appelflap', n: 'Appelflap', vb: [170, 110], k: 0.22, c: '#e8a85a', svg: c => `<path d="M12,98 L158,98 Q166,98 160,90 L94,14 Q85,4 76,14 L10,90 Q4,98 12,98Z" fill="${c}" ${S()}/>`
    + lijn('M62,70 L74,58 M80,70 L92,58 M98,70 L110,58', 4, shade(c, -0.3)) + `<path d="M40,96 Q60,84 84,88 Q108,84 130,96Z" fill="#e9d36b" ${S(2.5)}/>`
    + [[40, 86], [62, 44], [110, 46], [128, 86], [86, 30], [96, 90], [52, 70], [120, 70]].map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="4" fill="#fff" transform="rotate(30 ${x} ${y})"/>`).join('') },
  { id: 'vuurpijl', n: 'Vuurpijl', vb: [80, 240], k: 0.5, c: '#e74c3c', opts: [['stand', 'Vuurpijl', [['grond', 'Klaar'], ['vliegen', 'Vliegen'], ['knal', 'Knal!']]]], svg: (c, v = {}) => vuurpijl(c, v) },
  { id: 'vuurwerkfontein', n: 'Vuurwerkfontein', vb: [140, 200], k: 0.36, c: '#9b59b6', opts: [['vuur', 'Vuur', [['aan', 'Aan'], ['uit', 'Uit']]]], svg: (c, v = {}) => fontein(c, v) },
  { id: 'kinderchampagne', n: 'Kinderchampagne', vb: [160, 220], k: 0.42, c: '#2e8b57', opts: [['bubbels', 'Bubbels', [['ja', 'Open met bubbels'], ['nee', 'Nog dicht']]]], svg: (c, v = {}) => champagne(c, v) },
  { id: 'klok', n: 'Klok', vb: [160, 160], k: 0.3, c: '#8d5a3b', opts: [['tijd', 'Hoe laat?', [['twaalf', '12 uur!'], ['bijna', 'Bijna 12']]]], svg: (c, v = {}) => klok(c, v) },
  { id: 'jaarballonnen', n: 'Nieuwjaarsballonnen', vb: [260, 214], k: 0.5, c: '#ff6fae', opts: [['jaar', 'Jaar', JAREN.map(j => [j, j])]], svg: (c, v = {}) => jaarballonnen(c, v),
    // een nieuw neergezet spul krijgt het jaar dat eraan komt (of net begonnen is)
    start: () => { const d = new Date(), j = String(d.getMonth() >= 6 ? d.getFullYear() + 1 : d.getFullYear()); return { jaar: JAREN.includes(j) ? j : JAREN[0] }; } },
];

// ---------- achtergronden (400 x 300) ----------
const sneeuwvlokken = (n, seed, h = 300, stil) => { const s = []; let x = seed; for (let i = 0; i < n; i++) { x = (x * 9301 + 49297) % 233280; const px = x / 233280 * 400; x = (x * 9301 + 49297) % 233280; const py = x / 233280 * h; s.push(`<circle cx="${f(px)}" cy="${f(py)}" r="${f(1.8 + (i % 3))}" fill="#fff" opacity=".9"/>`); } return stil ? s.join('') : delen('sneeuw', s, Math.ceil(n / 2)); };
const achtergronden = [
  { id: 'kerstkamer', n: 'Kerstkamer', svg: () => {
    let s = H.sky('#f3d9b1');
    for (let x = 14; x < 400; x += 44) s += `<rect x="${x}" y="0" width="14" height="210" fill="#ecc994"/>`;
    s += lijn('M0,18 Q50,40 100,18 Q150,40 200,18 Q250,40 300,18 Q350,40 400,18', 7, '#2e8b57') + [50, 150, 250, 350].map(x => `<circle cx="${x}" cy="29" r="6" fill="#e74c3c" ${H.S2}/>`).join('');
    s += `<rect x="240" y="50" width="80" height="90" fill="#24346b" stroke="#fff" stroke-width="8"/><rect x="240" y="50" width="80" height="90" fill="none" ${H.S2}/>` + sneeuwvlokken(14, 7, 300, true).replace(/cx="(\d+(\.\d+)?)"/g, (m, x) => `cx="${f(244 + x * 0.18)}"`).replace(/cy="(\d+(\.\d+)?)"/g, (m, y) => `cy="${f(54 + y * 0.27)}"`) + `<path d="M280,50 V140 M240,95 H320" stroke="#fff" stroke-width="6"/><path d="M240,132 Q280,124 320,132 L320,140 L240,140Z" fill="#fff"/>`;
    s += `<rect y="210" width="400" height="90" fill="#a5683a" ${H.S2}/>`; for (let y = 230; y < 300; y += 22) s += `<path d="M0,${y} H400" stroke="#8a5530" stroke-width="2"/>`;
    s += `<rect x="30" y="96" width="176" height="114" fill="#b5523b" ${H.S2}/>`;
    for (let y = 110; y < 210; y += 16) for (let x = 30 + ((y / 16) % 2) * 14; x < 204; x += 28) s += `<rect x="${x}" y="${y}" width="${Math.min(26, 206 - x)}" height="14" fill="none" stroke="#8e3b28" stroke-width="2"/>`;
    s += `<path d="M66,210 L66,150 Q66,126 92,126 L144,126 Q170,126 170,150 L170,210Z" fill="#2b2020" ${H.S2}/>`;
    s += `<rect x="84" y="192" width="70" height="12" rx="5" fill="#8d5a3b" ${H.S2}/>` + D('vlam', `<path d="M92,194 Q86,168 104,150 Q104,170 114,174 Q112,152 128,136 Q130,160 140,168 Q150,176 146,194Z" fill="#ff9f43" ${H.S2}/><path d="M106,194 Q102,178 114,166 Q118,180 126,182 Q130,172 136,166 Q140,184 134,194Z" fill="#ffd23f"/>`);
    s += `<rect x="20" y="86" width="196" height="14" rx="3" fill="#7a4a2a" ${H.S2}/>` + lijn('M24,100 Q60,114 100,100 Q140,114 180,100 Q200,108 212,100', 6, '#2e8b57');
    for (const [x, col] of [[60, '#e74c3c'], [176, '#fff']]) s += `<path d="M${x - 10},100 L${x + 10},100 L${x + 10},134 Q${x + 26},134 ${x + 26},146 Q${x + 26},158 ${x + 8},158 L${x - 4},158 Q${x - 10},158 ${x - 10},150Z" fill="${col}" ${H.S2}/><rect x="${x - 12}" y="100" width="24" height="9" fill="${col === '#fff' ? '#e74c3c' : '#fff'}" ${H.S2}/>`;
    s += H.objAt('kaars', 118, 86, 34) + H.objAt('kerstboom', 350, 262, 190) + H.objAt('cadeaus', 286, 270, 38);
    return s;
  } },
  { id: 'sneeuwstraat', n: 'Besneeuwde straat', svg: () => {
    let s = H.sky('#c9dcef') + `<circle cx="330" cy="50" r="24" fill="#f6f8fb" opacity=".8"/>`;
    const cols = ['#e06666', '#f6b26b', '#8e7cc3', '#93c47d', '#76a5af', '#e06666'];
    for (let i = 0; i < 6; i++) {
      const x = i * 68 - 6, h = 84 + (i % 3) * 20;
      s += `<rect x="${x}" y="${190 - h}" width="64" height="${h}" fill="${cols[i]}" ${H.S2}/><path d="M${x - 4},${190 - h} L${x + 32},${160 - h} L${x + 68},${190 - h}Z" fill="#b5523b" ${H.S2}/><path d="M${x - 6},${192 - h} L${x + 32},${158 - h} L${x + 70},${192 - h} Q${x + 50},${184 - h} ${x + 32},${178 - h} Q${x + 14},${186 - h} ${x - 6},${192 - h}Z" fill="#fff" ${H.S2}/>`;
      for (let r = 0; r < Math.floor(h / 40); r++) for (const dx of [10, 38]) s += `<rect x="${x + dx}" y="${200 - h + r * 36}" width="16" height="18" fill="#ffe27a" ${H.S2}/>`;
    }
    s += lijn('M0,108 Q30,118 60,108 M136,92 Q170,102 204,92 M272,100 Q306,110 340,100', 3, '#ffd23f') + `<rect y="190" width="400" height="24" fill="#eef3f8" ${H.S2}/><rect y="214" width="400" height="86" fill="#f7f9fc" ${H.S2}/>`;
    s += lijn('M0,248 Q100,240 200,250 Q300,258 400,246', 3, '#d6e2ee') + lijn('M0,278 Q120,270 240,280 Q320,286 400,276', 3, '#d6e2ee');
    return s + sneeuwvlokken(60, 3, 300) + H.objAt('lantaarn', 300, 202, 110) + H.objAt('sneeuwpop', 90, 262, 80);
  } },
  { id: 'vuurwerknacht', n: 'Vuurwerk in de nacht', svg: () => {
    let s = H.sky('#141a3d') + H.stars(40, 31, 180);
    s += pijlKnal(90, 70, 46, ['#ff6fae', '#ffd23f']) + pijlKnal(250, 50, 56, ['#5ab4f0', '#7ed957', '#fff59d'], 18) + pijlKnal(350, 120, 34, ['#ff9f43', '#e74c3c']) + pijlKnal(170, 130, 26, ['#fff59d', '#b388ff'], 12);
    s += lijn('M250,110 Q246,180 252,236 M90,116 Q94,180 88,236', 2.5, '#fff59d', 0.5);
    for (const [x, w, h] of [[0, 50, 70], [46, 40, 96], [84, 60, 60], [140, 36, 110], [172, 70, 76], [238, 44, 100], [278, 64, 64], [338, 62, 88]]) {
      s += `<rect x="${x}" y="${236 - h}" width="${w}" height="${h + 10}" fill="#232a52" ${H.S2}/>`;
      for (let y = 246 - h; y < 226; y += 18) for (let xx = x + 8; xx < x + w - 10; xx += 16) s += `<rect x="${xx}" y="${y}" width="8" height="9" fill="${(xx + y) % 3 ? '#ffd23f' : '#3a4372'}"/>`;
    }
    return s + `<path d="M0,240 Q200,226 400,242 L400,300 L0,300Z" fill="#1f3d2b" ${H.S2}/>`;
  } },
];

// ---------- geluiden (Web Audio, zie sfx.js) ----------
const B = () => SFX.bouw;
const belletje = (o, t, v = 0.12, fr = 2600) => { [1, 2.76, 5.4].forEach((m, i) => B().T(o, t, 'sine', [[0, fr * m]], 0.35 - i * 0.08, v / (i + 1), { perc: 1 })); };
const rinkel = (o, t, v = 0.3) => { B().N(o, t, 0.12, v, { perc: 1, filt: { type: 'highpass', f: 6000 } }); belletje(o, t, 0.06, B().rnd(2400, 3400)); belletje(o, t + 0.02, 0.05, B().rnd(2400, 3400)); };
const speeldoos = (o, t, n, d, v = 0.16) => { const hz = B().hz(n); B().T(o, t, 'sine', [[0, hz]], d + 0.4, v, { perc: 1 }); B().T(o, t, 'triangle', [[0, hz * 2]], d * 0.6 + 0.2, v * 0.25, { perc: 1 }); };
// Jingle Bells (1857, vrij van rechten): het begin van het refrein. [noot, tellen]
const LIEDJE = [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4]];
const geluiden = {
  belletjes: { n: 'Belletjes', e: '🔔', d: 2, f: (o, t) => { for (let i = 0; i < 14; i++) rinkel(o, t + i * 0.13 + (i % 2) * 0.02, i % 4 === 0 ? 0.35 : 0.22); } },
  kerstliedje: { n: 'Kerstliedje', e: '🎄', d: 4.4, f: (o, t) => {
    const tel = 0.26; let x = t;
    for (const [n, l] of LIEDJE) { speeldoos(o, x, n, l * tel); x += l * tel; }
    [[48, 0], [43, 4], [48, 8], [43, 12]].forEach(([n, b]) => B().T(o, t + b * tel, 'triangle', [[0, B().hz(n)]], 4 * tel, 0.14, { perc: 1 }));
    for (let i = 0; i < 16; i += 2) rinkel(o, t + i * tel, 0.12);
  } },
  vuurwerk: { n: 'Vuurwerk', e: '🎆', d: 2.6, f: (o, t) => {
    B().T(o, t, 'sine', [[0, 700], [0.9, 2200]], 0.9, 0.12, { a: 0.05, lfo: { rate: 18, depth: 40 } }); B().N(o, t, 0.9, 0.12, { a: 0.1, filt: { type: 'bandpass', f: 2500, q: 3 } });
    B().T(o, t + 0.95, 'sine', [[0, 110], [0.6, 35]], 0.7, 0.9, { perc: 1 }); B().N(o, t + 0.95, 1, 0.8, { perc: 1, filt: { f: 1500, f1: 120 } });
    for (let i = 0; i < 40; i++) B().N(o, t + 1.15 + B().rnd(0, 1.3), 0.03, B().rnd(0.15, 0.5), { perc: 1, filt: { type: 'highpass', f: B().rnd(2500, 6000) } });
  } },
  aftellen: { n: 'Aftellen', e: '⏰', d: 3.4, f: (o, t) => {
    for (let i = 0; i < 4; i++) B().T(o, t + i * 0.36, 'square', [[0, i % 2 ? 1500 : 1900]], 0.04, 0.12, { perc: 1, filt: { f: 3000 } });
    [0, 0.7].forEach(x => [1, 2.4, 3, 4.2].forEach((m, i) => B().T(o, t + 1.5 + x, 'sine', [[0, 196 * m]], 1.8 - i * 0.3, 0.3 / (i + 1), { perc: 1 })));
  } },
};

Pakket({
  thema: { id: 'kerst', n: 'Kerst & Oud en Nieuw', e: '🎄', seizoen: { van: '12-06', tot: '01-06' } },
  bestaand: ['o:den', 'o:cadeau', 'o:taart', 'o:ster', 'o:ballon', 'o:knal', 's:bergen', 's:nacht'],
  spullen, achtergronden, geluiden,
  themaGeluiden: ['juichen', 'tada', 'knisper', 'boem'],
  klank: {
    'o:kerstboom': opt => opt.lichtjes === 'uit' ? null : 'kerstliedje', 'o:rendier': 'belletjes', 'o:cadeaus': 'tada', 'o:klok': 'aftellen',
    'o:vuurpijl': opt => ['vliegen', 'knal'].includes(opt.stand) ? 'vuurwerk' : null, 'o:vuurwerkfontein': opt => opt.vuur === 'uit' ? null : 'vuurwerk',
    'o:kinderchampagne': opt => opt.bubbels === 'nee' ? null : 'tada',
  },
  woorden: {
    'o:kerstboom': 'kerst kerstmis boom piek lichtjes', 'o:cadeaus': 'cadeau cadeautjes pakjes kado kadootjes', 'o:sneeuwpop': 'sneeuw winter sneeuwman',
    'o:kerstbal': 'bal ballen kerst versiering', 'o:kaars': 'kaarsje kaarslicht vlam', 'o:kerstkrans': 'krans deur kerst',
    'o:rendier': 'rudolf hert kerstman slee', 'o:oliebollen': 'oliebol oud en nieuw oudjaar poedersuiker', 'o:appelflap': 'flap gebak oud en nieuw',
    'o:vuurpijl': 'vuurwerk pijl raket knal oud en nieuw', 'o:vuurwerkfontein': 'vuurwerk fontein sterretjes', 'o:kinderchampagne': 'champagne drinken proost glas fles',
    'o:klok': 'tijd twaalf middernacht aftellen', 'o:jaarballonnen': 'nieuwjaar jaar ballon ballonnen feest', 's:kerstkamer': 'kerst open haard openhaard woonkamer',
    's:sneeuwstraat': 'sneeuw winter straat', 's:vuurwerknacht': 'vuurwerk nacht oud en nieuw nieuwjaar', 'o:den': 'kerstboom',
  },
});
})();
