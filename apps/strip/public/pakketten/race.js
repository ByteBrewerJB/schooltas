// Racen: een raceauto (formule-stijl, open wielen, vleugels) en een rallyauto (modder, spots, dakhapper),
// met zitplaatsen (zitten, zie ZIT in art.js: de coureur draagt een helm), een racebaan en een rallyweg.
// Eigen ontwerpen: geen echte teams, merken of sponsors. Geluiden met Web Audio (zie sfx.js).
(function () {
'use strict';
const ART_ = window.ART || {}, OL = ART_.OL || '#2b2536', shade = ART_.shade || (c => c), f = ART_.f || (n => n);
const H = ART_.hulp || {};
const S = (w = 3.5) => H.S ? H.S(w) : '';
const lijn = (d, w, col, op) => H.lijn(d, w, col, op);
const D = H.D || ((n, s) => s), delen = H.delen || ((n, l) => l.join('')), spaken = H.spaken || (() => ''); // bewegende delen, zie art.js
const NUMMERS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const nummer = (x, y, n, g = 22, kleur = OL) => `<text x="${x}" y="${f(y + g * 0.36)}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="${g}" fill="${kleur}">${n}</text>`;

// ---------- tekeningen ----------
function rallyauto(c, v) {
  const wiel = x => D('wiel', `<circle cx="${x}" cy="108" r="24" fill="#2f2f33" ${S()}/><circle cx="${x}" cy="108" r="12" fill="#e9eef2" ${S(2.5)}/>`
    + [0, 72, 144, 216, 288].map(a => `<path d="M${x},108 L${f(x + 10 * Math.cos(a * Math.PI / 180))},${f(108 + 10 * Math.sin(a * Math.PI / 180))}" stroke="#9aa5b1" stroke-width="3" stroke-linecap="round"/>`).join(''), [x, 108]);
  let s = `<path d="M6,40 h44 v8 h-44Z" fill="${shade(c, -0.25)}" ${S(3)}/><path d="M24,48 V60 M40,48 V58" stroke="${OL}" stroke-width="4"/>`; // spoiler
  s += `<path d="M16,102 L16,70 Q16,58 30,56 L84,50 L116,22 Q122,16 132,16 L198,16 Q208,16 214,24 L238,50 L272,56 Q292,60 292,80 L292,100 Q292,108 282,108 L26,108 Q16,108 16,102Z" fill="${c}" ${S()}/>`;
  s += `<path d="M140,16 L146,6 L176,6 L178,16Z" fill="${shade(c, -0.2)}" ${S(3)}/><path d="M150,9 h22 v4 h-22Z" fill="${OL}"/>`; // dakhapper
  s += `<path d="M98,50 L122,24 L160,24 L160,50Z" fill="#bfe9ff" ${S(3)}/><path d="M168,24 L204,24 Q208,24 211,28 L231,50 L168,50Z" fill="#bfe9ff" ${S(3)}/>`;
  s += `<rect x="18" y="64" width="160" height="6" fill="#fff"/><rect x="18" y="74" width="160" height="4" fill="#ffd23f"/>`; // strepen
  s += `<path d="M164,56 V100" stroke="${shade(c, -0.3)}" stroke-width="2.5"/><rect x="182" y="62" width="46" height="32" rx="8" fill="#fff" ${S(3)}/>` + nummer(205, 78, v.nummer || '1', 24);
  s += `<rect x="246" y="46" width="34" height="7" rx="3" fill="#3a3a3a" ${S(2)}/>` + [254, 272].map(x => `<circle cx="${x}" cy="42" r="7" fill="#fff59d" ${S(2.5)}/>`).join(''); // spots
  s += `<ellipse cx="287" cy="72" rx="5" ry="7" fill="#fff59d" ${S(2.5)}/><rect x="18" y="80" width="8" height="10" rx="2" fill="#e74c3c" ${S(2)}/>`;
  s += [72, 232].map(x => `<path d="M${x - 30},108 A30,30 0 0,1 ${x + 30},108Z" fill="#2b2536"/>`).join('');
  if (v.modder !== 'nee') s += [[40, 100, 7], [52, 92, 5], [100, 102, 8], [112, 94, 4], [128, 100, 6], [196, 102, 7], [210, 94, 4], [262, 100, 8], [276, 92, 5], [150, 104, 4], [30, 88, 4], [88, 84, 3]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8b5a2b" opacity=".9"/>`).join('') + `<path d="M24,106 Q60,96 96,106 Q150,98 200,106 Q240,96 286,106" fill="none" stroke="#8b5a2b" stroke-width="5" stroke-linecap="round"/>`;
  return s + wiel(72) + wiel(232);
}

function raceauto(c, v) {
  const wiel = (x, r) => D('wiel', `<circle cx="${x}" cy="${116 - r}" r="${r}" fill="#222" ${S()}/><circle cx="${x}" cy="${116 - r}" r="${f(r * 0.62)}" fill="none" stroke="${c}" stroke-width="3"/><circle cx="${x}" cy="${116 - r}" r="${f(r * 0.38)}" fill="#a4adb5" ${S(2)}/>` + spaken(x, 116 - r, f(r * 0.3), '#555', 2.5), [x, 116 - r]);
  let s = `<path d="M36,30 L46,62" stroke="${OL}" stroke-width="6"/>`; // achtervleugel op een pootje, met zijplaat
  s += `<path d="M18,96 L18,74 Q18,62 32,60 L120,56 Q126,28 148,24 L158,24 L162,40 Q200,40 212,54 L250,62 L314,78 Q322,80 322,86 L322,94 Q322,98 316,98 L24,98 Q18,98 18,96Z" fill="${c}" ${S()}/>`;
  s += `<path d="M8,20 h54 v12 h-54Z" fill="${c}" ${S(3)}/><path d="M6,14 L18,14 L18,84 L6,84Z" fill="#2b2b33" ${S(3)}/>`;
  s += `<path d="M120,64 L212,64 Q222,64 224,74 L224,92 L120,92Z" fill="${shade(c, -0.15)}" ${S(3)}/>`; // zijkant
  s += `<path d="M126,56 Q130,32 148,28" fill="none" stroke="#2b2b33" stroke-width="5" stroke-linecap="round"/>`; // luchthapper boven de motor
  s += `<path d="M148,50 Q180,42 212,52 L208,56 Q180,48 152,55Z" fill="#222"/>`; // cockpit
  s += `<circle cx="172" cy="78" r="12" fill="#fff" ${S(2.5)}/>` + nummer(172, 78, v.nummer || '1', 15);
  s += `<path d="M232,66 L314,82" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`; // streep over de neus
  s += `<path d="M278,100 L328,100 L328,108 L278,108Z" fill="${c}" ${S(3)}/><path d="M318,88 L328,88 L328,110 L318,110Z" fill="#2b2b33" ${S(2.5)}/><path d="M296,94 L298,100" stroke="${OL}" stroke-width="4"/>`; // voorvleugel
  return s + wiel(74, 28) + wiel(262, 24);
}

const spullen = [
  { id: 'rallyauto', n: 'Rallyauto', cat: 'voertuig', vb: [300, 134], k: 0.36, c: '#2d6cdf',
    opts: [['nummer', 'Startnummer', NUMMERS.map(n => [n, n])], ['modder', 'Modder', [['ja', 'Met modder'], ['nee', 'Schoon']]]],
    zitten: [{ k: 'zit1', n: 'Wie rijdt er?', x: 196, y: 40, s: 0.27, raam: 'M168,24 L204,24 Q208,24 211,28 L231,50 L168,50Z', helm: '#f5f5f5' },
      { k: 'zit2', n: 'Wie leest de kaart voor?', x: 138, y: 40, s: 0.27, raam: 'M98,50 L122,24 L160,24 L160,50Z', helm: '#f5f5f5' }],
    svg: (c, v = {}) => rallyauto(c, v) },
  { id: 'raceauto', n: 'Raceauto', cat: 'voertuig', vb: [332, 118], k: 0.38, c: '#e74c3c',
    opts: [['nummer', 'Startnummer', NUMMERS.map(n => [n, n])]],
    // open cockpit: alleen het hoofd met de helm steekt boven de auto uit, zonder lijn eromheen
    zitten: (v, c) => [{ k: 'zit1', n: 'Wie rijdt er?', x: 180, y: 34, s: 0.27, raam: 'M140,0 L222,0 L222,52 Q180,44 140,54Z', rand: false, helm: shade(c || '#e74c3c', 0.25),
      erover: `<path d="M148,52 Q180,44 212,53" fill="none" stroke="${OL}" stroke-width="3.5" stroke-linecap="round"/>` }],
    svg: (c, v = {}) => raceauto(c, v) },
  { id: 'finishvlag', n: 'Finishvlag', vb: [150, 200], k: 0.3, c: '#1e1e1e',
    svg: c => `<path d="M24,10 V194" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M24,10 V194" stroke="#9aa5b1" stroke-width="5" stroke-linecap="round"/>`
      + D('vlag', `<clipPath id="finishvlagdoek"><path d="M28,16 Q64,4 96,16 Q124,28 144,16 L144,96 Q124,108 96,96 Q64,84 28,96Z"/></clipPath>`
      + `<g clip-path="url(#finishvlagdoek)">${Array.from({ length: 40 }, (_, i) => `<rect x="${28 + (i % 8) * 15}" y="${4 + Math.floor(i / 8) * 20}" width="15" height="20" fill="${(i + Math.floor(i / 8)) % 2 ? '#fff' : c}"/>`).join('')}</g>`
      + `<path d="M28,16 Q64,4 96,16 Q124,28 144,16 L144,96 Q124,108 96,96 Q64,84 28,96Z" fill="none" ${S(3.5)}/>`, [28, 56]) },
  { id: 'beker', n: 'Beker', vb: [160, 190], k: 0.26, c: '#ffc928',
    svg: c => `<path d="M40,22 Q8,22 10,52 Q14,84 50,86" fill="none" stroke="${OL}" stroke-width="13"/><path d="M40,22 Q8,22 10,52 Q14,84 50,86" fill="none" stroke="${c}" stroke-width="7"/>`
      + `<path d="M120,22 Q152,22 150,52 Q146,84 110,86" fill="none" stroke="${OL}" stroke-width="13"/><path d="M120,22 Q152,22 150,52 Q146,84 110,86" fill="none" stroke="${c}" stroke-width="7"/>`
      + `<path d="M34,12 L126,12 Q126,92 80,108 Q34,92 34,12Z" fill="${c}" ${S()}/><path d="M54,24 Q54,70 72,92" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>`
      + `<rect x="70" y="106" width="20" height="30" fill="${shade(c, -0.15)}" ${S(3)}/><path d="M44,136 L116,136 L124,164 L36,164Z" fill="${shade(c, -0.1)}" ${S()}/><rect x="28" y="164" width="104" height="18" rx="4" fill="#5d4037" ${S()}/>`
      + D('glim', `<path d="${ART_.starD ? ART_.starD(80, 52, 18, 8, 5) : ''}" fill="#fff6b3" ${S(2.5)}/>`) },
];

// ---------- achtergronden (400 x 300) ----------
const stoeprand = (y, h = 10, w = 24) => Array.from({ length: Math.ceil(400 / w) + 1 }, (_, i) => `<rect x="${i * w}" y="${y}" width="${w}" height="${h}" fill="${i % 2 ? '#fff' : '#e53935'}"/>`).join('') + `<rect y="${y}" width="400" height="${h}" fill="none" ${H.S2}/>`;
const geblokt = (x, y, w, h, n) => { let s = ''; const r = h / n, k = w / Math.round(w / r); for (let i = 0; i < n; i++) for (let j = 0; j < Math.round(w / r); j++) s += `<rect x="${f(x + j * k)}" y="${f(y + i * r)}" width="${f(k)}" height="${f(r)}" fill="${(i + j) % 2 ? '#fff' : '#1e1e1e'}"/>`; return s; };
const PUBLIEK = ['#e74c3c', '#3498db', '#ffd23f', '#7ed957', '#ff9ecd', '#9b59b6', '#ff8c42', '#f5f5f5'];

const achtergronden = [
  { id: 'racebaan', n: 'Racebaan', svg: () => {
    let s = H.sky('#bfe4ff') + (H.cloudAt ? H.cloudAt(330, 30, 0.45) : '');
    // tribune met publiek en vlaggetjes
    s += `<path d="M20,64 L380,64 L372,52 L28,52Z" fill="#e9eef2" ${H.S2}/><rect x="24" y="64" width="352" height="110" fill="#9aa5b1" ${H.S2}/>`;
    for (let r = 0; r < 4; r++) { s += `<rect x="24" y="${74 + r * 24}" width="352" height="6" fill="#7f8a96"/>`; let rij = ''; for (let x = 34; x < 370; x += 14) rij += `<circle cx="${x + (r % 2) * 7}" cy="${f(88 + r * 24)}" r="5.5" fill="${PUBLIEK[(x / 14 + r * 3) % PUBLIEK.length | 0]}" ${H.S2}/>`; s += D('dans', rij, null, r + 1); }
    for (const x of [60, 160, 260, 350]) s += `<path d="M${x},52 V30" stroke="${OL}" stroke-width="2.5"/>` + D('vlag', `<path d="M${x},30 L${x + 18},35 L${x},40Z" fill="${PUBLIEK[x % 5]}" ${H.S2}/>`, [x, 35], x % 3);
    s += `<rect y="174" width="400" height="20" fill="#7fc65a"/>` + `<rect y="186" width="400" height="10" fill="#d0d6db" ${H.S2}/>`; // gras en hek
    // baan met rood-witte stoepranden en de start/finish
    s += `<rect y="196" width="400" height="104" fill="#55585d"/>` + stoeprand(196) + stoeprand(290);
    s += lijn('M0,212 H400', 3, '#fff') + lijn('M0,284 H400', 3, '#fff');
    s += geblokt(296, 206, 28, 84, 6);
    // brug over de baan met start-finish en startlichten
    s += `<rect x="282" y="104" width="8" height="96" fill="#7f8c8d" ${H.S2}/><rect x="330" y="104" width="8" height="96" fill="#7f8c8d" ${H.S2}/>`;
    s += `<rect x="276" y="96" width="68" height="26" fill="#2b2b33" ${H.S2}/>` + geblokt(278, 98, 64, 8, 2) + delen('lamp', [292, 306, 320, 334].map(x => `<circle cx="${x - 2}" cy="${113}" r="4.5" fill="#e53935" ${H.S2}/>`));
    return s;
  } },
  { id: 'rallyweg', n: 'Rallyweg', svg: () => {
    let s = H.sky('#d8ecff') + `<path d="M0,150 Q90,96 190,140 Q280,90 400,132 L400,210 L0,210Z" fill="#8bbf6a" ${H.S2}/>`;
    const den = (x, g, h, k) => `<rect x="${x - 4}" y="${g - 12}" width="8" height="14" fill="#7a5a3a" ${H.S2}/><path d="M${x},${g - h} L${f(x + h * 0.32)},${g - 10} L${f(x - h * 0.32)},${g - 10}Z" fill="${k}" ${H.S2}/>`;
    for (const [x, g, h] of [[20, 196, 80], [52, 190, 60], [86, 198, 90], [300, 196, 86], [336, 188, 64], [372, 198, 92], [150, 176, 46], [232, 172, 40]]) s += den(x, g, h, h > 70 ? '#2f7d4a' : '#3d9a5b');
    // grindweg met sporen en steentjes
    s += `<rect y="206" width="400" height="94" fill="#c4a27a" ${H.S2}/>` + lijn('M0,236 Q100,230 200,238 Q300,246 400,236', 6, '#a98760') + lijn('M0,272 Q120,266 220,274 Q320,282 400,270', 6, '#a98760');
    for (let i = 0; i < 46; i++) s += `<circle cx="${(i * 89) % 400}" cy="${212 + (i * 37) % 84}" r="${1.5 + (i % 3)}" fill="#8f7454"/>`;
    // paaltjes met lint langs de weg
    for (let x = 30; x < 400; x += 90) s += `<rect x="${x}" y="186" width="5" height="22" fill="#fff" ${H.S2}/>`;
    s += lijn('M32,190 Q77,198 122,190 Q167,198 212,190 Q257,198 302,190 Q347,198 392,190', 3, '#ff8c42');
    // stofwolken
    s += [[60, 226, 26], [92, 214, 20], [330, 250, 30], [362, 236, 22], [300, 262, 18]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#efe0c4" opacity=".75"/>`).join('');
    return s;
  } },
];

// ---------- geluiden (Web Audio, zie sfx.js) ----------
const B = () => SFX.bouw;
// een motor die optrekt: een paar versnellingen omhoog (hoog en fel voor de raceauto, laag en grommend voor de rally)
function motor(o, t, laag, hoog, stappen, vol, ruw) {
  const d = 0.42;
  for (let i = 0; i < stappen; i++) {
    const a = laag * (1 + i * 0.12), b = hoog * (1 + i * 0.1), s = t + i * d;
    B().T(o, s, 'sawtooth', [[0, a], [d, b]], d + 0.02, vol, { a: 0.02, r: 0.04, filt: { f: ruw ? 900 : 2600 } });
    B().T(o, s, 'square', [[0, a / 2], [d, b / 2]], d + 0.02, vol * 0.5, { a: 0.02, r: 0.04, filt: { f: 700 } });
  }
  if (ruw) { B().N(o, t, stappen * d, 0.25, { a: 0.05, filt: { type: 'bandpass', f: 1800, q: 0.7 } }); for (let i = 1; i < stappen; i++) B().N(o, t + i * d - 0.03, 0.12, 0.4, { perc: 1, filt: { type: 'highpass', f: 3000 } }); }
}
const geluiden = {
  racemotor: { n: 'Racemotor', e: '🏎️', d: 1.8, f: (o, t) => motor(o, t, 300, 900, 4, 0.09, false) },
  rallymotor: { n: 'Rallymotor', e: '🚙', d: 1.8, f: (o, t) => motor(o, t, 90, 260, 4, 0.12, true) },
  racebaan: { n: 'Racebaan', e: '🏁', amb: 1, p: 4, f: (o, t) => {
    B().N(o, t, 4.4, 0.08, { a: 1, r: 1, filt: { type: 'bandpass', f: 900, q: 0.5 } }); // publiek in de verte
    const s = t + B().rnd(0.3, 1.6), f0 = B().rnd(700, 900); // een auto komt langs (eerst hoog, dan lager)
    B().T(o, s, 'sawtooth', [[0, f0], [0.6, f0 * 1.05], [1.4, f0 * 0.62]], 1.5, 0.07, { a: 0.5, r: 0.7, filt: { f: 2400 } });
  } },
};

Pakket({
  thema: { id: 'racen', n: 'Racen', e: '🏁' },
  bestaand: ['o:auto'],
  spullen, achtergronden, geluiden,
  themaGeluiden: ['juichen', 'vroem', 'zoef'],
  klank: { 'o:beker': 'juichen', 'o:finishvlag': 'juichen', 'o:raceauto': 'racemotor', 'o:rallyauto': 'rallymotor', 's:racebaan': 'racebaan' },
  woorden: {
    'o:raceauto': 'race raceauto racewagen formule formule1 f1 coureur snel', 'o:rallyauto': 'race rally raceauto modder coureur snel',
    'o:finishvlag': 'vlag finish geblokt race winnen', 'o:beker': 'beker prijs trofee winnen winnaar kampioen race',
    's:racebaan': 'race racebaan circuit tribune publiek start finish', 's:rallyweg': 'race rally weg grind zand stof bos',
  },
});
// De auto's horen ook bij Voertuigen.
Pakket({ thema: { id: 'voertuigen', n: 'Voertuigen', e: '🚗' }, bestaand: ['o:raceauto', 'o:rallyauto', 's:racebaan', 's:rallyweg'] });
})();
