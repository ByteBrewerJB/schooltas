// Raadsels – tekeningen (SVG): lucifers, muntjes, vormen, stippen en getallen. Alles zelf getekend.
'use strict';
const Teken = (() => {
  const KLEUR = { rood: '#ff5a5f', blauw: '#3a86ff', geel: '#ffbe0b', groen: '#2ecc71', paars: '#9b5de5', oranje: '#ff8c42' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- lucifers ----------
  // Een cijfer is 60 breed en 110 hoog; plekken a t/m g zoals op een digitale klok.
  const SEG = { a: [8, 0, 52, 0], b: [60, 8, 60, 52], c: [60, 58, 60, 102], d: [8, 110, 52, 110], e: [0, 58, 0, 102], f: [0, 8, 0, 52], g: [8, 55, 52, 55] };
  const OP = { h: [10, 55, 70, 55], v: [40, 25, 40, 85] };
  const BREED = { c: 92, o: 100, '=': 100 };
  const BOVEN = 30;
  // Waar ligt elke plek? -> { id: [x1, y1, x2, y2] }, plus waar elk teken begint.
  function lucPlekken(tokens) {
    const plekken = {}, vakken = []; let x = 0;
    tokens.forEach((t, i) => {
      vakken.push({ x, w: t === 'c' ? 60 : 80, t });
      if (t === 'c') for (const [s, [x1, y1, x2, y2]] of Object.entries(SEG)) plekken[i + ':' + s] = [x + x1, BOVEN + y1, x + x2, BOVEN + y2];
      if (t === 'o') for (const [s, [x1, y1, x2, y2]] of Object.entries(OP)) plekken[i + ':' + s] = [x + x1, BOVEN + y1, x + x2, BOVEN + y2];
      x += BREED[t];
    });
    const laatste = vakken[vakken.length - 1];
    return { plekken, vakken, breed: laatste.x + laatste.w };
  }
  function lucifer(x1, y1, x2, y2, extra = '') {
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return `<g transform="translate(${x1},${y1}) rotate(${a})" ${extra}>
      <rect x="-3" y="-5" width="${L + 6}" height="10" rx="4" fill="#f2c27b" stroke="#c98c3a" stroke-width="1.5"/>
      <rect x="-2" y="-2.5" width="${L + 4}" height="2.5" rx="1" fill="#fff" opacity=".35"/>
      <ellipse cx="${L + 2}" cy="0" rx="8" ry="7.5" fill="#e0453a" stroke="#a52a22" stroke-width="1.5"/>
      <circle cx="${L + 4}" cy="-2.5" r="2.2" fill="#fff" opacity=".5"/></g>`;
  }
  const isgelijk = x => `<g>${lucifer(x + 10, BOVEN + 42, x + 70, BOVEN + 42)}${lucifer(x + 10, BOVEN + 68, x + 70, BOVEN + 68)}</g>`;

  // ---------- muntjes ----------
  function roosterPunt(rooster, x, y) {
    return rooster === 'hex' ? [x * 48 + 48, y * 84 + 48] : [x * 92 + 48, y * 92 + 48];
  }
  function munt(stijl, cx, cy, extra = '') {
    if (stijl === 'kruis') return `<g transform="translate(${cx},${cy})" ${extra}><rect x="-38" y="-38" width="76" height="76" rx="16" fill="#ff5a5f" stroke="#c9303a" stroke-width="3"/>
      <path d="M-18-18 18 18M18-18-18 18" stroke="#fff" stroke-width="11" stroke-linecap="round"/><rect x="-34" y="-34" width="68" height="20" rx="10" fill="#fff" opacity=".18"/></g>`;
    return `<g transform="translate(${cx},${cy})" ${extra}><circle r="39" fill="#e8a317"/><circle r="39" fill="url(#muntGlans)"/>
      <circle r="29" fill="none" stroke="#b8790d" stroke-width="3"/><path d="M0-17 5-5 18-5 8 3 12 16 0 8-12 16-8 3-18-5-5-5Z" fill="#a06508" opacity=".85"/></g>`;
  }
  const muntDefs = '<defs><radialGradient id="muntGlans" cx=".35" cy=".3"><stop offset="0" stop-color="#fff6c2"/><stop offset=".5" stop-color="#f7c331" stop-opacity=".6"/><stop offset="1" stop-color="#c47f0c" stop-opacity=".9"/></radialGradient></defs>';

  // ---------- vormen en getallen ----------
  function vorm(item) {
    if (!item) return '';
    if (item.e && /^\d+$/.test(item.e)) return `<text x="50" y="56" text-anchor="middle" dominant-baseline="middle" font-size="64" class="getal">${esc(item.e)}</text>`;
    if (item.e) return `<text x="50" y="54" text-anchor="middle" dominant-baseline="middle" font-size="70" class="emoji">${esc(item.e)}</text>`;
    if (item.n != null) return `<text x="50" y="56" text-anchor="middle" dominant-baseline="middle" font-size="${String(item.n).length > 2 ? 46 : 60}" class="getal">${esc(item.n)}</text>`;
    const k = KLEUR[item.k] || '#888';
    if (item.s != null) {
      const P = { 1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]],
        5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]] }[item.s] || [];
      return `<rect x="8" y="8" width="84" height="84" rx="18" fill="#fff" stroke="#d8d2ee" stroke-width="4"/>${P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${k}"/>`).join('')}`;
    }
    const r = item.r || 0;
    const v = {
      cirkel: `<circle cx="50" cy="50" r="38" fill="${k}"/>`,
      vierkant: `<rect x="14" y="14" width="72" height="72" rx="12" fill="${k}"/>`,
      driehoek: `<path d="M50 10 90 84H10Z" fill="${k}" stroke="${k}" stroke-width="6" stroke-linejoin="round"/>`,
      ster: `<path d="M50 8 61 37 92 38 67 57 76 88 50 70 24 88 33 57 8 38 39 37Z" fill="${k}" stroke="${k}" stroke-width="4" stroke-linejoin="round"/>`,
      hart: `<path d="M50 86C20 64 8 48 12 32 16 16 38 12 50 30 62 12 84 16 88 32 92 48 80 64 50 86Z" fill="${k}"/>`,
      ruit: `<path d="M50 8 88 50 50 92 12 50Z" fill="${k}" stroke="${k}" stroke-width="4" stroke-linejoin="round"/>`,
      pijl: `<g transform="rotate(${r} 50 50)"><path d="M50 10 84 46H62V88H38V46H16Z" fill="${k}" stroke="${k}" stroke-width="5" stroke-linejoin="round"/></g>`,
    }[item.v] || '';
    return v + '<ellipse cx="38" cy="32" rx="12" ry="7" fill="#fff" opacity=".25"/>';
  }
  const item = (it, maat = 84) => `<svg viewBox="0 0 100 100" width="${maat}" height="${maat}" aria-hidden="true">${vorm(it)}</svg>`;

  return { KLEUR, SEG, lucPlekken, lucifer, isgelijk, roosterPunt, munt, muntDefs, item, esc };
})();
