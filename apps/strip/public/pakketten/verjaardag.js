// Verjaardagstaart: met een naam erop (zelf typen), 1 tot 12 kaarsjes, aan of uitgeblazen. Bij Eten en Spelen.
// De naam is een tekst-optie (tekst: { k, n, max } bij het spul, zie art.js en docs/apps/stripmaker.md).
(function () {
'use strict';
const ART_ = window.ART || {}, OL = ART_.OL || '#2b2536', shade = ART_.shade || (c => c), f = ART_.f || (n => n);
const H = ART_.hulp || {};
const S = (w = 3.5) => H.S ? H.S(w) : '';
const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const AANTAL = Array.from({ length: 12 }, (_, i) => String(i + 1));
const KLEUREN = ['#5ab4f0', '#ffd23f', '#7ed957', '#ff6fae', '#b388ff', '#ff9f43'];

function taart(c, v) {
  const n = Math.max(1, Math.min(12, parseInt(v.kaarsjes, 10) || 1)), naam = String(v.naam || '').trim();
  let s = `<ellipse cx="120" cy="222" rx="112" ry="10" fill="#fff" ${S(3)}/>`;
  // de taart: onderkant, glazuur met druppels en een rand met slagroom
  s += `<rect x="20" y="96" width="200" height="120" rx="12" fill="#f5c6a5" ${S()}/><rect x="20" y="160" width="200" height="10" fill="${shade(c, -0.15)}"/>`;
  s += `<path d="M20,110 Q20,92 38,92 L202,92 Q220,92 220,110 Q212,128 202,114 Q192,132 180,114 Q168,130 156,114 Q144,132 132,114 Q120,130 108,114 Q96,132 84,114 Q72,130 60,114 Q48,132 38,114 Q28,128 20,110Z" fill="${c}" ${S(3)}/>`;
  s += [40, 72, 104, 136, 168, 200].map(x => `<circle cx="${x}" cy="94" r="7" fill="#fff" ${S(2)}/>`).join('') + [32, 64, 96, 128, 160, 192, 210].map((x, i) => `<rect x="${x}" y="${190 + (i % 2) * 6}" width="7" height="3" rx="1.5" fill="${KLEUREN[i % KLEUREN.length]}"/>`).join('');
  // naambordje
  s += `<rect x="40" y="128" width="160" height="40" rx="10" fill="#fffdf4" ${S(3)}/>`;
  if (naam) { const grootte = f(Math.min(26, 210 / Math.max(naam.length, 1))); s += `<text x="120" y="${f(148 + grootte * 0.36)}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="${grootte}" fill="${shade(c, -0.35)}">${xml(naam)}</text>`; }
  else s += [80, 100, 120, 140, 160].map((x, i) => `<circle cx="${x}" cy="148" r="5" fill="${KLEUREN[i]}"/>`).join('');
  // kaarsjes, eerlijk verdeeld over de bovenkant (twee rijen als het er veel zijn)
  const rijen = n > 6 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n];
  let k = 0;
  rijen.forEach((aantal, r) => {
    for (let i = 0; i < aantal; i++, k++) {
      const x = 120 + (i - (aantal - 1) / 2) * Math.min(30, 170 / Math.max(aantal - 1, 1)) + (r ? 10 : 0), y = r ? 86 : 78, h = r ? 28 : 34;
      const kleur = KLEUREN[k % KLEUREN.length];
      s += `<rect x="${f(x - 5)}" y="${y - h}" width="10" height="${h}" rx="3" fill="${kleur}" ${S(2.5)}/><path d="M${f(x - 5)},${y - h + 8} L${f(x + 5)},${y - h + 4} M${f(x - 5)},${y - h + 18} L${f(x + 5)},${y - h + 14}" stroke="#fff" stroke-width="2.5"/>`;
      s += `<path d="M${f(x)},${y - h} V${y - h - 5}" stroke="${OL}" stroke-width="2" stroke-linecap="round"/>`;
      s += v.vlam === 'uit'
        ? `<path d="M${f(x)},${y - h - 6} Q${f(x - 6)},${y - h - 14} ${f(x)},${y - h - 20} Q${f(x + 6)},${y - h - 26} ${f(x)},${y - h - 32}" fill="none" stroke="#b0b7c3" stroke-width="2.5" stroke-linecap="round"/>`
        : `<circle cx="${f(x)}" cy="${y - h - 12}" r="9" fill="#fff59d" opacity=".5"/><path d="M${f(x)},${y - h - 22} Q${f(x + 7)},${y - h - 12} ${f(x + 3)},${y - h - 6} Q${f(x)},${y - h - 3} ${f(x - 3)},${y - h - 6} Q${f(x - 7)},${y - h - 12} ${f(x)},${y - h - 22}Z" fill="#ffb020" ${S(2)}/>`;
    }
  });
  return s;
}

const spullen = [
  { id: 'verjaardagstaart', n: 'Verjaardagstaart', vb: [240, 232], k: 0.36, c: '#ff9ecd',
    opts: [['kaarsjes', 'Hoeveel kaarsjes?', AANTAL.map(a => [a, a])], ['vlam', 'Kaarsjes', [['aan', 'Aan'], ['uit', 'Uitgeblazen']]]],
    tekst: { k: 'naam', n: 'Naam op de taart', max: 14 },
    svg: (c, v = {}) => taart(c, v) },
];

Pakket({
  thema: { id: 'eten', n: 'Eten', e: '🍎' },
  spullen,
  klank: { 'o:verjaardagstaart': opt => opt.vlam === 'uit' ? 'juichen' : 'tada' },
  woorden: { 'o:verjaardagstaart': 'taart verjaardag jarig kaarsjes kaarsen feest naam gebak' },
});
Pakket({ thema: { id: 'spelen', n: 'Spelen', e: '⚽' }, bestaand: ['o:verjaardagstaart'] });
})();
