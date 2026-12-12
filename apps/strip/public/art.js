/* Stripmaker – alle tekeningen, zelf getekend in SVG.
   Alles wordt hier als tekst (SVG) gemaakt, zodat het scherp blijft op elke grootte. */
(function () {
'use strict';
const OL = '#2b2536';
const f = n => Math.round(n * 10) / 10;
const S = (w = 3.5) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

// Bewegende delen (zie anim.js): D geeft een stukje tekening een naam, zonder dat het er anders uitziet.
// o = [x, y] is het draaipunt (anders het midden van het stukje), i = volgnummer (dan bewegen ze niet allemaal gelijk).
// X is een extraatje dat je alleen ziet als dat deel beweegt (spaken in een draaiend wiel, rook uit een schoorsteen).
const D = (naam, svg, o, i) => svg ? `<g class="d-${naam}"${o || i ? ` style="${o ? `transform-box:view-box;transform-origin:${o[0]}px ${o[1]}px;` : ''}${i ? `--i:${i}` : ''}"` : ''}>${svg}</g>` : '';
const X = (bij, svg) => `<g class="d-x d-x-${bij}" display="none">${svg}</g>`;
const delen = (naam, lijst, per = 1) => { let uit = ''; for (let i = 0; i < lijst.length; i += per) uit += D(naam, lijst.slice(i, i + per).join(''), null, i / per + 1); return uit; };
function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function shade(hex, amt) {
  let c = String(hex || '#888').replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  let r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}
// "Blob": cirkels die samen één vorm met één buitenlijn vormen (wolken, bomen, krullen)
function blob(circles, fill, sw = 3.5, extra = '') {
  return circles.map(c => `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(c[2])}" fill="${fill}" stroke="${OL}" stroke-width="${sw * 2}"/>`).join('')
    + circles.map(c => `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(c[2])}" fill="${fill}"/>`).join('') + extra;
}
function heartD(cx, cy, s) {
  const p = (x, y) => `${f(cx + x * s)},${f(cy + y * s)}`;
  return `M${p(0, 0.35)} C${p(-0.15, 0.2)} ${p(-0.5, 0)} ${p(-0.5, -0.2)} C${p(-0.5, -0.45)} ${p(-0.15, -0.5)} ${p(0, -0.28)} C${p(0.15, -0.5)} ${p(0.5, -0.45)} ${p(0.5, -0.2)} C${p(0.5, 0)} ${p(0.15, 0.2)} ${p(0, 0.35)}Z`;
}
function starD(cx, cy, R, r, n = 5, rot = -90) {
  let d = '';
  for (let i = 0; i < n * 2; i++) { const a = (rot + i * 180 / n) * Math.PI / 180, rr = i % 2 ? r : R; d += (i ? 'L' : 'M') + f(cx + rr * Math.cos(a)) + ',' + f(cy + rr * Math.sin(a)); }
  return d + 'Z';
}
function dropD(cx, cy, s) {
  const p = (x, y) => `${f(cx + x * s)},${f(cy + y * s)}`;
  return `M${p(0, -1)} C${p(0.45, -0.35)} ${p(0.7, 0)} ${p(0.7, 0.3)} A${f(0.7 * s)},${f(0.7 * s)} 0 0 1 ${p(-0.7, 0.3)} C${p(-0.7, 0)} ${p(-0.45, -0.35)} ${p(0, -1)}Z`;
}

/* ---------------- Gezichten ---------------- */
const EXPRS = [['blij', 'Blij'], ['lachen', 'Lachen'], ['verdrietig', 'Verdrietig'], ['huilen', 'Huilen'], ['boos', 'Boos'],
  ['verbaasd', 'Verbaasd'], ['bang', 'Bang'], ['verliefd', 'Verliefd'], ['slapen', 'Slapen'], ['knipoog', 'Knipoog'],
  ['tong', 'Tong uit'], ['roepen', 'Roepen'], ['twijfel', 'Twijfel'], ['stoer', 'Stoer']];

// o.lid = huidkleur: dan komen er oogleden bij die je alleen ziet als het gezicht knippert (anim.js).
function face(cx, cy, s, ex, o = {}) { return gezicht(cx, cy, s, ex, o) + (o.lid ? X('knipper', D('lid', [cx - 15 * s, cx + 15 * s].map(x => `<ellipse cx="${f(x)}" cy="${f(cy)}" rx="${f(10.5 * s)}" ry="${f(11.5 * s)}" fill="${o.lid}"/><path d="M${f(x - 7 * s)},${f(cy + 1 * s)} q${f(7 * s)},${f(5 * s)} ${f(14 * s)},0" fill="none" stroke="${OL}" stroke-width="${f(3.2 * s)}" stroke-linecap="round"/>`).join(''))) : ''); }
function gezicht(cx, cy, s, ex, o = {}) {
  const L = cx - 15 * s, R = cx + 15 * s, ey = cy, my = o.my != null ? o.my : cy + 20 * s;
  const w = v => f(v * s), P = (x, y) => `${f(x)},${f(y)}`;
  const st = `stroke="${OL}" stroke-width="${w(3.2)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  const blik = (x, svg) => o.lid || o.dier ? D('blik', svg, [f(x), f(ey)]) : svg;
  const dot = (x, sc = 1, dx = 0) => (o.whites ? `<ellipse cx="${f(x)}" cy="${f(ey)}" rx="${w(8 * sc)}" ry="${w(9 * sc)}" fill="#fff" stroke="${OL}" stroke-width="${w(2)}"/>` : '')
    + blik(x, `<ellipse cx="${f(x + dx * s)}" cy="${f(ey)}" rx="${w(4.6 * sc)}" ry="${w(6 * sc)}" fill="${OL}"/><circle cx="${f(x + dx * s + 1.6 * s)}" cy="${f(ey - 2.4 * s)}" r="${w(1.7 * sc)}" fill="#fff"/>`);
  const happyEye = x => `<path d="M${P(x - 6 * s, ey + 2 * s)} Q${P(x, ey - 7 * s)} ${P(x + 6 * s, ey + 2 * s)}" ${st}/>`;
  const closedEye = x => `<path d="M${P(x - 6 * s, ey)} Q${P(x, ey + 5 * s)} ${P(x + 6 * s, ey)}" ${st}/>`;
  const cheeks = (c = '#ff8fa3', op = 0.5) => `<ellipse cx="${f(cx - 25 * s)}" cy="${f(cy + 11 * s)}" rx="${w(7)}" ry="${w(4.5)}" fill="${c}" opacity="${op}"/><ellipse cx="${f(cx + 25 * s)}" cy="${f(cy + 11 * s)}" rx="${w(7)}" ry="${w(4.5)}" fill="${c}" opacity="${op}"/>`;
  const brows = (li, lo) => `<path d="M${P(L - 7 * s, ey + lo * s)} L${P(L + 6 * s, ey + li * s)}" ${st}/><path d="M${P(R + 7 * s, ey + lo * s)} L${P(R - 6 * s, ey + li * s)}" ${st}/>`;
  const mouth = d => o.noMouth ? '' : d;
  const smile = () => mouth(`<path d="M${P(cx - 11 * s, my - 3 * s)} Q${P(cx, my + 9 * s)} ${P(cx + 11 * s, my - 3 * s)}" ${st}/>`);
  switch (ex) {
    case 'lachen': return happyEye(L) + happyEye(R) + cheeks() + mouth(`<path d="M${P(cx - 14 * s, my - 4 * s)} Q${P(cx, my + 20 * s)} ${P(cx + 14 * s, my - 4 * s)}Z" fill="#8a2b3a" ${S(w(3))}/><ellipse cx="${f(cx)}" cy="${f(my + 4.5 * s)}" rx="${w(6)}" ry="${w(3)}" fill="#ff7b8a"/>`);
    case 'verdrietig': return dot(L, 0.9) + dot(R, 0.9) + brows(-14, -9) + mouth(`<path d="M${P(cx - 10 * s, my + 5 * s)} Q${P(cx, my - 5 * s)} ${P(cx + 10 * s, my + 5 * s)}" ${st}/>`);
    case 'huilen': return closedEye(L) + closedEye(R) + brows(-13, -8)
      + `<path d="M${P(L, ey + 4 * s)} Q${P(L - 3 * s, ey + 18 * s)} ${P(L - 1 * s, ey + 30 * s)}" stroke="#5ab4f0" stroke-width="${w(5)}" fill="none" stroke-linecap="round"/><path d="M${P(R, ey + 4 * s)} Q${P(R + 3 * s, ey + 18 * s)} ${P(R + 1 * s, ey + 30 * s)}" stroke="#5ab4f0" stroke-width="${w(5)}" fill="none" stroke-linecap="round"/>`
      + mouth(`<path d="M${P(cx - 12 * s, my + 7 * s)} Q${P(cx, my - 10 * s)} ${P(cx + 12 * s, my + 7 * s)}Z" fill="#8a2b3a" ${S(w(3))}/>`);
    case 'boos': return dot(L, 0.85) + dot(R, 0.85) + brows(-6, -15) + cheeks('#ff5a5a', 0.35)
      + mouth(`<path d="M${P(cx - 11 * s, my + 4 * s)} Q${P(cx, my - 5 * s)} ${P(cx + 11 * s, my + 4 * s)}" ${st}/>`);
    case 'verbaasd': return dot(L, 1.25) + dot(R, 1.25)
      + `<path d="M${P(L - 7 * s, ey - 13 * s)} Q${P(L, ey - 20 * s)} ${P(L + 7 * s, ey - 14 * s)}" ${st}/><path d="M${P(R - 7 * s, ey - 14 * s)} Q${P(R, ey - 20 * s)} ${P(R + 7 * s, ey - 13 * s)}" ${st}/>`
      + mouth(`<ellipse cx="${f(cx)}" cy="${f(my + 2 * s)}" rx="${w(6.5)}" ry="${w(8)}" fill="#8a2b3a" ${S(w(3))}/>`);
    case 'bang': {
      const eye = x => `<circle cx="${f(x)}" cy="${f(ey)}" r="${w(7.5)}" fill="#fff" stroke="${OL}" stroke-width="${w(2.5)}"/><circle cx="${f(x)}" cy="${f(ey)}" r="${w(2.6)}" fill="${OL}"/>`;
      let wv = `M${P(cx - 12 * s, my + 2 * s)}`; for (let i = 0; i < 4; i++) wv += ` Q${P(cx - 9 * s + i * 6 * s, my + (i % 2 ? 6 : -2) * s)} ${P(cx - 6 * s + i * 6 * s, my + 2 * s)}`;
      return eye(L) + eye(R) + brows(-15, -10) + mouth(`<path d="${wv}" ${st}/>`)
        + `<path d="${dropD(cx + 34 * s, cy - 18 * s, 7 * s)}" fill="#7cc7ff" ${S(w(2))}/>`;
    }
    case 'verliefd': return `<path d="${heartD(L, ey, 17 * s)}" fill="#ff3d6e" ${S(w(2))}/><path d="${heartD(R, ey, 17 * s)}" fill="#ff3d6e" ${S(w(2))}/>` + cheeks() + smile();
    case 'slapen': return closedEye(L) + closedEye(R) + mouth(`<ellipse cx="${f(cx)}" cy="${f(my + 2 * s)}" rx="${w(3.5)}" ry="${w(3)}" fill="#8a2b3a" ${S(w(2.5))}/>`);
    case 'knipoog': return dot(L) + happyEye(R) + cheeks() + mouth(`<path d="M${P(cx - 9 * s, my + 1 * s)} Q${P(cx + 3 * s, my + 9 * s)} ${P(cx + 12 * s, my - 4 * s)}" ${st}/>`);
    case 'tong': return happyEye(L) + happyEye(R) + cheeks() + mouth(`<path d="M${P(cx - 1 * s, my + 3 * s)} Q${P(cx - 1 * s, my + 15 * s)} ${P(cx + 5 * s, my + 15 * s)} Q${P(cx + 11 * s, my + 15 * s)} ${P(cx + 10 * s, my + 2 * s)}Z" fill="#ff7b8a" ${S(w(2.5))}/><path d="M${P(cx - 12 * s, my - 2 * s)} Q${P(cx, my + 8 * s)} ${P(cx + 12 * s, my - 2 * s)}" ${st}/>`);
    case 'roepen': return dot(L) + dot(R) + brows(-15, -11) + mouth(`<ellipse cx="${f(cx)}" cy="${f(my + 4 * s)}" rx="${w(10)}" ry="${w(12)}" fill="#8a2b3a" ${S(w(3))}/><ellipse cx="${f(cx)}" cy="${f(my + 11 * s)}" rx="${w(6)}" ry="${w(3.5)}" fill="#ff7b8a"/>`);
    case 'twijfel': return dot(L, 1, 3) + dot(R, 1, 3) + `<path d="M${P(L - 7 * s, ey - 10 * s)} L${P(L + 6 * s, ey - 10 * s)}" ${st}/><path d="M${P(R - 6 * s, ey - 13 * s)} Q${P(R, ey - 19 * s)} ${P(R + 7 * s, ey - 14 * s)}" ${st}/>`
      + mouth(`<path d="M${P(cx - 9 * s, my + 3 * s)} L${P(cx + 10 * s, my)}" ${st}/>`);
    case 'stoer': return `<path d="M${P(L - 7 * s, ey)} L${P(L + 6 * s, ey)}" ${st}/>` + dot(R, 0.9) + brows(-9, -13)
      + mouth(`<path d="M${P(cx - 8 * s, my + 2 * s)} Q${P(cx + 4 * s, my + 6 * s)} ${P(cx + 12 * s, my - 2 * s)}" ${st}/>`);
    default: return dot(L) + dot(R) + cheeks() + smile();
  }
}

/* ---------------- Personen ---------------- */
const POSES = {
  staan: { n: 'Staan', aL: [-12, -6], aR: [12, 6], lL: [-3, -2], lR: [3, 2] },
  zwaaien: { n: 'Zwaaien', aL: [-12, -6], aR: [135, 172], lL: [-3, -2], lR: [3, 2] },
  juichen: { n: 'Juichen', aL: [-145, -170], aR: [145, 170], lL: [-10, -3], lR: [10, 3] },
  lopen: { n: 'Lopen', aL: [-24, -10], aR: [28, 52], lL: [-18, -6], lR: [22, 8], dir: 1 },
  rennen: { n: 'Rennen', aL: [-50, -8], aR: [58, 128], lL: [-40, -88], lR: [48, 6], dir: 1, back: 'L' },
  springen: { n: 'Springen', aL: [-140, -112], aR: [140, 112], lL: [-38, 12], lR: [38, -12] },
  zitten: { n: 'Zitten', aL: [-8, 28], aR: [14, 52], lL: [80, 4], lR: [86, 0], dir: 1 },
  wijzen: { n: 'Wijzen', aL: [-12, -6], aR: [88, 92], lL: [-3, -2], lR: [3, 2] },
  denken: { n: 'Denken', aL: [-12, -6], aR: [30, -155], lL: [-3, -2], lR: [3, 2] },
  zij: { n: 'Handen in de zij', aL: [-45, 35], aR: [45, -35], lL: [-7, -3], lR: [7, 3] },
  schrikken: { n: 'Schrikken', aL: [-118, -170], aR: [118, 170], lL: [-9, -3], lR: [9, 3] },
  dansen: { n: 'Dansen', aL: [-135, -165], aR: [62, 18], lL: [-3, -2], lR: [45, -12] },
  armenopen: { n: 'Armen open', aL: [-75, -85], aR: [75, 85], lL: [-6, -3], lR: [6, 3] },
  vasthouden: { n: 'Iets vasthouden', aL: [-12, -6], aR: [22, 96], lL: [-3, -2], lR: [3, 2] },
  schoppen: { n: 'Schoppen', aL: [-60, -30], aR: [40, 70], lL: [-4, -2], lR: [70, 80], dir: 1 },
};
const HAIRS = [['kort', 'Kort'], ['stekels', 'Stekels'], ['krullen', 'Krullen'], ['lang', 'Lang'], ['staartjes', 'Staartjes'],
  ['paardenstaart', 'Paardenstaart'], ['bob', 'Bob'], ['knot', 'Knot'], ['kaal', 'Bijna kaal'], ['geen', 'Kaal']];
const ACCS = [['bril', 'Bril'], ['zonnebril', 'Zonnebril'], ['snor', 'Snor'], ['baard', 'Baard'], ['pet', 'Pet'], ['kroon', 'Kroon'],
  ['heksenhoed', 'Heksenhoed'], ['strik', 'Strik'], ['cape', 'Cape'], ['masker', 'Masker'], ['ooglap', 'Ooglap'], ['helm', 'Helm']];
const SKINS = ['#ffe0c7', '#f6c7a1', '#e0a877', '#b97a4c', '#7a4a2c', '#9be37b', '#a9c8ff'];
const COLORS = ['#e74c3c', '#ff8c42', '#f4c542', '#7ed957', '#2ecc71', '#16a085', '#5ec4e8', '#3498db', '#2d4fd6', '#9b59b6',
  '#e35d9a', '#ff9ecd', '#8d5a3b', '#7f8c8d', '#2c3e50', '#f5f5f5', '#1e1e1e'];
const HAIRCOLORS = ['#1f1a1a', '#3b2416', '#6b3e1f', '#8a5a2b', '#d35400', '#f2c94c', '#f7e7a1', '#dfe6e9', '#e35d9a', '#3498db', '#7ed957', '#9b59b6'];
const PDEF = { skin: SKINS[0], hair: 'kort', hairColor: '#6b3e1f', shirt: '#3498db', sleeves: 'kort', bottom: 'broek', pants: '#2c3e50', shoes: '#e74c3c', pose: 'staan', expr: 'blij', acc: [], accColor: '#d6334a' };

function hairBack(h, c) {
  switch (h) {
    case 'lang': return `<path d="M58,56 Q42,150 62,162 L138,162 Q158,150 142,56Z" fill="${c}" ${S()}/>`;
    case 'staartjes': return `<circle cx="44" cy="84" r="17" fill="${c}" ${S()}/><circle cx="156" cy="84" r="17" fill="${c}" ${S()}/><circle cx="56" cy="78" r="5" fill="#ff5fa2" ${S(2)}/><circle cx="144" cy="78" r="5" fill="#ff5fa2" ${S(2)}/>`;
    case 'paardenstaart': return `<path d="M128,36 Q178,44 170,110 Q166,140 146,152 Q158,104 134,64Z" fill="${c}" ${S()}/>`;
    case 'knot': return `<circle cx="100" cy="20" r="18" fill="${c}" ${S()}/>`;
    default: return '';
  }
}
function hairFront(h, c) {
  const kort = `<path d="M56,70 Q50,20 100,18 Q150,20 144,70 Q140,46 124,40 Q110,50 92,42 Q74,48 62,52 Q58,60 56,70Z" fill="${c}" ${S()}/>`;
  switch (h) {
    case 'kort': case 'staartjes': case 'paardenstaart': case 'knot': return kort;
    case 'stekels': return `<path d="M57,66 L48,44 L66,42 L60,18 L82,30 L88,6 L104,26 L118,6 L122,30 L142,18 L136,42 L152,44 L143,66 Q132,44 100,44 Q68,44 57,66Z" fill="${c}" ${S()}/>`;
    case 'krullen': {
      const cs = []; for (let a = 180; a <= 360; a += 22.5) { const r = a * Math.PI / 180; cs.push([100 + 44 * Math.cos(r), 62 + 44 * Math.sin(r), 15]); }
      return blob(cs, c, 3.5, `<path d="M58,62 Q60,24 100,22 Q140,24 142,62 Q120,46 100,48 Q80,46 58,62Z" fill="${c}"/>`);
    }
    case 'lang': return `<path d="M55,78 Q46,18 100,16 Q154,18 145,78 Q140,50 128,40 Q112,54 84,46 Q66,52 60,62 Q57,68 55,78Z" fill="${c}" ${S()}/>`;
    case 'bob': return `<path d="M52,100 Q38,18 100,16 Q162,18 148,100 L134,100 Q138,58 124,44 Q100,56 76,44 Q62,58 66,100Z" fill="${c}" ${S()}/>`;
    case 'kaal': return `<path d="M55,78 Q50,54 62,46 Q60,62 67,80Z" fill="${c}" ${S(3)}/><path d="M145,78 Q150,54 138,46 Q140,62 133,80Z" fill="${c}" ${S(3)}/>`;
    default: return '';
  }
}

// Kleine bloemetjes als print op kleren: print = [kleur, kleur, ...], om en om.
const bloemetjes = (plekken, kleuren) => plekken.map(([x, y], i) => { const c = kleuren[i % kleuren.length];
  return [[0, -3], [3, 0], [0, 3], [-3, 0]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="2.4" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="1.5" fill="#fff"/>`; }).join('');
// Extra's die alleen getekend worden als ze er zijn (anders blijft iedereen precies gelijk):
// print (bloemetjes op shirt en rok), logo (rondje op het shirt), riem, benen (legging onder een rok), sokken en sokPrint,
// voeten: 'bloot' (blote voeten met teentjes in plaats van schoenen).
function person(pp) {
  const P = Object.assign({}, PDEF, pp || {}); const pose = POSES[P.pose] || POSES.staan; const acc = new Set(P.acc || []);
  const sk = P.skin, hc = P.hairColor, rad = Math.PI / 180;
  const pt = (o, a, l) => [o[0] + l * Math.sin(a * rad), o[1] + l * Math.cos(a * rad)];
  const Q = q => f(q[0]) + ',' + f(q[1]);
  const limb = (gewricht, o, ang, l1, l2, w, c1, c2) => {
    const e = pt(o, ang[0], l1), h = pt(e, ang[1], l2);
    const buig = stuk => D(gewricht, stuk, e.map(f));
    const lijn = (a, b, kleur, dikte) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${kleur}" stroke-width="${dikte}" stroke-linecap="round"/>`;
    // In rust blijft de oude, doorlopende buitenlijn intact. Bij het buigen draaien
    // buitenlijn, vulling en hand of schoen om precies hetzelfde punt.
    const rand = `<polyline class="vaste-rand" points="${Q(o)} ${Q(e)} ${Q(h)}" fill="none" stroke="${OL}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<g class="buig-rand" display="none">${lijn(o, e, OL, w + 7)}${buig(lijn(e, h, OL, w + 7))}</g>`;
    return { h, buig, svg: rand + lijn(o, e, c1, w) + buig(lijn(e, h, c2, w)) };
  };
  const legC = P.bottom === 'broek' ? [P.pants, P.pants] : P.bottom === 'kort' ? [P.pants, sk] : P.benen ? [P.benen, P.benen] : [sk, sk]; // benen: legging onder een rok
  const armC = P.sleeves === 'lang' ? [P.shirt, P.shirt] : [P.shirt, sk];
  const dir = pose.dir || 0;
  const LL = limb('knie', [89, 200], pose.lL, 46, 46, 21, ...legC), LR = limb('knie', [111, 200], pose.lR, 46, 46, 21, ...legC);
  const AL = limb('elleboog', [78, 128], pose.aL, 36, 34, 16, ...armC), AR = limb('elleboog', [122, 128], pose.aR, 36, 34, 16, ...armC);
  const shoe = (h, d) => P.voeten === 'bloot' // blote voeten: een voet in huidkleur met teentjes vooraan
    ? `<ellipse cx="${f(h[0] + d * 6)}" cy="${f(h[1] + 5)}" rx="15" ry="7.5" fill="${sk}" ${S(3)}/>`
      + [[-30, 3.4], [0, 3], [28, 2.7], [55, 2.4]].map(([a, r]) => `<circle cx="${f(h[0] + d * (6 + 14 * Math.cos(a * rad)))}" cy="${f(h[1] + 5 + 7 * Math.sin(a * rad))}" r="${r}" fill="${sk}" ${S(2)}/>`).join('')
    : `<ellipse cx="${f(h[0] + d * 7)}" cy="${f(h[1] + 4)}" rx="15" ry="9" fill="${P.shoes}" ${S(3)}/>`;
  const hand = h => `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="8.5" fill="${sk}" ${S(3)}/>`;
  let s = '';
  if (acc.has('cape')) s += `<path d="M80,122 L120,122 L152,262 Q100,276 48,262Z" fill="${P.accColor}" ${S()}/>`;
  // Bewegende delen (anim.js): benen draaien om de heup, armen om de schouder, het hoofd om de nek.
  const heupL = [89, 200], heupR = [111, 200], nek = [100, 114];
  const arm = (naam, t, o) => pose.vast ? t : D(naam, t, o); // met iets in de handen bewegen de armen niet los
  if (!acc.has('helm')) s += D('hoofd', D('haar', hairBack(P.hair, hc), [100, 46]), nek); // met een helm op zie je het haar niet
  s += D('beenl', LL.svg, heupL) + D('beenr', LR.svg, heupR);
  if (P.sokken) s += [LL.h, LR.h].map((h, i) => D(i ? 'beenr' : 'beenl', (i ? LR : LL).buig(`<rect x="${f(h[0] - 11)}" y="${f(h[1] - 18)}" width="22" height="20" rx="6" fill="${P.sokken}" ${S(3)}/>` + (P.sokPrint ? `<circle cx="${f(h[0] - 4)}" cy="${f(h[1] - 11)}" r="2.2" fill="${P.sokPrint}"/><circle cx="${f(h[0] + 4)}" cy="${f(h[1] - 5)}" r="2.2" fill="${P.sokPrint}"/>` : '')), i ? heupR : heupL)).join('');
  s += D('beenl', LL.buig(shoe(LL.h, dir || -1)), heupL) + D('beenr', LR.buig(shoe(LR.h, dir || 1)), heupR);
  if (P.bottom !== 'rok') s += `<path d="M73,186 L127,186 L129,214 L71,214Z" fill="${P.pants}" ${S()}/>`;
  const backL = pose.back === 'L';
  if (backL) s += arm('arml', AL.svg + AL.buig(hand(AL.h)), [78, 128]);
  s += `<rect x="91" y="100" width="18" height="26" fill="${sk}" ${S(3)}/>`;
  s += `<path d="M76,121 Q100,113 124,121 Q132,150 128,202 L72,202 Q68,150 76,121Z" fill="${P.shirt}" ${S()}/>`;
  if (P.print) s += bloemetjes([[88, 142], [113, 152], [94, 170], [116, 178]], P.print);
  if (P.logo) s += `<circle cx="104" cy="146" r="5.5" fill="${P.logo}" ${S(2)}/>`;
  s += `<path d="M90,118 Q100,129 110,118" fill="${sk}" ${S(3)}/>`;
  if (P.bottom === 'rok') s += `<path d="M73,186 L127,186 L144,238 Q100,250 56,238Z" fill="${P.pants}" ${S()}/>`;
  if (P.bottom === 'rok' && P.print) s += bloemetjes([[78, 220], [100, 232], [122, 218], [92, 204], [112, 202], [66, 236], [134, 234]], P.print);
  if (P.riem) s += `<path d="M72,182 L128,182 L128,192 L72,192Z" fill="${P.riem}" ${S(2.5)}/><path d="M100,187 L92,200 M100,187 L108,200" stroke="${P.riem}" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="187" r="4.5" fill="${P.riem}" ${S(2)}/>`;
  if (!backL) s += arm('arml', AL.svg + AL.buig(hand(AL.h)), [78, 128]);
  s += arm('armr', AR.svg + AR.buig(hand(AR.h)), [122, 128]);
  // Houdingen uit een pakket kunnen iets in de handen tekenen (gitaar, microfoon…); de handen komen er weer overheen.
  if (pose.vast) s += pose.vast(AL.h, AR.h, P) + hand(AL.h) + hand(AR.h);
  // hoofd
  const lijf = s; s = '';
  s += `<circle cx="57" cy="70" r="9" fill="${sk}" ${S(3)}/><circle cx="143" cy="70" r="9" fill="${sk}" ${S(3)}/>`;
  s += `<circle cx="100" cy="66" r="44" fill="${sk}" ${S()}/>`;
  if (acc.has('baard')) s += `<path d="M57,70 Q58,126 100,128 Q142,126 143,70 Q134,102 100,102 Q66,102 57,70Z" fill="${hc}" ${S(3)}/>`;
  if (acc.has('masker')) s += `<path d="M57,52 Q100,44 143,52 L143,76 Q100,68 57,76Z" fill="${P.accColor}" ${S(3)}/>`;
  s += face(100, 64, 1, P.expr, { whites: acc.has('masker'), my: acc.has('baard') ? 88 : undefined, lid: sk });
  s += `<path d="M97,73 Q103,76 98,79" fill="none" stroke="${shade(sk, -0.25)}" stroke-width="3" stroke-linecap="round"/>`;
  if (acc.has('snor')) s += `<path d="M100,80 Q88,73 77,82 Q86,91 100,84 Q114,91 123,82 Q112,73 100,80Z" fill="${hc}" ${S(2.5)}/>`;
  if (!acc.has('helm')) s += hairFront(P.hair, hc);
  if (acc.has('bril')) s += `<path d="M73,62 L58,59 M127,62 L142,59 M97,63 Q100,59 103,63" fill="none" ${S(3)}/><circle cx="85" cy="64" r="12" fill="#fff" fill-opacity=".25" ${S(3)}/><circle cx="115" cy="64" r="12" fill="#fff" fill-opacity=".25" ${S(3)}/>`;
  if (acc.has('zonnebril')) s += `<path d="M58,59 L142,59" ${S(3)}/><rect x="70" y="55" width="27" height="18" rx="7" fill="#1e1e1e" ${S(3)}/><rect x="103" y="55" width="27" height="18" rx="7" fill="#1e1e1e" ${S(3)}/><path d="M75,60 L82,60 M108,60 L115,60" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`;
  if (acc.has('ooglap')) s += `<path d="M58,46 L142,76" ${S(3)}/><ellipse cx="115" cy="64" rx="12" ry="11" fill="${OL}"/>`;
  if (acc.has('pet')) s += `<path d="M56,54 Q56,12 100,12 Q144,12 144,54Z" fill="${P.accColor}" ${S(3)}/><path d="M96,52 L164,50 Q170,59 156,62 L96,60Z" fill="${shade(P.accColor, -0.2)}" ${S(3)}/>`;
  if (acc.has('kroon')) s += `<path d="M68,32 L64,4 L84,18 L100,0 L116,18 L136,4 L132,32Z" fill="#ffd23f" ${S(3)}/><circle cx="100" cy="24" r="5" fill="#e74c3c"/><circle cx="80" cy="26" r="4" fill="#3498db"/><circle cx="120" cy="26" r="4" fill="#2ecc71"/>`;
  if (acc.has('heksenhoed')) s += `<path d="M70,30 L114,-28 Q118,-30 118,-24 L132,30Z" fill="#3a2d5c" ${S(3)}/><ellipse cx="100" cy="30" rx="64" ry="11" fill="#3a2d5c" ${S(3)}/><path d="M74,24 L128,24" stroke="${P.accColor}" stroke-width="7"/>`;
  // helm (racen): een schaal om het hoofd met een opening voor het gezicht en een vizier erboven
  if (acc.has('helm')) { const hk = P.helmKleur || P.accColor; s += `<path d="M100,10 A54,54 0 1,1 99.9,10Z M66,68 Q66,46 100,46 Q134,46 134,68 Q134,96 100,98 Q66,96 66,68Z" fill="${hk}" fill-rule="evenodd" ${S(3.5)}/><path d="M64,50 Q100,38 136,50 L134,58 Q100,48 66,58Z" fill="#2b3a55" opacity=".85" ${S(2.5)}/><path d="M60,26 Q100,4 140,26" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`; }
  if (acc.has('strik')) s += `<path d="M128,28 L110,14 L112,40Z M128,28 L146,14 L144,40Z" fill="#ff5fa2" ${S(3)}/><circle cx="128" cy="28" r="6" fill="#ff5fa2" ${S(3)}/>`;
  // In de houdingen Lopen en Rennen staan de benen al uit elkaar. Reken bij
  // het lopen de bestaande hoeken terug, zodat beide voeten vooruit kunnen.
  const teken = lijf + D('hoofd', s, nek);
  if (P.pose !== 'lopen' && P.pose !== 'rennen') return { vb: [200, 320], svg: teken };
  const hoeken = (kant, [boven, onder]) => `--heup${kant}:${boven}deg;--knie${kant}:${onder - boven}deg;`;
  return { vb: [200, 320], svg: `<g style="${hoeken('l', pose.lL)}${hoeken('r', pose.lR)}">${teken}</g>` };
}

const PEOPLE = [
  { id: 'sam', n: 'Sam', k: 0.85, p: { skin: SKINS[0], hair: 'stekels', hairColor: '#f2c94c', shirt: '#5ec4a6', bottom: 'kort', pants: '#4a7bd0', shoes: '#3a5bd9' } },
  { id: 'lotte', n: 'Lotte', k: 0.85, p: { skin: SKINS[1], hair: 'staartjes', hairColor: '#8a5a2b', shirt: '#e35d9a', bottom: 'rok', pants: '#9b59b6', shoes: '#c0392b', acc: ['strik'] } },
  { id: 'daan', n: 'Daan', k: 0.85, p: { skin: SKINS[4], hair: 'krullen', hairColor: '#2b1d14', shirt: '#e74c3c', bottom: 'broek', pants: '#34495e', shoes: '#f5f5f5' } },
  { id: 'noor', n: 'Noor', k: 0.85, p: { skin: SKINS[2], hair: 'lang', hairColor: '#1f1a1a', shirt: '#f4c542', bottom: 'broek', pants: '#3d6fb6', shoes: '#e84393' } },
  { id: 'mees', n: 'Mees', k: 0.85, p: { skin: SKINS[0], hair: 'kort', hairColor: '#d35400', shirt: '#3498db', bottom: 'broek', pants: '#8d5a3b', shoes: '#2c3e50', acc: ['bril'] } },
  { id: 'fien', n: 'Fien', k: 0.85, p: { skin: SKINS[3], hair: 'bob', hairColor: '#3b2416', shirt: '#9b59b6', bottom: 'rok', pants: '#f39c12', shoes: '#e74c3c' } },
  { id: 'mama', n: 'Mama', k: 1, p: { skin: SKINS[1], hair: 'paardenstaart', hairColor: '#6b3e1f', shirt: '#16a085', sleeves: 'lang', bottom: 'rok', pants: '#1a5276', shoes: '#c0392b' } },
  { id: 'papa', n: 'Papa', k: 1, p: { skin: SKINS[1], hair: 'kort', hairColor: '#3a2a1a', shirt: '#2e86c1', sleeves: 'lang', bottom: 'broek', pants: '#2c3e50', shoes: '#5d4037', acc: ['baard'] } },
  { id: 'opa', n: 'Opa', k: 0.95, p: { skin: SKINS[0], hair: 'kaal', hairColor: '#dfe6e9', shirt: '#7f8c8d', sleeves: 'lang', bottom: 'broek', pants: '#5d4037', shoes: '#1e1e1e', acc: ['bril', 'snor'] } },
  { id: 'oma', n: 'Oma', k: 0.95, p: { skin: SKINS[1], hair: 'knot', hairColor: '#dfe6e9', shirt: '#c0392b', sleeves: 'lang', bottom: 'rok', pants: '#8e44ad', shoes: '#5d4037', acc: ['bril'] } },
  { id: 'juf', n: 'Juf', k: 1, p: { skin: SKINS[2], hair: 'paardenstaart', hairColor: '#d35400', shirt: '#ff8c42', sleeves: 'lang', bottom: 'broek', pants: '#2d4fd6', shoes: '#1e1e1e', acc: ['bril'] } },
  { id: 'meester', n: 'Meester', k: 1, p: { skin: SKINS[3], hair: 'kort', hairColor: '#1f1a1a', shirt: '#f5f5f5', sleeves: 'lang', bottom: 'broek', pants: '#7f8c8d', shoes: '#1e1e1e', acc: ['snor'] } },
  { id: 'koning', n: 'Koning', k: 1, p: { skin: SKINS[0], hair: 'kort', hairColor: '#f7e7a1', shirt: '#9b59b6', sleeves: 'lang', bottom: 'broek', pants: '#2c3e50', shoes: '#1e1e1e', acc: ['kroon', 'baard', 'cape'], accColor: '#c0392b' } },
  { id: 'prinses', n: 'Prinses', k: 0.9, p: { skin: SKINS[1], hair: 'lang', hairColor: '#f2c94c', shirt: '#ff9ecd', bottom: 'rok', pants: '#ff9ecd', shoes: '#9b59b6', acc: ['kroon'] } },
  { id: 'held', n: 'Superheld', k: 0.95, p: { skin: SKINS[2], hair: 'kort', hairColor: '#1f1a1a', shirt: '#2d6cdf', sleeves: 'lang', bottom: 'broek', pants: '#2d6cdf', shoes: '#e74c3c', expr: 'stoer', pose: 'zij', acc: ['cape', 'masker'], accColor: '#e74c3c' } },
  { id: 'piraat', n: 'Piraat', k: 0.95, p: { skin: SKINS[2], hair: 'krullen', hairColor: '#1f1a1a', shirt: '#f5f5f5', bottom: 'kort', pants: '#2c3e50', shoes: '#5d4037', acc: ['ooglap', 'snor', 'pet'], accColor: '#c0392b' } },
  { id: 'heks', n: 'Heks', k: 0.95, p: { skin: SKINS[5], hair: 'lang', hairColor: '#9b59b6', shirt: '#2c2c54', sleeves: 'lang', bottom: 'rok', pants: '#2c2c54', shoes: '#1e1e1e', expr: 'knipoog', acc: ['heksenhoed'], accColor: '#7ed957' } },
  { id: 'robin', n: 'Robin', k: 0.85, p: { skin: SKINS[3], hair: 'kort', hairColor: '#1f1a1a', shirt: '#7ed957', bottom: 'kort', pants: '#e74c3c', shoes: '#f5f5f5', acc: ['pet', 'zonnebril'], accColor: '#2d4fd6' } },
  { id: 'chauffeur', n: 'Buschauffeur', k: 1, p: { skin: SKINS[2], hair: 'kort', hairColor: '#3b2416', shirt: '#5b8def', sleeves: 'lang', bottom: 'broek', pants: '#2c3e50', shoes: '#1e1e1e', acc: ['pet', 'snor'], accColor: '#2c3e50' } },
  // Geheim: pas te zien als je het geheime woord zoekt (zie docs/apps/stripmaker.md, "Geheime figuren").
  { id: 'thomas', n: 'Thomas', k: 0.9, geheim: true, p: { skin: SKINS[0], hair: 'stekels', hairColor: '#a8774a', shirt: '#cde23a', sleeves: 'lang', logo: '#2e9e4f', bottom: 'broek', pants: '#4b5059', shoes: '#f5f5f5', voeten: 'bloot' } },
  { id: 'naomi', n: 'Naomi', k: 0.78, geheim: true, p: { skin: SKINS[0], hair: 'lang', hairColor: '#f3d77a', shirt: '#1f2a4d', bottom: 'rok', pants: '#1f2a4d', print: ['#ff8fc8', '#7fb8ff'], riem: '#ff7eb6', benen: '#8e5cc9', sokken: '#ff9ecd', sokPrint: '#fff', shoes: '#e84393' } },
];

/* ---------------- Dieren & figuren ---------------- */
const ANIMALS = [
  { id: 'hond', n: 'Hond', c: '#c68642' }, { id: 'kat', n: 'Kat', c: '#f0a04b' }, { id: 'konijn', n: 'Konijn', c: '#f4f1ee' },
  { id: 'beer', n: 'Beer', c: '#8d5a3b' }, { id: 'leeuw', n: 'Leeuw', c: '#f2b134' }, { id: 'vogel', n: 'Vogel', c: '#f7d23e' },
  { id: 'uil', n: 'Uil', c: '#9c6b3e' }, { id: 'pinguin', n: 'Pinguïn', c: '#2d3142' }, { id: 'vis', n: 'Vis', c: '#ff8c42' },
  { id: 'dino', n: 'Dino', c: '#6bbf59' }, { id: 'draak', n: 'Draak', c: '#e74c3c' }, { id: 'robot', n: 'Robot', c: '#9aa7b8' },
  { id: 'monster', n: 'Monster', c: '#8e6bd8' }, { id: 'spook', n: 'Spook', c: '#ffffff' }, { id: 'alien', n: 'Alien', c: '#7ed957' },
];
// Houdingen voor dieren. Elk dier is opgebouwd uit delen (staart, lijf, voorpoten, achterpoten, kop);
// een houding verschuift of draait die delen en tekent er soms iets bij (snelheidsstreepjes, Zzz).
// Zonder houding (of 'staan') is de tekening precies zoals vroeger.
const ANIMAL_POSES = [['staan', 'Staan'], ['lopen', 'Lopen'], ['rennen', 'Rennen'], ['springen', 'Springen'],
  ['zitten', 'Zitten'], ['zwaaien', 'Zwaaien'], ['slapen', 'Slapen']];
// face: waar kijkt het dier naartoe (l = links, r = rechts, f = naar voren); neck = draaipunt van de kop;
// arm = schouder en poot bij zwaaien.
const ANIMAL_META = {
  hond: { face: 'l', neck: [96, 120], arm: [84, 152, 22, 110] }, kat: { face: 'l', neck: [100, 124], arm: [84, 158, 30, 120] },
  konijn: { face: 'f', neck: [99, 130], arm: [66, 150, 30, 116] }, beer: { face: 'f', neck: [99, 130], arm: [58, 150, 22, 112] },
  leeuw: { face: 'l', neck: [100, 124], arm: [88, 164, 24, 128] }, vogel: { face: 'f', neck: [100, 110], arm: [44, 118, 12, 80] },
  uil: { face: 'f', neck: [100, 110], arm: [46, 120, 14, 84] }, pinguin: { face: 'f', neck: [100, 100], arm: [50, 110, 18, 72] },
  vis: { face: 'r', neck: [130, 100], arm: [112, 72, 126, 28] }, dino: { face: 'r', neck: [120, 118], arm: [122, 138, 182, 126] },
  draak: { face: 'f', neck: [100, 120], arm: [60, 150, 26, 114] }, robot: { face: 'f', neck: [100, 110], arm: [54, 124, 24, 84] },
  monster: { face: 'f', neck: [100, 120], arm: [38, 120, 12, 80] }, spook: { face: 'f', neck: [100, 120], arm: [44, 110, 16, 72] },
  alien: { face: 'f', neck: [100, 128], arm: [72, 140, 36, 112] },
};
function animal(kind, ex = 'blij', c, pose) {
  const A = ANIMALS.find(a => a.id === kind) || ANIMALS[0]; c = c || A.c;
  const d = shade(c, -0.25), l = shade(c, 0.55);
  if (pose === 'slapen') ex = 'slapen';
  const seg = []; // [deel, svg, draaipunt]
  const gezicht = (x, y, grootte, opties) => face(x, y, grootte, ex, { ...opties, dier: true });
  // Elk deel krijgt ook een naam voor de bewegingen (anim.js): de staart draait om waar hij vastzit (het begin
  // van zijn lijn), een poot om zijn draaipunt, de kop om de nek.
  const M0 = ANIMAL_META[A.id] || ANIMAL_META.hond;
  const poten = { fl: 0, bl: 0 }; // bij vier poten stapt de tweede van elk paar in tegenfase
  const beweeg = (p, svg, pv) => {
    if (p === 'head') return D('hoofd', svg, M0.neck);
    if ((p === 'fl' || p === 'bl') && pv) return D(p === 'fl' ? 'pootv' : 'poota', svg, pv, poten[p]++);
    if (p === 'tail') { const m = /d="M(-?[\d.]+),(-?[\d.]+)/.exec(svg); return m ? D('staart', svg, [+m[1], +m[2]]) : svg; }
    return svg;
  };
  const add = (p, svg, pv) => seg.push([p, beweeg(p, svg, pv), pv]);
  switch (kind) {
    case 'hond':
      add('tail', `<path d="M150,140 Q190,118 180,80" fill="none" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M150,140 Q190,118 180,80" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"/>`);
      add('body', `<ellipse cx="112" cy="146" rx="52" ry="38" fill="${c}" ${S()}/>`);
      for (const x of [78, 104, 132, 154]) add(x < 120 ? 'fl' : 'bl', `<ellipse cx="${x}" cy="180" rx="12" ry="11" fill="${c}" ${S()}/>`, [x, 169]);
      add('head', `<circle cx="82" cy="82" r="44" fill="${c}" ${S()}/>`);
      add('head', D('oor', `<ellipse cx="42" cy="90" rx="14" ry="30" transform="rotate(18 42 90)" fill="${d}" ${S()}/>`, [50, 65])
        + D('oor', `<ellipse cx="122" cy="90" rx="14" ry="30" transform="rotate(-18 122 90)" fill="${d}" ${S()}/>`, [114, 65], 1));
      add('head', `<ellipse cx="82" cy="106" rx="24" ry="17" fill="${l}" ${S(3)}/><ellipse cx="82" cy="98" rx="8" ry="5.5" fill="${OL}"/>`);
      add('head', gezicht(82, 72, 0.85, { my: 112 }));
      break;
    case 'kat':
      add('tail', `<path d="M146,166 Q196,150 180,92" fill="none" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M146,166 Q196,150 180,92" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"/>`);
      add('body', `<ellipse cx="108" cy="152" rx="46" ry="36" fill="${c}" ${S()}/>`);
      for (const x of [84, 128]) add(x < 100 ? 'fl' : 'bl', `<ellipse cx="${x}" cy="184" rx="14" ry="10" fill="${c}" ${S()}/>`, [x, 174]);
      add('head', `<path d="M60,70 L56,22 L92,50Z" fill="${c}" ${S()}/><path d="M132,70 L136,22 L100,50Z" fill="${c}" ${S()}/><path d="M64,58 L62,34 L80,50Z M128,58 L130,34 L112,50Z" fill="#ff9eb5"/>`);
      add('head', `<circle cx="96" cy="88" r="42" fill="${c}" ${S()}/>`);
      add('head', `<path d="M84,52 L88,64 M96,48 L96,62 M108,52 L104,64" stroke="${d}" stroke-width="4" stroke-linecap="round"/>`);
      add('head', gezicht(96, 84, 0.85, { my: 108 }));
      add('head', `<path d="M90,96 L102,96 L96,103Z" fill="#ff7b9c" ${S(2)}/><path d="M60,100 L80,103 M58,110 L80,107 M132,100 L112,103 M134,110 L112,107" stroke="${OL}" stroke-width="2" stroke-linecap="round"/>`);
      break;
    case 'konijn':
      for (const x of [80, 118]) add('head', D('oor', `<ellipse cx="${x}" cy="34" rx="13" ry="36" fill="${c}" ${S()}/><ellipse cx="${x}" cy="36" rx="6" ry="26" fill="#ffb3c6"/>`, [x, 62], x === 80 ? 0 : 1));
      add('tail', `<circle cx="148" cy="160" r="14" fill="#fff" ${S()}/>`);
      add('body', `<ellipse cx="100" cy="154" rx="44" ry="36" fill="${c}" ${S()}/>`);
      for (const x of [76, 124]) add(x < 100 ? 'fl' : 'bl', `<ellipse cx="${x}" cy="186" rx="18" ry="9" fill="${c}" ${S()}/>`, [x, 177]);
      add('head', `<circle cx="99" cy="96" r="40" fill="${c}" ${S()}/>`);
      add('head', gezicht(99, 92, 0.85, { my: 114 }));
      add('head', `<ellipse cx="99" cy="104" rx="6" ry="4" fill="#ff7b9c"/>`);
      break;
    case 'beer':
      add('head', `<circle cx="62" cy="52" r="17" fill="${c}" ${S()}/><circle cx="136" cy="52" r="17" fill="${c}" ${S()}/><circle cx="62" cy="52" r="8" fill="${l}"/><circle cx="136" cy="52" r="8" fill="${l}"/>`);
      add('body', `<ellipse cx="100" cy="158" rx="52" ry="38" fill="${c}" ${S()}/><ellipse cx="100" cy="164" rx="30" ry="24" fill="${l}"/>`);
      for (const x of [70, 130]) add(x < 100 ? 'fl' : 'bl', `<ellipse cx="${x}" cy="188" rx="18" ry="10" fill="${c}" ${S()}/>`, [x, 178]);
      add('head', `<circle cx="99" cy="90" r="45" fill="${c}" ${S()}/><ellipse cx="99" cy="110" rx="21" ry="15" fill="${l}" ${S(3)}/><ellipse cx="99" cy="102" rx="8" ry="5.5" fill="${OL}"/>`);
      add('head', gezicht(99, 80, 0.85, { my: 116 }));
      break;
    case 'leeuw': {
      const cs = []; for (let a = 0; a < 360; a += 30) { const r = a * Math.PI / 180; cs.push([96 + 50 * Math.cos(r), 84 + 50 * Math.sin(r), 22]); }
      add('tail', `<path d="M148,170 Q190,160 186,120" fill="none" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M148,170 Q190,160 186,120" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="186" cy="116" r="9" fill="#c86b1f" ${S(3)}/>`);
      add('body', `<ellipse cx="110" cy="160" rx="46" ry="32" fill="${c}" ${S()}/>`);
      for (const x of [86, 136]) add(x < 110 ? 'fl' : 'bl', `<ellipse cx="${x}" cy="188" rx="15" ry="9" fill="${c}" ${S()}/>`, [x, 179]);
      add('head', blob(cs, '#c86b1f'));
      add('head', `<circle cx="96" cy="84" r="40" fill="${c}" ${S()}/><ellipse cx="96" cy="104" rx="18" ry="13" fill="${l}" ${S(3)}/><path d="M89,95 L103,95 L96,102Z" fill="${OL}"/>`);
      add('head', gezicht(96, 76, 0.8, { my: 110 }));
      break;
    }
    case 'vogel':
      add('fl', `<path d="M86,166 L80,190 M80,190 L70,194 M80,190 L88,196 M114,166 L118,190 M118,190 L110,196 M118,190 L128,194" stroke="#f39c12" stroke-width="5" stroke-linecap="round" fill="none"/>`, [100, 166]);
      add('head', `<path d="M96,40 Q90,14 104,10 Q100,26 112,22 Q104,34 106,44Z" fill="${d}" ${S(3)}/>`);
      add('body', `<circle cx="100" cy="104" r="62" fill="${c}" ${S()}/><ellipse cx="100" cy="128" rx="38" ry="30" fill="${l}"/>`);
      add('body', `<path d="M42,100 Q20,130 46,146 Q56,126 52,104Z" fill="${d}" ${S()}/><path d="M158,100 Q180,130 154,146 Q144,126 148,104Z" fill="${d}" ${S()}/>`);
      add('head', gezicht(100, 88, 0.9, { noMouth: true }));
      add('head', `<path d="M88,104 L112,104 L100,122Z" fill="#ff9f1c" ${S(3)}/>`);
      break;
    case 'uil': {
      add('head', `<path d="M52,50 L58,14 L80,40Z M148,50 L142,14 L120,40Z" fill="${d}" ${S()}/>`);
      add('body', `<ellipse cx="100" cy="112" rx="60" ry="76" fill="${c}" ${S()}/><ellipse cx="100" cy="140" rx="38" ry="44" fill="${l}"/>`);
      let v = ''; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) v += `<path d="M${84 + j * 16 - (i % 2) * 8},${124 + i * 18} q6,6 12,0" fill="none" stroke="${shade(c, -0.1)}" stroke-width="3" stroke-linecap="round"/>`;
      add('body', v);
      add('head', `<circle cx="78" cy="78" r="24" fill="#fff6dc" ${S(3)}/><circle cx="122" cy="78" r="24" fill="#fff6dc" ${S(3)}/>`);
      add('head', gezicht(100, 78, 1.45, { noMouth: true }));
      add('head', `<path d="M92,96 L108,96 L100,112Z" fill="#ff9f1c" ${S(3)}/>`);
      add('fl', `<path d="M78,188 l-6,8 M86,188 l0,9 M114,188 l0,9 M122,188 l6,8" stroke="#f39c12" stroke-width="5" stroke-linecap="round"/>`, [100, 186]);
      break;
    }
    case 'pinguin':
      add('fl', `<ellipse cx="78" cy="190" rx="18" ry="8" fill="#ff9f1c" ${S(3)}/>`, [78, 182]);
      add('bl', `<ellipse cx="122" cy="190" rx="18" ry="8" fill="#ff9f1c" ${S(3)}/>`, [122, 182]);
      add('body', `<path d="M48,100 Q20,140 40,160 Q52,130 56,110Z M152,100 Q180,140 160,160 Q148,130 144,110Z" fill="${c}" ${S()}/>`);
      add('body', `<ellipse cx="100" cy="112" rx="54" ry="76" fill="${c}" ${S()}/><ellipse cx="100" cy="128" rx="38" ry="56" fill="#fff"/>`);
      add('head', `<path d="M64,70 Q100,40 136,70 Q136,98 100,100 Q64,98 64,70Z" fill="#fff"/>`);
      add('head', gezicht(100, 72, 0.8, { noMouth: true }));
      add('head', `<path d="M88,86 L112,86 L100,100Z" fill="#ff9f1c" ${S(3)}/>`);
      break;
    case 'vis': {
      add('tail', `<path d="M58,100 L14,62 Q24,100 14,138Z" fill="${d}" ${S()}/><path d="M90,62 Q110,24 140,58Z" fill="${d}" ${S()}/>`);
      add('body', `<ellipse cx="114" cy="100" rx="66" ry="46" fill="${c}" ${S()}/>`);
      let v = ''; for (let i = 0; i < 3; i++) v += `<path d="M${74 + i * 16},84 q8,16 0,32" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/>`;
      add('body', v);
      add('head', gezicht(136, 92, 0.75, { my: 112 }));
      add('x', `<circle cx="190" cy="60" r="7" fill="#d4f1ff" ${S(2)}/><circle cx="182" cy="40" r="5" fill="#d4f1ff" ${S(2)}/>`);
      break;
    }
    case 'dino': {
      add('tail', `<path d="M58,130 Q8,150 4,112 Q30,136 66,116Z" fill="${c}" ${S()}/>`);
      let v = ''; for (const [x, y] of [[66, 98], [86, 86], [108, 84], [128, 92]]) v += `<path d="M${x - 9},${y + 8} L${x},${y - 12} L${x + 9},${y + 8}Z" fill="#f4c542" ${S(3)}/>`;
      add('body', v);
      add('body', `<ellipse cx="98" cy="138" rx="56" ry="42" fill="${c}" ${S()}/><ellipse cx="104" cy="148" rx="34" ry="26" fill="${l}"/>`);
      for (const x of [74, 124]) add(x > 100 ? 'fl' : 'bl', `<rect x="${x - 13}" y="160" width="26" height="32" rx="10" fill="${c}" ${S()}/>`, [x, 164]);
      add('head', `<path d="M120,120 Q130,90 132,70" fill="none" stroke="${OL}" stroke-width="40" stroke-linecap="round"/><path d="M120,120 Q130,90 132,70" fill="none" stroke="${c}" stroke-width="32" stroke-linecap="round"/>`);
      add('head', `<ellipse cx="146" cy="62" rx="44" ry="36" fill="${c}" ${S()}/>`);
      add('head', gezicht(150, 56, 0.8, { my: 80 }));
      add('head', `<circle cx="178" cy="54" r="2.5" fill="${OL}"/>`);
      break;
    }
    case 'draak':
      add('body', D('vleugel', `<path d="M70,110 Q30,40 6,70 Q30,72 30,96 Q46,90 56,118Z" fill="${d}" ${S()}/>`, [70, 110])
        + D('vleugel', `<path d="M130,110 Q170,40 194,70 Q170,72 170,96 Q154,90 144,118Z" fill="${d}" ${S()}/>`, [130, 110], 1));
      add('tail', `<path d="M140,170 Q190,176 190,140 L198,132 L184,128 Q178,160 140,154Z" fill="${c}" ${S()}/>`);
      add('body', `<ellipse cx="100" cy="150" rx="46" ry="38" fill="${c}" ${S()}/><ellipse cx="100" cy="158" rx="26" ry="24" fill="#f4c542"/>`);
      for (const x of [76, 124]) add(x < 100 ? 'fl' : 'bl', `<ellipse cx="${x}" cy="186" rx="16" ry="10" fill="${c}" ${S()}/>`, [x, 176]);
      add('head', `<path d="M72,48 L64,18 L86,40Z M128,48 L136,18 L114,40Z" fill="#f4c542" ${S(3)}/>`);
      add('head', `<circle cx="100" cy="80" r="42" fill="${c}" ${S()}/><ellipse cx="100" cy="102" rx="26" ry="16" fill="${l}" ${S(3)}/><circle cx="92" cy="98" r="2.5" fill="${OL}"/><circle cx="108" cy="98" r="2.5" fill="${OL}"/>`);
      add('head', gezicht(100, 72, 0.8, { my: 110 }));
      // De spuwende mond zit aan de kop, ook bij draaien en spiegelen.
      add('head', X('vuurspuw',
        D('vuur', `<ellipse cx="100" cy="110" rx="10" ry="6" fill="${OL}"/>
          <path d="M101,110 Q127,101 150,87 L145,96 Q163,85 163,70 Q178,73 178,87 Q207,88 221,67 Q226,85 211,94 Q234,94 245,80 Q242,107 216,114 Q224,121 236,118 Q214,138 181,121 Q185,131 195,135 Q166,138 151,119 Q144,121 138,124 Q136,116 101,113Z" fill="#ff5c24" ${S(3)}/>
          <path d="M102,111 Q143,103 161,94 L157,104 Q180,101 194,88 L190,101 Q213,103 224,97 Q213,111 199,111 L205,117 Q182,114 174,108 L177,118 Q152,111 102,112Z" fill="#ffd23f"/>
          <path d="M102,111 Q143,107 163,104 L159,109 L191,105 Q179,113 155,112Z" fill="#fff9cd"/>`, [100, 110])
        + D('vonken', `<path d="${starD(174, 53, 10, 4, 4)}${starD(235, 57, 7, 3, 4)}${starD(238, 134, 9, 3, 4)}" fill="#ffce39" ${S(2)}/><circle cx="211" cy="46" r="4" fill="#ff6622"/>`)));
      break;
    case 'robot':
      add('head', `<path d="M100,30 L100,10" ${S(4)}/><circle cx="100" cy="10" r="8" fill="#e74c3c" ${S(3)}/>`);
      add('body', `<rect x="54" y="112" width="92" height="60" rx="10" fill="${c}" ${S()}/>`);
      add('body', `<path d="M54,124 L30,150 L36,168 M146,124 L170,150 L164,168" fill="none" stroke="${OL}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M54,124 L30,150 L36,168 M146,124 L170,150 L164,168" fill="none" stroke="${d}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`);
      add('fl', `<rect x="70" y="170" width="20" height="24" fill="${d}" ${S(3)}/>`, [80, 170]);
      add('bl', `<rect x="110" y="170" width="20" height="24" fill="${d}" ${S(3)}/>`, [120, 170]);
      add('body', `<circle cx="84" cy="142" r="8" fill="#f4c542" ${S(3)}/><circle cx="116" cy="142" r="8" fill="#5ec4e8" ${S(3)}/>`);
      add('head', `<rect x="48" y="28" width="104" height="80" rx="16" fill="${c}" ${S()}/><rect x="60" y="40" width="80" height="56" rx="10" fill="#d7f5ff" ${S(3)}/>`);
      add('head', `<rect x="38" y="56" width="10" height="24" rx="3" fill="${d}" ${S(3)}/><rect x="152" y="56" width="10" height="24" rx="3" fill="${d}" ${S(3)}/>`);
      add('head', gezicht(100, 62, 0.85, { my: 82 }));
      break;
    case 'monster':
      add('head', `<path d="M60,46 Q46,14 62,6 Q66,26 78,38Z M140,46 Q154,14 138,6 Q134,26 122,38Z" fill="#f4c542" ${S(3)}/>`);
      add('body', `<path d="M40,184 Q22,60 100,36 Q178,60 160,184 Q146,172 132,186 Q116,172 100,186 Q84,172 68,186 Q54,172 40,184Z" fill="${c}" ${S()}/>`);
      add('body', `<path d="M38,120 Q14,124 18,146 M162,120 Q186,124 182,146" fill="none" stroke="${OL}" stroke-width="15" stroke-linecap="round"/><path d="M38,120 Q14,124 18,146 M162,120 Q186,124 182,146" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`);
      add('body', `<circle cx="70" cy="150" r="7" fill="${l}"/><circle cx="130" cy="160" r="9" fill="${l}"/><circle cx="110" cy="146" r="5" fill="${l}"/>`);
      add('head', gezicht(100, 92, 1.15, { my: 124 }));
      break;
    case 'spook':
      add('body', `<path d="M44,184 Q36,40 100,30 Q164,40 156,184 Q142,168 128,186 Q114,168 100,186 Q86,168 72,186 Q58,168 44,184Z" fill="${c}" ${S()}/>`);
      add('body', `<path d="M44,110 Q22,112 20,94 M156,110 Q178,112 180,94" fill="none" stroke="${OL}" stroke-width="15" stroke-linecap="round"/><path d="M44,110 Q22,112 20,94 M156,110 Q178,112 180,94" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`);
      add('head', gezicht(100, 88, 1.05, { my: 116 }));
      break;
    case 'alien':
      add('head', `<path d="M74,40 L56,6 M126,40 L144,6" ${S(4)}/><circle cx="56" cy="6" r="7" fill="#ff5fa2" ${S(3)}/><circle cx="144" cy="6" r="7" fill="#ff5fa2" ${S(3)}/>`);
      add('body', `<path d="M70,128 Q60,190 76,192 L124,192 Q140,190 130,128Z" fill="#9b59b6" ${S()}/>`);
      add('head', `<ellipse cx="100" cy="80" rx="58" ry="50" fill="${c}" ${S()}/>`);
      add('head', gezicht(100, 74, 1.15, { my: 104, whites: true }));
      break;
  }
  if (!pose || pose === 'staan' || !ANIMAL_POSES.some(p => p[0] === pose)) return { vb: [200, 200], svg: seg.map(x => x[1]).join('') };
  return { vb: [200, 200], svg: animalPose(seg, ANIMAL_META[A.id] || ANIMAL_META.hond, pose, c) };
}

function animalPose(seg, M, pose, c) {
  const G = 192, dir = M.face === 'l' ? -1 : 1, side = M.face !== 'f';
  const rot = (a, [x, y]) => `rotate(${f(a)} ${f(x)} ${f(y)})`;
  const scl = (sx, sy, [x, y]) => `translate(${f(x)} ${f(y)}) scale(${sx} ${sy}) translate(${f(-x)} ${f(-y)})`;
  const ln = (dd, w = 5, col = OL, op = 1) => `<path d="${dd}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  const back = 100 - dir * 74; // achter het dier (waar het vandaan komt)
  let all = '', before = '', after = '';
  const T = {}; // transform per deel
  switch (pose) {
    case 'lopen':
      T.body = T.head = T.tail = T.x = 'translate(0 -3)';
      T.fl = p => rot(-dir * 18, p); T.bl = p => rot(dir * 18, p);
      after = ln(`M${back},186 q${-dir * 8},-6 ${-dir * 16},-2`, 3, OL, 0.5) + ln(`M${back + dir * 6},176 q${-dir * 8},-6 ${-dir * 16},-2`, 3, OL, 0.5);
      break;
    case 'rennen':
      all = rot(dir * 8, [100, G]);
      T.body = T.head = T.tail = T.x = 'translate(0 -6)';
      T.fl = p => `translate(0 -6) ${rot(-dir * 38, p)}`; T.bl = p => `translate(0 -6) ${rot(dir * 38, p)}`;
      after = [[96, 30], [126, 22], [156, 28]].map(([y, w]) => ln(`M${back},${y} h${-dir * w}`, 6, OL, 0.6)).join('')
        + blob([[back, 184, 10], [back - dir * 14, 180, 12], [back - dir * 26, 186, 8]], '#e8e2d6', 2.5);
      break;
    case 'springen':
      all = 'translate(0 -30)';
      T.fl = p => rot(dir * 18, p); T.bl = p => rot(dir * 34, p);
      before = `<ellipse cx="100" cy="195" rx="46" ry="6" fill="${OL}" opacity=".18"/>`;
      after = ln('M66,184 q-8,-12 -2,-26', 4, OL, 0.5) + ln('M134,184 q8,-12 2,-26', 4, OL, 0.5) + ln('M100,190 v-24', 4, OL, 0.5);
      break;
    case 'zitten':
      if (side) { // achterkant omlaag, voorkant omhoog
        const piv = [100 - dir * 40, 186], a = -dir * 14;
        T.body = T.head = T.tail = T.x = rot(a, piv); T.fl = () => rot(a, piv);
        T.bl = p => scl(1.35, 0.55, p);
      } else {
        all = 'translate(0 6)';
        T.body = T.tail = T.x = scl(1.05, 0.93, [100, G]); T.head = 'translate(0 9)';
        T.fl = T.bl = p => scl(1.35, 0.55, p);
      }
      break;
    case 'zwaaien': {
      const [sx, sy, px, py] = M.arm;
      const mx = (sx + px) / 2 - dir * 4, my = (sy + py) / 2 + 8;
      after = D('armr', ln(`M${sx},${sy} Q${f(mx)},${f(my)} ${px},${py}`, 24) + ln(`M${sx},${sy} Q${f(mx)},${f(my)} ${px},${py}`, 16, c)
        + `<circle cx="${px}" cy="${py}" r="12" fill="${c}" ${S(3)}/>`, [sx, sy])
        + ln(`M${px - 20},${py - 12} q-6,10 0,20`, 3.5, OL, 0.7) + ln(`M${px + 20},${py - 12} q6,10 0,20`, 3.5, OL, 0.7);
      T.head = rot(dir * 6, M.neck);
      break;
    }
    case 'slapen': {
      T.body = T.tail = T.x = scl(1.08, 0.86, [100, G]);
      T.head = `translate(0 18) ${rot(side ? dir * 10 : 8, M.neck)}`;
      T.fl = T.bl = p => scl(1.4, 0.35, p);
      const zx = M.face === 'r' ? 24 : 148;
      after = [[zx, 50, 22], [zx + 22, 26, 16], [zx + 38, 8, 11]].map(([x, y, w]) => ln(`M${x},${y} h${w} l-${w},${w} h${w}`, w / 4 + 2, '#5ab4f0')).join('');
      break;
    }
  }
  const inner = seg.map(([p, svg, pv]) => {
    const t = typeof T[p] === 'function' ? T[p](pv || [100, G]) : T[p];
    return t ? `<g transform="${t}">${svg}</g>` : svg;
  }).join('');
  return before + (all ? `<g transform="${all}">${inner}</g>` : inner) + after;
}

/* ---------------- Spullen ---------------- */
function objAt(id, cx, bottom, h, c) { const o = object(id, c); const w = h * o.vb[0] / o.vb[1]; return `<svg x="${f(cx - w / 2)}" y="${f(bottom - h)}" width="${f(w)}" height="${f(h)}" viewBox="0 0 ${o.vb[0]} ${o.vb[1]}" overflow="visible">${o.svg}</svg>`; }

// ---- hulpdiensten (soort politie, brandweer en ambulance bij de auto), in Nederlandse stijl ----
const spaken = (x, y, r, kleur = '#666', w = 3) => X('wielen', `<path d="M${f(x - r)},${y} H${f(x + r)} M${x},${f(y - r)} V${f(y + r)}" stroke="${kleur}" stroke-width="${w}" stroke-linecap="round"/>`);
const wiel = (x, y = 110, r = 24) => D('wiel', `<circle cx="${x}" cy="${y}" r="${r}" fill="#333" ${S()}/><circle cx="${x}" cy="${y}" r="${f(r * 0.42)}" fill="#ccc"/>` + spaken(x, y, f(r * 0.34)));
const pluimen = (x, y, r = 9) => X('rook', [0, 1, 2].map(i => D('pluim', `<circle cx="${x + (i - 1) * 3}" cy="${y}" r="${r}" fill="#f2f2f2" stroke="${OL}" stroke-width="2.5"/>`, null, i + 1)).join(''));
const blokjes = (x0, x1, y, h, kleuren, w = 20) => { let s = ''; for (let x = x0, i = 0; x < x1; x += w, i++) s += `<rect x="${x}" y="${y}" width="${Math.min(w, x1 - x)}" height="${h}" fill="${kleuren[i % kleuren.length]}"/>`; return s; };
const zwaailicht = (x, y, w, kleur = '#2f6bff') => D('zwaai', `<path d="M${x - 8},${y + 2} l-9,-6 M${x - 6},${y - 6} l-6,-10 M${x + w + 8},${y + 2} l9,-6 M${x + w + 6},${y - 6} l6,-10" stroke="${kleur}" stroke-width="3" stroke-linecap="round"/><rect x="${x}" y="${y}" width="${w}" height="12" rx="5" fill="${kleur}" ${S(2.5)}/><rect x="${x + 4}" y="${y + 3}" width="${f(w / 2 - 6)}" height="5" rx="2" fill="#bcd3ff"/>`);
const opschrift = (x, y, tekst, grootte, kleur) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="${grootte}" fill="${kleur}">${tekst}</text>`;
const levensster = (x, y, r) => [0, 60, 120].map(a => `<rect x="${f(x - r * 0.22)}" y="${f(y - r)}" width="${f(r * 0.44)}" height="${f(r * 2)}" rx="${f(r * 0.08)}" fill="#1f5fd1" transform="rotate(${a} ${x} ${y})"/>`).join('') + `<path d="M${x},${f(y - r * 0.7)} L${x},${f(y + r * 0.7)}" stroke="#fff" stroke-width="${f(r * 0.12)}" stroke-linecap="round"/><path d="M${f(x - r * 0.18)},${f(y - r * 0.4)} q${f(r * 0.36)},${f(r * 0.15)} 0,${f(r * 0.3)} q${f(-r * 0.36)},${f(r * 0.15)} 0,${f(r * 0.3)}" fill="none" stroke="#fff" stroke-width="${f(r * 0.08)}"/>`;
const HULPDIENST = {
  // politie: witte auto met blauwe en oranje strepen, POLITIE en een blauwe lichtbalk
  politie: c => {
    const wit = c === '#e74c3c' ? '#f7f9fc' : c;
    return zwaailicht(108, 2, 56) + `<path d="M10,100 L14,70 Q20,60 50,58 L80,22 Q88,14 104,14 L170,14 Q184,14 192,24 L218,58 Q246,60 250,74 L252,100 Q252,110 240,110 L20,110 Q10,110 10,100Z" fill="${wit}" ${S()}/>`
      + `<path d="M13,72 L250,72 L251,84 L11,84Z" fill="#1f4fd1"/>` + blokjes(14, 250, 72, 12, ['#1f4fd1', '#ffffff'], 18) + `<path d="M11,84 L251,84 L251,90 L11,90Z" fill="#ff6a13"/>`
      + `<path d="M92,28 L84,56 L130,56 L130,28Z M140,28 L140,56 L202,56 L184,28Z" fill="#bfe9ff" ${S(3)}/><path d="M135,60 L135,104" stroke="${OL}" stroke-width="3"/>`
      + opschrift(100, 69, 'POLITIE', 11, '#1f4fd1') + `<ellipse cx="244" cy="80" rx="6" ry="8" fill="#ffd23f" ${S(2.5)}/>` + wiel(66) + wiel(196);
  },
  // ambulance: gele bus met groen-gele blokken, blauwe levensster, AMBULANCE en een lichtbalk
  ambulance: c => {
    const geel = c === '#e74c3c' ? '#ffd23f' : c;
    return zwaailicht(176, -2, 40) + `<path d="M10,104 L10,22 Q10,10 22,10 L176,10 Q192,10 200,22 L232,60 Q250,62 252,76 L252,104 Q252,112 242,112 L20,112 Q10,112 10,104Z" fill="${geel}" ${S()}/>`
      + blokjes(12, 250, 72, 12, ['#1e9c4b', geel], 19) + blokjes(12, 250, 84, 12, [geel, '#1e9c4b'], 19)
      + `<path d="M12,72 H250 M12,96 H250" stroke="${OL}" stroke-width="2"/>`
      + `<path d="M176,22 L176,58 L218,58 L192,22Z" fill="#bfe9ff" ${S(3)}/><rect x="28" y="20" width="54" height="30" rx="5" fill="#e8f4ff" ${S(3)}/><path d="M170,18 L170,108" stroke="${OL}" stroke-width="3"/>`
      + levensster(126, 38, 16) + opschrift(106, 66, 'AMBULANCE', 12, '#1f5fd1') + `<ellipse cx="245" cy="84" rx="5" ry="7" fill="#fff" ${S(2.5)}/>` + wiel(60) + wiel(206);
  },
  // brandweer: rode wagen met ladder, slanghaspel, witte en gele streep, BRANDWEER en 112
  brandweer: c => {
    const rood = c, s1 = `<rect x="10" y="44" width="164" height="68" rx="6" fill="${rood}" ${S()}/><path d="M172,112 L172,30 Q172,24 180,24 L222,24 Q232,24 238,34 L250,62 Q254,70 254,80 L254,104 Q254,112 246,112Z" fill="${rood}" ${S()}/>`;
    const ladder = `<path d="M16,26 L214,18 M16,38 L214,30" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M16,26 L214,18 M16,38 L214,30" stroke="#d9dee4" stroke-width="5" stroke-linecap="round"/>` + [30, 54, 78, 102, 126, 150, 174, 198].map(x => `<path d="M${x},${f(37 - (x - 16) * 0.04)} L${x},${f(25 - (x - 16) * 0.04)}" stroke="#9aa5b1" stroke-width="3.5"/>`).join('') + `<path d="M40,44 L40,38 M190,44 L190,30" stroke="${OL}" stroke-width="5"/>`;
    const haspel = `<circle cx="44" cy="66" r="15" fill="#9aa5b1" ${S(3)}/><circle cx="44" cy="66" r="10" fill="none" stroke="#ffd23f" stroke-width="4"/><circle cx="44" cy="66" r="3.5" fill="${OL}"/>`;
    return ladder + s1 + zwaailicht(196, 12, 34) + `<path d="M12,86 H172 M174,86 H252" stroke="#fff" stroke-width="7"/><path d="M12,93 H172 M174,93 H252" stroke="#ffd23f" stroke-width="6"/>`
      + `<path d="M178,32 h22 v26 h-22Z" fill="#bfe9ff" ${S(3)}/><path d="M206,32 L224,32 Q230,32 233,38 L242,58 L206,58Z" fill="#bfe9ff" ${S(3)}/>` + haspel
      + opschrift(112, 72, 'BRANDWEER', 14, '#fff') + opschrift(216, 78, '112', 12, '#fff') + wiel(52, 112, 22) + wiel(104, 112, 22) + wiel(214, 112, 22);
  },
};
const KASTEELVLAGGEN = D('vlag', `<path d="M38,4 L38,-14 L54,-8 L38,-2" fill="#e74c3c" ${S(2.5)}/>`) + D('vlag', `<path d="M222,4 L222,-14 L238,-8 L222,-2" fill="#e74c3c" ${S(2.5)}/>`);
const TOVERSTERREN = c => D('glim', `<path d="${starD(40, 40, 12, 4, 4)}" fill="${c}" ${S(2)}/>`) + D('glim', `<path d="${starD(136, 110, 10, 3.5, 4)}" fill="${c}" ${S(2)}/>`, null, 2);
const OBJECTS = [
  // natuur
  { id: 'boom', n: 'Boom', cat: 'natuur', vb: [200, 260], k: 0.8, c: '#4caf50', opts: [['seizoen', 'Seizoen', [['zomer', 'Zomer'], ['herfst', 'Herfst'], ['winter', 'Winter']]]], svg: (c, v = {}) => { const herfst = v.seizoen === 'herfst', winter = v.seizoen === 'winter'; if (herfst && c === '#4caf50') c = '#e98b2a'; let s = `<path d="M86,258 Q92,200 90,150 Q74,138 62,140 Q78,128 94,136 L96,110 L106,110 L108,132 Q122,122 138,128 Q120,134 112,152 Q110,200 116,258Z" fill="#8d5a3b" ${S()}/>` + D('blad', blob([[100, 78, 56], [52, 104, 38], [148, 104, 38], [66, 58, 34], [134, 58, 34], [100, 124, 36], [72, 122, 30], [128, 122, 30]], c) + `<circle cx="80" cy="60" r="12" fill="${shade(c, 0.3)}"/><circle cx="124" cy="92" r="9" fill="${shade(c, 0.3)}"/><circle cx="60" cy="102" r="8" fill="${shade(c, 0.3)}"/>` + (winter ? [[100, 30, 38, 11], [66, 32, 22, 9], [134, 32, 22, 9], [32, 80, 16, 7], [168, 80, 16, 7]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" ${S(2.5)}/>`).join('') : ''), [100, 160]); if (herfst) s += [[40, 170, 20], [150, 190, -30], [60, 230, 40], [140, 240, 10]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="5" transform="rotate(${r} ${x} ${y})" fill="${['#e74c3c', '#f4c542', '#d35400', '#e98b2a'][(x + y) % 4]}" ${S(2)}/>`).join(''); return s; } },
  { id: 'appelboom', n: 'Appelboom', cat: 'natuur', vb: [200, 260], k: 0.8, c: '#5cb85c', svg: c => object('boom', c).svg + D('blad', [[70, 80], [120, 60], [140, 110], [90, 120], [60, 120], [110, 95]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#e53935" ${S(2.5)}/>`).join(''), [100, 160]) },
  { id: 'den', n: 'Dennenboom', cat: 'natuur', vb: [160, 260], k: 0.8, c: '#2e8b57', svg: c => `<rect x="68" y="210" width="24" height="46" fill="#8d5a3b" ${S()}/>` + D('blad', `<path d="M80,108 L148,218 L12,218Z" fill="${c}" ${S()}/><path d="M80,52 L134,144 L26,144Z" fill="${c}" ${S()}/><path d="M80,6 L120,80 L40,80Z" fill="${c}" ${S()}/>`, [80, 218]) },
  { id: 'palm', n: 'Palmboom', cat: 'natuur', vb: [200, 260], k: 0.85, c: '#43a047', svg: c => `<path d="M94,258 Q88,180 104,90 L118,92 Q104,180 114,258Z" fill="#b07a45" ${S()}/>` + [120, 150, 180, 210, 240].map(y => `<path d="M${96 + (258 - y) * 0.03},${y} l16,-3" stroke="${OL}" stroke-width="2.5"/>`).join('') + D('blad', ['M110,88 Q60,50 18,82 Q60,64 110,94Z', 'M110,88 Q160,50 196,86 Q156,64 110,94Z', 'M110,88 Q92,28 50,22 Q90,46 106,94Z', 'M110,88 Q132,26 172,26 Q132,48 114,94Z', 'M110,88 Q76,92 48,134 Q90,98 112,94Z', 'M110,88 Q144,92 170,132 Q130,98 108,94Z'].map(d => `<path d="${d}" fill="${c}" ${S(3)}/>`).join(''), [110, 92]) + `<circle cx="104" cy="98" r="8" fill="#6d4c41" ${S(2.5)}/><circle cx="118" cy="100" r="8" fill="#6d4c41" ${S(2.5)}/>` },
  { id: 'bloem', n: 'Bloem', cat: 'natuur', vb: [100, 170], k: 0.3, c: '#ff6fae', svg: c => `<path d="M50,80 Q46,130 50,168" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M50,80 Q46,130 50,168" fill="none" stroke="#4caf50" stroke-width="6" stroke-linecap="round"/><path d="M49,130 Q20,108 12,124 Q30,142 49,134Z M51,112 Q80,92 88,108 Q70,126 51,118Z" fill="#4caf50" ${S(3)}/>` + blob([0, 60, 120, 180, 240, 300].map(a => [50 + 20 * Math.cos(a * Math.PI / 180), 55 + 20 * Math.sin(a * Math.PI / 180), 15]), c) + `<circle cx="50" cy="55" r="13" fill="#ffd23f" ${S(3)}/>` },
  { id: 'struik', n: 'Struik', cat: 'natuur', vb: [220, 130], k: 0.3, c: '#57b85a', svg: c => blob([[40, 92, 36], [85, 64, 44], [140, 66, 44], [182, 94, 34], [110, 98, 38]], c) + [[60, 70], [120, 50], [160, 86], [96, 96], [40, 100]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="6" fill="${i % 2 ? '#ffd23f' : '#ff6fae'}" ${S(2)}/>`).join('') },
  { id: 'paddenstoel', n: 'Paddenstoel', cat: 'natuur', vb: [120, 130], k: 0.22, c: '#e74c3c', svg: c => `<path d="M44,70 Q38,120 46,126 L74,126 Q82,120 76,70Z" fill="#f5ebdc" ${S()}/><path d="M8,74 Q10,10 60,8 Q110,10 112,74 Q60,88 8,74Z" fill="${c}" ${S()}/><circle cx="40" cy="40" r="9" fill="#fff"/><circle cx="74" cy="30" r="7" fill="#fff"/><circle cx="90" cy="56" r="8" fill="#fff"/><circle cx="56" cy="62" r="6" fill="#fff"/>` },
  { id: 'steen', n: 'Steen', cat: 'natuur', vb: [160, 100], k: 0.2, c: '#9e9e9e', svg: c => `<path d="M10,94 Q2,52 40,30 Q72,8 112,22 Q152,34 154,94Z" fill="${c}" ${S()}/><path d="M40,46 Q60,30 84,32" fill="none" stroke="${shade(c, 0.4)}" stroke-width="6" stroke-linecap="round"/>` },
  { id: 'cactus', n: 'Cactus', cat: 'natuur', vb: [120, 200], k: 0.5, c: '#3fa34d', svg: c => `<path d="M30,110 L30,70 M90,90 L90,56" stroke="${OL}" stroke-width="27" stroke-linecap="round"/><path d="M30,110 L30,70 M90,90 L90,56" stroke="${c}" stroke-width="20" stroke-linecap="round"/><path d="M30,112 L50,112 M90,92 L70,92" stroke="${OL}" stroke-width="27" stroke-linecap="round"/><path d="M30,112 L50,112 M90,92 L70,92" stroke="${c}" stroke-width="20" stroke-linecap="round"/><rect x="42" y="20" width="36" height="176" rx="18" fill="${c}" ${S()}/><path d="M60,36 L60,180" stroke="${shade(c, -0.2)}" stroke-width="3"/><circle cx="60" cy="18" r="8" fill="#ff6fae" ${S(2.5)}/>` },
  // gebouwen & dingen
  { id: 'huis', n: 'Huis', cat: 'gebouw', vb: [200, 210], k: 0.75, c: '#f6d6a8', opts: [['deur', 'Deur', [['dicht', 'Deur dicht'], ['open', 'Deur open']]], ['licht', 'Licht', [['uit', 'Licht uit'], ['aan', 'Licht aan']]]], svg: (c, v = {}) => { const g = v.licht === 'aan' ? '#ffe066' : '#bfe9ff'; const deur = v.deur === 'open' ? `<rect x="84" y="140" width="34" height="66" rx="4" fill="#3b2a20" ${S()}/><path d="M118,140 L134,146 L134,200 L118,206Z" fill="#8d5a3b" ${S(3)}/>` : `<rect x="84" y="140" width="34" height="66" rx="4" fill="#8d5a3b" ${S()}/><circle cx="110" cy="176" r="3" fill="${OL}"/>`; const L = t => v.licht === 'aan' ? D('licht', t) : t; return pluimen(141, 20) + `<rect x="130" y="30" width="22" height="50" fill="#b5523b" ${S()}/><rect x="30" y="90" width="140" height="116" fill="${c}" ${S()}/><path d="M14,98 L100,24 L186,98Z" fill="#d64545" ${S()}/>` + L(`<circle cx="100" cy="70" r="11" fill="${g}" ${S(3)}/>`) + deur + L(`<rect x="44" y="112" width="30" height="28" fill="${g}" ${S(3)}/><rect x="128" y="112" width="30" height="28" fill="${g}" ${S(3)}/>`) + `<path d="M59,112 L59,140 M44,126 L74,126 M143,112 L143,140 M128,126 L158,126" stroke="${OL}" stroke-width="2.5"/>`; } },
  { id: 'kasteel', n: 'Kasteel', cat: 'gebouw', vb: [260, 240], k: 0.85, c: '#b8b8c8', svg: c => { let s = `<rect x="50" y="90" width="160" height="146" fill="${c}" ${S()}/>`; for (let x = 56; x < 200; x += 28) s += `<rect x="${x}" y="74" width="16" height="18" fill="${c}" ${S(3)}/>`; s += `<rect x="10" y="54" width="56" height="182" fill="${shade(c, -0.08)}" ${S()}/><rect x="194" y="54" width="56" height="182" fill="${shade(c, -0.08)}" ${S()}/><path d="M4,58 L38,4 L72,58Z M188,58 L222,4 L256,58Z" fill="#5b6abf" ${S()}/>${KASTEELVLAGGEN}<path d="M106,236 L106,182 Q130,150 154,182 L154,236Z" fill="#6d4c41" ${S()}/><path d="M118,236 L118,176 M130,236 L130,166 M142,236 L142,176" stroke="${OL}" stroke-width="2.5"/><path d="M30,120 L30,100 Q38,90 46,100 L46,120Z M214,120 L214,100 Q222,90 230,100 L230,120Z M80,140 L80,120 Q88,110 96,120 L96,140Z M164,140 L164,120 Q172,110 180,120 L180,140Z" fill="${OL}"/>`; return s; } },
  { id: 'tent', n: 'Tent', cat: 'gebouw', vb: [220, 160], k: 0.45, c: '#ff8c42', opts: [['stand', 'Tent', [['dicht', 'Dicht'], ['open', 'Open']]]], svg: (c, v = {}) => v.stand === 'open' ? `<path d="M10,154 L110,10 L210,154Z" fill="${c}" ${S()}/><path d="M110,10 L74,154 L146,154Z" fill="#3b2a20" ${S()}/><path d="M110,10 L74,154 L52,128Z M110,10 L146,154 L168,128Z" fill="${shade(c, -0.3)}" ${S(3)}/><path d="M110,10 L110,2" ${S(4)}/>` : `<path d="M10,154 L110,10 L210,154Z" fill="${c}" ${S()}/><path d="M110,10 L80,154 L140,154Z" fill="${shade(c, -0.3)}" ${S()}/><path d="M110,10 L110,2" ${S(4)}/>` },
  { id: 'bank', n: 'Bankje', cat: 'gebouw', vb: [240, 150], k: 0.3, c: '#a0522d', svg: c => `<rect x="30" y="80" width="12" height="66" fill="#555" ${S(3)}/><rect x="198" y="80" width="12" height="66" fill="#555" ${S(3)}/><rect x="14" y="16" width="212" height="18" rx="4" fill="${c}" ${S(3)}/><rect x="14" y="40" width="212" height="18" rx="4" fill="${c}" ${S(3)}/><rect x="8" y="80" width="224" height="20" rx="4" fill="${shade(c, 0.1)}" ${S(3)}/><path d="M36,34 L36,80 M204,34 L204,80" stroke="${OL}" stroke-width="10"/>` },
  { id: 'tafel', n: 'Tafel', cat: 'gebouw', vb: [220, 140], k: 0.32, c: '#c58b54', svg: c => `<rect x="24" y="30" width="16" height="106" fill="${shade(c, -0.15)}" ${S(3)}/><rect x="180" y="30" width="16" height="106" fill="${shade(c, -0.15)}" ${S(3)}/><rect x="6" y="16" width="208" height="22" rx="5" fill="${c}" ${S()}/>` },
  { id: 'hek', n: 'Hek', cat: 'gebouw', vb: [280, 120], k: 0.25, c: '#f5f5f5', svg: c => { let s = `<rect x="4" y="40" width="272" height="14" fill="${c}" ${S(3)}/><rect x="4" y="80" width="272" height="14" fill="${c}" ${S(3)}/>`; for (let x = 10; x < 270; x += 38) s += `<path d="M${x},116 L${x},20 L${x + 12},6 L${x + 24},20 L${x + 24},116Z" fill="${c}" ${S(3)}/>`; return s; } },
  { id: 'lantaarn', n: 'Lantaarnpaal', cat: 'gebouw', vb: [80, 260], k: 0.85, c: '#2c3e50', opts: [['lamp', 'Lamp', [['aan', 'Lamp aan'], ['uit', 'Lamp uit']]]], svg: (c, v = {}) => (v.lamp === 'uit' ? '' : X('licht', D('licht', `<circle cx="40" cy="40" r="36" fill="#fff59d" opacity=".5"/>`))) + `<rect x="34" y="60" width="12" height="190" fill="${c}" ${S(3)}/><rect x="20" y="246" width="40" height="12" rx="3" fill="${c}" ${S(3)}/><path d="M20,60 L60,60 L52,22 L28,22Z" fill="${v.lamp === 'uit' ? '#b8c2cc' : '#ffe680'}" ${S(3)}/><path d="M22,22 L58,22 L40,6Z" fill="${c}" ${S(3)}/>` },
  // voertuigen
  { id: 'auto', n: 'Auto', cat: 'voertuig', vb: [260, 140], k: 0.35, c: '#e74c3c', opts: [['soort', 'Soort auto', [['gewoon', 'Gewone auto'], ['politie', 'Politie'], ['taxi', 'Taxi'], ['brandweer', 'Brandweer'], ['ambulance', 'Ambulance']]]], svg: (c, v = {}) => { if (HULPDIENST[v.soort]) return HULPDIENST[v.soort](c); const s = `<path d="M10,100 L14,70 Q20,60 50,58 L80,22 Q88,14 104,14 L170,14 Q184,14 192,24 L218,58 Q246,60 250,74 L252,100 Q252,110 240,110 L20,110 Q10,110 10,100Z" fill="${c}" ${S()}/><path d="M92,28 L84,56 L130,56 L130,28Z M140,28 L140,56 L202,56 L184,28Z" fill="#bfe9ff" ${S(3)}/><path d="M135,60 L135,104" stroke="${OL}" stroke-width="3"/><ellipse cx="244" cy="80" rx="6" ry="8" fill="#ffd23f" ${S(2.5)}/>` + D('wiel', `<circle cx="66" cy="110" r="24" fill="#333" ${S()}/><circle cx="66" cy="110" r="10" fill="#ccc"/>` + spaken(66, 110, 8)) + D('wiel', `<circle cx="196" cy="110" r="24" fill="#333" ${S()}/><circle cx="196" cy="110" r="10" fill="#ccc"/>` + spaken(196, 110, 8)); if (v.soort === 'taxi') return `<rect x="112" y="0" width="48" height="16" rx="4" fill="#ffd23f" ${S(2.5)}/><text x="136" y="13" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="12" fill="${OL}">TAXI</text>` + s + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<rect x="${20 + i * 22}" y="${i % 2 ? 74 : 68}" width="11" height="6" fill="${OL}"/>`).join(''); return s; } },
  // stadsbus van opzij, voorkant rechts: grote voorruit met de chauffeur, een rij ramen, twee deuren en een lijnbord
  { id: 'bus', n: 'Bus', cat: 'voertuig', vb: [300, 170], k: 0.4, c: '#f4c430', svg: c => `<rect x="8" y="14" width="284" height="126" rx="14" fill="${c}" ${S()}/>`
    + `<rect x="8" y="102" width="284" height="12" fill="${shade(c, -0.25)}"/><rect x="8" y="126" width="284" height="14" rx="6" fill="#4a4a4a" ${S(3)}/>`
    + [16, 58, 100].map(x => `<rect x="${x}" y="30" width="38" height="44" rx="5" fill="#bfe9ff" ${S(3)}/>`).join('')
    + [[142, 186], [196, 240]].map(([a, b]) => `<rect x="${a}" y="30" width="${b - a}" height="96" rx="4" fill="#bfe9ff" ${S(3)}/><path d="M${(a + b) / 2},30 V126" stroke="${OL}" stroke-width="3"/><path d="M${a + 4},78 H${b - 4}" stroke="${shade(c, -0.25)}" stroke-width="4"/>`).join('')
    + `<path d="M246,30 L276,30 Q290,30 290,46 L290,96 L246,96Z" fill="#bfe9ff" ${S(3)}/>`
    + `<path d="M270,96 L276,80" stroke="${OL}" stroke-width="4" stroke-linecap="round"/><ellipse cx="277" cy="80" rx="4" ry="12" transform="rotate(-25 277 80)" fill="#333" ${S(2)}/>`
    + `<rect x="232" y="16" width="56" height="12" rx="3" fill="#1b1b24" ${S(2)}/><text x="260" y="26" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="10" fill="#ffb020">12</text><path d="M273,22 h8 m-3,-3 l3,3 l-3,3" fill="none" stroke="#ffb020" stroke-width="1.8"/>`
    + `<ellipse cx="286" cy="112" rx="5" ry="7" fill="#fff59d" ${S(2.5)}/><rect x="10" y="108" width="8" height="10" rx="2" fill="#e74c3c" ${S(2)}/>`
    + D('wiel', `<circle cx="66" cy="140" r="22" fill="#333" ${S()}/><circle cx="66" cy="140" r="9" fill="#ccc"/>` + spaken(66, 140, 7)) + D('wiel', `<circle cx="250" cy="140" r="22" fill="#333" ${S()}/><circle cx="250" cy="140" r="9" fill="#ccc"/>` + spaken(250, 140, 7)) },
  { id: 'fiets', n: 'Fiets', cat: 'voertuig', vb: [240, 150], k: 0.32, c: '#2d4fd6', svg: c => [56, 184].map(x => D('wiel', `<circle cx="${x}" cy="104" r="40" fill="none" ${S(7)}/>` + X('wielen', `<path d="M${x - 36},104 H${x + 36} M${x},68 V140 M${x - 25},79 L${x + 25},129 M${x - 25},129 L${x + 25},79" stroke="#9aa5b1" stroke-width="2.5"/>`))).join('') + `<path d="M56,104 L110,104 L150,52 L92,52 Z M110,104 L84,36 M184,104 L150,52 L156,28 L176,24" fill="none" stroke="${OL}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/><path d="M56,104 L110,104 L150,52 L92,52 Z M110,104 L84,36 M184,104 L150,52 L156,28 L176,24" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><rect x="68" y="28" width="32" height="10" rx="5" fill="${OL}"/><circle cx="110" cy="104" r="9" fill="#aaa" ${S(3)}/>` },
  { id: 'raket', n: 'Raket', cat: 'voertuig', vb: [140, 260], k: 0.6, c: '#f0f0f0', opts: [['vuur', 'Vuur', [['aan', 'Vuur aan'], ['uit', 'Vuur uit']]]], svg: (c, v = {}) => (v.vuur === 'uit' ? '' : D('vlamo', `<path d="M50,196 Q70,262 90,196Z" fill="#ff8c42" ${S(3)}/><path d="M58,196 Q70,236 82,196Z" fill="#ffd23f"/>`)) + `<path d="M38,140 L6,204 L42,194Z M102,140 L134,204 L98,194Z" fill="#e74c3c" ${S()}/><path d="M70,6 Q122,60 104,198 L36,198 Q18,60 70,6Z" fill="${c}" ${S()}/><path d="M70,6 Q96,30 104,62 L36,62 Q44,30 70,6Z" fill="#e74c3c" ${S()}/><circle cx="70" cy="106" r="20" fill="#7fd3ff" ${S(5)}/><circle cx="64" cy="100" r="5" fill="#fff"/>` },
  { id: 'boot', n: 'Zeilboot', cat: 'voertuig', vb: [240, 210], k: 0.5, c: '#e74c3c', svg: c => `<path d="M120,10 L120,150" ${S(5)}/><path d="M126,18 L126,138 L214,138Z" fill="#fff" ${S()}/><path d="M114,34 L114,138 L46,138Z" fill="${c}" ${S()}/>${D('vlag', `<path d="M120,10 L146,18 L120,26" fill="#ffd23f" ${S(2.5)}/>`)}<path d="M12,146 L228,146 L196,200 L44,200Z" fill="#8d5a3b" ${S()}/><path d="M28,166 L212,166" stroke="${shade('#8d5a3b', 0.3)}" stroke-width="5"/>` },
  { id: 'vliegtuig', n: 'Vliegtuig', cat: 'voertuig', vb: [300, 150], k: 0.35, c: '#eef2f7', svg: c => `<path d="M40,58 L22,10 L60,10 L88,58Z" fill="#e74c3c" ${S()}/><path d="M20,80 Q20,56 60,56 L240,56 Q290,60 292,80 Q290,102 240,104 L60,104 Q20,104 20,80Z" fill="${c}" ${S()}/><path d="M120,88 L184,88 L140,146 L106,146Z" fill="#9aa7b8" ${S()}/>` + [80, 110, 140, 170, 200].map(x => `<circle cx="${x}" cy="74" r="7" fill="#7fd3ff" ${S(2.5)}/>`).join('') + `<path d="M246,62 Q272,64 282,76 L246,76Z" fill="#7fd3ff" ${S(2.5)}/>` },
  { id: 'ufo', n: 'Ufo', cat: 'voertuig', vb: [240, 140], k: 0.35, c: '#9aa7b8', svg: c => `<ellipse cx="120" cy="56" rx="48" ry="44" fill="#bfe9ff" ${S()}/><ellipse cx="120" cy="86" rx="112" ry="30" fill="${c}" ${S()}/>` + delen('lamp', [40, 80, 120, 160, 200].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 94 : 88}" r="7" fill="${['#ffd23f', '#ff5fa2', '#7ed957'][i % 3]}" ${S(2.5)}/>`)) + `<path d="M84,112 L66,136 M156,112 L174,136" ${S(5)}/>` },
  { id: 'skateboard', n: 'Skateboard', cat: 'voertuig', vb: [220, 80], k: 0.12, c: '#9b59b6', svg: c => `<path d="M20,26 Q8,26 8,38 Q10,48 24,48 L196,48 Q212,48 212,38 Q212,26 200,26Z" fill="${c}" ${S()}/>` + [54, 166].map(x => D('wiel', `<circle cx="${x}" cy="62" r="11" fill="#ffd23f" ${S(3)}/>` + spaken(x, 62, 6, OL, 2.5))).join('') },
  // speelgoed & eten
  { id: 'voetbal', n: 'Bal', cat: 'spel', vb: [120, 120], k: 0.14, c: '#ffffff', opts: [['soort', 'Soort bal', [['voetbal', 'Voetbal'], ['basketbal', 'Basketbal'], ['tennisbal', 'Tennisbal']]]], svg: (c, v = {}) => { if (v.soort === 'basketbal') { if (c === '#ffffff') c = '#f08a24'; return `<circle cx="60" cy="60" r="54" fill="${c}" ${S()}/><path d="M60,6 L60,114 M6,60 L114,60 M22,22 Q46,60 22,98 M98,22 Q74,60 98,98" fill="none" stroke="${OL}" stroke-width="3.5"/>`; } if (v.soort === 'tennisbal') { if (c === '#ffffff') c = '#d4e157'; return `<circle cx="60" cy="60" r="54" fill="${c}" ${S()}/><path d="M14,30 Q50,60 14,90 M106,30 Q70,60 106,90" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`; } return `<circle cx="60" cy="60" r="54" fill="${c}" ${S()}/><path d="${starD(60, 60, 18, 18, 5)}" fill="${OL}"/>` + [0, 72, 144, 216, 288].map(a => { const r = (a - 90) * Math.PI / 180; const x1 = 60 + 18 * Math.cos(r), y1 = 60 + 18 * Math.sin(r), x2 = 60 + 38 * Math.cos(r), y2 = 60 + 38 * Math.sin(r); return `<path d="M${f(x1)},${f(y1)} L${f(x2)},${f(y2)}" ${S(3)}/><circle cx="${f(60 + 46 * Math.cos(r))}" cy="${f(60 + 46 * Math.sin(r))}" r="9" fill="${OL}"/>`; }).join(''); } },
  { id: 'strandbal', n: 'Strandbal', cat: 'spel', vb: [120, 120], k: 0.16, c: '#e74c3c', svg: c => `<circle cx="60" cy="60" r="54" fill="${c}" ${S()}/><path d="M60,6 Q104,60 60,114 Q16,60 60,6Z" fill="#ffd23f"/><path d="M60,6 Q78,60 60,114 Q42,60 60,6Z" fill="#3498db"/><circle cx="60" cy="60" r="54" fill="none" ${S()}/><circle cx="60" cy="10" r="6" fill="#fff" ${S(2)}/>` },
  { id: 'ballon', n: 'Ballon', cat: 'spel', vb: [100, 200], k: 0.4, c: '#e74c3c', opts: [['aantal', 'Hoeveel', [['1', 'Eén ballon'], ['3', 'Drie ballonnen']]]], svg: (c, v = {}) => { if (v.aantal === '3') { const b = (x, y, col) => `<path d="M${x},${y + 36} Q${f((x + 50) / 2 - 6)},${y + 90} 50,196" fill="none" stroke="${OL}" stroke-width="2.5"/><path d="M${x - 4},${y + 37} L${x + 4},${y + 37} L${x},${y + 31}Z" fill="${col}" ${S(2)}/><ellipse cx="${x}" cy="${y}" rx="24" ry="31" fill="${col}" ${S(3)}/><ellipse cx="${x - 8}" cy="${y - 12}" rx="5" ry="8" fill="#fff" opacity=".55"/>`; return delen('dans', [b(26, 56, '#3498db'), b(74, 56, '#f4c542'), b(50, 34, c)]); } return `<path d="M50,116 Q36,150 56,196" fill="none" stroke="${OL}" stroke-width="2.5"/><path d="M44,118 L56,118 L50,108Z" fill="${c}" ${S(2.5)}/><ellipse cx="50" cy="60" rx="40" ry="52" fill="${c}" ${S()}/><ellipse cx="36" cy="40" rx="8" ry="14" fill="#fff" opacity=".55"/>`; } },
  { id: 'cadeau', n: 'Cadeau', cat: 'spel', vb: [140, 150], k: 0.22, c: '#9b59b6', opts: [['stand', 'Cadeau', [['dicht', 'Dicht'], ['open', 'Open']]]], svg: (c, v = {}) => v.stand === 'open' ? delen('glim', [`<path d="${starD(36, 30, 10, 4, 4)}" fill="#ffd23f" ${S(2)}/>`, `<path d="${starD(104, 24, 12, 5, 4)}" fill="#ffd23f" ${S(2)}/>`, `<path d="${starD(72, 12, 8, 3, 4)}" fill="#ffd23f" ${S(2)}/>`]) + `<rect x="14" y="58" width="112" height="88" fill="${c}" ${S()}/><rect x="60" y="58" width="20" height="88" fill="#ffd23f" ${S(3)}/><g transform="translate(-6 -4) rotate(-24 8 64)"><rect x="8" y="40" width="124" height="24" fill="${shade(c, 0.15)}" ${S()}/><rect x="60" y="40" width="20" height="24" fill="#ffd23f" ${S(3)}/><ellipse cx="52" cy="28" rx="20" ry="11" transform="rotate(20 52 28)" fill="#ffd23f" ${S(3)}/><ellipse cx="88" cy="28" rx="20" ry="11" transform="rotate(-20 88 28)" fill="#ffd23f" ${S(3)}/><circle cx="70" cy="36" r="7" fill="#ffd23f" ${S(3)}/></g>` : `<rect x="14" y="58" width="112" height="88" fill="${c}" ${S()}/><rect x="8" y="40" width="124" height="24" fill="${shade(c, 0.15)}" ${S()}/><rect x="60" y="40" width="20" height="106" fill="#ffd23f" ${S(3)}/><ellipse cx="52" cy="28" rx="20" ry="11" transform="rotate(20 52 28)" fill="#ffd23f" ${S(3)}/><ellipse cx="88" cy="28" rx="20" ry="11" transform="rotate(-20 88 28)" fill="#ffd23f" ${S(3)}/><circle cx="70" cy="36" r="7" fill="#ffd23f" ${S(3)}/>` },
  { id: 'taart', n: 'Taart', cat: 'spel', vb: [180, 180], k: 0.3, c: '#ff9ecd', opts: [['kaarsjes', 'Kaarsjes', [['aan', 'Kaarsjes aan'], ['uit', 'Uitgeblazen']]]], svg: (c, v = {}) => `<ellipse cx="90" cy="168" rx="86" ry="10" fill="#fff" ${S(3)}/><rect x="20" y="104" width="140" height="62" rx="8" fill="#f5c6a5" ${S()}/><path d="M20,112 Q20,96 36,96 L144,96 Q160,96 160,112 Q150,126 140,112 Q128,128 116,112 Q104,128 92,112 Q80,128 68,112 Q56,128 44,112 Q32,126 20,112Z" fill="${c}" ${S(3)}/><rect x="40" y="60" width="100" height="40" rx="6" fill="#f5c6a5" ${S()}/><path d="M40,66 Q40,56 50,56 L130,56 Q140,56 140,66 Q132,78 122,66 Q110,78 98,66 Q86,78 74,66 Q62,78 50,66 Q44,74 40,66Z" fill="${c}" ${S(3)}/>` + [62, 90, 118].map(x => `<rect x="${x - 4}" y="28" width="8" height="28" fill="#5ec4e8" ${S(2.5)}/>` + (v.kaarsjes === 'uit' ? `<path d="M${x},24 q-5,-6 0,-12 q5,-6 0,-12" fill="none" stroke="#b8c2cc" stroke-width="3" stroke-linecap="round"/>` : D('vlam', `<path d="M${x},10 Q${x + 8},20 ${x},26 Q${x - 8},20 ${x},10Z" fill="#ffb703" ${S(2)}/>`, null, x % 4))).join('') },
  { id: 'ijsje', n: 'IJsje', cat: 'spel', vb: [100, 190], k: 0.3, c: '#ff9ecd', opts: [['bollen', 'Bolletjes', [['2', 'Twee bollen'], ['1', 'Eén bol'], ['3', 'Drie bollen']]]], svg: (c, v = {}) => { const hoorn = `<path d="M22,84 L50,186 L78,84Z" fill="#e0a96d" ${S()}/><path d="M32,100 L66,130 M28,118 L60,150 M68,100 L34,130 M72,118 L42,150" stroke="${shade('#e0a96d', -0.3)}" stroke-width="2.5"/>`; if (v.bollen === '1') return hoorn + blob([[50, 72, 30]], c) + `<circle cx="52" cy="38" r="9" fill="#e53935" ${S(3)}/>`; if (v.bollen === '3') return hoorn + blob([[50, 76, 28]], c) + blob([[50, 50, 25]], '#fff3c4') + blob([[50, 26, 21]], '#8d5a3b') + `<circle cx="52" cy="2" r="8" fill="#e53935" ${S(3)}/>`; return hoorn + blob([[50, 72, 30], [50, 40, 25]], c) + `<path d="M30,40 Q50,52 70,40" fill="none" stroke="${shade(c, -0.2)}" stroke-width="3"/><circle cx="52" cy="14" r="9" fill="#e53935" ${S(3)}/>`; } },
  { id: 'appel', n: 'Appel', cat: 'spel', vb: [100, 110], k: 0.12, c: '#e53935', svg: c => `<path d="M50,30 Q20,10 10,44 Q4,90 36,104 Q50,98 64,104 Q96,90 90,44 Q80,10 50,30Z" fill="${c}" ${S()}/><path d="M50,30 Q48,16 56,6" ${S(4)} fill="none"/><path d="M56,18 Q74,4 82,16 Q68,28 56,18Z" fill="#4caf50" ${S(2.5)}/><ellipse cx="30" cy="48" rx="6" ry="10" fill="#fff" opacity=".5"/>` },
  { id: 'pizza', n: 'Pizza', cat: 'spel', vb: [170, 160], k: 0.22, c: '#ffd23f', svg: c => `<path d="M12,22 Q85,-4 158,22 L85,156Z" fill="${c}" ${S()}/><path d="M12,22 Q85,-4 158,22 L152,36 Q85,10 18,36Z" fill="#d9954b" ${S(3)}/>` + [[60, 50], [104, 52], [84, 88], [80, 124]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#d63031" ${S(2.5)}/>`).join('') },
  { id: 'schatkist', n: 'Schatkist', cat: 'spel', vb: [200, 160], k: 0.3, c: '#9c6b3e', opts: [['stand', 'Kist', [['open', 'Open'], ['dicht', 'Dicht']]]], svg: (c, v = {}) => (v.stand === 'dicht' ? `<path d="M14,78 Q14,36 100,36 Q186,36 186,78Z" fill="${shade(c, -0.1)}" ${S()}/><path d="M47,78 L47,40 M153,78 L153,40" stroke="#c9a227" stroke-width="12"/>` : `<path d="M14,76 L26,20 L174,20 L186,76Z" fill="${shade(c, -0.2)}" ${S()}/><path d="M24,76 Q60,30 100,46 Q140,28 176,76Z" fill="#ffd23f" ${S(3)}/>` + delen('glim', [[60, 56], [96, 50], [130, 58], [80, 68], [116, 68]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#ffc107" ${S(2)}/>`))) + `<rect x="14" y="74" width="172" height="80" rx="6" fill="${c}" ${S()}/><rect x="40" y="74" width="14" height="80" fill="#c9a227" ${S(2.5)}/><rect x="146" y="74" width="14" height="80" fill="#c9a227" ${S(2.5)}/><rect x="88" y="86" width="24" height="28" rx="4" fill="#c9a227" ${S(2.5)}/><circle cx="100" cy="98" r="4" fill="${OL}"/>` },
  { id: 'zwaard', n: 'Zwaard', cat: 'spel', vb: [70, 230], k: 0.35, c: '#dfe6e9', svg: c => `<path d="M35,4 L47,22 L47,160 L23,160 L23,22Z" fill="${c}" ${S()}/><path d="M35,20 L35,150" stroke="#fff" stroke-width="4"/><rect x="6" y="158" width="58" height="12" rx="4" fill="#c9a227" ${S(3)}/><rect x="28" y="170" width="14" height="40" fill="#8d5a3b" ${S(3)}/><circle cx="35" cy="214" r="9" fill="#c9a227" ${S(3)}/>` },
  { id: 'toverstaf', n: 'Toverstaf', cat: 'spel', vb: [150, 150], k: 0.25, c: '#ffd23f', svg: c => `<path d="M20,132 L96,56" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M20,132 L96,56" stroke="#3a2d5c" stroke-width="8" stroke-linecap="round"/><path d="M84,68 L96,56" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="${starD(108, 44, 34, 15)}" fill="${c}" ${S()}/>` + TOVERSTERREN(c) },
  { id: 'boek', n: 'Boek', cat: 'spel', vb: [180, 130], k: 0.2, c: '#3f7fd9', opts: [['stand', 'Boek', [['open', 'Open'], ['dicht', 'Dicht']]]], svg: (c, v = {}) => v.stand === 'dicht' ? `<path d="M48,14 L142,14 L148,20 L148,124 L54,124Z" fill="#fff" ${S(3)}/><rect x="36" y="8" width="104" height="112" rx="6" fill="${c}" ${S()}/><rect x="36" y="8" width="18" height="112" rx="5" fill="${shade(c, -0.25)}" ${S(3)}/><rect x="68" y="32" width="56" height="26" rx="5" fill="#fff" opacity=".85"/><path d="M76,42 h40 M76,50 h28" stroke="#bbb" stroke-width="3" stroke-linecap="round"/>` : `<path d="M90,30 Q50,12 4,22 L4,122 Q50,110 90,128 Q130,110 176,122 L176,22 Q130,12 90,30Z" fill="${c}" ${S()}/><path d="M90,30 Q50,10 12,20 L12,114 Q50,102 90,120Z M90,30 Q130,10 168,20 L168,114 Q130,102 90,120Z" fill="#fff" ${S(3)}/>` + [40, 56, 72, 88].map(y => `<path d="M26,${y} Q50,${y - 6} 78,${y + 2} M102,${y + 2} Q130,${y - 6} 154,${y}" stroke="#bbb" stroke-width="3" fill="none"/>`).join('') },
  { id: 'paraplu', n: 'Paraplu', cat: 'spel', vb: [200, 200], k: 0.4, c: '#e84393', opts: [['stand', 'Paraplu', [['open', 'Open'], ['dicht', 'Dicht']]]], svg: (c, v = {}) => v.stand === 'dicht' ? `<path d="M100,20 L100,172 Q100,192 82,188" fill="none" ${S(6)}/><path d="M100,24 Q120,70 110,150 L90,150 Q80,70 100,24Z" fill="${c}" ${S()}/><path d="M100,30 Q104,90 100,148" fill="none" stroke="${shade(c, -0.25)}" stroke-width="3"/><path d="M90,118 L110,112" ${S(3)}/>` : `<path d="M100,88 L100,172 Q100,192 82,188" fill="none" ${S(6)}/><path d="M10,90 Q100,-10 190,90 Q167,76 145,90 Q122,76 100,90 Q78,76 55,90 Q32,76 10,90Z" fill="${c}" ${S()}/><path d="M100,12 Q78,40 78,82 M100,12 Q122,40 122,82" fill="none" stroke="${shade(c, -0.25)}" stroke-width="3"/>` },
  { id: 'telefoon', n: 'Telefoon', cat: 'spel', vb: [80, 140], k: 0.14, c: '#2c3e50', opts: [['scherm', 'Scherm', [['aan', 'Scherm aan'], ['uit', 'Scherm uit']]]], svg: (c, v = {}) => `<rect x="6" y="4" width="68" height="132" rx="12" fill="${c}" ${S()}/>` + (v.scherm === 'uit' ? `<rect x="14" y="18" width="52" height="96" rx="4" fill="#1b1b24"/>` : D('licht', `<rect x="14" y="18" width="52" height="96" rx="4" fill="#7fd3ff"/>`)) + `<circle cx="40" cy="124" r="5" fill="#fff"/>` },
  { id: 'kampvuur', n: 'Kampvuur', cat: 'spel', vb: [160, 170], k: 0.3, c: '#ff8c42', opts: [['vuur', 'Vuur', [['aan', 'Vuur aan'], ['uit', 'Vuur uit']]]], svg: (c, v = {}) => (v.vuur === 'uit' ? blob([[80, 108, 14], [70, 84, 16], [86, 58, 18], [76, 30, 14]], '#c9ced6', 2.5) : D('vlam', `<path d="M80,8 Q126,64 116,116 Q110,146 80,150 Q50,146 44,116 Q36,70 80,8Z" fill="${c}" ${S()}/><path d="M80,60 Q104,92 98,122 Q94,140 80,140 Q66,140 62,122 Q58,96 80,60Z" fill="#ffd23f"/>`)) + `<rect x="10" y="136" width="140" height="18" rx="9" transform="rotate(12 80 145)" fill="#8d5a3b" ${S()}/><rect x="10" y="136" width="140" height="18" rx="9" transform="rotate(-12 80 145)" fill="#a0522d" ${S()}/>` },
  // lucht
  { id: 'zon', n: 'Zon', cat: 'lucht', vb: [180, 180], k: 0.3, c: '#ffd23f', opts: [['gezicht', 'Gezicht', [['blij', 'Blij'], ['lachen', 'Lachen'], ['stoer', 'Stoer'], ['slapen', 'Slapen'], ['geen', 'Geen gezicht']]]], svg: (c, v = {}) => D('straal', `<path d="${starD(90, 90, 86, 62, 12)}" fill="#ffb703" ${S()}/>`, [90, 90]) + `<circle cx="90" cy="90" r="56" fill="${c}" ${S()}/>` + (v.gezicht === 'geen' ? '' : face(90, 84, 1.1, v.gezicht || 'blij')) },
  { id: 'maan', n: 'Maan', cat: 'lucht', vb: [150, 150], k: 0.25, c: '#f9e79f', svg: c => `<path d="M96,10 A66,66 0 1 0 140,112 A54,54 0 1 1 96,10Z" fill="${c}" ${S()}/><circle cx="46" cy="96" r="7" fill="${shade(c, -0.15)}"/><circle cx="62" cy="122" r="5" fill="${shade(c, -0.15)}"/>` },
  { id: 'wolk', n: 'Wolk', cat: 'lucht', vb: [220, 130], k: 0.25, c: '#ffffff', svg: c => blob([[60, 80, 40], [105, 56, 46], [155, 72, 40], [180, 96, 26], [38, 100, 24], [110, 96, 32]], c) },
  { id: 'regenwolk', n: 'Regenwolk', cat: 'lucht', vb: [220, 190], k: 0.35, c: '#9aa5b1', svg: c => delen('drup', [40, 80, 120, 160].map((x, i) => `<path d="M${x + 20},${130 + (i % 2) * 14} l-10,30" stroke="#5ab4f0" stroke-width="6" stroke-linecap="round"/>`)) + blob([[60, 80, 40], [105, 56, 46], [155, 72, 40], [180, 96, 26], [38, 100, 24], [110, 96, 32]], c) },
  { id: 'ster', n: 'Ster', cat: 'lucht', vb: [120, 120], k: 0.14, c: '#ffd23f', svg: c => `<path d="${starD(60, 64, 56, 24)}" fill="${c}" ${S()}/>` },
  { id: 'hart', n: 'Hart', cat: 'lucht', vb: [120, 110], k: 0.14, c: '#ff3d6e', svg: c => `<path d="${heartD(60, 56, 112)}" fill="${c}" ${S()}/><ellipse cx="36" cy="38" rx="7" ry="10" fill="#fff" opacity=".5"/>` },
  { id: 'regenboog', n: 'Regenboog', cat: 'lucht', vb: [280, 150], k: 0.35, c: '#e74c3c', svg: c => ['#e74c3c', '#ff8c42', '#f4c542', '#7ed957', '#3498db', '#9b59b6'].map((col, i) => `<path d="M${20 + i * 16},150 A${120 - i * 16},${120 - i * 16} 0 0 1 ${260 - i * 16},150" fill="none" stroke="${col}" stroke-width="17"/>`).join('') + blob([[30, 140, 22], [56, 144, 18], [12, 146, 14]], '#fff', 3) + blob([[250, 140, 22], [224, 144, 18], [268, 146, 14]], '#fff', 3) },
  { id: 'bliksem', n: 'Bliksem', cat: 'lucht', vb: [100, 180], k: 0.3, c: '#ffd23f', svg: c => `<path d="M60,4 L14,100 L48,100 L30,176 L88,70 L54,70 L76,4Z" fill="${c}" ${S()}/>` },
  // effecten
  { id: 'uitroep', n: '!', cat: 'effect', vb: [60, 160], k: 0.25, c: '#ff595e', svg: c => `<path d="M12,6 L50,6 L38,108 L24,108Z" fill="${c}" ${S()}/><circle cx="31" cy="136" r="15" fill="${c}" ${S()}/>` },
  { id: 'vraag', n: '?', cat: 'effect', vb: [100, 160], k: 0.25, c: '#8e7cf0', svg: c => `<path d="M24,46 Q24,10 54,10 Q86,10 86,42 Q86,66 56,76 L54,100" fill="none" stroke="${OL}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><path d="M24,46 Q24,10 54,10 Q86,10 86,42 Q86,66 56,76 L54,100" fill="none" stroke="${c}" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/><circle cx="54" cy="138" r="15" fill="${c}" ${S()}/>` },
  { id: 'zzz', n: 'Zzz', cat: 'effect', vb: [150, 140], k: 0.2, c: '#5ab4f0', svg: c => delen('dans', [[10, 90, 40], [70, 46, 30], [114, 12, 22]].map(([x, y, w]) => `<path d="M${x},${y} h${w} l-${w},${w} h${w}" fill="none" stroke="${OL}" stroke-width="${w / 3.2 + 6}" stroke-linejoin="round" stroke-linecap="round"/><path d="M${x},${y} h${w} l-${w},${w} h${w}" fill="none" stroke="${c}" stroke-width="${w / 3.2}" stroke-linejoin="round" stroke-linecap="round"/>`)) },
  { id: 'hartjes', n: 'Hartjes', cat: 'effect', vb: [150, 120], k: 0.2, c: '#ff3d6e', svg: c => delen('dans', [[40, 76, 60], [104, 44, 46], [120, 98, 30]].map(([x, y, s]) => `<path d="${heartD(x, y, s)}" fill="${c}" ${S(3)}/>`)) },
  { id: 'duizelig', n: 'Duizelig', cat: 'effect', vb: [200, 80], k: 0.12, c: '#ffd23f', svg: c => `<ellipse cx="100" cy="40" rx="90" ry="26" fill="none" stroke="${OL}" stroke-width="3" stroke-dasharray="8 8"/>` + [[14, 40], [64, 16], [138, 16], [186, 40], [100, 66]].map(([x, y]) => `<path d="${starD(x, y, 14, 6)}" fill="${c}" ${S(2.5)}/>`).join('') },
  { id: 'zweet', n: 'Zweet', cat: 'effect', vb: [100, 120], k: 0.15, c: '#7cc7ff', svg: c => delen('drup', [[30, 40, 18], [70, 30, 14], [56, 84, 16]].map(([x, y, s]) => `<path d="${dropD(x, y, s)}" fill="${c}" ${S(3)}/>`)) },
  { id: 'snel', n: 'Snelheid', cat: 'effect', vb: [200, 100], k: 0.18, c: OL, svg: c => [[10, 20, 150], [40, 50, 160], [0, 80, 120]].map(([x, y, w]) => `<path d="M${x},${y} h${w}" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`).join('') },
  { id: 'idee', n: 'Idee!', cat: 'effect', vb: [120, 180], k: 0.25, c: '#ffd23f', svg: c => D('licht', `<path d="M60,10 L60,-6 M16,28 L4,18 M104,28 L116,18 M4,70 L-10,70 M116,70 L130,70" ${S(5)}/>`) + `<path d="M40,118 Q40,98 26,86 A42,42 0 1 1 94,86 Q80,98 80,118Z" fill="${c}" ${S()}/><rect x="38" y="118" width="44" height="30" rx="6" fill="#aaa" ${S()}/><path d="M38,128 L82,128 M38,138 L82,138" ${S(3)}/><path d="M50,90 Q60,70 70,90" fill="none" stroke="#ff8c42" stroke-width="4"/>` },
  { id: 'muziek', n: 'Muziek', cat: 'effect', vb: [140, 140], k: 0.2, c: '#9b59b6', svg: c => `<path d="M40,110 L40,30 L120,14 L120,94" fill="none" stroke="${OL}" stroke-width="11" stroke-linejoin="round"/><path d="M40,110 L40,30 L120,14 L120,94" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/><ellipse cx="28" cy="112" rx="18" ry="13" fill="${c}" ${S()}/><ellipse cx="108" cy="96" rx="18" ry="13" fill="${c}" ${S()}/>` },
  { id: 'knal', n: 'Knal', cat: 'effect', vb: [200, 180], k: 0.35, c: '#ffd23f', svg: c => `<path d="${starD(100, 90, 96, 56, 12, -80)}" fill="#ff595e" ${S()}/><path d="${starD(100, 90, 64, 36, 10, -70)}" fill="${c}" ${S(3)}/>` },
  { id: 'stof', n: 'Stofwolk', cat: 'effect', vb: [200, 110], k: 0.2, c: '#d7d2c8', svg: c => blob([[40, 76, 28], [80, 60, 36], [130, 62, 32], [166, 80, 24], [100, 84, 26]], c, 3) },
  { id: 'boos', n: 'Boos!', cat: 'effect', vb: [90, 90], k: 0.12, c: '#ff3b30', svg: c => ['M10,36 Q34,34 36,10', 'M54,10 Q56,34 80,36', 'M10,54 Q34,56 36,80', 'M54,80 Q56,56 80,54'].map(d => `<path d="${d}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`).join('') },
  { id: 'glans', n: 'Glinster', cat: 'effect', vb: [120, 120], k: 0.15, c: '#ffd23f', svg: c => delen('glim', [`<path d="${starD(50, 56, 44, 10, 4)}" fill="${c}" ${S(3)}/>`, `<path d="${starD(98, 22, 18, 5, 4)}" fill="${c}" ${S(2.5)}/>`, `<path d="${starD(96, 96, 14, 4, 4)}" fill="${c}" ${S(2.5)}/>`]) },
];
// Extra opties voor spullen. Elk item: [id, opts, (oud, c, v) => svg]. Staan alle nieuwe opties op de
// eerste (standaard) waarde, dan tekent het spul precies zoals vroeger (oud(c, v)); zo blijven oude strips gelijk.
const ja = (n = 'Ja', m = 'Nee') => [['nee', m], ['ja', n]];
const golfjes = (x1, x2, y, col = '#5ab4f0') => { let d = `M${x1},${y}`; for (let x = x1; x < x2; x += 24) d += ' q6,-8 12,0 q6,8 12,0'; return `<path d="${d}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round"/>`; };
const lijn = (d, w = 5, col = OL, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;
const glimmers = pts => delen('glim', pts.map(([x, y, r]) => `<path d="${starD(x, y, r, r * 0.3, 4)}" fill="#fff59d" ${S(2)}/>`));
const knalTekst = (t, x, y, size) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${size}" fill="#fff" stroke="${OL}" stroke-width="${f(size / 9)}" paint-order="stroke" transform="rotate(-8 ${x} ${y})">${t}</text>`;
const EXTRA_OPTS = [
  // ---- natuur ----
  ['appelboom', [['appels', 'Appels', [['aan', 'Met appels'], ['geen', 'Zonder appels'], ['vallen', 'Appels vallen']]]], (oud, c, v) => {
    const boom = object('boom', c).svg;
    if (v.appels === 'geen') return boom;
    return boom + D('blad', [[70, 80], [120, 60], [140, 110], [90, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#e53935" ${S(2.5)}/>`).join(''), [100, 160]) + [[150, 190], [40, 250], [160, 252]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#e53935" ${S(2.5)}/>`).join('') + lijn('M150,170 v8 M144,166 v6', 3, OL, 0.6);
  }],
  ['den', [['versiering', 'Versiering', [['geen', 'Gewoon'], ['kerst', 'Kerstboom'], ['sneeuw', 'Sneeuw']]]], (oud, c, v) => {
    if (v.versiering === 'sneeuw') return oud(c) + D('blad', ['M80,6 L94,32 Q80,40 66,32Z', 'M80,52 L100,86 Q80,96 60,86Z', 'M80,108 L104,146 Q80,156 56,146Z'].map(d => `<path d="${d}" fill="#fff" ${S(2.5)}/>`).join(''), [80, 218]);
    return oud(c) + D('blad', lijn('M44,76 Q80,96 118,72 M34,140 Q80,160 128,136 M24,212 Q80,232 140,206', 4, '#ffd23f')
      + [[60, 70], [98, 64], [50, 128], [92, 140], [116, 124], [36, 196], [80, 204], [126, 200], [70, 104]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="7" fill="${['#e74c3c', '#3498db', '#ffd23f', '#ff6fae'][i % 4]}" ${S(2.5)}/>`).join('')
      + `<path d="${starD(80, 4, 18, 8)}" fill="#ffd23f" ${S(3)}/>`, [80, 218]);
  }],
  ['palm', [['kokos', 'Kokosnoten', [['ja', 'Met kokosnoten'], ['nee', 'Zonder'], ['vallen', 'Kokosnoot valt']]]], (oud, c, v) => {
    const zonder = oud(c).replace(`<circle cx="104" cy="98" r="8" fill="#6d4c41" ${S(2.5)}/><circle cx="118" cy="100" r="8" fill="#6d4c41" ${S(2.5)}/>`, '');
    if (v.kokos === 'nee') return zonder;
    return zonder + `<circle cx="112" cy="100" r="8" fill="#6d4c41" ${S(2.5)}/><circle cx="140" cy="200" r="9" fill="#6d4c41" ${S(2.5)}/>` + lijn('M140,176 v10 M132,172 v8 M148,172 v8', 3, OL, 0.6);
  }],
  ['bloem', [['stand', 'Bloem', [['bloei', 'Bloeit'], ['knop', 'Knopje'], ['verwelkt', 'Verwelkt']]]], (oud, c, v) => {
    if (v.stand === 'knop') return `<path d="M50,80 Q46,130 50,168" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M50,80 Q46,130 50,168" fill="none" stroke="#4caf50" stroke-width="6" stroke-linecap="round"/><path d="M49,130 Q20,108 12,124 Q30,142 49,134Z M51,112 Q80,92 88,108 Q70,126 51,118Z" fill="#4caf50" ${S(3)}/><path d="M50,46 Q66,62 58,80 L42,80 Q34,62 50,46Z" fill="${c}" ${S(3)}/><path d="M40,80 Q44,66 50,74 Q56,66 60,80Z" fill="#4caf50" ${S(2.5)}/>`;
    const bruin = shade(c, -0.35);
    return `<path d="M50,168 Q46,120 56,96 Q70,74 92,86" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M50,168 Q46,120 56,96 Q70,74 92,86" fill="none" stroke="#8a9a3c" stroke-width="6" stroke-linecap="round"/><path d="M49,140 Q24,132 18,150 Q34,156 49,146Z" fill="#8a9a3c" ${S(3)}/>`
      + blob([0, 60, 120, 180, 240, 300].map(a => [92 + 16 * Math.cos(a * Math.PI / 180), 104 + 16 * Math.sin(a * Math.PI / 180), 12]), bruin) + `<circle cx="92" cy="104" r="11" fill="#c9a227" ${S(3)}/>`
      + `<ellipse cx="70" cy="164" rx="8" ry="4" fill="${bruin}" ${S(2)}/>`;
  }],
  ['struik', [['versiering', 'Erop', [['bloemen', 'Bloemetjes'], ['geen', 'Niks'], ['bessen', 'Bessen']]]], (oud, c, v) => {
    const kaal = blob([[40, 92, 36], [85, 64, 44], [140, 66, 44], [182, 94, 34], [110, 98, 38]], c);
    if (v.versiering === 'geen') return kaal;
    return kaal + [[60, 70], [120, 50], [160, 86], [96, 96], [40, 100], [76, 44], [140, 100], [184, 76], [110, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#7b1fa2" ${S(2)}/>`).join('');
  }],
  ['paddenstoel', [['aantal', 'Hoeveel', [['1', 'Eén'], ['3', 'Drie']]], ['gezicht', 'Gezicht', [['geen', 'Geen gezicht'], ['blij', 'Blij gezichtje']]]], (oud, c, v) => {
    const een = gez => oud(c) + (gez ? face(60, 102, 0.55, 'blij') : '');
    if (v.aantal === '3') return `<g transform="translate(-34 50) scale(0.6)">${een(false)}</g><g transform="translate(86 56) scale(0.55)">${een(false)}</g>` + een(v.gezicht === 'blij');
    return een(v.gezicht === 'blij');
  }],
  ['steen', [['soort', 'Steen', [['gewoon', 'Gewoon'], ['mos', 'Met mos'], ['kristal', 'Glimmend']]]], (oud, c, v) => {
    if (v.soort === 'mos') return oud(c) + blob([[30, 46, 12], [52, 34, 14], [78, 24, 13], [104, 26, 12], [126, 36, 10]], '#6fbf4a', 2.5);
    return oud(c) + `<path d="M64,94 L74,60 L88,48 L100,62 L104,94Z" fill="#9ee7ff" ${S(3)}/><path d="M100,94 L112,70 L124,78 L126,94Z" fill="#c9a7ff" ${S(3)}/>` + glimmers([[84, 36, 9], [128, 60, 7]]);
  }],
  ['cactus', [['bloem', 'Bloem', [['ja', 'Met bloem'], ['nee', 'Zonder']]], ['stekels', 'Stekels', [['nee', 'Glad'], ['ja', 'Stekels']]]], (oud, c, v) => {
    let s = oud(c);
    if (v.bloem === 'nee') s = s.replace(`<circle cx="60" cy="18" r="8" fill="#ff6fae" ${S(2.5)}/>`, '');
    if (v.stekels === 'ja') s += [[44, 50], [76, 70], [44, 100], [76, 130], [44, 160], [22, 84], [98, 62]].map(([x, y]) => { const d = x < 60 ? -8 : 8; return lijn(`M${x},${y} l${d},-4 M${x},${y + 8} l${d},4`, 2.5); }).join('');
    return s;
  }],
  // ---- gebouwen & dingen ----
  ['kasteel', [['poort', 'Poort', [['dicht', 'Poort dicht'], ['open', 'Poort open']]], ['vlaggen', 'Vlaggen', [['ja', 'Vlaggen'], ['nee', 'Geen vlaggen']]], ['licht', 'Licht', [['uit', 'Licht uit'], ['aan', 'Licht aan']]]], (oud, c, v) => {
    let s = oud(c);
    if (v.vlaggen === 'nee') s = s.replace(KASTEELVLAGGEN, '');
    if (v.poort === 'open') s = s.replace(`<path d="M106,236 L106,182 Q130,150 154,182 L154,236Z" fill="#6d4c41" ${S()}/><path d="M118,236 L118,176 M130,236 L130,166 M142,236 L142,176" stroke="${OL}" stroke-width="2.5"/>`,
      `<path d="M106,236 L106,182 Q130,150 154,182 L154,236Z" fill="#2b2033" ${S()}/><path d="M106,186 Q130,150 154,186 L154,176 Q130,140 106,176Z" fill="#6d4c41" ${S(3)}/><path d="M110,236 L150,236" stroke="#ffd23f" stroke-width="4" opacity=".6"/>`);
    if (v.licht === 'aan') s = s.replace(/<path d="M30,120[^>]*?fill="#2b2536"\/>/, m => D('licht', m.replace(`fill="${OL}"/>`, `fill="#ffe066" ${S(2.5)}/>`)));
    return s;
  }],
  ['bank', [['erop', 'Erop', [['leeg', 'Leeg'], ['kussen', 'Kussentjes'], ['sneeuw', 'Sneeuw']]]], (oud, c, v) => {
    if (v.erop === 'kussen') return oud(c) + `<rect x="40" y="52" width="60" height="30" rx="12" fill="#ff8fb8" ${S(3)}/><rect x="140" y="52" width="60" height="30" rx="12" fill="#7fd3ff" ${S(3)}/><circle cx="70" cy="67" r="4" fill="${OL}"/><circle cx="170" cy="67" r="4" fill="${OL}"/>`;
    return oud(c) + blob([[30, 78, 10], [70, 74, 12], [120, 76, 11], [170, 74, 12], [212, 78, 10]], '#fff', 2.5) + blob([[40, 14, 8], [100, 12, 9], [160, 13, 8], [210, 15, 7]], '#fff', 2.5);
  }],
  ['tafel', [['kleed', 'Tafelkleed', ja('Met kleed', 'Zonder kleed')], ['erop', 'Erop', [['leeg', 'Leeg'], ['eten', 'Eten'], ['bloemen', 'Bloemen']]]], (oud, c, v) => {
    let s = oud(c);
    if (v.kleed === 'ja') s += `<path d="M2,14 L218,14 L208,58 Q190,50 172,58 Q154,50 136,58 Q118,50 100,58 Q82,50 64,58 Q46,50 28,58 Q14,52 10,58Z" fill="#ff6b6b" ${S(3)}/><path d="M30,24 h20 M80,24 h20 M130,24 h20 M180,24 h20 M54,40 h20 M104,40 h20 M154,40 h20" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
    if (v.erop === 'eten') s += `<ellipse cx="70" cy="12" rx="36" ry="9" fill="#fff" ${S(3)}/><path d="M50,8 Q70,-24 90,8Z" fill="#e0a96d" ${S(3)}/><ellipse cx="150" cy="12" rx="30" ry="8" fill="#fff" ${S(3)}/><circle cx="142" cy="2" r="10" fill="#e53935" ${S(2.5)}/><circle cx="160" cy="4" r="9" fill="#ffd23f" ${S(2.5)}/>`;
    if (v.erop === 'bloemen') s += lijn('M110,-20 L100,-50 M110,-20 L112,-56 M110,-20 L124,-48', 4, '#4caf50') + `<path d="M96,16 L92,-20 Q110,-26 128,-20 L124,16Z" fill="#7fd3ff" ${S(3)}/>` + [[100, -52, '#ff6fae'], [112, -58, '#ffd23f'], [124, -50, '#e74c3c']].map(([x, y, col]) => `<circle cx="${x}" cy="${y}" r="9" fill="${col}" ${S(2.5)}/><circle cx="${x}" cy="${y}" r="3" fill="${OL}"/>`).join('');
    return s;
  }],
  ['hek', [['staat', 'Hek', [['heel', 'Heel'], ['kapot', 'Kapot'], ['bloemen', 'Met bloemen']]]], (oud, c, v) => {
    if (v.staat === 'bloemen') return oud(c) + [20, 60, 100, 140, 180, 220, 258].map((x, i) => lijn(`M${x},118 v-18`, 4, '#4caf50') + `<circle cx="${x}" cy="96" r="8" fill="${['#ff6fae', '#ffd23f', '#e74c3c'][i % 3]}" ${S(2.5)}/><circle cx="${x}" cy="96" r="3" fill="#ffd23f"/>`).join('');
    let s = `<rect x="4" y="40" width="118" height="14" fill="${c}" ${S(3)}/><rect x="4" y="80" width="272" height="14" fill="${c}" ${S(3)}/><g transform="rotate(14 160 50)"><rect x="160" y="40" width="116" height="14" fill="${c}" ${S(3)}/></g>`;
    for (let x = 10, i = 0; x < 270; x += 38, i++) {
      if (i === 3) s += `<g transform="rotate(-24 ${x + 12} 116)"><path d="M${x},116 L${x},20 L${x + 12},6 L${x + 24},20 L${x + 24},116Z" fill="${c}" ${S(3)}/></g>`;
      else if (i === 4) s += `<path d="M${x},116 L${x},70 L${x + 8},62 L${x + 14},76 L${x + 24},66 L${x + 24},116Z" fill="${c}" ${S(3)}/>`;
      else s += `<path d="M${x},116 L${x},20 L${x + 12},6 L${x + 24},20 L${x + 24},116Z" fill="${c}" ${S(3)}/>`;
    }
    return s;
  }],
  // ---- voertuigen ----
  // de sirene verandert niets aan de tekening, alleen aan het geluid (zie sfx.js)
  ['auto', [['sirene', 'Sirene (politie, brandweer, ambulance)', [['gewoon', 'Eigen sirene'], ['snel', 'Snelle sirene'], ['uit', 'Geen sirene']]]], (oud, c, v) => oud(c, v)],
  ['auto', [['lichten', 'Koplampen', [['uit', 'Lampen uit'], ['aan', 'Lampen aan']]]], (oud, c, v) => D('licht', `<path d="M248,72 L330,48 L330,112 L248,88Z" fill="#fff59d" opacity=".75"/>`) + oud(c, v)],
  ['bus', [['mensen', 'Mensen', ja('Met mensen', 'Leeg')], ['deur', 'Deur', [['dicht', 'Deur dicht'], ['open', 'Deur open']]]], (oud, c, v) => {
    let s = oud(c);
    if (v.deur === 'open') s += [[142, 186], [196, 240]].map(([a, b]) => `<rect x="${a}" y="30" width="${b - a}" height="96" rx="4" fill="#3b2a20" ${S(3)}/><rect x="${a + 3}" y="33" width="8" height="90" rx="3" fill="#bfe9ff" ${S(2)}/><rect x="${b - 11}" y="33" width="8" height="90" rx="3" fill="#bfe9ff" ${S(2)}/>`).join('');
    if (v.mensen === 'ja') s += [[35, '#f2c09c', '#5a3a22'], [77, '#c68863', '#1b1b24'], [119, '#8d5a3b', '#e8b23a']].map(([x, huid, haar]) => `<path d="M${x - 14},76 Q${x - 14},62 ${x},62 Q${x + 14},62 ${x + 14},76Z" fill="#7b61ff" ${S(2.5)}/><circle cx="${x}" cy="54" r="11" fill="${huid}" ${S(2.5)}/><path d="M${x - 11},52 Q${x},38 ${x + 11},52 Q${x},46 ${x - 11},52Z" fill="${haar}" ${S(2)}/><circle cx="${x - 4}" cy="54" r="1.8" fill="${OL}"/><circle cx="${x + 4}" cy="54" r="1.8" fill="${OL}"/><path d="M${x - 4},59 Q${x},62 ${x + 4},59" fill="none" stroke="${OL}" stroke-width="1.8"/>`).join('');
    return s;
  }],
  ['fiets', [['mandje', 'Mandje', ja('Met mandje', 'Zonder mandje')], ['bel', 'Bel', ja('Met bel', 'Zonder bel')], ['wieltjes', 'Zijwieltjes', ja('Met zijwieltjes', 'Zonder')]], (oud, c, v) => {
    let s = '';
    if (v.wieltjes === 'ja') s += lijn('M56,104 L22,134', 6) + D('wiel', `<circle cx="22" cy="134" r="12" fill="#fff" ${S(4)}/>` + spaken(22, 134, 7, '#9aa5b1', 2.5));
    s += oud(c);
    if (v.mandje === 'ja') s += `<path d="M178,30 L214,30 L208,58 L184,58Z" fill="#d9954b" ${S(3)}/><path d="M184,40 h28 M186,49 h24 M190,30 v28 M202,30 v28" stroke="${OL}" stroke-width="2"/>`;
    if (v.bel === 'ja') s += `<path d="M160,28 Q160,16 168,16 Q176,16 176,28Z" fill="#ffd23f" ${S(2.5)}/>` + lijn('M180,12 q4,-4 8,0 M182,6 q6,-6 12,0', 2.5, OL, 0.7);
    return s;
  }],
  ['raket', [['plek', 'Waar', [['grond', 'Klaar om te gaan'], ['vliegen', 'Vliegen']]]], (oud, c, v) => `<g transform="rotate(14 70 130)">${oud(c, v)}</g>` + blob([[40, 254, 16], [70, 262, 20], [102, 254, 16]], '#e8e8ee', 2.5) + lijn('M10,40 L-14,72 M24,24 L0,56 M132,30 L114,60', 5, OL, 0.5) + glimmers([[20, 120, 8], [130, 90, 7]])],
  ['boot', [['zeil', 'Zeil', [['op', 'Zeil op'], ['neer', 'Zeil neer']]], ['water', 'Water', ja('Met golfjes', 'Zonder water')]], (oud, c, v) => {
    let s = v.zeil === 'neer' ? `<path d="M120,10 L120,150" ${S(5)}/>${D('vlag', `<path d="M120,10 L146,18 L120,26" fill="#ffd23f" ${S(2.5)}/>`)}<path d="M60,138 Q120,122 200,138 Q120,146 60,138Z" fill="#fff" ${S(3)}/><path d="M70,134 Q110,124 150,130" fill="none" stroke="${c}" stroke-width="5"/><path d="M12,146 L228,146 L196,200 L44,200Z" fill="#8d5a3b" ${S()}/><path d="M28,166 L212,166" stroke="${shade('#8d5a3b', 0.3)}" stroke-width="5"/>` : oud(c);
    if (v.water === 'ja') s += `<path d="M-10,190 L250,190 L250,214 L-10,214Z" fill="#7fd3ff" opacity=".85"/>` + D('golf', golfjes(-10, 250, 190)) + D('golf', golfjes(10, 230, 206, '#fff'), null, 2);
    return s;
  }],
  ['vliegtuig', [['spoor', 'Wolkenstreep', ja('Met streep', 'Zonder streep')], ['wielen', 'Wielen', [['in', 'Wielen in'], ['uit', 'Wielen uit']]]], (oud, c, v) => {
    let s = '';
    if (v.spoor === 'ja') s += blob([[10, 80, 14], [-16, 76, 12], [-40, 82, 10], [-62, 78, 8]], '#fff', 2.5);
    if (v.wielen === 'uit') s += lijn('M90,104 v22 M210,104 v22', 5) + [90, 210].map(x => D('wiel', `<circle cx="${x}" cy="130" r="10" fill="#333" ${S(3)}/>` + spaken(x, 130, 6, '#ccc', 2.5))).join('');
    return s + oud(c);
  }],
  ['ufo', [['lichtjes', 'Lichtjes', [['aan', 'Lichtjes aan'], ['uit', 'Lichtjes uit']]], ['straal', 'Straal', [['uit', 'Geen straal'], ['aan', 'Straal aan']]], ['alien', 'Alien', ja('Met alien', 'Zonder alien')]], (oud, c, v) => {
    let straal = '', u = oud(c);
    if (v.straal === 'aan') straal = D('licht', `<path d="M90,108 L150,108 L210,280 L30,280Z" fill="#fff59d" opacity=".6"/><path d="M90,108 L30,280 M150,108 L210,280" stroke="#ffd23f" stroke-width="3" opacity=".8"/>`) + glimmers([[90, 200, 8], [150, 236, 7], [120, 160, 6]]);
    if (v.alien === 'ja') {
      const koepel = `<ellipse cx="120" cy="56" rx="48" ry="44" fill="#bfe9ff" ${S()}/>`;
      const alien = `<path d="M106,46 Q98,26 104,18 M134,46 Q142,26 136,18" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/><circle cx="104" cy="18" r="6" fill="#7ed957" ${S(2.5)}/><circle cx="136" cy="18" r="6" fill="#7ed957" ${S(2.5)}/><ellipse cx="120" cy="66" rx="28" ry="26" fill="#7ed957" ${S(3)}/>` + face(120, 62, 0.75, 'blij', { whites: true }) + `<ellipse cx="96" cy="38" rx="8" ry="13" fill="#fff" opacity=".45"/>`;
      u = u.replace(koepel, koepel + alien);
    }
    // lichtjes uit: de vijf lampjes (r=7) grijs, en ze knipperen dan ook niet meer mee (geen d-lamp meer)
    if (v.lichtjes === 'uit') u = u.replace(/(<circle cx="\d+" cy="\d+" r="7" )fill="(?:#ffd23f|#ff5fa2|#7ed957)"/g, '$1fill="#6b7380"').replace(/<g class="d-lamp"/g, '<g');
    return straal + u;
  }],
  ['skateboard', [['sprong', 'Sprong', [['nee', 'Plat'], ['ja', 'Sprong!']]], ['vlammen', 'Vlammen', ja('Met vlammen', 'Zonder')]], (oud, c, v) => {
    let b = oud(c);
    if (v.vlammen === 'ja') b += `<path d="M60,30 Q76,38 70,46 L100,46 Q92,36 104,30 Q110,38 108,46 L138,46 Q132,36 146,30 Q150,40 146,46 L160,46" fill="#ff8c42" stroke="#ffd23f" stroke-width="3"/>`;
    if (v.sprong === 'ja') return `<g transform="translate(0 -24) rotate(-16 110 48)">${b}</g>` + lijn('M150,74 q10,4 20,0 M40,72 q-10,6 -20,2 M100,70 v10', 3.5, OL, 0.55);
    return b;
  }],
  // ---- speelgoed & eten ----
  ['strandbal', [['stand', 'Bal', [['heel', 'Opgeblazen'], ['lek', 'Lek']]], ['stuiter', 'Stuiteren', ja('Stuitert', 'Stil')]], (oud, c, v) => {
    let b = v.stand === 'lek' ? `<g transform="translate(0 50) scale(1 0.55)">${oud(c)}</g><path d="M60,58 q-6,-12 0,-22 q6,-10 0,-20" fill="none" stroke="#bbb" stroke-width="3" stroke-linecap="round"/>` : oud(c);
    if (v.stuiter === 'ja') b = `<g transform="translate(0 -20)">${b}</g><ellipse cx="60" cy="118" rx="38" ry="5" fill="${OL}" opacity=".18"/>` + lijn('M20,96 q-10,10 -4,22 M100,96 q10,10 4,22', 3.5, OL, 0.5);
    return b;
  }],
  ['appel', [['stand', 'Appel', [['heel', 'Heel'], ['hap', 'Hap eruit'], ['klokhuis', 'Klokhuis']]], ['worm', 'Wurmpje', ja('Met wurmpje', 'Zonder')]], (oud, c, v) => {
    let s = oud(c);
    if (v.stand === 'hap') s += `<circle cx="94" cy="58" r="16" fill="#fff8e1"/><path d="M92,40 Q80,48 84,58 Q78,68 90,76" fill="#fff8e1" ${S(3.5)}/>`;
    if (v.stand === 'klokhuis') s = `<path d="M50,30 Q48,16 56,6" ${S(4)} fill="none"/><path d="M56,18 Q74,4 82,16 Q68,28 56,18Z" fill="#4caf50" ${S(2.5)}/><path d="M34,30 Q58,26 66,30 Q50,40 52,66 Q50,90 66,100 Q50,104 34,100 Q46,90 46,66 Q46,40 34,30Z" fill="#fff8e1" ${S(3)}/><path d="M30,30 Q42,24 66,30 L66,36 Q44,30 30,36Z M30,100 Q50,96 66,100 L66,106 Q50,102 30,106Z" fill="${c}" ${S(3)}/><ellipse cx="50" cy="60" rx="3" ry="5" fill="#5a3a22"/><ellipse cx="50" cy="74" rx="3" ry="5" fill="#5a3a22"/>`;
    if (v.worm === 'ja') s += `<path d="M66,50 Q78,40 86,48 Q94,56 102,46" fill="none" stroke="${OL}" stroke-width="13" stroke-linecap="round"/><path d="M66,50 Q78,40 86,48 Q94,56 102,46" fill="none" stroke="#ff9ecd" stroke-width="8" stroke-linecap="round"/><circle cx="102" cy="44" r="8" fill="#ff9ecd" ${S(2.5)}/><circle cx="104" cy="42" r="2" fill="${OL}"/>`;
    return s;
  }],
  ['pizza', [['beleg', 'Beleg', [['salami', 'Salami'], ['kaas', 'Alleen kaas'], ['champignon', 'Champignons']]], ['warm', 'Warm', ja('Lekker warm', 'Gewoon')]], (oud, c, v) => {
    let s = v.beleg === 'salami' ? oud(c) : `<path d="M12,22 Q85,-4 158,22 L85,156Z" fill="${c}" ${S()}/><path d="M12,22 Q85,-4 158,22 L152,36 Q85,10 18,36Z" fill="#d9954b" ${S(3)}/>`;
    if (v.beleg === 'kaas') s += `<path d="M50,40 Q56,60 50,74 M96,44 Q102,70 92,96 M78,108 Q82,122 84,134" fill="none" stroke="#f4b400" stroke-width="5" stroke-linecap="round"/>`;
    if (v.beleg === 'champignon') s += [[60, 50], [104, 52], [84, 88], [80, 124]].map(([x, y]) => `<path d="M${x - 10},${y} Q${x - 10},${y - 12} ${x},${y - 12} Q${x + 10},${y - 12} ${x + 10},${y}Z" fill="#d7ccc8" ${S(2.5)}/><rect x="${x - 4}" y="${y}" width="8" height="8" fill="#efebe9" ${S(2)}/>`).join('');
    if (v.warm === 'ja') s += lijn('M60,-8 q-8,-10 0,-20 q8,-10 0,-20 M86,-10 q-8,-10 0,-20 q8,-10 0,-20 M112,-8 q-8,-10 0,-20 q8,-10 0,-20', 4, '#b8c2cc');
    return s;
  }],
  ['zwaard', [['soort', 'Soort', [['ijzer', 'Gewoon'], ['hout', 'Van hout'], ['licht', 'Lichtzwaard']]], ['glans', 'Glinsters', ja('Glinstert', 'Zonder')]], (oud, c, v) => {
    let s = oud(c);
    if (v.soort === 'hout') s = oud('#d9a066').replace('<path d="M35,20 L35,150" stroke="#fff" stroke-width="4"/>', '<path d="M30,40 q6,10 0,20 M40,90 q-6,10 0,20" fill="none" stroke="#a0703c" stroke-width="3"/>');
    if (v.soort === 'licht') { const g = c === '#dfe6e9' ? '#5ac8fa' : c; s = D('licht', `<rect x="18" y="2" width="34" height="162" rx="17" fill="${g}" opacity=".45"/>`) + `<rect x="26" y="8" width="18" height="154" rx="9" fill="#fff" stroke="${g}" stroke-width="4"/><rect x="24" y="160" width="22" height="56" rx="4" fill="#9aa7b8" ${S(3)}/><path d="M24,176 h22 M24,192 h22" stroke="${OL}" stroke-width="3"/><circle cx="35" cy="168" r="3" fill="#e74c3c"/>`; }
    if (v.glans === 'ja') s += glimmers([[56, 40, 10], [12, 90, 8], [58, 130, 7]]);
    return s;
  }],
  ['toverstaf', [['tover', 'Toveren', [['ja', 'Sterretjes'], ['nee', 'Zonder'], ['regenboog', 'Regenboog']]]], (oud, c, v) => {
    const kaal = oud(c).replace(TOVERSTERREN(c), '');
    if (v.tover === 'nee') return kaal;
    return ['#e74c3c', '#ff8c42', '#f4c542', '#7ed957', '#3498db'].map((col, i) => `<path d="M${118 + i * 3},${30 - i * 4} Q${150 + i * 4},${-10 - i * 2} ${180 + i * 2},${20 - i * 6}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round"/>`).join('') + kaal + glimmers([[176, 0, 9], [150, -20, 7]]);
  }],
  // ---- lucht ----
  ['maan', [['gezicht', 'Gezicht', [['geen', 'Geen gezicht'], ['slapen', 'Slapen'], ['blij', 'Blij']]], ['sterren', 'Sterretjes', ja('Met sterretjes', 'Zonder')]], (oud, c, v) => {
    let s = oud(c);
    if (v.gezicht !== 'geen') s += face(52, 64, 0.8, v.gezicht, { my: 82 });
    if (v.sterren === 'ja') s += delen('glim', [[132, 30, 10], [150, 70, 7], [118, 140, 8]].map(([x, y, r]) => `<path d="${starD(x, y, r, r * 0.45)}" fill="#ffd23f" ${S(2)}/>`));
    return s;
  }],
  ['wolk', [['gezicht', 'Gezicht', [['geen', 'Geen gezicht'], ['blij', 'Blij'], ['slapen', 'Slapen'], ['boos', 'Boos']]], ['zon', 'Zon erachter', ja('Met zon', 'Zonder zon')]], (oud, c, v) => {
    let s = v.zon === 'ja' ? D('straal', `<path d="${starD(160, 40, 50, 36, 12)}" fill="#ffb703" ${S(3)}/>`, [160, 40]) + `<circle cx="160" cy="40" r="32" fill="#ffd23f" ${S(3)}/>` : '';
    s += oud(c);
    if (v.gezicht !== 'geen') s += face(108, 78, 0.9, v.gezicht);
    return s;
  }],
  ['regenwolk', [['weer', 'Weer', [['regen', 'Regen'], ['onweer', 'Onweer'], ['sneeuw', 'Sneeuw']]], ['gezicht', 'Gezicht', [['geen', 'Geen gezicht'], ['verdrietig', 'Verdrietig'], ['boos', 'Boos']]]], (oud, c, v) => {
    const wolk = col => blob([[60, 80, 40], [105, 56, 46], [155, 72, 40], [180, 96, 26], [38, 100, 24], [110, 96, 32]], col);
    let s;
    if (v.weer === 'sneeuw') s = delen('drup', [[60, 146], [100, 160], [140, 144], [180, 158], [80, 176], [160, 180]].map(([x, y]) => `<path d="${starD(x, y, 8, 3, 6)}" fill="#fff" ${S(2)}/>`)) + wolk(c);
    else if (v.weer === 'onweer') s = `<path d="M110,110 L86,160 L104,160 L92,196 L128,146 L110,146 L122,110Z" fill="#ffd23f" ${S(3)}/>` + delen('drup', [40, 160].map(x => `<path d="M${x + 20},130 l-10,30" stroke="#5ab4f0" stroke-width="6" stroke-linecap="round"/>`)) + wolk(shade(c, -0.25));
    else s = oud(c);
    if (v.gezicht !== 'geen') s += face(108, 78, 0.9, v.gezicht);
    return s;
  }],
  ['ster', [['gezicht', 'Gezicht', [['geen', 'Geen gezicht'], ['blij', 'Blij'], ['slapen', 'Slapen']]], ['vallen', 'Vallende ster', ja('Vallend', 'Stil')]], (oud, c, v) => {
    let s = oud(c);
    if (v.gezicht !== 'geen') s += face(60, 62, 0.6, v.gezicht);
    if (v.vallen === 'ja') s = lijn('M24,82 L-40,124 M30,96 L-24,136 M16,70 L-34,100', 6, '#ffd23f', 0.8) + s;
    return s;
  }],
  ['hart', [['stand', 'Hart', [['heel', 'Heel'], ['gebroken', 'Gebroken'], ['pleister', 'Met pleister']]], ['pijl', 'Pijl', ja('Met pijl', 'Zonder pijl')]], (oud, c, v) => {
    let s = oud(c);
    if (v.stand === 'gebroken') s += lijn('M60,30 L50,50 L66,62 L52,80 L60,96', 6);
    if (v.stand === 'pleister') s += `<g transform="rotate(-30 60 56)"><rect x="34" y="46" width="52" height="20" rx="8" fill="#f5c6a5" ${S(2.5)}/><rect x="52" y="46" width="16" height="20" fill="#ead2bd"/><circle cx="57" cy="52" r="1.5" fill="${OL}"/><circle cx="63" cy="60" r="1.5" fill="${OL}"/></g>`;
    if (v.pijl === 'ja') s = lijn('M-10,96 L40,69', 6) + `<path d="M-10,96 L-22,92 M-10,96 L-14,108 M0,90 L-12,86 M0,90 L-4,102" stroke="#e74c3c" stroke-width="4" stroke-linecap="round"/>` + s + lijn('M88,40 L130,20', 6) + `<path d="M118,12 L138,16 L128,32Z" fill="#9aa7b8" ${S(2.5)}/>`;
    return s;
  }],
  ['regenboog', [['wolkjes', 'Wolkjes', [['ja', 'Met wolkjes'], ['nee', 'Zonder wolkjes']]], ['pot', 'Pot met goud', ja('Pot met goud', 'Zonder pot')]], (oud, c, v) => {
    let s = v.wolkjes === 'nee' ? ['#e74c3c', '#ff8c42', '#f4c542', '#7ed957', '#3498db', '#9b59b6'].map((col, i) => `<path d="M${20 + i * 16},150 A${120 - i * 16},${120 - i * 16} 0 0 1 ${260 - i * 16},150" fill="none" stroke="${col}" stroke-width="17"/>`).join('') : oud(c);
    if (v.pot === 'ja') s += [[218, 124], [232, 120], [246, 124], [226, 112], [240, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#ffc107" ${S(2)}/>`).join('') + `<path d="M210,128 L256,128 Q262,162 233,162 Q204,162 210,128Z" fill="#3b3b3b" ${S(3)}/><rect x="206" y="124" width="54" height="8" rx="4" fill="#555" ${S(2.5)}/>`;
    return s;
  }],
  ['bliksem', [['aantal', 'Hoeveel', [['1', 'Eén'], ['2', 'Twee']]], ['gloed', 'Gloed', ja('Met gloed', 'Zonder')]], (oud, c, v) => {
    let s = v.gloed === 'ja' ? D('licht', `<ellipse cx="50" cy="90" rx="56" ry="92" fill="#fff59d" opacity=".5"/>`) : '';
    if (v.aantal === '2') s += `<g transform="translate(66 30) scale(0.7)">${oud(c)}</g>`;
    return s + oud(c);
  }],
  // ---- effecten ----
  ['uitroep', [['aantal', 'Hoeveel', [['1', 'Eén'], ['2', 'Twee'], ['3', 'Drie']]]], (oud, c, v) => delen('dans', v.aantal === '2' ? [`<g transform="translate(-22 0)">${oud(c)}</g>`, `<g transform="translate(26 8) rotate(10 31 80)">${oud(c)}</g>`] : [`<g transform="translate(-44 10) rotate(-12 31 80)">${oud(c)}</g>`, oud(c), `<g transform="translate(44 10) rotate(12 31 80)">${oud(c)}</g>`])],
  ['vraag', [['aantal', 'Hoeveel', [['1', 'Eén'], ['2', 'Twee'], ['3', 'Drie']]]], (oud, c, v) => delen('dans', v.aantal === '2' ? [`<g transform="translate(-34 0)">${oud(c)}</g>`, `<g transform="translate(34 14) scale(0.85) rotate(12 54 80)">${oud(c)}</g>`] : [`<g transform="translate(-60 16) scale(0.8) rotate(-12 54 80)">${oud(c)}</g>`, oud(c), `<g transform="translate(64 16) scale(0.8) rotate(12 54 80)">${oud(c)}</g>`])],
  ['zzz', [['aantal', 'Hoeveel', [['3', 'Drie'], ['1', 'Eén'], ['5', 'Heel veel']]]], (oud, c, v) => {
    const z = (x, y, w) => `<path d="M${x},${y} h${w} l-${w},${w} h${w}" fill="none" stroke="${OL}" stroke-width="${w / 3.2 + 6}" stroke-linejoin="round" stroke-linecap="round"/><path d="M${x},${y} h${w} l-${w},${w} h${w}" fill="none" stroke="${c}" stroke-width="${w / 3.2}" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (v.aantal === '1') return z(40, 40, 60);
    return oud(c) + D('dans', z(142, -16, 16), null, 4) + D('dans', z(162, -38, 12), null, 5);
  }],
  ['hartjes', [['aantal', 'Hoeveel', [['3', 'Drie'], ['1', 'Eén'], ['6', 'Heel veel']]]], (oud, c, v) => v.aantal === '1' ? `<path d="${heartD(75, 60, 90)}" fill="${c}" ${S(3)}/>` : oud(c) + [[14, 20, 26], [146, 24, 24], [80, 8, 20]].map(([x, y, s], i) => D('dans', `<path d="${heartD(x, y, s)}" fill="${c}" ${S(3)}/>`, null, i + 4)).join('')],
  ['duizelig', [['soort', 'Soort', [['sterren', 'Sterretjes'], ['vogeltjes', 'Vogeltjes'], ['spiraal', 'Spiraaltjes']]]], (oud, c, v) => {
    const ring = `<ellipse cx="100" cy="40" rx="90" ry="26" fill="none" stroke="${OL}" stroke-width="3" stroke-dasharray="8 8"/>`;
    if (v.soort === 'vogeltjes') return ring + [[14, 40], [100, 14], [186, 40], [100, 66]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${c}" ${S(2.5)}/><path d="M${x + 9},${y - 2} l8,3 l-8,3Z" fill="#ff8c42" ${S(1.5)}/><circle cx="${x + 3}" cy="${y - 3}" r="2" fill="${OL}"/><path d="M${x - 8},${y + 1} q4,-8 10,-2" fill="none" ${S(2.5)}/>`).join('');
    return ring + [[14, 40], [64, 16], [138, 16], [186, 40], [100, 66]].map(([x, y]) => lijn(`M${x},${y} m-1,0 a3,3 0 1 1 3,3 a6,6 0 1 1 -6,-6 a9,9 0 1 1 9,9`, 3.5, c === '#ffd23f' ? '#8e7cf0' : c)).join('');
  }],
  ['zweet', [['aantal', 'Hoeveel', [['3', 'Drie'], ['1', 'Eén'], ['5', 'Heel veel']]]], (oud, c, v) => v.aantal === '1' ? `<path d="${dropD(50, 56, 30)}" fill="${c}" ${S(3)}/>` : oud(c) + [[90, 70, 12], [16, 92, 12]].map(([x, y, s], i) => D('drup', `<path d="${dropD(x, y, s)}" fill="${c}" ${S(3)}/>`, null, i + 4)).join('')],
  ['snel', [['stof', 'Stofwolkjes', ja('Met stofwolkjes', 'Alleen lijnen')], ['aantal', 'Lijnen', [['3', 'Drie lijnen'], ['5', 'Vijf lijnen']]]], (oud, c, v) => {
    let s = oud(c);
    if (v.aantal === '5') s += [[20, 6, 110], [30, 94, 140]].map(([x, y, w]) => `<path d="M${x},${y} h${w}" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`).join('');
    if (v.stof === 'ja') s += blob([[180, 82, 14], [196, 70, 12], [192, 92, 10]], '#e8e2d6', 2.5) + blob([[172, 30, 10], [186, 22, 9]], '#e8e2d6', 2.5);
    return s;
  }],
  ['idee', [['lamp', 'Lampje', [['aan', 'Aan'], ['uit', 'Uit']]]], (oud, c, v) => oud(c).replace(`<path d="M60,10 L60,-6 M16,28 L4,18 M104,28 L116,18 M4,70 L-10,70 M116,70 L130,70" ${S(5)}/>`, '').replace(`fill="${c}" ${S()}/>`, `fill="#eef2f7" ${S()}/>`).replace('stroke="#ff8c42"', 'stroke="#9aa7b8"')],
  ['muziek', [['soort', 'Noten', [['twee', 'Twee noten'], ['een', 'Eén noot'], ['veel', 'Veel noten']]]], (oud, c, v) => {
    const een = `<path d="M60,110 L60,20 Q80,30 96,46" fill="none" stroke="${OL}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/><path d="M60,110 L60,20 Q80,30 96,46" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="48" cy="112" rx="18" ry="13" fill="${c}" ${S()}/>`;
    if (v.soort === 'een') return een;
    return oud(c) + `<g transform="translate(-60 -40) scale(0.6)">${een}</g><g transform="translate(110 30) scale(0.55)">${een}</g>`;
  }],
  ['knal', [['tekst', 'Tekst', [['geen', 'Zonder tekst'], ['boem', 'BOEM!'], ['pow', 'POW!'], ['krak', 'KRAK!']]]], (oud, c, v) => oud(c) + knalTekst({ boem: 'BOEM!', pow: 'POW!', krak: 'KRAK!' }[v.tekst], 100, 106, 44)],
  ['stof', [['soort', 'Soort', [['stof', 'Stof'], ['rook', 'Rook'], ['klein', 'Klein wolkje']]]], (oud, c, v) => {
    if (v.soort === 'klein') return blob([[80, 84, 20], [110, 74, 24], [138, 86, 18]], c, 3);
    return blob([[50, 90, 24], [96, 84, 28], [144, 90, 22], [74, 58, 26], [120, 54, 24], [98, 26, 22], [118, 2, 16]], shade(c, -0.35), 3);
  }],
  ['boos', [['aantal', 'Hoeveel', [['1', 'Eén'], ['2', 'Twee']]]], (oud, c) => oud(c) + `<g transform="translate(70 -20) scale(0.6)">${oud(c)}</g>`],
  ['glans', [['aantal', 'Hoeveel', [['3', 'Drie'], ['1', 'Eén'], ['6', 'Heel veel']]]], (oud, c, v) => v.aantal === '1' ? `<path d="${starD(60, 60, 54, 12, 4)}" fill="${c}" ${S(3)}/>` : oud(c) + [[16, 14, 12], [18, 104, 10], [116, 60, 9]].map(([x, y, r], i) => D('glim', `<path d="${starD(x, y, r, r * 0.28, 4)}" fill="${c}" ${S(2.5)}/>`, null, i + 4)).join('')],
];
for (const [id, opts, teken] of EXTRA_OPTS) {
  const o = OBJECTS.find(x => x.id === id); if (!o) continue;
  const oud = o.svg;
  o.opts = (o.opts || []).concat(opts);
  o.svg = (c, v = {}) => opts.every(([k, , ch]) => v[k] === undefined || v[k] === ch[0][0]) ? oud(c, v) : teken(oud, c, v);
}

// ---- zitplaatsen: wie zit erin? ----
// Een voertuig zegt in gewone data waar mensen kunnen zitten. Elke plek wordt een optie (zit1, zit2...) met
// 'niemand' als standaard (dan ziet het voertuig er precies uit als vroeger) en daarna alle personen.
// Een plek: { k: optie, n: vraag, x, y: waar het midden van het hoofd komt, s: grootte (1 = gewone persoon),
//   raam: pad waarbinnen je de persoon ziet (zonder raam: helemaal), achter: true = achter het voertuig
//   (in een boot), pose: houding (standaard staan), tf: extra transform, erover: SVG over de persoon (een stuur),
//   rand: false = geen lijn om het raam (een open cockpit), helm: kleur = de persoon draagt een helm }.
// ZIT[id] is een lijst of een functie (v, c) => lijst, voor als de plek met een andere optie (of de kleur) meebeweegt.
// Een spul uit een pakket krijgt zitplaatsen met het veld zitten (zelfde vorm als hier).
const ZIT = {
  auto: v => v.soort === 'ambulance' ? [{ k: 'zit1', n: 'Wie rijdt er?', x: 192, y: 42, s: 0.33, raam: 'M176,22 L176,58 L218,58 L192,22Z' },
    { k: 'zit2', n: 'Wie zit achterin?', x: 55, y: 38, s: 0.3, raam: 'M28,20 h54 v30 h-54Z' }]
    : v.soort === 'brandweer' ? [{ k: 'zit1', n: 'Wie rijdt er?', x: 220, y: 46, s: 0.3, raam: 'M206,32 L224,32 Q230,32 233,38 L242,58 L206,58Z' },
      { k: 'zit2', n: 'Wie zit achterin?', x: 189, y: 46, s: 0.3, raam: 'M178,32 h22 v26 h-22Z' }]
    : [{ k: 'zit1', n: 'Wie rijdt er?', x: 168, y: 45, s: 0.33, raam: 'M140,28 L140,56 L202,56 L184,28Z' },
      { k: 'zit2', n: 'Wie zit achterin?', x: 111, y: 45, s: 0.33, raam: 'M92,28 L84,56 L130,56 L130,28Z' }],
  bus: [{ k: 'zit1', n: 'Wie rijdt er?', x: 262, y: 56, s: 0.3, raam: 'M246,30 L276,30 Q290,30 290,46 L290,96 L246,96Z',
      erover: `<path d="M270,96 L276,80" stroke="${OL}" stroke-width="4" stroke-linecap="round"/><ellipse cx="277" cy="80" rx="4" ry="12" transform="rotate(-25 277 80)" fill="#333" ${S(2)}/>` },
    { k: 'zit2', n: 'Wie zit in de bus?', x: 35, y: 52, s: 0.28, raam: 'M16,30 h38 v44 h-38Z' }],
  raket: v => [{ k: 'zit1', n: 'Wie zit erin?', x: 70, y: 106, s: 0.34, raam: 'M50,106 a20,20 0 1,0 40,0 a20,20 0 1,0 -40,0Z', tf: v.plek === 'vliegen' ? 'rotate(14 70 130)' : '' }],
  vliegtuig: [{ k: 'zit1', n: 'Wie vliegt er?', x: 262, y: 71, s: 0.15, raam: 'M246,62 Q272,64 282,76 L246,76Z' }],
  boot: [{ k: 'zit1', n: 'Wie vaart er?', x: 40, y: 92, s: 0.42, achter: true }],
  skateboard: v => [{ k: 'zit1', n: 'Wie staat erop?', x: 110, y: 26 - 236 * 0.62, s: 0.62 }],
};
function zitplaatsen(o, plekken) {
  const lijst = typeof plekken === 'function' ? plekken : () => plekken, keuzes = [['niemand', 'Niemand'], ...PEOPLE.map(pp => [pp.id, pp.n])];
  const sleutels = lijst({}, o.c).map(p => p.k), oud = o.svg;
  o.zit = sleutels;
  o.opts = (o.opts || []).concat(lijst({}, o.c).map(p => [p.k, p.n, keuzes]));
  o.svg = (c, v = {}) => {
    if (sleutels.every(k => !v[k] || v[k] === 'niemand')) return oud(c, v);
    let voor = '', achter = '';
    for (const p of lijst(v, c)) {
      const pp = PEOPLE.find(x => x.id === v[p.k]); if (!pp) continue;
      const extra = p.helm ? { acc: [...(pp.p.acc || []).filter(a => !['pet', 'kroon', 'heksenhoed', 'strik'].includes(a)), 'helm'], helmKleur: p.helm } : {};
      const lijf = person(Object.assign({}, pp.p, p.pose ? { pose: p.pose } : {}, extra)).svg;
      let g = `<g transform="translate(${f(p.x - 100 * p.s)} ${f(p.y - 66 * p.s)}) scale(${p.s})">${lijf}</g>`;
      if (p.raam) { const id = 'zit' + hashStr(p.raam).toString(36); g = `<clipPath id="${id}"><path d="${p.raam}"/></clipPath><g clip-path="url(#${id})">${g}</g>` + (p.rand === false ? '' : `<path d="${p.raam}" fill="none" ${S(3)}/>`); }
      if (p.erover) g += p.erover; // iets voor de persoon, zoals een stuur
      if (p.tf) g = `<g transform="${p.tf}">${g}</g>`;
      if (p.achter) achter += g; else voor += g;
    }
    return achter + oud(c, v) + voor;
  };
}
for (const [id, plekken] of Object.entries(ZIT)) { const o = OBJECTS.find(x => x.id === id); if (o) zitplaatsen(o, plekken); }
const OBJ_MAP = Object.fromEntries(OBJECTS.map(o => [o.id, o]));
// Een nieuwe bus krijgt meteen een buschauffeur (start: opties waarmee een nieuw neergezet spul begint).
OBJ_MAP.bus.start = () => ({ zit1: 'chauffeur' });
const objCache = new Map();
// Spullen kunnen opties hebben (opts: [[sleutel, naam, [[waarde, naam], ...]], ...]); de eerste waarde is
// de standaard en tekent het spul precies zoals vroeger. opt = { sleutel: waarde } uit de strip.
function objectOpts(o, opt) {
  const v = {}; for (const [k, , ch] of (o.opts || [])) v[k] = opt && ch.some(x => x[0] === opt[k]) ? opt[k] : ch[0][0];
  if (o.tekst) { v[o.tekst.k] = String((opt && opt[o.tekst.k]) || '').slice(0, o.tekst.max || 20); v.gespiegeld = !!(opt && opt.gespiegeld); } // zelf getypte tekst, zoals een naam op de taart
  return v;
}
// Alleen tijdens de botsing zichtbaar. De knal zit op de voorkant, ook na spiegelen.
function botsing([w, h]) {
  return `<g class="botsing" display="none" pointer-events="none" transform="translate(${f(w * .94)} ${f(h * .59)}) scale(${h / 134})">
    <g><path d="${starD(0, 0, 49, 24, 10)}" fill="#ff5844" ${S(4)}/>
      <path d="${starD(0, 0, 34, 18, 8, -70)}" fill="#ffda3b" ${S(2.5)}/>
      <path d="${starD(0, 0, 23, 8, 5)}" fill="#fff9d6"/>
      <path d="M-39,-38 l-10,-11 M24,-42 l6,-15 M49,-9 l14,-5 M35,38 l7,8" fill="none" ${S(4)}/>
    </g></g>`;
}
function object(id, c, opt) {
  const o = OBJ_MAP[id] || OBJECTS[0]; c = c || o.c; const v = objectOpts(o, opt);
  const key = o.id + '|' + c + '|' + JSON.stringify(v);
  if (!objCache.has(key)) {
    const bots = ['auto', 'bus', 'fiets', 'skateboard', 'rallyauto', 'raceauto'].includes(id);
    objCache.set(key, { vb: o.vb, svg: o.svg(c, v) + (bots ? botsing(o.vb) : '') });
  }
  return objCache.get(key);
}

/* ---------------- Achtergronden (400 x 300) ---------------- */
const cloudAt = (x, y, s) => D('wolk', blob([[x - 30 * s, y + 6 * s, 20 * s], [x, y - 8 * s, 28 * s], [x + 30 * s, y + 4 * s, 22 * s], [x + 4 * s, y + 12 * s, 20 * s]], '#fff', 2.5), null, Math.round(x / 40) % 5);
const sky = c => `<rect width="400" height="300" fill="${c}"/>`;
function stars(n, seed, h = 200) { const r = rng(seed), s = []; for (let i = 0; i < n; i++) s.push(`<circle cx="${f(r() * 400)}" cy="${f(r() * h)}" r="${f(0.8 + r() * 1.8)}" fill="#fff" opacity="${f(0.5 + r() * 0.5)}"/>`); return delen('ster', s, Math.ceil(n / 4)); }
const S2 = `stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"`;

const SCENES = [
  { id: 'heuvels', n: 'Heuvels', svg: () => sky('#cfe9ff') + cloudAt(80, 60, 0.8) + cloudAt(300, 44, 0.6) + `<path d="M0,190 Q100,130 200,180 Q300,220 400,160 L400,300 L0,300Z" fill="#9ad48f" ${S2}/><path d="M0,236 Q120,186 260,232 Q330,256 400,222 L400,300 L0,300Z" fill="#6cc070" ${S2}/>` },
  { id: 'park', n: 'Park', svg: () => sky('#d4ecff') + cloudAt(300, 50, 0.6) + `<path d="M0,176 Q200,156 400,176 L400,300 L0,300Z" fill="#7ccf6e" ${S2}/>` + objAt('struik', 210, 186, 36) + objAt('boom', 70, 200, 160) + `<path d="M160,300 Q190,236 250,206 Q310,186 400,190 L400,212 Q316,212 268,228 Q220,252 214,300Z" fill="#f1dca7" ${S2}/>` + objAt('bank', 320, 214, 50) + objAt('bloem', 150, 262, 34, '#ff6fae') + objAt('bloem', 130, 280, 28, '#ffd23f') + objAt('bloem', 30, 286, 30, '#9b59b6') },
  { id: 'zee', n: 'Zee', svg: () => { let s = sky('#cfe9ff') + cloudAt(90, 50, 0.6) + `<rect y="120" width="400" height="180" fill="#3b8fd9"/><rect y="120" width="400" height="14" fill="#6fb2ee"/>`; const r = rng(7), golven = []; for (let i = 0; i < 22; i++) { const x = r() * 380, y = 140 + r() * 100; golven.push(`<path d="M${f(x)},${f(y)} q10,-7 20,0 t20,0" fill="none" stroke="#bfe3ff" stroke-width="3" stroke-linecap="round"/>`); } return s + delen('golf', golven, 8) + objAt('boot', 300, 128, 46) + `<path d="M0,252 Q120,232 250,250 Q330,260 400,242 L400,300 L0,300Z" fill="#f6dc8f" ${S2}/>`; } },
  { id: 'strand', n: 'Strand', svg: () => { let s = sky('#bfe6ff') + D('zon', `<circle cx="340" cy="52" r="26" fill="#ffd23f" ${S2}/>`, [340, 52]) + cloudAt(110, 50, 0.6) + `<rect y="118" width="400" height="74" fill="#3fa1e0"/>`; const golven = []; for (let x = 10; x < 400; x += 46) golven.push(`<path d="M${x},${140 + (x % 3) * 12} q10,-6 20,0" fill="none" stroke="#d4f1ff" stroke-width="3" stroke-linecap="round"/>`); return s + delen('golf', golven, 3) + `<path d="M0,180 Q200,162 400,182 L400,300 L0,300Z" fill="#f7df9a" ${S2}/>` + objAt('paraplu', 110, 252, 120, '#ff8c42') + `<path d="M248,236 L288,236 L282,272 L254,272Z" fill="#e74c3c" ${S2}/><path d="M252,238 Q268,212 284,238" fill="none" ${S2}/>` + objAt('strandbal', 340, 280, 40) + `<path d="M190,272 q8,-14 16,0 z" fill="#ffb3c6" ${S2}/>`; } },
  { id: 'straat', n: 'Straat', svg: () => { let s = sky('#d8efff') + cloudAt(320, 40, 0.5); const cols = ['#f6b26b', '#e06666', '#93c47d', '#8e7cc3', '#f9cb9c', '#76a5af']; for (let i = 0; i < 6; i++) { const x = i * 68 - 6, h = 80 + (i % 3) * 22; s += `<rect x="${x}" y="${190 - h}" width="64" height="${h}" fill="${cols[i]}" ${S2}/><path d="M${x - 4},${190 - h} L${x + 32},${160 - h} L${x + 68},${190 - h}Z" fill="#b5523b" ${S2}/>`; for (let r = 0; r < Math.floor(h / 40); r++) s += `<rect x="${x + 10}" y="${200 - h + r * 36}" width="16" height="18" fill="#fff8d6" ${S2}/><rect x="${x + 38}" y="${200 - h + r * 36}" width="16" height="18" fill="#fff8d6" ${S2}/>`; } s += `<rect y="190" width="400" height="22" fill="#d9d9d9" ${S2}/><rect y="212" width="400" height="88" fill="#6b6b6b"/>`; for (let x = 0; x < 400; x += 50) s += `<rect x="${x}" y="254" width="28" height="6" fill="#fff"/>`; for (let x = 170; x < 240; x += 16) s += `<rect x="${x}" y="214" width="10" height="84" fill="#f5f5f5"/>`; return s + objAt('lantaarn', 300, 200, 110); } },
  { id: 'stad', n: 'Stad', svg: () => { let s = sky('#a8d8ff'); const r = rng(11); for (let x = -10; x < 400; x += 44) { const h = 90 + r() * 90; s += `<rect x="${f(x)}" y="${f(220 - h)}" width="40" height="${f(h)}" fill="#7d94b5"/>`; } for (let x = -20; x < 400; x += 70) { const h = 70 + r() * 100, col = ['#5b6abf', '#e0a96d', '#b5523b', '#6aa0a8', '#9b7fbf'][Math.floor(r() * 5)]; s += `<rect x="${f(x)}" y="${f(230 - h)}" width="62" height="${f(h)}" fill="${col}" ${S2}/>`; for (let yy = 240 - h; yy < 215; yy += 24) for (let xx = x + 8; xx < x + 56; xx += 18) s += `<rect x="${f(xx)}" y="${f(yy)}" width="10" height="12" fill="${r() > 0.3 ? '#fff3b0' : '#4a5a7a'}"/>`; } return s + `<rect y="228" width="400" height="16" fill="#cfcfcf" ${S2}/><rect y="244" width="400" height="56" fill="#5f5f5f"/><path d="M0,272 H400" stroke="#fff" stroke-width="5" stroke-dasharray="26 22"/>`; } },
  { id: 'bos', n: 'Bos', svg: () => { let s = sky('#d6efd8'); for (let x = -20; x < 420; x += 36) s += objAt('den', x, 200, 120 + (x % 3) * 14, '#3d8b5a'); s += `<path d="M0,196 Q200,186 400,198 L400,300 L0,300Z" fill="#5a9e4b" ${S2}/>`; for (const [x, h] of [[30, 210], [150, 190], [290, 220], [380, 200]]) s += objAt('den', x, 300, h, '#2e7d4f'); return s + objAt('paddenstoel', 210, 290, 40) + objAt('struik', 90, 296, 40); } },
  { id: 'bergen', n: 'Sneeuw', svg: () => { let s = sky('#cfe6ff') + `<path d="M-20,220 L90,66 L200,220Z" fill="#8a9bb0" ${S2}/><path d="M90,66 L64,104 L80,98 L92,112 L104,96 L118,104Z" fill="#fff" ${S2}/><path d="M140,220 L272,36 L420,220Z" fill="#7a8ba3" ${S2}/><path d="M272,36 L240,82 L258,74 L272,90 L288,72 L306,84Z" fill="#fff" ${S2}/><path d="M0,212 Q200,190 400,216 L400,300 L0,300Z" fill="#fff" ${S2}/><path d="M40,250 Q120,240 180,256 M240,270 Q300,256 380,266" fill="none" stroke="#cfe2f5" stroke-width="6" stroke-linecap="round"/>`; s += objAt('den', 340, 236, 70, '#3d8b5a') + objAt('den', 60, 226, 56, '#3d8b5a'); const r = rng(5), vlokken = []; for (let i = 0; i < 40; i++) vlokken.push(`<circle cx="${f(r() * 400)}" cy="${f(r() * 300)}" r="${f(1.5 + r() * 2)}" fill="#fff" stroke="#b7cbe0" stroke-width=".8"/>`); return s + delen('sneeuw', vlokken, 20); } },
  { id: 'woestijn', n: 'Woestijn', svg: () => sky('#ffe9b0') + D('zon', `<circle cx="80" cy="64" r="34" fill="#ffb703" ${S2}/>`, [80, 64]) + `<path d="M250,196 L316,104 L382,196Z" fill="#e0b468" ${S2}/><path d="M316,104 L340,196 L382,196Z" fill="#c99a4e"/><path d="M0,196 Q120,150 240,196 T400,186 L400,300 L0,300Z" fill="#f2c26b" ${S2}/><path d="M0,258 Q160,220 300,262 Q350,272 400,250 L400,300 L0,300Z" fill="#e8a94f" ${S2}/>` + objAt('cactus', 90, 250, 90) + objAt('cactus', 330, 280, 60) },
  { id: 'ruimte', n: 'Ruimte', svg: () => sky('#151a3d') + stars(70, 3, 260) + `<circle cx="300" cy="90" r="44" fill="#ff8c69" ${S2}/><path d="M270,78 Q300,70 326,84 M280,104 Q300,98 318,108" fill="none" stroke="#e06a4a" stroke-width="5" stroke-linecap="round"/><ellipse cx="300" cy="92" rx="76" ry="16" transform="rotate(-16 300 92)" fill="none" stroke="#ffd29d" stroke-width="6"/><circle cx="80" cy="70" r="18" fill="#7fd3ff" ${S2}/><path d="M0,252 Q200,220 400,252 L400,300 L0,300Z" fill="#bdbdbd" ${S2}/><ellipse cx="90" cy="270" rx="26" ry="7" fill="#9e9e9e"/><ellipse cx="290" cy="262" rx="18" ry="5" fill="#9e9e9e"/>` },
  { id: 'onderwater', n: 'Onderwater', svg: () => { let s = sky('#2d8fd5') + `<rect y="160" width="400" height="140" fill="#2479bd"/><path d="M60,0 L110,0 L60,300 L10,300Z M200,0 L240,0 L200,300 L170,300Z M320,0 L350,0 L330,300 L300,300Z" fill="#fff" opacity=".08"/><path d="M0,256 Q200,232 400,258 L400,300 L0,300Z" fill="#e8d29a" ${S2}/>`; for (const x of [40, 70, 330, 360]) s += D('blad', `<path d="M${x},280 Q${x - 18},240 ${x},210 Q${x + 18},180 ${x},140" fill="none" stroke="${OL}" stroke-width="13" stroke-linecap="round"/><path d="M${x},280 Q${x - 18},240 ${x},210 Q${x + 18},180 ${x},140" fill="none" stroke="#3fae5a" stroke-width="8" stroke-linecap="round"/>`, [x, 280], x % 4); s += blob([[220, 260, 18], [244, 250, 14], [200, 254, 12]], '#ff7b9c', 2.5); const r = rng(9), bellen = []; for (let i = 0; i < 16; i++) bellen.push(`<circle cx="${f(r() * 400)}" cy="${f(r() * 230)}" r="${f(3 + r() * 6)}" fill="none" stroke="#d4f1ff" stroke-width="2"/>`); return s + delen('bel', bellen, 4); } },
  { id: 'nacht', n: 'Nacht', svg: () => { let s = sky('#1e2a5a') + stars(50, 21, 180) + objAt('maan', 320, 120, 80) + `<path d="M0,200 Q120,160 240,196 Q320,214 400,190 L400,300 L0,300Z" fill="#1f3d2b" ${S2}/>`; for (const [x, w, h] of [[30, 60, 60], [110, 50, 80], [260, 70, 56], [340, 50, 70]]) { s += `<rect x="${x}" y="${250 - h}" width="${w}" height="${h + 50}" fill="#2a2f4a" ${S2}/><path d="M${x - 4},${250 - h} L${x + w / 2},${222 - h} L${x + w + 4},${250 - h}Z" fill="#2a2f4a" ${S2}/><rect x="${x + 10}" y="${262 - h}" width="14" height="14" fill="#ffd23f"/>`; } return s; } },
  { id: 'kamer', n: 'Kamer', svg: () => { let s = sky('#ffe8c7'); for (let x = 20; x < 400; x += 40) s += `<rect x="${x}" y="0" width="16" height="210" fill="#ffdcae"/>`; s += `<rect y="210" width="400" height="90" fill="#c58b54" ${S2}/>`; for (let y = 230; y < 300; y += 22) s += `<path d="M0,${y} H400" stroke="#a8713f" stroke-width="2"/>`; s += `<rect y="202" width="400" height="10" fill="#fff" ${S2}/><rect x="50" y="50" width="110" height="100" fill="#bfe6ff" stroke="#fff" stroke-width="8"/><rect x="50" y="50" width="110" height="100" fill="none" ${S2}/><path d="M105,50 V150 M50,100 H160" stroke="#fff" stroke-width="6"/><path d="M36,40 Q50,100 40,166 L64,166 Q60,100 66,40Z M174,40 Q160,100 170,166 L146,166 Q150,100 144,40Z" fill="#e74c3c" ${S2}/><rect x="230" y="60" width="60" height="46" fill="#fff8d6" stroke="#8d5a3b" stroke-width="6"/>` + objAt('zon', 260, 102, 34) + `<ellipse cx="200" cy="262" rx="110" ry="22" fill="#5ec4e8" ${S2}/>`; s += `<rect x="300" y="150" width="96" height="70" rx="8" fill="#9b59b6" ${S2}/><rect x="306" y="140" width="36" height="22" rx="8" fill="#fff" ${S2}/><rect x="294" y="130" width="10" height="100" fill="#8d5a3b" ${S2}/>`; return s; } },
  { id: 'klas', n: 'Klas', svg: () => sky('#e6f2e0') + `<rect y="214" width="400" height="86" fill="#d9b48a" ${S2}/><rect x="110" y="40" width="200" height="110" fill="#2f5d3a" stroke="#8d5a3b" stroke-width="8"/><text x="130" y="90" font-family="Comic Sans MS, cursive" font-size="28" fill="#fff">1 + 1 = 2</text><text x="130" y="130" font-family="Comic Sans MS, cursive" font-size="24" fill="#ffe680">A B C</text><circle cx="360" cy="60" r="24" fill="#fff" ${S2}/><path d="M360,60 V44 M360,60 H372" ${S2}/><rect x="20" y="70" width="60" height="80" fill="#fff8d6" ${S2}/><path d="M30,90 H70 M30,106 H70 M30,122 H60" stroke="#aaa" stroke-width="3"/>` + objAt('tafel', 200, 290, 70) },
  { id: 'boerderij', n: 'Boerderij', svg: () => sky('#cdeaff') + cloudAt(100, 48, 0.6) + `<path d="M0,190 Q200,170 400,190 L400,300 L0,300Z" fill="#9bd36b" ${S2}/><path d="M220,200 L220,110 L270,70 L320,110 L320,200Z" fill="#d64545" ${S2}/><path d="M212,112 L270,62 L328,112" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><rect x="250" y="146" width="40" height="54" fill="#fff" ${S2}/><path d="M250,146 L290,200 M290,146 L250,200" stroke="#d64545" stroke-width="5"/><ellipse cx="350" cy="196" rx="26" ry="16" fill="#f4c542" ${S2}/>` + objAt('hek', 100, 222, 50) + objAt('boom', 40, 196, 110) },
  { id: 'speeltuin', n: 'Speeltuin', svg: () => sky('#d4ecff') + cloudAt(320, 50, 0.6) + `<path d="M0,190 Q200,178 400,192 L400,300 L0,300Z" fill="#7ccf6e" ${S2}/><path d="M60,220 L100,110 L140,220 M220,220 L260,110 L300,220 M100,110 H260" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M60,220 L100,110 L140,220 M220,220 L260,110 L300,220 M100,110 H260" fill="none" stroke="#e74c3c" stroke-width="6" stroke-linecap="round"/><path d="M160,110 V180 M190,110 V180" stroke="${OL}" stroke-width="2.5"/><rect x="152" y="178" width="46" height="8" fill="#3498db" ${S2}/><path d="M320,250 L320,160 L344,160 L344,250 M320,180 H344 M320,200 H344 M320,220 H344" fill="none" stroke="${OL}" stroke-width="5"/><path d="M344,160 Q370,170 396,250" fill="none" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M344,160 Q370,170 396,250" fill="none" stroke="#ffd23f" stroke-width="8" stroke-linecap="round"/><ellipse cx="90" cy="268" rx="70" ry="16" fill="#f6dc8f" ${S2}/>` },
  { id: 'regen', n: 'Regen', svg: () => { let s = sky('#9aa5b1') + blob([[80, 40, 40], [130, 30, 44], [180, 46, 34]], '#6f7a87', 2.5) + blob([[280, 50, 36], [330, 36, 42], [380, 52, 30]], '#6f7a87', 2.5) + `<path d="M0,210 Q200,196 400,212 L400,300 L0,300Z" fill="#6d8f5e" ${S2}/><ellipse cx="120" cy="262" rx="60" ry="12" fill="#8fb7d9" ${S2}/><ellipse cx="310" cy="244" rx="40" ry="9" fill="#8fb7d9" ${S2}/>`; const r = rng(13), druppels = []; for (let i = 0; i < 70; i++) { const x = r() * 420, y = r() * 290; druppels.push(`<path d="M${f(x)},${f(y)} l-6,16" stroke="#cfe6ff" stroke-width="2.5" stroke-linecap="round"/>`); } return s + delen('regen', druppels, 35); } },
  { id: 'kasteelberg', n: 'Kasteel', svg: () => sky('#ffd9e8') + cloudAt(70, 50, 0.6) + cloudAt(340, 70, 0.5) + `<path d="M0,240 Q200,120 400,240 L400,300 L0,300Z" fill="#88c97a" ${S2}/>` + objAt('kasteel', 200, 200, 150, '#d8d0e8') + `<path d="M170,300 Q190,250 200,200 L214,200 Q214,250 230,300Z" fill="#f1dca7" ${S2}/>` },
  { id: 'jungle', n: 'Jungle', svg: () => { let s = sky('#bfe8c0'); const r = rng(17); for (let i = 0; i < 14; i++) { const x = r() * 400, y = 40 + r() * 200, a = r() * 360; s += `<path d="M0,0 Q30,-30 70,0 Q30,24 0,0Z" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(0.9 + r())})" fill="${['#2f8f4e', '#3fae5a', '#277a42'][i % 3]}" ${S2}/>`; } s += `<path d="M0,240 Q200,226 400,244 L400,300 L0,300Z" fill="#3f7d3a" ${S2}/>`; for (const x of [60, 160, 300]) s += `<path d="M${x},0 Q${x + 20},60 ${x - 6},120" fill="none" stroke="#4e7d2a" stroke-width="5"/>`; return s + objAt('palm', 340, 270, 160) + objAt('struik', 120, 270, 50, '#2f8f4e'); } },
];
const SCENE_MAP = Object.fromEntries(SCENES.map(s => [s.id, s]));
const sceneCache = new Map();
function scene(id) { if (!sceneCache.has(id)) sceneCache.set(id, (SCENE_MAP[id] || SCENES[0]).svg()); return sceneCache.get(id); }
const BGCOLORS = ['#ffffff', '#fff3b0', '#ffd6a5', '#ffadad', '#ffc6ff', '#bdb2ff', '#a0c4ff', '#9bf6ff', '#caffbf', '#d8f3dc', '#e9ecef', '#adb5bd', '#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#2b2536'];

// Pakketten (pakketten/*.js) voegen hiermee spullen, achtergronden en houdingen toe. Bestaande id's
// worden nooit overschreven, zodat oude strips er altijd hetzelfde uitzien.
function voegToe({ spullen = [], achtergronden = [], houdingen = {} } = {}) {
  for (const o of spullen) if (!OBJ_MAP[o.id]) { if (o.zitten) zitplaatsen(o, o.zitten); OBJECTS.push(o); OBJ_MAP[o.id] = o; }
  for (const sc of achtergronden) if (!SCENE_MAP[sc.id]) { SCENES.push(sc); SCENE_MAP[sc.id] = sc; }
  for (const [k, po] of Object.entries(houdingen)) if (!POSES[k]) POSES[k] = po;
}
const hulp = { S, S2, sky, cloudAt, stars, objAt, lijn, golfjes, glimmers, ja, D, X, delen, spaken };

window.ART = { OL, f, shade, rng, hashStr, starD, heartD, blob, face, person, PEOPLE, POSES, EXPRS, HAIRS, ACCS, SKINS, COLORS, HAIRCOLORS,
  animal, ANIMALS, ANIMAL_POSES, ANIMAL_META, object, OBJECTS, OBJ_MAP, scene, SCENES, BGCOLORS, voegToe, hulp };
})();
