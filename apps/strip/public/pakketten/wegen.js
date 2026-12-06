// Wegen om op te rijden: achtergronden voor het thema Voertuigen (en de polderweg ook bij Buiten).
// De weg ligt onderin (ongeveer y 214 tot 300), zodat een auto die je erop zet echt op de weg rijdt.
(function () {
'use strict';
const ART_ = window.ART || {}, OL = ART_.OL || '#2b2536', f = ART_.f || (n => n);
const H = ART_.hulp || {};
const lijn = (d, w, col, op) => H.lijn(d, w, col, op);

// ---------- bouwstenen ----------
const asfalt = (y = 214, kleur = '#5f6368') => `<rect y="${y}" width="400" height="${300 - y}" fill="${kleur}" ${H.S2}/>`;
const streep = (y, gat = true, kleur = '#fff', w = 5) => gat ? lijn(`M-10,${y} H410`, w, kleur).replace('/>', ` stroke-dasharray="28 22"/>`) : lijn(`M-10,${y} H410`, w, kleur);
const stoep = (y = 194, h = 20) => { let s = `<rect y="${y}" width="400" height="${h}" fill="#c9c4bb" ${H.S2}/>`; for (let x = 0; x < 400; x += 26) s += `<path d="M${x},${y} V${y + h}" stroke="#aaa59c" stroke-width="1.5"/>`; return s + `<rect y="${y + h - 4}" width="400" height="5" fill="#8f8a82"/>`; };
const raam = (x, y, w = 14, h = 16, licht = '#d9f1ff') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${licht}" ${H.S2}/><path d="M${x + w / 2},${y} V${y + h}" stroke="${OL}" stroke-width="1.5"/>`;
// een Nederlands huis met een puntdak of een trapgevel
function huis(x, w, h, kleur, trap, grond = 194) {
  const top = grond - h; let s = `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${kleur}" ${H.S2}/>`;
  if (trap) { const st = w / 6; s += `<path d="M${x},${top} V${top - 8} H${f(x + st)} V${top - 16} H${f(x + st * 2)} V${top - 24} H${f(x + st * 4)} V${top - 16} H${f(x + st * 5)} V${top - 8} H${x + w} V${top}Z" fill="${kleur}" ${H.S2}/>`; }
  else s += `<path d="M${x - 4},${top} L${x + w / 2},${top - 26} L${x + w + 4},${top}Z" fill="#b5523b" ${H.S2}/>`;
  for (let r = 0; r < Math.floor((h - 34) / 30); r++) s += raam(x + 8, top + 10 + r * 30) + raam(x + w - 22, top + 10 + r * 30);
  return s + `<rect x="${f(x + w / 2 - 8)}" y="${grond - 30}" width="16" height="30" fill="#7a4a2a" ${H.S2}/>`;
}
function boom(x, grond, h = 70, kleur = '#4caf50') { return `<rect x="${x - 4}" y="${grond - h * 0.45}" width="8" height="${f(h * 0.45)}" fill="#8d5a3b" ${H.S2}/><circle cx="${x}" cy="${f(grond - h * 0.62)}" r="${f(h * 0.34)}" fill="${kleur}" ${H.S2}/>`; }
function molen(x, grond) {
  let s = `<path d="M${x - 22},${grond} L${x - 12},${grond - 80} L${x + 12},${grond - 80} L${x + 22},${grond}Z" fill="#6d4c3d" ${H.S2}/><path d="M${x - 16},${grond - 80} L${x},${grond - 100} L${x + 16},${grond - 80}Z" fill="#3f3f3f" ${H.S2}/><rect x="${x - 5}" y="${grond - 22}" width="10" height="22" fill="#2b2020"/>`;
  let wieken = '';
  for (const a of [20, 110, 200, 290]) { const r = a * Math.PI / 180, ex = x + Math.cos(r) * 62, ey = grond - 88 + Math.sin(r) * 62; wieken += `<path d="M${x},${grond - 88} L${f(ex)},${f(ey)}" stroke="${OL}" stroke-width="4"/><path d="M${f(x + Math.cos(r) * 14 - Math.sin(r) * 2)},${f(grond - 88 + Math.sin(r) * 14 + Math.cos(r) * 2)} L${f(ex - Math.sin(r) * 2)},${f(ey + Math.cos(r) * 2)} L${f(ex - Math.sin(r) * 13)},${f(ey + Math.cos(r) * 13)} L${f(x + Math.cos(r) * 14 - Math.sin(r) * 13)},${f(grond - 88 + Math.sin(r) * 14 + Math.cos(r) * 13)}Z" fill="#f3efe6" ${H.S2}/>`; }
  return s + (H.D ? H.D('wiek', wieken, [x, grond - 88]) : wieken) + `<circle cx="${x}" cy="${grond - 88}" r="5" fill="${OL}"/>`;
}
const wolkjes = () => (H.cloudAt ? H.cloudAt(80, 46, 0.6) + H.cloudAt(300, 30, 0.45) : '');
function stoplicht(x, grond, aan = 'groen') {
  const k = { rood: '#e74c3c', oranje: '#ff9f43', groen: '#2ecc71' };
  let s = `<rect x="${x - 4}" y="${grond - 120}" width="8" height="120" fill="#555" ${H.S2}/><rect x="${x - 16}" y="${grond - 150}" width="32" height="74" rx="6" fill="#2b2b2b" ${H.S2}/>`;
  ['rood', 'oranje', 'groen'].forEach((c, i) => { const y = grond - 138 + i * 22; s += (c === aan ? `<circle cx="${x}" cy="${y}" r="14" fill="${k[c]}" opacity=".35"/>` : '') + `<circle cx="${x}" cy="${y}" r="8" fill="${c === aan ? k[c] : '#4a4a4a'}" ${H.S2}/>`; });
  return s;
}

const achtergronden = [
  { id: 'dorpsstraat', n: 'Straat in het dorp', svg: () => {
    let s = H.sky('#cfeaff') + wolkjes();
    const kl = ['#d98c5f', '#f2d7a6', '#c75b4a', '#e8b96a', '#a8c3a0', '#d98c5f'];
    [[-4, 62, 92, 0], [60, 58, 110, 1], [120, 66, 84, 0], [188, 60, 104, 1], [250, 70, 90, 0], [322, 64, 112, 1]].forEach(([x, w, h, t], i) => { s += huis(x, w, h, kl[i], t); });
    s += boom(176, 194, 60) + boom(318, 194, 64, '#3f9a4a');
    return s + stoep() + asfalt() + streep(257) + `<rect y="294" width="400" height="6" fill="#8f8a82"/>`;
  } },
  { id: 'stadsstraat', n: 'Straat in de stad', svg: () => {
    let s = H.sky('#bfe0ff');
    const kl = ['#8e9bb0', '#c0a68f', '#7f8fa6', '#b5838d', '#9aa5b1', '#a39171'];
    [[-6, 70, 170], [62, 60, 130], [120, 76, 186], [194, 64, 150], [256, 80, 176], [334, 72, 140]].forEach(([x, w, h], i) => {
      s += `<rect x="${x}" y="${194 - h}" width="${w}" height="${h}" fill="${kl[i]}" ${H.S2}/><rect x="${x - 2}" y="${190 - h}" width="${w + 4}" height="8" fill="${OL}" opacity=".35"/>`;
      for (let y = 204 - h; y < 160; y += 22) for (let xx = x + 8; xx < x + w - 12; xx += 18) s += `<rect x="${xx}" y="${y}" width="11" height="14" fill="${(xx + y) % 5 ? '#e3f3ff' : '#ffe27a'}" ${H.S2}/>`;
      s += `<rect x="${x + 6}" y="164" width="${w - 12}" height="30" fill="#e8eef3" ${H.S2}/><rect x="${x + 4}" y="160" width="${w - 8}" height="7" fill="${['#e74c3c', '#3498db', '#2ecc71'][i % 3]}" ${H.S2}/>`;
    });
    s += stoep(194, 20) + asfalt() + streep(234, true, '#fff', 4) + streep(276, true, '#fff', 4) + streep(255, false, '#ffd23f', 4);
    return s + (H.objAt ? H.objAt('lantaarn', 90, 206, 120) + H.objAt('lantaarn', 300, 206, 120) : '');
  } },
  { id: 'snelweg', n: 'Snelweg', svg: () => {
    let s = H.sky('#cfeaff') + wolkjes() + `<path d="M0,168 Q100,156 200,166 Q300,176 400,162 L400,206 L0,206Z" fill="#9ccf7a" ${H.S2}/>`;
    s += boom(40, 172, 40, '#5aa34a') + boom(70, 170, 34, '#5aa34a') + boom(330, 168, 42, '#5aa34a') + boom(360, 170, 36, '#5aa34a');
    // portaal met een blauw bord
    s += `<rect x="60" y="62" width="10" height="150" fill="#9aa5b1" ${H.S2}/><rect x="330" y="62" width="10" height="150" fill="#9aa5b1" ${H.S2}/><rect x="56" y="62" width="288" height="10" fill="#9aa5b1" ${H.S2}/>`;
    s += `<rect x="110" y="74" width="90" height="54" rx="6" fill="#1f5fd1" ${H.S2}/><rect x="210" y="74" width="90" height="54" rx="6" fill="#1f5fd1" ${H.S2}/>`
      + lijn('M172,120 V92 M162,100 L172,88 L182,100', 5, '#fff') + lijn('M240,120 V104 Q240,94 252,94 H268 M262,86 L272,94 L262,102', 5, '#fff')
      + `<rect x="126" y="82" width="22" height="14" rx="2" fill="#e74c3c" stroke="#fff" stroke-width="2"/><text x="137" y="93" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="10" fill="#fff">A1</text>`;
    // vangrail
    s += `<rect y="196" width="400" height="18" fill="#7fb35f"/>` + Array.from({ length: 14 }, (_, i) => `<rect x="${i * 30 + 6}" y="196" width="5" height="18" fill="#7f8c8d"/>`).join('') + `<rect y="194" width="400" height="9" fill="#c8cfd4" ${H.S2}/>`;
    s += asfalt(214, '#56595e') + streep(220, false, '#fff', 4) + streep(243, true) + streep(270, true) + streep(294, false, '#fff', 4);
    return s;
  } },
  { id: 'polderweg', n: 'Polderweg', svg: () => {
    let s = H.sky('#d4ecff') + wolkjes() + `<rect y="150" width="400" height="150" fill="#8fcf6b"/>`;
    s += molen(70, 160);
    for (let x = 180; x < 400; x += 46) s += `<rect x="${x - 3}" y="132" width="6" height="22" fill="#7a5a3a" ${H.S2}/><circle cx="${x}" cy="130" r="13" fill="#6fae55" ${H.S2}/>`;
    s += `<path d="M0,150 Q200,144 400,150" fill="none" ${H.S2}/>` + lijn('M0,176 H400', 2, '#78b85a') + lijn('M0,192 H400', 2, '#78b85a');
    s += `<rect y="200" width="400" height="10" fill="#5ab4f0" ${H.S2}/>` + (H.golfjes ? H.D('golf', H.golfjes(10, 390, 205, '#d6efff').replace('stroke-width="5"', 'stroke-width="2"')) : '');
    s += `<rect y="210" width="400" height="12" fill="#8fcf6b"/>` + asfalt(222, '#6b6e72') + `<rect y="282" width="400" height="18" fill="#8fcf6b" ${H.S2}/>` + lijn('M-10,228 H410 M-10,276 H410', 3, '#fff').replace('/>', ' stroke-dasharray="40 14"/>');
    return s;
  } },
  { id: 'kruispunt', n: 'Kruispunt', svg: () => {
    let s = H.sky('#cfeaff') + wolkjes();
    s += `<rect y="140" width="400" height="60" fill="#9ccf7a"/>` + boom(40, 196, 60) + boom(360, 196, 66, '#3f9a4a');
    s += huis(70, 70, 90, '#e8b96a', 0) + huis(262, 66, 100, '#c75b4a', 1);
    // zijweg naar achteren
    s += `<path d="M150,214 L186,140 L214,140 L250,214Z" fill="#5f6368" ${H.S2}/>` + lijn('M200,206 L200,148', 3, '#fff').replace('/>', ' stroke-dasharray="10 10"/>');
    s += `<path d="M0,194 H150 L148,214 H0Z M250,194 H400 V214 H252Z" fill="#c9c4bb" ${H.S2}/>`;
    s += asfalt() + streep(257);
    // haaientanden in de zijweg (punt naar wie eraan komt): die moet voorrang geven
    for (let x = 160; x < 240; x += 14) s += `<path d="M${x},210 L${x + 11},210 L${f(x + 5.5)},200Z" fill="#fff"/>`;
    // zebrapad
    for (let y = 218; y < 296; y += 14) s += `<rect x="40" y="${y}" width="60" height="8" fill="#fff"/>`;
    return s + stoplicht(330, 206);
  } },
];

// ---------- geluid: verkeer (Web Audio, zie sfx.js) ----------
const B = () => SFX.bouw;
const geluiden = {
  verkeer: { n: 'Verkeer', e: '🛣️', amb: 1, p: 3, f: (o, t) => {
    B().N(o, t, 3.6, 0.16, { a: 1, r: 1, filt: { f: 300 } });
    const s = t + B().rnd(0, 1.2), hoog = B().rnd(70, 110);
    B().N(o, s, 2.2, 0.32, { a: 1, r: 1.1, filt: { type: 'bandpass', f: 500, f1: 1400, t1: 1, q: 0.8 } });
    B().T(o, s, 'sawtooth', [[0, hoog], [1, hoog * 1.15], [2.1, hoog * 0.8]], 2.2, 0.05, { a: 1, r: 1.1, filt: { f: 500 } });
  } },
};

Pakket({
  thema: { id: 'voertuigen', n: 'Voertuigen', e: '🚗' },
  achtergronden, geluiden,
  klank: { 's:dorpsstraat': 'stad', 's:stadsstraat': 'stad', 's:snelweg': 'verkeer', 's:polderweg': 'vogels', 's:kruispunt': 'verkeer' },
  woorden: {
    's:dorpsstraat': 'weg straat dorp huizen stoep rijden', 's:stadsstraat': 'weg straat stad flats lantaarnpaal rijden',
    's:snelweg': 'weg autoweg snelweg vangrail bord file rijden', 's:polderweg': 'weg landweg polder molen sloot weiland rijden',
    's:kruispunt': 'weg kruising kruispunt stoplicht verkeerslicht zebrapad zebra haaientanden oversteken rijden',
  },
});
// De polderweg hoort ook bij Buiten.
Pakket({ thema: { id: 'buiten', n: 'Buiten', e: '🌳' }, bestaand: ['s:polderweg'] });
})();
