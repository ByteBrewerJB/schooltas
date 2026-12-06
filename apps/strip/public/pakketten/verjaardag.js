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

// De taart van voren en een beetje van boven: de bovenkant is een ovaal, daar staan de kaarsjes op.
// ongeveer hoe breed een naam wordt (brede letters tellen meer); te breed = in het bordje persen
const breed = (t, g) => [...t].reduce((som, ch) => som + (/[MWmw]/.test(ch) ? 0.9 : /[A-Z0-9]/.test(ch) ? 0.7 : /[il.,' ]/.test(ch) ? 0.32 : 0.58), 0) * g;
const TOP = { cx: 120, cy: 96, rx: 100, ry: 22 };
const opRand = x => TOP.cy + TOP.ry * Math.sqrt(Math.max(0, 1 - ((x - TOP.cx) / TOP.rx) ** 2)); // voorrand van de bovenkant
function taart(c, v) {
  const n = Math.max(1, Math.min(12, parseInt(v.kaarsjes, 10) || 1)), naam = String(v.naam || '').trim();
  let s = `<ellipse cx="120" cy="214" rx="114" ry="14" fill="#fff" ${S(3)}/>`;
  // zijkant van de taart met een laagje slagroom en spikkels
  s += `<path d="M20,96 L20,200 Q120,226 220,200 L220,96Z" fill="#f5c6a5" ${S()}/>`;
  s += `<path d="M20,176 Q120,200 220,176 L220,184 Q120,208 20,184Z" fill="${shade(c, -0.15)}"/>`;
  s += [36, 60, 84, 156, 180, 204].map((x, i) => `<rect x="${x}" y="${f(190 - Math.abs(x - 120) * 0.12 + (i % 2) * 5)}" width="7" height="3" rx="1.5" fill="${KLEUREN[i % KLEUREN.length]}"/>`).join('');
  // glazuur: druppels over de voorrand, dan de bovenkant er overheen
  s += [32, 56, 80, 104, 136, 160, 184, 208].map((x, i) => { const y = opRand(x), l = 10 + (i % 3) * 6; return `<path d="M${x - 9},${f(y - 4)} L${x - 7},${f(y + l - 4)} Q${x},${f(y + l + 5)} ${x + 7},${f(y + l - 4)} L${x + 9},${f(y - 4)}Z" fill="${c}" ${S(3)}/>`; }).join('');
  s += `<ellipse cx="${TOP.cx}" cy="${TOP.cy}" rx="${TOP.rx}" ry="${TOP.ry}" fill="${c}" ${S(3.5)}/><ellipse cx="112" cy="90" rx="62" ry="9" fill="#fff" opacity=".25"/>`;
  // naambordje op de voorkant
  s += `<rect x="40" y="136" width="160" height="38" rx="10" fill="#fffdf4" ${S(3)}/>`;
  if (naam) { const grootte = f(Math.min(26, 210 / Math.max(naam.length, 1))); s += `<text${v.gespiegeld ? ' transform="translate(240 0) scale(-1 1)"' : ''} x="120" y="${f(155 + grootte * 0.36)}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="${grootte}" fill="${shade(c, -0.35)}"${breed(naam, grootte) > 148 ? ' textLength="148" lengthAdjust="spacingAndGlyphs"' : ''}>${xml(naam)}</text>`; }
  else s += [80, 100, 120, 140, 160].map((x, i) => `<circle cx="${x}" cy="155" r="5" fill="${KLEUREN[i]}"/>`).join('');
  // kaarsjes: in één of twee rijen óp de bovenkant (achterste rij eerst), de voet een beetje in het glazuur
  // bij een even aantal schuift de achterste rij een half stapje op, zodat je tussen de voorste door kijkt
  const rijen = n > 6 ? [[Math.floor(n / 2), 88, n % 2 ? 0 : 0.5], [Math.ceil(n / 2), 104, 0]] : [[n, 98, 0]];
  let k = 0;
  for (const [aantal, voet, schuif] of rijen) {
    const half = TOP.rx * Math.sqrt(1 - ((voet - TOP.cy) / TOP.ry) ** 2) - 14, stap = aantal > 1 ? Math.min(30, 2 * half / (aantal - 1)) : 0;
    for (let i = 0; i < aantal; i++, k++) {
      const x = TOP.cx + (i - (aantal - 1) / 2 + schuif) * Math.min(stap, 26), h = 30, top = voet - h, kleur = KLEUREN[k % KLEUREN.length];
      s += `<ellipse cx="${f(x)}" cy="${voet}" rx="8" ry="3" fill="${shade(c, -0.2)}"/>`;
      s += `<path d="M${f(x - 5)},${top} L${f(x - 5)},${voet} Q${f(x)},${voet + 2} ${f(x + 5)},${voet} L${f(x + 5)},${top}Z" fill="${kleur}" ${S(2.5)}/><path d="M${f(x - 5)},${top + 8} L${f(x + 5)},${top + 4} M${f(x - 5)},${top + 18} L${f(x + 5)},${top + 14}" stroke="#fff" stroke-width="2.5"/>`;
      s += `<path d="M${f(x)},${top} V${top - 5}" stroke="${OL}" stroke-width="2" stroke-linecap="round"/>`;
      s += v.vlam === 'uit'
        ? `<path d="M${f(x)},${top - 6} Q${f(x - 6)},${top - 14} ${f(x)},${top - 20} Q${f(x + 6)},${top - 26} ${f(x)},${top - 32}" fill="none" stroke="#b0b7c3" stroke-width="2.5" stroke-linecap="round"/>`
        : (H.D || ((n, t) => t))('vlam', `<circle cx="${f(x)}" cy="${top - 12}" r="9" fill="#fff59d" opacity=".5"/><path d="M${f(x)},${top - 22} Q${f(x + 7)},${top - 12} ${f(x + 3)},${top - 6} Q${f(x)},${top - 3} ${f(x - 3)},${top - 6} Q${f(x - 7)},${top - 12} ${f(x)},${top - 22}Z" fill="#ffb020" ${S(2)}/>`, null, k % 4);
    }
  }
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
