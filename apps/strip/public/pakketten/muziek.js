// Thema Muziek: een compleet pakket als voorbeeld. Nieuwe spullen, twee achtergronden, drie houdingen voor
// personen en eigen geluiden (gemaakt met Web Audio, geen geluidsbestanden). Alles is zelf getekend.
(function () {
'use strict';
// Gereedschap uit art.js en sfx.js (in het losse filmpje is er geen ART: dan worden de tekeningen nooit gebruikt).
const ART_ = window.ART || {}, OL = ART_.OL || '#2b2536', shade = ART_.shade || (c => c), f = ART_.f || (n => n);
const H = ART_.hulp || {};
const S = (w = 3.5) => H.S ? H.S(w) : '';
const lijn = (d, w, col, op) => H.lijn(d, w, col, op);
const D = H.D || ((n, s) => s), delen = H.delen || ((n, l) => l.join('')); // bewegende delen, zie art.js
const noot = (x, y, s = 1, c = OL) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M8,-26 L8,0" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/><path d="M8,-26 Q16,-22 18,-14" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="2" cy="1" rx="7.5" ry="5.5" transform="rotate(-20 2 1)" fill="${c}"/></g>`;
const golf = (x, y, r, kant = 1) => lijn(`M${x},${y - r} Q${x + kant * r * 0.6},${y} ${x},${y + r}`, 3.5, OL);

// ---------- tekeningen ----------
function trom(cx, top, w, h, c) { // trommel van voren: romp + vel bovenop
  return `<rect x="${cx - w / 2}" y="${top}" width="${w}" height="${h}" fill="${c}" ${S(3)}/><rect x="${cx - w / 2}" y="${top + h - 7}" width="${w}" height="7" fill="${shade(c, -0.25)}" ${S(2.5)}/>`
    + `<ellipse cx="${cx}" cy="${top}" rx="${w / 2}" ry="${w / 7}" fill="#f7f3ea" ${S(3)}/>`;
}
const cymbaal = (cx, cy, rx, rot = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx / 4.5}" transform="rotate(${rot} ${cx} ${cy})" fill="#f4c542" ${S(3)}/><ellipse cx="${cx}" cy="${cy}" rx="${rx / 5}" ry="${rx / 14}" transform="rotate(${rot} ${cx} ${cy})" fill="#d9a21b"/>`;
const statief = (x, top, voet = 190) => lijn(`M${x},${voet - 26} L${x},${top}`, 5) + lijn(`M${x},${voet - 26} L${x - 16},${voet} M${x},${voet - 26} L${x + 16},${voet}`, 4.5);

function drumstel(c, v) {
  let s = statief(30, 64) + statief(232, 44) + cymbaal(30, 62, 26) + cymbaal(30, 70, 26) + cymbaal(230, 40, 32, -12);
  s += trom(100, 62, 50, 30, c) + trom(162, 62, 50, 30, c);
  s += `<circle cx="131" cy="130" r="60" fill="${c}" ${S()}/><circle cx="131" cy="130" r="47" fill="#f7f3ea" ${S(3)}/><path d="${ART_.starD ? ART_.starD(131, 130, 20, 9) : ''}" fill="${c}" ${S(2.5)}/>`;
  s += `<path d="M86,186 L96,172 M176,186 L166,172" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>`;
  s += lijn('M50,150 L36,190 M50,150 L64,190', 4.5) + trom(50, 118, 56, 26, c);
  s += lijn('M222,176 L216,192 M240,176 L246,192', 4.5) + trom(229, 122, 48, 56, c);
  if (v.toestand === 'spelen') s += delen('toon', [golf(76, 54, 12, -1), golf(186, 54, 12), golf(6, 52, 12, -1), golf(256, 24, 12)]) + delen('noot', [noot(118, 26, 0.9), noot(152, 14, 0.8, shade(c, -0.1))]);
  return s;
}
function stok(x1, y1, x2, y2) { return lijn(`M${f(x1)},${f(y1)} L${f(x2)},${f(y2)}`, 10) + lijn(`M${f(x1)},${f(y1)} L${f(x2)},${f(y2)}`, 5, '#ecc88c') + `<circle cx="${f(x2)}" cy="${f(y2)}" r="4.5" fill="#ecc88c" ${S(2.5)}/>`; }
function gitaarVorm(c, v) {
  const el = v.soort === 'elektrisch';
  let s = `<rect x="43" y="14" width="14" height="140" fill="#8d5a3b" ${S(3)}/>` + [40, 64, 88, 112].map(y => `<path d="M44,${y} H56" stroke="#e8d7b0" stroke-width="2"/>`).join('');
  s += `<path d="M38,2 L62,2 L60,28 L40,28Z" fill="#5c3a22" ${S(3)}/>` + [8, 16, 23].map(y => `<circle cx="35" cy="${y}" r="3.5" fill="#ddd" ${S(2)}/><circle cx="65" cy="${y}" r="3.5" fill="#ddd" ${S(2)}/>`).join('');
  if (el) s += `<path d="M30,132 Q18,108 30,98 Q44,112 46,128 L54,128 Q56,104 74,92 Q84,112 70,140 Q96,168 86,210 Q78,250 50,252 Q20,250 14,214 Q8,168 30,132Z" fill="${c}" ${S()}/>`
    + `<rect x="36" y="160" width="28" height="9" rx="2" fill="#333" ${S(2)}/><rect x="36" y="182" width="28" height="9" rx="2" fill="#333" ${S(2)}/><circle cx="74" cy="214" r="5" fill="#eee" ${S(2)}/><circle cx="66" cy="230" r="5" fill="#eee" ${S(2)}/>`;
  else s += `<path d="M50,116 Q82,116 82,144 Q82,160 72,168 Q94,184 92,212 Q90,252 50,254 Q10,252 8,212 Q6,184 28,168 Q18,160 18,144 Q18,116 50,116Z" fill="${c}" ${S()}/><circle cx="50" cy="166" r="13" fill="#3b2416" ${S(2.5)}/>`;
  s += `<rect x="36" y="214" width="28" height="8" rx="2" fill="#5c3a22" ${S(2)}/>` + [45, 48.5, 51.5, 55].map(x => `<path d="M${x},20 L${x},218" stroke="#f2f2f2" stroke-width="1.2"/>`).join('');
  return s;
}

// Publiek van achteren, voor onderaan in een vakje: je kijkt met de mensen mee naar het podium.
// Elk mens is een eigen bewegend deel (dansen), en de armen ook (juichen, klappen), zie anim.js.
const HUID = ['#ffe0c7', '#f6c7a1', '#e0a877', '#b97a4c', '#7a4a2c'], HAAR = ['#3b2416', '#f2c94c', '#1f1a1a', '#d35400', '#8a5a2b', '#dfe6e9'];
const TRUI = ['#3498db', '#ffd23f', '#7ed957', '#ff6fae', '#9b59b6', '#ff8c42', '#16a085'];
function publiek(c, v) {
  const mens = (x, y, g, i) => {
    const huid = HUID[i % HUID.length], haar = HAAR[(i * 5 + 2) % HAAR.length], trui = i === 3 ? c : TRUI[(i * 3 + 1) % TRUI.length], r = 20 * g;
    const arm = (kant, px, py) => { const sx = x + kant * 24 * g, sy = y + 34 * g; return D('klap' + (kant < 0 ? 'l' : 'r'), lijn(`M${f(sx)},${f(sy)} L${f(px)},${f(py)}`, f(15 * g)) + lijn(`M${f(sx)},${f(sy)} L${f(px)},${f(py)}`, f(9 * g), trui) + `<circle cx="${f(px)}" cy="${f(py)}" r="${f(7 * g)}" fill="${huid}" ${S(2.5)}/>`, [f(sx), f(sy)], i % 4 + 1); };
    let t = '';
    if (v.doen === 'juichen') t += arm(-1, x - 38 * g, y - 26 * g) + arm(1, x + 38 * g, y - 26 * g);
    if (v.doen === 'klappen') t += arm(-1, x - 7 * g, y - 34 * g) + arm(1, x + 7 * g, y - 34 * g);
    t += `<path d="M${f(x - 32 * g)},${f(y + 90 * g)} L${f(x - 32 * g)},${f(y + 44 * g)} Q${f(x - 32 * g)},${f(y + 22 * g)} ${f(x)},${f(y + 22 * g)} Q${f(x + 32 * g)},${f(y + 22 * g)} ${f(x + 32 * g)},${f(y + 44 * g)} L${f(x + 32 * g)},${f(y + 90 * g)}Z" fill="${trui}" ${S(3)}/>`;
    t += `<circle cx="${f(x - r)}" cy="${f(y + 2 * g)}" r="${f(5 * g)}" fill="${huid}" ${S(2.5)}/><circle cx="${f(x + r)}" cy="${f(y + 2 * g)}" r="${f(5 * g)}" fill="${huid}" ${S(2.5)}/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${haar}" ${S(3)}/>`;
    if (i % 3 === 1) t += `<circle cx="${f(x - r * 0.9)}" cy="${f(y - r * 0.5)}" r="${f(8 * g)}" fill="${haar}" ${S(2.5)}/><circle cx="${f(x + r * 0.9)}" cy="${f(y - r * 0.5)}" r="${f(8 * g)}" fill="${haar}" ${S(2.5)}/>`; // staartjes
    return D('dans', t, null, i % 5 + 1);
  };
  let s = '';
  if (v.rijen !== '1') for (let i = 0; i < 6; i++) s += mens(62 + i * 64, 38 + (i % 2) * 6, 0.85, i + 7);
  for (let i = 0; i < 7; i++) s += mens(26 + i * 62, (v.rijen === '1' ? 44 : 78) + (i % 2) * 8, 1, i);
  return s;
}

const spullen = [
  { id: 'publiek', n: 'Publiek', vb: [424, 170], k: 0.36, c: '#e74c3c', opts: [['doen', 'Wat doen ze?', [['kijken', 'Kijken'], ['juichen', 'Juichen'], ['klappen', 'Klappen']]], ['rijen', 'Rijen', [['2', 'Twee rijen'], ['1', 'Eén rij']]]], svg: (c, v = {}) => publiek(c, v) },
  { id: 'drumstel', n: 'Drumstel', vb: [262, 196], k: 0.5, c: '#e74c3c', opts: [['toestand', 'Spelen', [['stil', 'Stil'], ['spelen', 'Spelen!']]]], svg: (c, v = {}) => drumstel(c, v) },
  { id: 'drumstokken', n: 'Drumstokken', vb: [120, 120], k: 0.16, c: '#ecc88c', svg: () => stok(14, 106, 100, 14) + stok(14, 14, 100, 106) },
  { id: 'drumkruk', n: 'Drumkruk', vb: [110, 140], k: 0.24, c: '#2c3e50', svg: c => lijn('M55,40 L55,96', 7) + lijn('M55,96 L20,136 M55,96 L90,136 M55,96 L55,132', 5) + `<ellipse cx="55" cy="40" rx="44" ry="16" fill="${shade(c, -0.2)}" ${S()}/><ellipse cx="55" cy="32" rx="44" ry="16" fill="${c}" ${S()}/>` },
  { id: 'bekken', n: 'Bekken', vb: [150, 210], k: 0.42, c: '#f4c542', svg: () => statief(75, 36, 206) + cymbaal(75, 34, 66, -10) },
  { id: 'gitaar', n: 'Gitaar', vb: [100, 258], k: 0.42, c: '#e67e22', opts: [['soort', 'Soort', [['akoestisch', 'Gewoon'], ['elektrisch', 'Elektrisch']]]], svg: (c, v = {}) => gitaarVorm(c, v) },
  { id: 'microfoon', n: 'Microfoon', vb: [90, 270], k: 0.6, c: '#9aa5b1', svg: c => lijn('M45,66 L45,236', 6) + lijn('M45,236 L18,266 M45,236 L72,266 M45,236 L45,262', 5)
    + `<rect x="37" y="50" width="16" height="34" rx="6" fill="#333" ${S(3)}/><ellipse cx="45" cy="30" rx="20" ry="24" fill="${c}" ${S()}/>` + [18, 28, 38].map(y => `<path d="M${30},${y} H60" stroke="${shade(c, -0.3)}" stroke-width="2"/>`).join('') },
  { id: 'keyboard', n: 'Keyboard', vb: [270, 150], k: 0.3, c: '#2c3e50', svg: c => lijn('M60,60 L210,146 M210,60 L60,146', 7) + `<rect x="6" y="10" width="258" height="52" rx="8" fill="${c}" ${S()}/><rect x="16" y="32" width="238" height="24" fill="#fff" ${S(2.5)}/>`
    + Array.from({ length: 13 }, (_, i) => `<path d="M${f(16 + (i + 1) * 238 / 14)},32 V56" stroke="${OL}" stroke-width="2"/>`).join('')
    + [0, 1, 3, 4, 5, 7, 8, 10, 11, 12].map(i => `<rect x="${f(16 + (i + 1) * 238 / 14 - 5)}" y="32" width="10" height="14" fill="${OL}"/>`).join('') + `<circle cx="30" cy="21" r="4" fill="#7ed957"/><rect x="190" y="16" width="56" height="10" rx="3" fill="#7fd3ff" ${S(2)}/>` },
  { id: 'versterker', n: 'Versterker', vb: [160, 150], k: 0.3, c: '#3a3a3a', svg: c => `<rect x="6" y="6" width="148" height="138" rx="10" fill="${c}" ${S()}/><rect x="16" y="16" width="128" height="22" rx="4" fill="#d8b46a" ${S(2.5)}/>`
    + [34, 58, 82, 106, 126].map(x => `<circle cx="${x}" cy="27" r="5" fill="#222" ${S(2)}/>`).join('') + `<rect x="18" y="48" width="124" height="86" rx="6" fill="#4a4a4a" ${S(3)}/>`
    + [60, 74, 88, 102, 116].map(y => `<path d="M22,${y} H138" stroke="#2c2c2c" stroke-width="3"/>`).join('') },
  { id: 'luidspreker', n: 'Luidspreker', vb: [130, 210], k: 0.42, c: '#2f3542', opts: [['toestand', 'Geluid', [['stil', 'Stil'], ['aan', 'Muziek aan']]]], svg: (c, v = {}) => `<rect x="14" y="6" width="102" height="198" rx="10" fill="${c}" ${S()}/>`
    + D('boem', `<circle cx="65" cy="58" r="26" fill="#555" ${S(3)}/><circle cx="65" cy="58" r="10" fill="#222"/>`, [65, 58]) + D('boem', `<circle cx="65" cy="142" r="40" fill="#555" ${S(3)}/><circle cx="65" cy="142" r="16" fill="#222"/>`, [65, 142], 2)
    + (v.toestand === 'aan' ? delen('toon', [golf(118, 70, 14), golf(124, 130, 22), golf(4, 100, 16, -1)]) + D('noot', noot(112, 28, 0.8)) : '') },
];

const achtergronden = [
  { id: 'podium', n: 'Podium', svg: () => {
    let s = H.sky('#2a1745') + `<rect y="20" width="400" height="190" fill="#3b2060"/>`;
    for (const [x, kant] of [[0, 1], [400, -1]]) s += `<path d="M${x},0 L${x + kant * 92},0 Q${x + kant * 70},120 ${x + kant * 96},214 L${x},214Z" fill="#c0392b" ${H.S2}/>` + [26, 52, 74].map(d => lijn(`M${x + kant * d},6 Q${x + kant * (d - 10)},110 ${x + kant * (d + 6)},210`, 3, '#8e2a20')).join('');
    s += `<path d="M0,0 H400 V30 Q350,46 300,30 Q250,46 200,30 Q150,46 100,30 Q50,46 0,30Z" fill="#a93226" ${H.S2}/>`;
    for (const x of [120, 200, 280]) s += D('licht', `<path d="M${x - 8},38 L${x - 70},214 L${x + 70},214 L${x + 8},38Z" fill="#fff7c2" opacity=".22"/>`, null, x % 3) + `<rect x="${x - 10}" y="30" width="20" height="14" rx="3" fill="#555" ${H.S2}/>`;
    s += `<rect y="206" width="400" height="94" fill="#b5793e" ${H.S2}/>`;
    for (let y = 222; y < 300; y += 18) s += `<path d="M0,${y} H400" stroke="#8d5a2b" stroke-width="2"/>`;
    s += `<ellipse cx="200" cy="232" rx="120" ry="16" fill="#fff7c2" opacity=".25"/><rect y="286" width="400" height="14" fill="#5a3a1e"/>`;
    return s;
  } },
  { id: 'oefenkamer', n: 'Oefenkamer', svg: () => {
    let s = H.sky('#d9cdb8');
    for (let x = 0; x < 400; x += 34) for (let y = 0; y < 206; y += 34) s += `<rect x="${x + 3}" y="${y + 3}" width="28" height="28" rx="6" fill="${(x / 34 + y / 34) % 2 ? '#a89a83' : '#b9ab93'}"/>`;
    s += `<rect x="40" y="36" width="70" height="92" fill="#fff" ${H.S2}/><path d="${ART_.starD ? ART_.starD(75, 72, 22, 9) : ''}" fill="#f4c542" ${H.S2}/><rect x="52" y="104" width="46" height="12" fill="#e74c3c"/>`;
    s += `<rect x="150" y="50" width="60" height="44" fill="#7fd3ff" ${H.S2}/>` + noot(166, 84, 0.8) + noot(188, 80, 0.7);
    s += `<rect y="206" width="400" height="94" fill="#8a6a4a" ${H.S2}/><ellipse cx="190" cy="262" rx="150" ry="26" fill="#6c5ce7" ${H.S2}/><ellipse cx="190" cy="262" rx="120" ry="18" fill="none" stroke="#a29bfe" stroke-width="4"/>`;
    s += H.objAt('versterker', 344, 236, 70) + H.objAt('luidspreker', 22, 230, 84);
    return s;
  } },
];

// Houdingen voor personen. vast(linkerhand, rechterhand) tekent wat ze vasthouden.
const houdingen = {
  drummen: { n: 'Drummen', aL: [-44, 30], aR: [62, 150], lL: [-8, -3], lR: [8, 3],
    vast: (l, r) => stok(l[0], l[1], l[0] - 40, l[1] + 18) + stok(r[0], r[1], r[0] + 30, r[1] - 38) },
  gitaarspelen: { n: 'Gitaar spelen', aL: [-20, 40], aR: [50, 120], lL: [-6, -3], lR: [6, 3],
    vast: (l, r) => {
      const nx = r[0] + 14, ny = r[1] - 9;
      return lijn(`M104,178 L${f(nx)},${f(ny)}`, 13) + lijn(`M104,178 L${f(nx)},${f(ny)}`, 8, '#8d5a3b') + `<rect x="${f(nx - 4)}" y="${f(ny - 9)}" width="16" height="16" rx="3" transform="rotate(-30 ${f(nx + 4)} ${f(ny - 1)})" fill="#5c3a22" ${S(2.5)}/>`
        + `<g transform="rotate(-30 92 192)"><ellipse cx="78" cy="194" rx="36" ry="30" fill="#e67e22" ${S()}/><ellipse cx="110" cy="194" rx="26" ry="23" fill="#e67e22" ${S()}/><ellipse cx="78" cy="194" rx="34" ry="28" fill="#e67e22"/><circle cx="104" cy="194" r="9" fill="#3b2416" ${S(2)}/><rect x="56" y="186" width="7" height="18" rx="2" fill="#5c3a22"/></g>`;
    } },
  zingen: { n: 'Zingen', aL: [-70, -100], aR: [20, -160], lL: [-6, -3], lR: [6, 3],
    vast: (l, r) => {
      const dx = 100 - r[0], dy = 90 - r[1], len = Math.hypot(dx, dy) || 1, ex = r[0] + dx / len * 32, ey = r[1] + dy / len * 32;
      return lijn(`M${f(r[0] - dx / len * 6)},${f(r[1] - dy / len * 6)} L${f(ex)},${f(ey)}`, 11, '#333') + `<circle cx="${f(ex)}" cy="${f(ey)}" r="10" fill="#9aa5b1" ${S(3)}/>` + noot(150, 60, 0.7) + noot(166, 40, 0.55);
    } },
};

// ---------- geluiden (Web Audio, zie sfx.js) ----------
const B = () => SFX.bouw;
const kick = (o, t, v = 0.9) => B().T(o, t, 'sine', [[0, 150], [0.18, 48]], 0.26, v, { perc: 1 });
const snare = (o, t, v = 0.6) => { B().N(o, t, 0.16, v, { perc: 1, filt: { type: 'bandpass', f: 1900, q: 0.7 } }); B().T(o, t, 'triangle', [[0, 210], [0.08, 160]], 0.1, v * 0.4, { perc: 1 }); };
const hihat = (o, t, v = 0.22) => B().N(o, t, 0.05, v, { perc: 1, filt: { type: 'highpass', f: 7000 } });
const crash = (o, t, v = 0.55) => { B().N(o, t, 1.6, v, { perc: 1, filt: { type: 'highpass', f: 4500 } }); [3150, 4720, 5380, 6900].forEach(fr => B().T(o, t, 'square', [[0, fr]], 1.2, 0.012, { perc: 1 })); };
const akkoord = (o, t, noten, v = 0.11) => noten.forEach((n, i) => { const hz = B().hz(n); B().T(o, t + i * 0.022, 'sawtooth', [[0, hz]], 1.5, v, { perc: 1, filt: { f: 3200, f1: 500, t1: 0.9 } }); B().T(o, t + i * 0.022, 'triangle', [[0, hz * 2]], 0.8, v * 0.35, { perc: 1 }); });

const geluiden = {
  drumritme: { n: 'Drumritme', e: '🥁', d: 2.2, f: (o, t) => { for (let i = 0; i < 16; i++) { const x = t + i * 0.125; hihat(o, x); if ([0, 5, 8, 13].includes(i)) kick(o, x); if ([4, 12].includes(i)) snare(o, x); } crash(o, t + 2, 0.35); kick(o, t + 2); } },
  drumroffel: { n: 'Roffel', e: '🥁', d: 1.9, f: (o, t) => { let x = t, gap = 0.09; for (let i = 0; i < 24; i++) { snare(o, x, 0.18 + i * 0.02); x += gap; gap = Math.max(0.035, gap * 0.93); } kick(o, x + 0.05); crash(o, x + 0.05); } },
  bekken: { n: 'Bekken', e: '🔔', d: 1.7, f: (o, t) => crash(o, t, 0.7) },
  gitaar: { n: 'Gitaar', e: '🎸', d: 2, f: (o, t) => { akkoord(o, t, [40, 47, 52, 56, 59, 64]); akkoord(o, t + 0.85, [45, 52, 57, 61, 64], 0.1); } },
  applaus: { n: 'Applaus', e: '👏', d: 2.6, f: (o, t) => { B().N(o, t, 2.6, 0.14, { a: 0.3, r: 0.9, filt: { type: 'bandpass', f: 1500, q: 0.6 } }); for (let i = 0; i < 70; i++) B().N(o, t + B().rnd(0, 2.3), 0.035, B().rnd(0.15, 0.45), { perc: 1, filt: { type: 'bandpass', f: B().rnd(900, 2600), q: 1.4 } }); } },
  microfoon: { n: 'Microfoon tik-tik', e: '🎤', d: 1.9, f: (o, t) => { [0, 0.35].forEach(x => { B().T(o, t + x, 'sine', [[0, 95], [0.12, 45]], 0.16, 0.8, { perc: 1 }); B().N(o, t + x, 0.08, 0.35, { perc: 1, filt: { f: 500 } }); }); B().T(o, t + 0.8, 'sine', [[0, 2500], [1, 2650]], 1.05, 0.05, { a: 0.45, r: 0.2, lfo: { rate: 5, depth: 12 } }); } },
};

Pakket({
  thema: { id: 'muziek', n: 'Muziek', e: '🥁' },
  bestaand: ['o:muziek'],
  spullen, achtergronden, houdingen, geluiden,
  themaGeluiden: ['muziek', 'juichen'],
  klank: {
    'o:drumstel': opt => opt.toestand === 'spelen' ? 'drumritme' : null, // een stil drumstel maakt geen geluid
    'o:luidspreker': opt => opt.toestand === 'aan' ? 'muziek' : null,
    'o:publiek': opt => opt.doen === 'juichen' ? 'juichen' : opt.doen === 'klappen' ? 'applaus' : null,
    'o:bekken': 'bekken', 'o:gitaar': 'gitaar', 'o:microfoon': 'microfoon', 'o:keyboard': 'muziek',
    'houding:drummen': 'drumroffel', 'houding:gitaarspelen': 'gitaar', 'houding:zingen': 'muziek',
  },
  woorden: {
    'o:drumstel': 'drums drum drummen drummer trommel trommels slagwerk', 'o:drumstokken': 'stokken stokjes drumstok drumstokjes',
    'o:drumkruk': 'kruk krukje stoel drumstoel', 'o:bekken': 'cymbal bekkens', 'o:gitaar': 'gitarist elektrische basgitaar rock',
    'o:microfoon': 'mic microfoon zingen zanger zangeres', 'o:keyboard': 'piano orgel toetsen synthesizer', 'o:versterker': 'speaker box amp',
    'o:luidspreker': 'speaker box boxen geluid', 's:podium': 'concert optreden show toneel', 's:oefenkamer': 'repetitieruimte garage band oefenen',
    'o:muziek': 'noten liedje', 'o:publiek': 'mensen zaal show theater toeschouwers kijkers klappen applaus juichen fans concert voorstelling',
  },
});
// het publiek hoort ook bij de mensen
Pakket({ thema: { id: 'personen', n: 'Personen', e: '🧒' }, bestaand: ['o:publiek'] });
})();
