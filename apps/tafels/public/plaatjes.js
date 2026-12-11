// Tafel×Turbo – de tekeningen bij de verhaaltjes. Alles zelf getekend (SVG), geen plaatjes van buiten.
// Bij elke tafel hoort een ding waar je het getal op kunt tellen:
//   1 = ijsje met 1 bol, 2 = monster met 2 ogen, 3 = klavertje met 3 blaadjes, 4 = auto met 4 wielen,
//   5 = hand met 5 vingers, 6 = kever met 6 pootjes, 7 = regenboog met 7 kleuren, 8 = inktvis met 8 armen,
//   9 = bloem met 9 blaadjes, 10 = doos met 10 eieren.
// Plaatjes.svg(tafel, nummer) geeft de tekening; nummer kiest de kleur (elke groep een andere).
'use strict';
const Plaatjes = (() => {
  const INK = '#1b1035';
  const KLEUREN = ['#ff8a2b', '#2de2f5', '#ff3fa4', '#a6f03c', '#ffe14d', '#c084fc', '#ff6b6b', '#5eead4', '#fb923c', '#93c5fd'];
  const kleur = i => KLEUREN[((i % KLEUREN.length) + KLEUREN.length) % KLEUREN.length];
  const g = (vb, inhoud) => `<svg viewBox="${vb}" aria-hidden="true"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${inhoud}</g></svg>`;

  const BOOG = ['#ff3b5c', '#ff8a2b', '#ffe14d', '#3ddc6f', '#2de2f5', '#5b7cfa', '#c084fc']; // i18n-ok: de zeven kleuren van de regenboog
  const T = {
    1: c => g('0 0 52 90', `<path d="M8 36 L26 86 L44 36 Z" fill="#f0b45e"/><path d="M14 46h24M18 58h16" stroke-width="2" fill="none"/>
      <circle cx="26" cy="27" r="20" fill="${c}"/><circle cx="26" cy="7" r="5" fill="#ff3b5c"/>`),
    2: c => g('0 0 76 80', `<path d="M18 14l4-12 8 10M58 14l-4-12-8 10" fill="${c}"/>
      <path d="M8 44C8 14 68 14 68 44L68 70l-10-7-10 8-10-8-10 8-10-8-10 7Z" fill="${c}"/>
      <circle cx="27" cy="38" r="11" fill="#fff"/><circle cx="49" cy="38" r="11" fill="#fff"/>
      <circle cx="29" cy="40" r="5" fill="${INK}"/><circle cx="51" cy="40" r="5" fill="${INK}"/><path d="M30 56q8 6 16 0" fill="none"/>`),
    3: () => g('0 0 80 90', `<path d="M40 50Q44 72 34 86" fill="none" stroke-width="5"/>
      ${[0, 120, 240].map(r => `<path transform="rotate(${r} 40 44)" d="M40 44C26 34 22 16 32 10c5-3 8 1 8 5 0-4 3-8 8-5 10 6 6 24-8 34Z" fill="#3ddc6f"/>`).join('')}
      <circle cx="40" cy="44" r="4" fill="#1f9d48"/>`),
    4: c => g('0 0 64 104', `${[[2, 16], [50, 16], [2, 66], [50, 66]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="22" rx="4" fill="#26263a"/><circle cx="${x + 6}" cy="${y + 11}" r="3" fill="#ffe14d" stroke-width="1.5"/>`).join('')}
      <rect x="9" y="5" width="46" height="94" rx="19" fill="${c}"/>
      <rect x="15" y="27" width="34" height="17" rx="6" fill="#bff3ff"/><rect x="15" y="70" width="34" height="11" rx="5" fill="#bff3ff"/>
      <rect x="28" y="6" width="8" height="92" fill="#fff" opacity=".55" stroke="none"/>
      <circle cx="18" cy="11" r="3" fill="#fff9c4" stroke-width="1.5"/><circle cx="46" cy="11" r="3" fill="#fff9c4" stroke-width="1.5"/>`),
    5: () => g('0 0 84 104', `<g fill="#ff6fbd"><rect x="4" y="50" width="14" height="34" rx="7" transform="rotate(-32 11 67)"/>
      <rect x="17" y="18" width="13" height="50" rx="6.5"/><rect x="31" y="6" width="13" height="60" rx="6.5"/>
      <rect x="45" y="10" width="13" height="58" rx="6.5"/><rect x="59" y="22" width="13" height="48" rx="6.5"/>
      <rect x="15" y="48" width="59" height="50" rx="20"/></g>
      <g fill="#fff" opacity=".8" stroke="none"><circle cx="23.5" cy="25" r="3"/><circle cx="37.5" cy="13" r="3"/><circle cx="51.5" cy="17" r="3"/><circle cx="65.5" cy="29" r="3"/><circle cx="7" cy="56" r="3"/></g>`),
    6: c => g('0 0 90 90', `${[28, 46, 64].map(y => `<path d="M30 ${y}L6 ${y - 8}M60 ${y}L84 ${y - 8}" fill="none" stroke-width="5"/>`).join('')}
      <circle cx="45" cy="18" r="13" fill="${INK}"/><path d="M38 8L32 1M52 8l6-7" fill="none"/>
      <ellipse cx="45" cy="50" rx="27" ry="31" fill="${c}"/><path d="M45 20v60" fill="none"/>
      <g fill="${INK}" stroke="none"><circle cx="33" cy="40" r="5"/><circle cx="57" cy="40" r="5"/><circle cx="31" cy="60" r="5"/><circle cx="59" cy="60" r="5"/></g>
      <g fill="#fff" stroke="none"><circle cx="40" cy="16" r="3"/><circle cx="50" cy="16" r="3"/></g>`),
    7: () => g('0 0 120 76', `${BOOG.map((k, i) => `<path d="M${8 + i * 7} 66a${52 - i * 7} ${52 - i * 7} 0 0 1 ${104 - i * 14} 0" fill="none" stroke="${k}" stroke-width="7" stroke-linecap="butt"/>`).join('')}
      <path d="M4.5 66a55.5 55.5 0 0 1 111 0M56.5 66a3.5 3.5 0 0 1 7 0" fill="none" stroke-width="2.5"/>
      <g fill="#fff"><ellipse cx="14" cy="66" rx="13" ry="8"/><ellipse cx="106" cy="66" rx="13" ry="8"/></g>`),
    8: c => g('0 0 104 96', `${[8, 20, 32, 44, 60, 72, 84, 96].map((x, i) => `<path d="M${30 + i * 6.3} 52Q${x} ${70 + (i % 2) * 6} ${x + (i < 4 ? -3 : 3)} ${88 - (i % 2) * 6}" fill="none" stroke="${INK}" stroke-width="10"/><path d="M${30 + i * 6.3} 52Q${x} ${70 + (i % 2) * 6} ${x + (i < 4 ? -3 : 3)} ${88 - (i % 2) * 6}" fill="none" stroke="${c}" stroke-width="5"/>`).join('')}
      <ellipse cx="52" cy="34" rx="30" ry="29" fill="${c}"/>
      <circle cx="42" cy="34" r="8" fill="#fff"/><circle cx="62" cy="34" r="8" fill="#fff"/>
      <circle cx="43" cy="36" r="3.5" fill="${INK}"/><circle cx="63" cy="36" r="3.5" fill="${INK}"/><path d="M46 48q6 5 12 0" fill="none"/>`),
    9: c => g('0 0 90 90', `${Array.from({ length: 9 }, (_, i) => `<ellipse transform="rotate(${i * 40} 45 45)" cx="45" cy="17" rx="10" ry="16" fill="${c}"/>`).join('')}
      <circle cx="45" cy="45" r="13" fill="#ffe14d"/><path d="M40 47q5 4 10 0" fill="none" stroke-width="2"/>
      <g fill="${INK}" stroke="none"><circle cx="41" cy="42" r="2"/><circle cx="49" cy="42" r="2"/></g>`),
    10: () => g('0 0 150 76', `<rect x="3" y="10" width="144" height="62" rx="12" fill="#d9a066"/><path d="M3 22h144" stroke-width="2.5" fill="none"/>
      ${[0, 1].map(r => [0, 1, 2, 3, 4].map(k => `<ellipse cx="${22 + k * 26.5}" cy="${36 + r * 22}" rx="10" ry="12" fill="#fff8e6"/>`).join('')).join('')}`),
  };
  // Vaste kleur per tafel voor de tegel; plaatjes met een eigen kleur (klaver, hand, doos) letten niet op het nummer.
  const TEGEL = { 1: '#2de2f5', 2: '#a6f03c', 3: '#5eead4', 4: '#ff8a2b', 5: '#ff6fbd', 6: '#ff6b6b', 7: '#93c5fd', 8: '#c084fc', 9: '#fb923c', 10: '#ffe14d' };
  const EIGEN = { 1: '#2de2f5', 2: '#a6f03c', 4: '#ff8a2b', 6: '#ff5a5f', 8: '#c084fc', 9: '#ff6fbd' };
  // Breedte gedeeld door hoogte van elke tekening (uit de viewBox), om ze passend te kunnen maken.
  const verhouding = tafel => { const m = /viewBox="0 0 (\d+) (\d+)"/.exec((T[tafel] || T[1])('#fff')); return m ? m[1] / m[2] : 1; };
  return {
    INK,
    svg: (tafel, nummer) => (T[tafel] || T[1])(nummer == null ? (EIGEN[tafel] || TEGEL[tafel]) : kleur(nummer + tafel)),
    tegel: tafel => TEGEL[tafel] || '#fff',
    verhouding,
    auto: c => T[4](c),
  };
})();
if (typeof module !== 'undefined') module.exports = Plaatjes;
