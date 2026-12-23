// Knikkerbaan – het bord van de ruimte (fase 3): wat er anders is dan in de Werkplaats. werkbord.js doet het gewone werk;
// hier staan de laatjes, de vier werelden, het langzame lopen, de lichtstralen, de roepjes ("Boe!") en de geluiden.
// De natuurkunde staat in ruimte.js, de tekeningen in ruimteteken.js en heelal.js, de maanbasis in basis.js.
'use strict';
const LICHT = new Set(['laser', 'spiegel', 'paneel']); // die draaien met een klik naar recht of precies schuin
const FASE2 = 30, FASE3 = 50, WERELDEN = Object.keys(Heelal.WERELD);
const RUIMTEDOOS = { // bij vrij bouwen, in vijf laatjes
  rollen: ['plank', 'bocht', 'band', 'veer', 'lus', 'buis', 'wip', 'katrol', 'molen'],
  machines: ['domino', 'kanon', 'wind', 'magneet', 'cactus', 'bel', 'knop', 'luik', 'raket', 'lamp'],
  licht: ['laser', 'spiegel', 'kristal', 'paneel', 'ijs', 'vriend'],
  ruimte: ['poort', 'planeet', 'turbo', 'omkeer', 'bubbel', 'ufo', 'kussen', 'vuurwerk'],
  ballen: ['knikker', 'kogel', 'stuiter', 'robot', 'koe', 'ballon', 'post', 'emmer', 'egel'],
};
const LAICOON = { rollen: 'wip', machines: 'kanon', ballen: 'kogel', licht: 'laser', ruimte: 'planeet' };
const ruimteVan = id => WERELDEN[Math.floor((id - FASE2 - 1) / 5)] || 'heelal';
const vriendVan = id => id - FASE2 - 1;                            // opdracht 31 redt vriendje 0
const faseVan = id => (id > FASE3 ? 4 : id > FASE2 ? 3 : id > FASE1 ? 2 : 1);
const faseBegin = nr => [0, FASE1, FASE2, FASE3][nr - 1], faseEind = nr => [FASE1, FASE2, FASE3, Levels.length][nr - 1];
let traag = false;

// Een nieuw onderdeel dat alleen in de ruimte bestaat
function ruimteStuk(soort, x, y) {
  const s = { s: soort, x, y }, tel = V.stukken.filter(q => q.s === soort).length;
  if (WERKDRAAI[soort]) s.h = { spiegel: 45, omkeer: -90 }[soort] || 0;
  if (soort === 'ufo') s.f = 1;
  if (soort === 'vriend') s.n = tel % 20;
  if (['paneel', 'omkeer', 'vuurwerk'].includes(soort)) s.k = 0;
  if (soort === 'poort') { s.k = 0; while (s.k < 3 && V.stukken.filter(q => q.s === 'poort' && q.k === s.k).length > 1) s.k++; }
  return s;
}
// Tikken op het kleurrondje. Een vriendje zit in een stolp, een kooi (vier kleuren) of in het ijs; in een ijsblok zit iets, of niets.
function ruimteKleur(s) {
  if (s.s === 'vriend') { if (s.b) delete s.b; else if (s.k === 3) { delete s.k; s.b = 'ijs'; } else s.k = s.k === undefined ? 0 : s.k + 1; return true; }
  if (s.s === 'ijs') { const rij = !s.b && telBallen(V.stukken) >= MAX_BALLEN ? [undefined] : [undefined, 'knikker', 'kogel', 'koe', 'robot'], n = rij[(rij.indexOf(s.b) + 1) % rij.length]; if (n) s.b = n; else delete s.b; return true; }
  return false;
}
function naarWereld(w) {
  V.wereld = w; stopRit(); zetBos(w); Geluid.poort(); $('#wereld').innerHTML = wereldIcoon(w);
  if (!STIL) $('#bos').animate([{ opacity: .2 }, { opacity: 1 }], 500);
}
function kiesWereld() {
  onthoud();
  naarWereld(WERELDEN[(WERELDEN.indexOf(V.wereld) + 1) % WERELDEN.length]);
  zegt(tr('knikker.ruimte.wereld.' + V.wereld + '.uitleg'), 'blij'); veranderd();
}
// De dobbelsteen: een grappige machine die al klaar is. Wat er lag komt met het pijltje terug (ook de wereld, zie stand()).
let worp = Math.floor(Math.random() * Verras.length);
function verrasMij() {
  const m = Verras[worp++ % Verras.length]; onthoud();
  V.stukken = kopie(m.stukken); V.sel = null; V.spoor = []; naarWereld(m.wereld); $('#verras').animate([{ transform: 'none' }, { transform: 'rotate(360deg)' }], STIL ? 0 : 450);
  zegt(tr('knikker.ruimte.verras.' + m.naam), 'blij'); veranderd();
}
const wereldIcoon = w => { const c = Heelal.WERELD[w].planeet; return `<svg viewBox="-22 -22 44 44" width="30" height="30" aria-hidden="true"><circle r="13" fill="${c[0]}" stroke="${Teken.INK}" stroke-width="3"/><circle cx="-5" cy="-5" r="3.500" fill="${c[2]}"/><path d="M-20 5Q0 14 20 -5" fill="none" stroke="${Teken.INK}" stroke-width="5" stroke-linecap="round"/><path d="M-20 5Q0 14 20 -5" fill="none" stroke="#ffd23f" stroke-width="2.200" stroke-linecap="round"/></svg>`; };
function zetTraag() { traag = !traag; const k = $('#traag'); k.setAttribute('aria-pressed', traag); Geluid.klik(); }

/* ---------- licht ---------- */
const MUREN = [[-200, Werk.H, 1800, Werk.H], [-200, -40, 1800, -40], [-40, -400, -40, 1100], [Werk.B + 40, -400, Werk.B + 40, 1100]].map(([x1, y1, x2, y2]) => ({ t: 'lijn', x1, y1, x2, y2, d: 40 }));
// Ook als er niets loopt zie je de lichtstralen: dan kun je mikken.
function ruimteLicht() {
  const g = $('#lLicht'); if (!g) return;
  if (V.rit) { RuimteTeken.zetLicht(g, V.rit.ruimte.stralen); return; }
  const st = alles(), vast = [...MUREN, ...st.flatMap((s, i) => (['wip', 'domino', 'katrol', 'molen'].includes(s.s) ? [] : Werk.vormen(s, i)))];
  const ballen = st.filter(s => s.s === 'bal').map(s => ({ x: s.x, y: s.y, r: Werk.BAL[s.b].r }));
  RuimteTeken.zetLicht(g, Ruimte.voorbeeld({ stukken: st, vast, ballen }).stralen);
}
function ruimteBeweeg(r) {
  RuimteTeken.beweeg(werkGroepen, r.ruimte); ruimteLicht();
  // De vriendjes kijken naar de snelste bal.
  let kijk = null; for (const b of r.ballen) if (!kijk || Math.hypot(b.vx, b.vy) > Math.hypot(kijk.vx, kijk.vy)) kijk = b;
  if (kijk) alles().forEach((s, i) => { if (s.s !== 'vriend') return; const dx = kijk.x - s.x, dy = kijk.y - s.y + 50, l = Math.hypot(dx, dy) || 1; werkGroepen(i).forEach(g => g.querySelectorAll('.oog').forEach(o => o.setAttribute('transform', `translate(${Teken.f(2.6 * dx / l)} ${Teken.f(2.6 * dy / l)})`))); });
}
// Hoe een bal in de ruimte op het scherm staat: een robotje staat met zijn voeten naar waar alles heen valt, en soms zit er een bel omheen.
function ruimteBal(b, r) {
  if (b.b !== 'robot') return '';
  const v = r.ruimte.val, h = b.bubbel || b.in ? Math.sin(r.tijd * 3) * 24 : v.x || v.y ? Math.atan2(v.y, v.x) * 180 / Math.PI - 90 : 0;
  return ` rotate(${Teken.f(h)}) scale(${b.kant} 1)`;
}

/* ---------- roepjes: kleine tekstballonnetjes op het bord ---------- */
function roep(wat, x, y, kans = 1) {
  if (Math.random() > kans || !V || !(V.wereld || V.eiland)) return;
  const keus = (V.eiland ? tr('knikker.eiland.roep.' + wat) : tr('knikker.ruimte.roep.' + wat)).split('|'); roepTekst(keus[Math.floor(Math.random() * keus.length)].trim(), x, y);
}
function roepTekst(tekst, x, y) {
  const laag = $('#lRoep'), F = veld(); if (!laag) return;
  if (laag.childElementCount > 3) laag.firstChild.remove();
  const b = tekst.length * 9.5 + 26, px = klem(x, b + 10, F.B - b - 10), py = klem(y - 78, 60, F.GROND - 70), g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('transform', `translate(${Teken.f(px)} ${Teken.f(py)})`);
  g.innerHTML = `<g class="roep"><path d="M${-b} -30Q${-b} -42 ${-b + 14} -42H${b - 14}Q${b} -42 ${b} -30V4Q${b} 16 ${b - 14} 16H16L0 38L-10 16H${-b + 14}Q${-b} 16 ${-b} 4Z"/><text y="-2">${esc(tekst)}</text></g>`;
  laag.append(g); setTimeout(() => g.remove(), traag ? 2400 : 1500);
}

/* ---------- wat er gebeurt als de machine loopt ---------- */
function ruimteGebeurt(wat, g) {
  const s = alles()[g.nr], schud = (k, o, t) => { if (!STIL) werkGroepen(g.nr).forEach(q => q.querySelectorAll(k).forEach(d => d.animate(o, t))); }, straks = () => setTimeout(() => { if (V && V.rit) werkKlassen(); });
  switch (wat) {
    case 'laadt': Geluid.laadt(); break;
    case 'sis': Geluid.sis(); straks(); break;
    case 'gesmolten': Geluid.smelt(); spat(g.x, g.y, 22, '#a5e2ff'); roep('smelt', g.x, g.y); straks(); break;
    case 'vrij': Geluid.stem(s.n || 0); Geluid.vrij(); spat(g.x, g.y - 60, 26, '#ffe14d', 'ster'); if (s.k === undefined && s.b !== 'ijs') { Geluid.glas(); spat(g.x, g.y - 60, 20, '#e8faff'); } roep('vrij', g.x, g.y - 90); straks(); break;
    case 'plop': Geluid.plop(); spat(g.x, g.y, 14, '#fff'); roep('plop', g.x, g.y); break;
    case 'blaas': Geluid.blaas(); schud('.sop', [{ transform: 'none' }, { transform: 'scale(1.35)' }, { transform: 'none' }], 600); break;
    case 'bubbel': Geluid.bubbel(); spat(g.x, g.y, 8, '#dff6ff'); break;
    case 'poortin': Geluid.poort(); spat(g.x, g.y, 10, WerkTeken.KLEUREN[(s.k || 0) % 4].l); schud('.poort', [{ opacity: 1 }, { opacity: .3 }, { opacity: 1 }], 300); break;
    case 'poortuit': spat(g.x, g.y, 14, WerkTeken.KLEUREN[(s.k || 0) % 4].l); roep('poort', g.x, g.y, .4); break;
    case 'turbo': Geluid.turbo(); spat(g.x, g.y, 14, '#ffe14d'); break;
    case 'omkeer': Geluid.omkeer(); if (!STIL) $('#veld').animate([{ transform: 'none' }, { transform: 'rotate(1.2deg)' }, { transform: 'rotate(-1.2deg)' }, { transform: 'none' }], 500); schud('.grotepijl', [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], 500); roep('omkeer', g.x, g.y); break;
    case 'ufo': Geluid.ufo(); roep(g.b === 'koe' ? 'ufokoe' : g.b === 'robot' ? 'uforobot' : 'ufo', g.x, g.y); straks(); break;
    case 'ufolos': Geluid.plop(); roep('ufolos', g.x, g.y, .7); straks(); break;
    case 'scheet': Geluid.scheet(); roep('scheet', s.x, s.y); for (let i = 0; i < 3; i++) setTimeout(() => { if (V) pof(s.x - 60 + i * 30, s.y - 10, '#c9f56f'); }, i * 70); schud('.kussen', [{ transform: 'none' }, { transform: 'scale(1.16,.5)' }, { transform: 'scale(.94,1.2)' }, { transform: 'none' }], 420); break;
    case 'draai': Geluid.bliep(); roep('robot', g.x, g.y, .5); break;
    case 'vuurwerk': Geluid.vuurwerk(); roep('vuurwerk', g.x, g.y - 60); vuurpijlen(g.x, g.y); straks(); break;
    default: return false;
  }
  return true;
}
function vuurpijlen(x, y) {
  if (STIL) return;
  for (let j = 0; j < 4; j++) setTimeout(() => {
    const px = klem(x + (Math.random() - .5) * 420, 60, Werk.B - 60), py = klem(y - 220 - Math.random() * 240, 60, 900), kleur = Teken.TONEN[(j * 2 + 1) % 6];
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, v = i % 2 ? 330 : 210; vonken.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160, t: 0, duur: .9, r: 5.5, kleur: i % 3 ? kleur : '#fff', vorm: i % 4 ? 'stip' : 'ster', a }); }
    draai();
  }, 120 + j * 230);
}

/* ---------- de sterrenkaart ---------- */
function sterrenKaart() {
  const plaats = O.open - FASE2 - 1;
  const planeten = WERELDEN.map((w, i) => { const [x, y] = Heelal.PLANETEN[i]; return `<button class="planeet" data-wereld="${w}" style="left:${x / 10}%;top:${y / 6.4}%"><span>${esc(tr('knikker.ruimte.wereld.' + w + '.naam'))}</span></button>`; }).join('');
  return Heelal.kaart(plaats, STIL) + planeten;
}
const ruimtePlek = l => { const [x, y] = Heelal.plek(l.id - FASE2 - 1); return `left:${Teken.f(x / 10)}%;top:${Teken.f(y / 6.4)}%;order:${2 + 2 * Math.floor((l.id - FASE2 - 1) / 5)}`; };
const vriendPlaatje = (n, hoed) => `<svg class="vriendje" viewBox="-60 -126 120 134" aria-hidden="true">${RuimteTeken.vriend(n, { hoed })}</svg>`;
const ruimteSterren = () => Levels.filter(l => l.id > FASE2 && l.id <= FASE3).reduce((a, l) => a + (O.sterren[l.id] || 0), 0);
