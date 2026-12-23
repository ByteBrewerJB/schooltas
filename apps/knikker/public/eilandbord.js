// Knikkerbaan – het bord van het Vulkaaneiland (fase 4): wat er anders is dan in de Werkplaats. werkbord.js doet het gewone
// werk; hier staan de laatjes, de mallen, de camera van het grote bord, de hints (alleen een plek, nooit een onderdeel),
// wat je ontdekt voor het uitvindersboek, de roepjes en de geluiden. De andere schermen staan in eilandschermen.js.
// V.eiland = 1: het gewone bord, 2: het grote bord van het Drakennest. V.kijk = waar de camera naar kijkt.
'use strict';
const KAMERS = Object.keys(EilandDecor.KAMER); // vijf opdrachten per kamer
const EILANDDOOS = { // bij vrij bouwen, in negen laatjes
  rollen: ['plank', 'bocht', 'band', 'veer', 'lus', 'buis', 'wip', 'katrol', 'molen'],
  machines: ['domino', 'kanon', 'wind', 'magneet', 'cactus', 'bel', 'knop', 'luik'],
  water: ['kraan', 'bak', 'rad', 'sluis', 'geiser'],
  vuur: ['lavabak', 'gietoven', 'niesdraakje', 'vriesblazer', 'muur'],
  stoom: ['ketel', 'zuiger', 'fluit', 'mandje'],
  kracht: ['tandwielen', 'takel', 'sloopkogel', 'grijper', 'katapult'],
  slim: ['dynamo', 'stroomplaat', 'samenslot', 'wissel', 'teller', 'zandloper', 'weegschaal', 'sorteerder', 'kopieer'],
  stoffen: [...Eiland.STOFFEN],
  ballen: ['ballon', 'post', 'emmer', 'raket', 'lamp', 'egel'],
};
const EILANDLA = { rollen: 'wip', machines: 'kanon', water: 'bak', vuur: 'niesdraakje', stoom: 'ketel', kracht: 'tandwielen', slim: 'wissel', stoffen: 'goud', ballen: 'emmer' };
const EILANDKANT = new Set(['kraan', 'bak', 'lavabak', 'gietoven', 'niesdraakje', 'vriesblazer', 'takel', 'sloopkogel', 'grijper', 'katapult', 'wissel', 'kopieer', 'tandwielen']); // die kun je omkeren
const EILANDSTAND = new Set(['gietoven', 'sorteerder', 'teller', 'weegschaal', 'samenslot', 'bak']); // die kun je bij vrij bouwen anders zetten
const EILANDVELD = Object.fromEntries([1, 2].map(n => [n, { ...Werk.maat(n), punten: Werk.punten, afstand: Werk.afstand }]));
const STOFKLEUR = { hout: '#e2a05a', ijsbal: '#9fe0ff', spons: '#ffd95e', klei: '#cf7b58', steen: '#a79eb4', goud: '#ffc928', hart: '#ff5a6e' };
const groot = () => !!V && V.eiland === 2;
const eilandBordje = nr => { const C = EilandDecor.KAMER[nr === 2 ? 'nest' : 'smelt']; return [C.zand[0], C.zand[2], '#7a6480']; };
const kamerNr = id => Math.floor((id - FASE3 - 1) / 5);

/* ---------- onderdelen ---------- */
function eilandStuk(soort, x, y) {
  if (soort.startsWith('mal_')) return { s: 'mal', x, y, m: soort.slice(4) };
  const s = { s: soort, x, y };
  if (EILANDKANT.has(soort)) s.f = 1;
  if (WERKDRAAI[soort]) s.h = 0;
  if (WERKKLEUR.has(soort) && !ALTIJD.has(soort)) s.k = 0;
  if (soort === 'teller') s.n = 3;
  if (soort === 'weegschaal') s.n = 1;
  if (soort === 'samenslot') s.ks = [0, 1];
  if (V.vrij && (soort === 'gietoven' || soort === 'sorteerder')) s.m = 'goud';
  return s;
}
// Het rondje om iets anders te zetten: een andere mal, een ander getal, meer lampjes, of een bak die al vol is.
function eilandStand(s) {
  if (s.s === 'bak') { if (s.vol) delete s.vol; else s.vol = 1; } else if (s.s === 'teller') s.n = s.n >= 6 ? 2 : s.n + 1;
  else if (s.s === 'weegschaal') s.n = s.n >= 4 ? 1 : (s.n || 1) + 1;
  else if (s.s === 'samenslot') s.ks = [0, 1, 2, 3].slice(0, s.ks.length % 4 + 1);
  else s.m = Eiland.STOFFEN[(Eiland.STOFFEN.indexOf(s.m) + 1) % Eiland.STOFFEN.length];
}
const standTeken = s => (s.m ? `<g transform="scale(.56)">${EilandTeken.bol(s.m)}</g>` : s.s === 'bak' ? '<path d="M0 -10Q9 2 5 7Q0 12 -5 7Q-9 2 0 -10Z" style="fill:#7fdcf5" stroke-width="2.6"/>' : '<path d="M-7 0H7M0 -7V7" stroke-width="4"/>');
// Een mal klikt vast in het raampje van een oven of een sorteerder.
function malKlik(s) {
  let best = null; const ver = Math.max(70, 34 / K.s), st = alles();
  for (const q of st) { const v = Eiland.venster(q); if (!v || st.some(m => m !== s && m.s === 'mal' && Math.hypot(m.x - v[0], m.y - v[1]) < 5)) continue; const d = Math.hypot(s.x - v[0], s.y - v[1]); if (d < ver && (!best || d < best.d)) best = { d, dx: v[0] - s.x, dy: v[1] - s.y }; }
  return best;
}

// Welke mal zit er in deze oven of sorteerder? Die schuift mee als je de machine verzet.
// Wie op een mal tikt in plaats van te slepen: dan klikt hij in het eerste raampje dat nog leeg is.
function malNeer(s) { const leeg = V.vast.concat(V.stukken).filter(o => !o.m && Eiland.venster(o) && !malVan(o)).map(Eiland.venster).sort((a, b) => a[0] - b[0])[0]; if (leeg) [s.x, s.y] = leeg; }
function malVan(s) { const v = Eiland.venster(s); return v && V.stukken.find(m => m.s === 'mal' && Math.hypot(m.x - v[0], m.y - v[1]) < 5); }

/* ---------- tekenen ---------- */
const eilandDecor = naam => (naam === 'vulkaan' ? EilandDecor.lucht : EilandDecor.bord(+naam.slice(-1), naam.split('-')[1])); // vulkaan, of grot-<kamer>-<bord>
const doelIcoon = s => (s.s === 'draak' ? `<svg class="ding" viewBox="30 -14 310 244" aria-hidden="true"><g class="e-draak e-op">${[19, 17, 18, 20, 21].map(i => EilandDecor.DELEN[i][1]).join('')}</g></svg>` : s.s === 'samenslot' ? WerkTeken.icoon('samenslot', { ks: s.ks, t: s.t }) : null);
const gloeit = b => !!V.rit && b.gloei > V.rit.tijd;
const eilandBalStand = b => (b.nat ? 'n' : '') + (gloeit(b) ? 'g' : '');
function eilandKlassen(r) { V.vast.concat(V.stukken).forEach((s, i) => { if (Eiland.eigen.has(s.s)) { const k = werkKlas(s, i); werkGroepen(i).forEach(g => { if (g.eklas !== k) { g.eklas = k; g.setAttribute('class', k); } }); } }); if (r) EilandTeken.zetWater($('#lWater'), r.eiland.stralen); }
function eilandBeweeg(r, dt) { EilandTeken.beweeg(werkGroepen, r, alles()); eilandKlassen(r); if (groot()) { if (dt) volgCamera(r, dt); miniBallen(r); } }

/* ---------- de camera: op het grote bord kun je dichterbij kijken ---------- */
// V.basis komt uit meet(): hoe groot het hele bord past (s), en in welk vak van het scherm het staat (R).
// V.kijk = { x, y, w }: het midden, en hoeveel je in de breedte ziet. w = 0 is het hele bord.
const heleBreedte = () => V.basis.R.b / V.basis.s, KLEINST = 640;
function camera() {
  const { s: s0, R, W, H, top } = V.basis, F = veld(), { x, y, w } = V.kijk, s = w ? klem(Math.min(R.b / w, R.h / (w * .58)), s0, 1.5) : s0;
  const midden2 = (c, half, tot) => (half * 2 >= tot + 110 ? tot / 2 : klem(c, half - 55, tot + 55 - half));
  const cx = midden2(w ? x : F.B / 2, R.b / s / 2, F.B), cy = midden2(w ? y : F.H / 2, R.h / s / 2, F.H);
  K = { s, ox: R.x + R.b / 2 - cx * s, oy: R.y + R.h / 2 - cy * s, W, H, top }; V.cx = cx; V.cy = cy;
  zetBeeld();
  const v = $('#kaartvak'); if (v) { const b = R.b / s, h = R.h / s; v.setAttribute('x', Math.max(18, cx - b / 2)); v.setAttribute('y', Math.max(18, cy - h / 2)); v.setAttribute('width', Math.min(F.B - 36, b)); v.setAttribute('height', Math.min(F.H - 36, h)); }
  const k = $('#heel'); if (k) k.setAttribute('aria-pressed', !!w);
}
function kijkOp(x, y, w) { if (w > heleBreedte() * .96) w = 0; V.kijk = { x, y, w: w && Math.max(KLEINST, w) }; camera(); if (w) { V.kijk.x = V.cx; V.kijk.y = V.cy; } if (!V.rit) tekenGrepen(); }
function zelfKijken() { if (V.rit && V.volg) { V.volg = false; volgKnop(); } }
function zoom(maal, e) {
  const p = wereld(e), was = R => R.b / K.s, w = was(V.basis.R), nw = klem(w * maal, KLEINST, heleBreedte()), deel = nw / w;
  zelfKijken(); kijkOp(p.x - (p.x - V.cx) * deel, p.y - (p.y - V.cy) * deel, nw);
}
// Tijdens een rit kijkt de camera mee met wat er beweegt en waar net iets gebeurde.
function volgCamera(r, dt) {
  if (!V.volg || STIL) return;
  const p = r.ballen.filter(b => !b.weg && !(b.in && b.in.vries !== undefined) && (b.in || Math.hypot(b.vx, b.vy) > 40)).map(b => [b.x, b.y]);
  V.nieuws = V.nieuws.filter(n => r.tijd - n.t < 1.3); p.push(...V.nieuws.map(n => [n.x, n.y]));
  const F = veld(), vol = heleBreedte(); let doel = V.doel || { x: F.B / 2, y: F.H / 2, w: vol };
  if (p.length && !V.klaar) {
    const x1 = Math.min(...p.map(q => q[0])), x2 = Math.max(...p.map(q => q[0])), y1 = Math.min(...p.map(q => q[1])), y2 = Math.max(...p.map(q => q[1]));
    doel = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 + 40, w: Math.min(vol, Math.max(1150, x2 - x1 + 620, (y2 - y1 + 460) / .58)) }; if (doel.w > vol * .85) doel.w = vol;
  } else if (V.klaar && V.einddoel) doel = V.einddoel;
  V.doel = doel;
  const u = 1 - Math.exp(-dt * (traag ? .9 : 2.3)), nu = { x: V.cx, y: V.cy, w: V.kijk.w || vol }, w = nu.w * (doel.w / nu.w) ** u;
  if (w >= vol * .995) { if (V.kijk.w) { V.kijk.w = 0; camera(); } return; }
  V.kijk = { x: nu.x + (doel.x - nu.x) * u, y: nu.y + (doel.y - nu.y) * u, w }; camera();
}
function volgKnop() { const k = $('#volg'); if (k) k.setAttribute('aria-pressed', V.volg); }
// De eerste keer op een groot bord: hoe kijk je rond?
function legReusUit() {
  try { if (localStorage.getItem('knikker-reus')) return; localStorage.setItem('knikker-reus', '1'); } catch { }
  meld(tr('knikker.eiland.kijken'));
}
function wisselHeel() { zelfKijken(); if (V.kijk.w) kijkOp(0, 0, 0); else { const s = V.stukken[V.sel], m = s ? midden(s) : { x: veld().B / 2, y: veld().H / 2 }; kijkOp(m.x, m.y, 1200); } Geluid.klik(); }
function eilandStart() { V.plek = null; V.nieuws = []; V.doel = null; if (groot()) { V.kijkVoor = { ...V.kijk }; V.volg = V.wilVolgen !== false; volgKnop(); } }
function eilandStop() { $('#lWater').innerHTML = ''; delete $('#lWater').dataset.d; if (groot()) { if (V.kijkVoor) { V.kijk = V.kijkVoor; V.kijkVoor = null; camera(); } const b = $('#miniballen'); if (b) b.innerHTML = ''; } }

// Schuiven met één vinger of de muis, zoomen met twee vingers of het wieltje.
const vingers = new Map(); let knijp = null;
function kijkLuister(veldEl) {
  vingers.clear(); knijp = null;
  veldEl.addEventListener('wheel', e => { e.preventDefault(); if (!V || V.sleep) return; zoom(e.deltaY > 0 ? 1.14 : .88, e); }, { passive: false });
  veldEl.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return; vingers.set(e.pointerId, e);
    if (vingers.size !== 2 || !V) return;
    const sl = V.sleep; if (sl && sl.oud && sl.bewogen) { Object.assign(V, sl.oud); V.sel = null; } V.sleep = null; tekenGauw(); // met een tweede vinger wordt slepen zoomen
    const [a, b] = [...vingers.values()]; knijp = { ver: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, w: V.basis.R.b / K.s, p: wereld({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }) };
  }, true);
}
addEventListener('pointermove', e => {
  if (!vingers.has(e.pointerId)) return; vingers.set(e.pointerId, e); if (!knijp || vingers.size !== 2 || !groot()) return;
  const [a, b] = [...vingers.values()], ver = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, w = klem(knijp.w * knijp.ver / ver, KLEINST, heleBreedte()), m = $('#scherm').getBoundingClientRect(), { R } = V.basis, s = R.b / w;
  zelfKijken(); kijkOp(knijp.p.x - ((a.clientX + b.clientX) / 2 - m.left - R.x - R.b / 2) / s, knijp.p.y - ((a.clientY + b.clientY) / 2 - m.top - R.y - R.h / 2) / s, w);
});
for (const wat of ['pointerup', 'pointercancel']) addEventListener(wat, e => { vingers.delete(e.pointerId); if (vingers.size < 2) knijp = null; });
const kijkSleep = e => ({ wat: 'kijk', x0: e.clientX, y0: e.clientY, cx: V.cx, cy: V.cy, bewogen: false });
function kijkNaarSleep(e, sl) { if (!V.kijk.w) return; zelfKijken(); V.kijk.x = sl.cx - (e.clientX - sl.x0) / K.s; V.kijk.y = sl.cy - (e.clientY - sl.y0) / K.s; camera(); if (!V.rit) tekenGrepen(); }
// Sleep je iets naar de rand terwijl je dichtbij kijkt, dan schuift het bord mee.
let randKlok = 0;
function randSchuif(e) {
  V.randPlek = e; if (randKlok || !V.kijk.w) return; let sinds = 0, voor = performance.now();
  const beeld = nu => {
    if (!V || !V.sleep || V.sleep.wat === 'kijk' || !groot()) { randKlok = 0; return; }
    const dt = Math.min(.05, (nu - voor) / 1000), m = $('#scherm').getBoundingClientRect(), { R } = V.basis, x = V.randPlek.clientX - m.left - R.x, y = V.randPlek.clientY - m.top - R.y; voor = nu;
    const dx = x < 0 || x > R.b ? 0 : x < 44 ? -1 : x > R.b - 44 ? 1 : 0, dy = y > R.h ? 0 : y < 40 ? -1 : y > R.h - 40 ? 1 : 0;
    sinds = dx || dy ? sinds + dt : 0;
    if (sinds > .22) { V.kijk.x = V.cx + dx * 520 * dt / K.s; V.kijk.y = V.cy + dy * 520 * dt / K.s; camera(); sleepNaar(V.randPlek); }
    randKlok = requestAnimationFrame(beeld);
  };
  randKlok = requestAnimationFrame(beeld);
}

/* ---------- het overzichtje ---------- */
const MINIKLEUR = { water: '#4cc3e8', vuur: '#ff7a2b', stoom: '#f2b27a', kracht: '#ffb52e', slim: '#a994f2' };
const miniKleur = s => { if (s.s === 'bal') return STOFKLEUR[s.b] || '#5a6080'; for (const [h, c] of Object.entries(MINIKLEUR)) if (EILANDDOOS[h].includes(s.s)) return c; return '#fff'; };
function miniTeken() {
  const g = $('#ministukken'); if (!g) return;
  g.innerHTML = alles().map(s => (s.s === 'plank' ? `<path d="M${s.x1} ${s.y1}L${s.x2} ${s.y2}" stroke="${s.vast ? '#86708f' : '#e8994a'}" stroke-width="30" stroke-linecap="round"/>` : s.s === 'draak' ? `<g transform="translate(${s.x} ${s.y}) scale(.72) translate(-372 -420)">${EilandDecor.draak(25, { stand: 'e-dut' })}</g>` : s.s === 'mal' ? '' : `<circle cx="${s.x}" cy="${s.y}" r="${s.s === 'bal' ? 34 : 62}" fill="${miniKleur(s)}" stroke="${Teken.INK}" stroke-width="13"/>`)).join('');
}
let miniBeurt = 0;
function miniBallen(r) { const g = $('#miniballen'); if (!g || miniBeurt++ % 5) return; g.innerHTML = r.ballen.map(b => `<circle cx="${Teken.f(b.x)}" cy="${Teken.f(b.y)}" r="44" fill="${STOFKLEUR[b.b] || '#fff'}" stroke="#ff5a6e" stroke-width="18"/>`).join(''); }
const miniHtml = () => `<svg id="mini" viewBox="0 0 2400 1500" role="img" aria-label="${esc(tr('knikker.eiland.overzicht'))}"><rect width="2400" height="1500" fill="#ffe9c9"/><g id="ministukken"></g><g id="miniballen"></g><rect id="kaartvak" fill="#fff" fill-opacity=".22" stroke="#ff5a6e" stroke-width="34" rx="40"/></svg>`;
function miniLuister() {
  const m = $('#mini'); if (!m) return;
  const naar = e => { const r = m.getBoundingClientRect(), s = Math.min(r.width / 2400, r.height / 1500); zelfKijken(); kijkOp(1200 + (e.clientX - r.left - r.width / 2) / s, 750 + (e.clientY - r.top - r.height / 2) / s, V.kijk.w || 1100); };
  m.addEventListener('pointerdown', e => { e.preventDefault(); try { m.setPointerCapture(e.pointerId); } catch { /* de vinger is al weg */ } naar(e); m.onpointermove = naar; }); m.addEventListener('pointerup', () => { m.onpointermove = null; }); m.addEventListener('pointercancel', () => { m.onpointermove = null; });
}

/* ---------- hints: alleen een plek, nooit een onderdeel ---------- */
// Er gloeit een plek op waar nog iets ontbreekt. Wat er hoort, moet het kind zelf bedenken.
function eilandHint() {
  if (!V.level) return;
  stopRit(); V.hint++; Geluid.lamp();
  const mist = V.level.oplossing.filter(o => !V.stukken.some(s => sleutel(s) === sleutel(o) && Math.hypot(midden(s).x - midden(o).x, midden(s).y - midden(o).y) < 120)).map(midden);
  const p = mist.length ? mist[(V.hint - 1) % mist.length] : V.eindplek, F = veld();
  if (p) { const a = (V.level.id * 37 + V.hint * 71) % 360 * Math.PI / 180; V.plek = { x: klem(p.x + 46 * Math.cos(a), 90, F.B - 90), y: klem(p.y + 46 * Math.sin(a), 90, F.GROND - 60) }; } // nooit precies in het midden
  zegt(tr('knikker.eiland.raadsel.' + ((V.hint - 1) % 6 + 1))); teken();
  if (groot() && V.plek && V.kijk.w) kijkOp(V.plek.x, V.plek.y, V.kijk.w);
}
const plekTekening = () => (V.plek ? `<g class="e-plekgloed" transform="translate(${Teken.f(V.plek.x)} ${Teken.f(V.plek.y)})"><circle r="180" fill="url(#kbGloei)"/><circle r="120" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="3 22" stroke-linecap="round"/></g>` : '');
function eilandMis() {
  const soort = V.laatst && ['brandt', 'smelt', 'barst'].includes(V.laatst) ? V.laatst : (V.missers - 1) % 8 + 1; V.laatst = null;
  return tr('knikker.eiland.mis.' + soort);
}

/* ---------- wat je ontdekt, komt in het uitvindersboek ---------- */
let nieuwInBoek = 0;
function ontdekt(g) {
  const k = g.m + '.' + g.e; if ((O.ontdekt || []).includes(k)) return;
  O = Bewaren.metOntdekt(O, [k]); if (!O.meekijken) wachtrij.ontdekt(k);
  nieuwInBoek++; boekStip(); Geluid.ontdek(); roep('ontdek', g.x, g.y);
}
function boekStip() { const k = $('#boek'); if (k) k.dataset.nieuw = nieuwInBoek || ''; }

/* ---------- wat er gebeurt als de machine loopt ---------- */
function eilandGebeurt(wat, g) {
  const s = alles()[g.nr], x = g.x === undefined && s ? s.x : g.x, y = g.y === undefined && s ? s.y : g.y, dampt = (n, c = '#fff') => { for (let i = 0; i < n; i++) setTimeout(() => { if (V && V.rit) pof(x + (Math.random() - .5) * 60, y - 20, c); }, i * 90); };
  if (wat === 'ontdek') { ontdekt(g); return true; }
  if (wat !== 'tik' && x !== undefined && V.nieuws) V.nieuws.push({ x, y, t: V.rit ? V.rit.tijd : 0 });
  switch (wat) {
    case 'plons': Geluid.plons(g.hard); spat(x, y, 8 + (g.hard || 300) / 60, '#8fe3f7'); roep('plons', x, y, .4); break;
    case 'nat': Geluid.druppel(); spat(x, y, 8, '#7fdcf5'); roep('nat', x, y); break;
    case 'vol': Geluid.borrel(); break;
    case 'kraan': case 'gevuld': Geluid.kraan(); break;
    case 'rad': Geluid.rad(); break;
    case 'ratelt': Geluid.ratel(); break;
    case 'sluis': Geluid.luik(); roep('sluis', x, y, .6); break;
    case 'spuit': { const r = V.rit; if (r && r.ballen.some(b => Math.hypot(b.x - x, b.y - y) < 420)) Geluid.spuit(); break; }
    case 'oven': Geluid.oven(); break;
    case 'gegoten': Geluid.ting(); spat(x, y, 14, '#ffb52e'); roep('gegoten', x, y, .5); break;
    case 'blub': Geluid.borrel(); spat(x, y - 10, 10, '#ff7a2b'); break;
    case 'spuug': Geluid.spuug(); spat(x, y, 16, '#ff7a2b'); roep('spuug', x, y, .5); break;
    case 'gebakken': Geluid.ting(); spat(x, y, 10, '#cfc7da'); break;
    case 'brandt': Geluid.brandt(); V.laatst = wat; spat(x, y, 18, '#ff7a2b'); dampt(3, '#8d8494'); roep('brandt', x, y); break;
    case 'smelt': Geluid.smelt(); V.laatst = wat; spat(x, y, 18, STOFKLEUR[g.b] || '#a5e2ff'); roep('smelt', x, y); break;
    case 'barst': Geluid.glas(); V.laatst = wat; spat(x, y, 24, g.b === 'ijsbal' ? '#bdeeff' : '#e8faff'); roep('barst', x, y); break;
    case 'puin': Geluid.puin(); spat(x, y, 34, '#c98a6a'); pof(x, y, '#e9c9b0'); beef(); roep('puin', x, y); break;
    case 'kriebel': Geluid.kriebel(); roep('kriebel', x, y); break;
    case 'hatsjoe': Geluid.hatsjoe(); spat(x, y, 20, '#ffb52e'); roep('hatsjoe', x, y - 40); break;
    case 'sis': Geluid.sis(); break;
    case 'gesmolten': Geluid.smelt(); spat(x, y, 22, '#a5e2ff'); break;
    case 'dooi': Geluid.smelt(); spat(x, y, 12, '#a5e2ff'); break;
    case 'bevroren': Geluid.vries(); spat(x, y, 14, '#dff6ff', 'ster'); roep('bevroren', x, y, .6); break;
    case 'vuur': Geluid.lont(); break;
    case 'kookt': Geluid.borrel(); break;
    case 'stoom': Geluid.stoom(); dampt(4); break;
    case 'bonk': Geluid.bonk(); dampt(2); beef(); roep('bonk', x, y); break;
    case 'toet': Geluid.toet(); dampt(3); roep('toet', x, y - 30); break;
    case 'instap': case 'legt': Geluid.leg(); break;
    case 'stijgt': Geluid.blaas(); roep('stijgt', x, y - 40); break;
    case 'haakt': Geluid.klik(); break;
    case 'boven': Geluid.ting(); break;
    case 'hebbes': Geluid.hebbes(); roep('hebbes', x, y); break;
    case 'laatlos': Geluid.plop(); break;
    case 'zwaai': Geluid.zwaai(); roep('zwaai', x, y); break;
    case 'katapult': Geluid.boing(); roep('katapult', x, y - 40); break;
    case 'vonk': Geluid.vonk(); spat(x, y, 14, '#ffe14d', 'ster'); break;
    case 'laadt': Geluid.laadt(); break;
    case 'weegt': Geluid.wip(3); break;
    case 'slot': Geluid.slot(); spat(x, y, 26, '#ffd23f', 'ster'); roep('slot', x, y - 60); setTimeout(() => { if (V && V.rit) werkKlassen(); }); break;
    case 'tel': Geluid.tel(g.n); roepTekst(String(g.n), x, y - 50); break;
    case 'geteld': Geluid.ting(); break;
    case 'wissel': Geluid.klik(); break;
    case 'zand': Geluid.zand(); break;
    case 'zandop': Geluid.ting(); break;
    case 'goedezo': Geluid.ting(); roep('goedezo', x, y - 40, .7); break;
    case 'jijniet': Geluid.nee(); roep('jijniet', x, y - 40, .7); break;
    case 'ratel': Geluid.ratel(); break;
    case 'kopie': Geluid.kopie(); spat(x, y, 14, '#ff86a8'); roep('kopie', x, y - 40); break;
    case 'hartin': Geluid.hart(); spat(x, y, 40, '#ff8a99', 'ster'); draakWakker(g.nr); break;
    default: return false;
  }
  return true;
}
function beef() { if (!STIL) $('#veld').animate([{ transform: 'none' }, { transform: 'translate(3px,-3px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'none' }], 240); }
function draakWakker(nr) {
  const bord = V, s = alles()[nr]; V.einddoel = { x: s.x - 60, y: s.y - 160, w: 1250 };
  werkGroepen(nr).forEach(g => { const d = g.querySelector('.e-draak'); if (!d) return; d.insertAdjacentHTML('beforeend', `<g class="e-hartje" transform="translate(372 422)">${EilandTeken.bol('hart')}</g>`); d.classList.replace('e-dut', 'e-op'); setTimeout(() => { if (V === bord && V.rit) { d.classList.add('e-brult', 'e-flapt'); Geluid.brul(); beef(); } }, 1300); });
}

/* ---------- gelukt ---------- */
function eilandUitslag(n) {
  const id = V.level.id, i = id - FASE3 - 1, laatste = id >= Levels.length, nieuw = V.nieuwDeel, deel = tr('knikker.draak.deel.' + i), weet = tr('knikker.eiland.weetje.' + id);
  const ster = q => `<svg viewBox="-30 -30 60 60" class="${q < n ? 'vol' : ''}" style="animation-delay:${.15 + q * .18}s" aria-hidden="true"><path d="${Teken.ster5(0, 0, 27, 13.5)}"/></svg>`;
  const kop = laatste ? tr('knikker.eiland.wakker') : nieuw ? tr('knikker.eiland.nieuwdeel') : tr('knikker.klaar.' + n), regel = laatste ? tr('knikker.eiland.wakkerUitleg') : tr('knikker.eiland.dit', { deel });
  const kamerAf = !laatste && id % 5 === 0 && nieuw ? tr('knikker.eiland.kamerAf', { kamer: tr('knikker.eiland.kamer.' + KAMERS[kamerNr(id + 1)] + '.naam') }) : '';
  const buit = laatste ? `<div class="e-buit e-breed"><svg viewBox="-240 -30 1160 670" aria-hidden="true">${EilandDecor.draak(25, { stand: 'e-op e-brult e-flapt' })}</svg></div>` : `<div class="e-buit">${EilandDecor.deelIcoon(i)}</div>`; // i18n-ok
  const d = venster(`<div class="sterren">${[0, 1, 2].map(ster).join('')}</div><h2>${esc(kop)}</h2>${buit}<p>${esc(regel)}</p>
    <p class="weetje"><span><b>💡 ${esc(tr('knikker.ruimte.wist'))}</b> ${esc(weet)}</span><button class="lees" data-lees aria-label="${esc(tr('knikker.bouw.lees'))}">${Schooltas.icoon('volume')}</button></p>
    ${kamerAf ? `<p><b>${esc(kamerAf)}</b></p>` : n < 3 ? `<p>${esc(tr('knikker.klaar.meer'))}</p>` : ''}
    <div class="knoppen"><button class="knop" data-nog>${Schooltas.icoon('undo')} ${esc(tr('knikker.klaar.nogeens'))}</button><button class="knop groen" data-eerst data-verder>${esc(tr(laatste ? 'knikker.draak.naar' : 'knikker.klaar.volgende'))} ${Schooltas.icoon('next')}</button></div>`, 'uitslag');
  d.querySelector('[data-nog]').onclick = () => { Spraak.stop(); d.sluit(); tipLevel(); };
  d.querySelector('[data-lees]').onclick = () => { if (Spraak.bezig()) Spraak.stop(); else Spraak.zeg(`${regel} ${tr('knikker.ruimte.wist')} ${weet}`, { rate: .9 }); };
  d.querySelector('[data-verder]').onclick = () => { d.sluit(); Geluid.klik(); location.hash = laatste ? 'draak' : id + 1; };
}
