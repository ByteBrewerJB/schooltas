/* Stripmaker – de editor */
'use strict';
const $ = s => document.querySelector(s);
const icoon = naam => Schooltas.icoon(naam);
// Letters van de strip: elke strip onthoudt zijn eigen letter (strip.font), zodat een gemailde of
// geprinte strip er hetzelfde uitziet. Oude strips (zonder font) krijgen de Stripletter.
const OUDE_LETTER = 'comic';
const stripLetter = () => (strip && strip.font) || OUDE_LETTER;
const fontStack = () => window.Letters ? Letters.stack(stripLetter()) : "'Comic Neue', system-ui, sans-serif";
const OL = ART.OL, f = ART.f;
const PAGE = { staand: [1000, 1400], liggend: [1400, 1000] };
const HEADER = 110, MARGIN = 30, GUTTER = 18, MAXP = 9;
const LAYOUTS = [
  { id: '1', rows: [[1]] }, { id: '2', rows: [[1], [1]] }, { id: '2k', rows: [[1, 1]] }, { id: '3', rows: [[1], [1], [1]] },
  { id: '3a', rows: [[1], [1, 1]] }, { id: '3b', rows: [[1, 1], [1]] }, { id: '4', rows: [[1, 1], [1, 1]] }, { id: '4a', rows: [[1], [1, 1, 1]] },
  { id: '4b', rows: [[2, 1], [1, 2]] }, { id: '5', rows: [[1, 1], [1], [1, 1]] }, { id: '5g', rows: [[1], [1, 1], [1, 1]], h: [1.5, 1, 1] },
  { id: '6', rows: [[1, 1], [1, 1], [1, 1]] }, { id: '6w', rows: [[1, 1], [2, 1], [1, 2]] },
  { id: '6b', rows: [[1, 1, 1], [1, 1, 1]] }, { id: '7', rows: [[1, 1], [1, 1, 1], [1, 1]] }, { id: '7g', rows: [[1], [1, 1, 1], [1, 1, 1]], h: [1.4, 1, 1] }, { id: '8', rows: [[1, 1], [1, 1], [1, 1], [1, 1]] },
  { id: '9', rows: [[1, 1, 1], [1, 1, 1], [1, 1, 1]] },
];
// Teksten staan in apps/strip/locales/<taal>.json (zie docs/vertalen.md); namen van dingen via I18N.ding.
const BUBBLES = ['spraak', 'denk', 'roep', 'fluister', 'verteller'].map(k => [k, tr('strip.wolkje.' + k)]);
const POW_WORDS = tr('strip.knalwoorden').split(' ');
const POW_COLORS = ['#ffd23f', '#ff595e', '#5ec4e8', '#7ed957', '#ff9ecd', '#ff8c42', '#b69cff'];
const TEXTCOLORS = [OL, '#ffffff', '#e74c3c', '#ff8c42', '#f4c542', '#2ecc71', '#3498db', '#9b59b6', '#e35d9a', '#8d5a3b'];
const DRAWCOLORS = [OL, '#ffffff', '#e74c3c', '#ff8c42', '#f4c542', '#7ed957', '#2ecc71', '#5ec4e8', '#3498db', '#9b59b6', '#e35d9a', '#8d5a3b', '#9e9e9e'];

let strip = null, pageIdx = 0, sel = null, activePanel = 0, zoom = 1, zoomFit = true, tab = 'personen', tool = 'select';
let drawOpts = { color: OL, width: 6 }, drawing = null, drag = null, clipboard = null;
let past = [], future = [], lastThumb = 0;

/* ================= hulpjes ================= */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Naam van een ding in de taal van de gebruiker (Nederlands staat in de tekeningen en pakketten).
const naam = (soort, id, nl) => (window.I18N ? I18N.ding(soort, id, nl) : nl);
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); }
// Een vraag met een tekstvak (zoals "gemaakt door"). Geeft de tekst, of null bij Laat maar.
function vraagTekst(vraag, waarde) {
  return new Promise(res => {
    const m = $('#tekstModal'), inp = $('#tekstIn');
    $('#tekstVraag').textContent = vraag; inp.value = waarde || ''; m.classList.remove('hidden'); setTimeout(() => { inp.focus(); inp.select(); }, 50);
    const done = v => { m.classList.add('hidden'); $('#tekstJa').onclick = $('#tekstNee').onclick = inp.onkeydown = null; res(v); };
    $('#tekstJa').onclick = () => done(inp.value.trim()); $('#tekstNee').onclick = () => done(null);
    inp.onkeydown = e => { if (e.key === 'Enter') done(inp.value.trim()); else if (e.key === 'Escape') done(null); };
  });
}
function ask(text, yes = tr('strip.vraag.ja'), no = tr('strip.vraag.nee')) {
  return new Promise(res => {
    $('#modalText').textContent = text; $('#modalYes').textContent = yes; $('#modalNo').textContent = no; $('#modal').classList.remove('hidden');
    const done = v => { $('#modal').classList.add('hidden'); $('#modalYes').onclick = $('#modalNo').onclick = null; res(v); };
    $('#modalYes').onclick = () => done(true); $('#modalNo').onclick = () => done(false);
  });
}
async function api(method, url, body, maxMs) {
  const signal = maxMs && AbortSignal.timeout ? AbortSignal.timeout(maxMs) : undefined;
  const r = await fetch(url, { method, signal, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) { location.href = '../'; throw Object.assign(new Error(tr('strip.fout.eerstInloggen')), { status: 401 }); }
  if (!r.ok) { let j = {}; try { j = await r.json(); } catch { } throw Object.assign(new Error(j.error || tr('strip.fout.serverZegt', { code: r.status })), { status: r.status, updated: j.updated }); }
  return r.json();
}

/* ================= strip-gegevens ================= */
const newPanel = () => ({ bg: null, items: [], rw: 0, rh: 0 });
const newPage = (layout = '6') => ({ layout, panels: Array.from({ length: MAXP }, newPanel) });
const newStrip = () => ({ id: 's' + uid(), title: '', author: '', font: window.Letters ? Letters.huidig : 'andika', orient: 'staand', pages: [newPage('6')], assets: {}, created: Date.now(), updated: Date.now() });
const curPage = () => strip.pages[pageIdx];
const pageSize = () => PAGE[strip.orient] || PAGE.staand;

// Een blad kan eigen maten hebben: page.rows (per rij de breedtes, zoals in LAYOUTS) en page.hs (de hoogtes
// van de rijen). Die komen van samenvoegen, splitsen en randen verslepen; zonder die velden geldt de indeling.
const indeling = page => LAYOUTS.find(l => l.id === page.layout) || LAYOUTS[0];
const blRijen = page => page.rows || indeling(page).rows;
const blHoogtes = page => page.hs || indeling(page).h || null;
function layoutRects(page) {
  const [W, H] = pageSize();
  const aw = W - 2 * MARGIN, ah = H - HEADER - MARGIN, rows = blRijen(page), hs = blHoogtes(page);
  const vrij = ah - GUTTER * (rows.length - 1), htot = hs ? hs.reduce((a, b) => a + b, 0) : 0, out = [];
  let y = HEADER;
  rows.forEach((cols, ri) => {
    const rh = hs ? vrij * hs[ri] / htot : vrij / rows.length, ry = hs ? y : HEADER + ri * (rh + GUTTER); y = ry + rh + GUTTER;
    const tot = cols.reduce((a, b) => a + b, 0), cw = aw - GUTTER * (cols.length - 1); let x = MARGIN;
    cols.forEach(c => { const w = cw * c / tot; out.push({ x, y: ry, w, h: rh, ri }); x += w + GUTTER; });
  });
  return out;
}
// Waar staat vakje i: rij ri, plek ci in die rij, en het eerste vakje van die rij.
function vakPlek(page, i) { let n = 0; const rows = blRijen(page); for (let ri = 0; ri < rows.length; ri++) { if (i < n + rows[ri].length) return { ri, ci: i - n, eerste: n }; n += rows[ri].length; } return null; }
// ↔ Breder: vakje i neemt het vakje ernaast erbij (rechts, of links als het het laatste is). Wat erin stond, gaat mee.
function vakBreder(i) {
  const page = curPage(), pl = vakPlek(page, i), rows = clone(blRijen(page)); if (!pl) return;
  const rij = rows[pl.ri]; if (rij.length < 2) { toast(tr('strip.vakken.alBreed')); return; }
  const ca = pl.ci < rij.length - 1 ? pl.ci : pl.ci - 1, a = pl.eerste + ca, b = a + 1, R0 = layoutRects(page), pa = page.panels[a], pb = page.panels[b];
  snapshot();
  const dx = R0[b].x - R0[a].x;
  for (const it of pb.items) it.x += dx;
  pa.items.push(...pb.items); pa.bg = pa.bg || pb.bg; if (!Array.isArray(pa.sfx) && Array.isArray(pb.sfx)) pa.sfx = pb.sfx;
  rij[ca] += rij[ca + 1]; rij.splice(ca + 1, 1); page.rows = rows; if (!page.hs && indeling(page).h) page.hs = indeling(page).h.slice();
  page.panels.splice(b, 1); page.panels.push(newPanel());
  const r = layoutRects(page)[a]; pa.rw = r.w; pa.rh = r.h; // niets wordt groter of kleiner: alles blijft op zijn plek
  activePanel = a; sel = null; render(); renderSide(); markDirty(); toast(tr('strip.vakken.breder'));
}
// ✂ In tweeën: vakje i wordt twee vakjes naast elkaar.
function vakSplitsen(i) {
  const page = curPage(), pl = vakPlek(page, i), rows = clone(blRijen(page)); if (!pl) return;
  if (layoutRects(page).length >= MAXP) { toast(tr('strip.vakken.teVeel', { aantal: MAXP })); return; }
  snapshot();
  const rij = rows[pl.ri], w = rij[pl.ci] / 2; rij.splice(pl.ci, 1, w, w); page.rows = rows; if (!page.hs && indeling(page).h) page.hs = indeling(page).h.slice();
  page.panels.splice(i + 1, 0, newPanel());
  activePanel = i; sel = null; render(); renderSide(); markDirty(); toast(tr('strip.vakken.gesplitst'));
}
// Een rand verslepen: de twee vakjes ernaast (of de twee rijen) worden samen even groot als eerst; de rand springt naar ¼, ⅓, ½, ⅔ of ¾.
const STANDEN = [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4];
const springNaar = t => STANDEN.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a);
let randDrag = null;
function randBeweeg(pt) {
  const d = randDrag, page = curPage(), t = springNaar(d.kant === 'v' ? (pt.x - d.van) / (d.tot - d.van) : (pt.y - d.van) / (d.tot - d.van));
  if (d.kant === 'v') { const rows = clone(blRijen(page)), rij = rows[d.ri], som = rij[d.ci] + rij[d.ci + 1]; if (Math.abs(rij[d.ci] - som * t) < 1e-6) return; rij[d.ci] = som * t; rij[d.ci + 1] = som * (1 - t); page.rows = rows; }
  else { const hs = (blHoogtes(page) || blRijen(page).map(() => 1)).slice(), som = hs[d.ri] + hs[d.ri + 1]; if (Math.abs(hs[d.ri] - som * t) < 1e-6) return; hs[d.ri] = som * t; hs[d.ri + 1] = som * (1 - t); page.hs = hs; }
  d.moved = true; render();
}
// Randen om te verslepen rond het actieve vakje (alleen in de editor).
function randGrepen(page, rects, z) {
  const r = rects[activePanel], pl = vakPlek(page, activePanel); if (!r || !pl) return '';
  const rows = blRijen(page), uit = [];
  if (pl.ci > 0) uit.push(['v', pl.ri, pl.ci - 1, rects[activePanel - 1], r]);
  if (pl.ci < rows[pl.ri].length - 1) uit.push(['v', pl.ri, pl.ci, r, rects[activePanel + 1]]);
  if (pl.ri > 0) uit.push(['h', pl.ri - 1]); if (pl.ri < rows.length - 1) uit.push(['h', pl.ri]);
  return uit.map(([k, ri, ci, a, b]) => {
    let x, y, w = 22 * z, h = 64 * z;
    if (k === 'v') { x = a.x + a.w + GUTTER / 2; y = r.y + r.h / 2; } else { const boven = rects.find(q => q.ri === ri); x = r.x + r.w / 2; y = boven.y + boven.h + GUTTER / 2; [w, h] = [h, w]; }
    const pijl = k === 'v' ? `M${f(x - 6 * z)},${f(y)} h${f(12 * z)} M${f(x - 6 * z)},${f(y)} l${f(4 * z)},${f(-4 * z)} M${f(x - 6 * z)},${f(y)} l${f(4 * z)},${f(4 * z)} M${f(x + 6 * z)},${f(y)} l${f(-4 * z)},${f(-4 * z)} M${f(x + 6 * z)},${f(y)} l${f(-4 * z)},${f(4 * z)}`
      : `M${f(x)},${f(y - 6 * z)} v${f(12 * z)} M${f(x)},${f(y - 6 * z)} l${f(-4 * z)},${f(4 * z)} M${f(x)},${f(y - 6 * z)} l${f(4 * z)},${f(4 * z)} M${f(x)},${f(y + 6 * z)} l${f(-4 * z)},${f(-4 * z)} M${f(x)},${f(y + 6 * z)} l${f(4 * z)},${f(-4 * z)}`;
    return `<g data-rand="${k}:${ri}:${ci == null ? 0 : ci}" style="cursor:${k === 'v' ? 'ew-resize' : 'ns-resize'}"><title>${esc(tr('strip.vakken.rand'))}</title><rect x="${f(x - w / 2)}" y="${f(y - h / 2)}" width="${f(w)}" height="${f(h)}" rx="${f(Math.min(w, h) / 2)}" fill="var(--paars)" stroke="#fff" stroke-width="${f(3 * z)}"/><path d="${pijl}" stroke="#fff" stroke-width="${f(2.5 * z)}" stroke-linecap="round" fill="none"/></g>`;
  }).join('');
}
function startRand(el, pt) {
  const [k, ri, ci] = el.dataset.rand.split(':'), rects = layoutRects(curPage());
  if (k === 'v') { const a = rects.find(q => q.ri === +ri && vakPlek(curPage(), rects.indexOf(q)).ci === +ci), b = rects[rects.indexOf(a) + 1]; randDrag = { kant: k, ri: +ri, ci: +ci, van: a.x, tot: b.x + b.w }; }
  else { const a = rects.find(q => q.ri === +ri), b = rects.find(q => q.ri === +ri + 1); randDrag = { kant: k, ri: +ri, van: a.y, tot: b.y + b.h }; }
  snapshot(); randDrag.pt0 = pt;
}
// Als een vak een andere maat krijgt, schuiven en schalen we alles mee.
function syncPanels(page) {
  layoutRects(page).forEach((r, i) => {
    const p = page.panels[i]; if (!p) return;
    if (!p.rw) { p.rw = r.w; p.rh = r.h; return; }
    if (Math.abs(p.rw - r.w) > 0.5 || Math.abs(p.rh - r.h) > 0.5) {
      const sx = r.w / p.rw, sy = r.h / p.rh, s = Math.sqrt(sx * sy); // omkeerbaar: heen en terug geeft weer dezelfde maat
      p.items.forEach(it => { it.x *= sx; it.y *= sy; it.w *= s; it.h *= s; if (it.tail) { it.tail.x *= s; it.tail.y *= s; } if (it.fs) it.fs *= s; });
      p.rw = r.w; p.rh = r.h;
    }
  });
}
function findItem(pi, id) { const p = curPage().panels[pi]; return p ? p.items.find(i => i.id === id) : null; }
const selItem = () => sel ? findItem(sel.pi, sel.id) : null;

/* ================= ongedaan maken ================= */
const snapState = () => JSON.stringify({ title: strip.title, author: strip.author, orient: strip.orient, font: strip.font, beweeg: !!strip.beweeg, pages: strip.pages, pageIdx });
function snapshot() { past.push(snapState()); if (past.length > 100) past.shift(); future = []; updateUndo(); }
function restore(s) { const o = JSON.parse(s); strip.title = o.title; strip.author = o.author; strip.orient = o.orient; strip.font = o.font; strip.beweeg = o.beweeg; strip.pages = o.pages; pageIdx = clamp(o.pageIdx || 0, 0, strip.pages.length - 1); sel = null; syncInputs(); render(); renderSide(); markDirty(); updateUndo(); }
function undo() { if (!past.length) return; future.push(snapState()); restore(past.pop()); }
function redo() { if (!future.length) return; past.push(snapState()); restore(future.pop()); }
function updateUndo() { $('#btnUndo').disabled = !past.length; $('#btnRedo').disabled = !future.length; }

/* ================= tekst ================= */
const mctx = document.createElement('canvas').getContext('2d');
function wrap(text, maxW, size, bold) {
  mctx.font = `${bold ? 'bold ' : ''}${size}px ${fontStack()}`; const lines = []; let widest = 0;
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const t = line ? line + ' ' + w : w;
      if (mctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    }
    lines.push(line);
  }
  for (const l of lines) widest = Math.max(widest, mctx.measureText(l).width);
  return { lines, widest };
}
function textSvg(text, bw, bh, maxSize, o = {}) {
  if (!text) return '';
  let s = maxSize, r;
  for (; s > 7; s *= 0.93) { r = wrap(text, bw, s, o.bold); if (r.lines.length * s * 1.15 <= bh && r.widest <= bw) break; }
  r = r || wrap(text, bw, s, o.bold);
  const lh = s * 1.15, y0 = -(r.lines.length - 1) * lh / 2 + s * 0.35;
  const stroke = o.stroke ? ` stroke="${o.stroke}" stroke-width="${f(s * (o.strokeW || 0.16))}" stroke-linejoin="round" paint-order="stroke"` : '';
  return `<text text-anchor="middle" font-family="${fontStack()}" font-size="${f(s)}" font-weight="${o.bold ? 'bold' : 'normal'}" fill="${o.color || OL}"${stroke}>`
    + r.lines.map((l, i) => `<tspan x="0" y="${f(y0 + i * lh)}">${esc(l) || ' '}</tspan>`).join('') + '</text>';
}

/* ================= tekenen van items ================= */
const artCache = new Map();
function getArt(it) {
  const key = it.type === 'person' ? 'p' + JSON.stringify(it.p) : it.type === 'animal' ? `a${it.kind}|${it.expr}|${it.color}|${it.pose || ''}` : `o${it.kind}|${it.color}|${JSON.stringify(it.opt || {})}`;
  let a = artCache.get(key);
  if (!a) {
    a = it.type === 'person' ? ART.person(it.p) : it.type === 'animal' ? ART.animal(it.kind, it.expr, it.color, it.pose) : ART.object(it.kind, it.color, it.opt);
    if (artCache.size > 400) artCache.clear();
    artCache.set(key, a);
  }
  return a;
}
function bubbleShape(it) {
  const w = it.w, h = it.h, rx = w / 2 - 3, ry = h / 2 - 3, t = it.tail || { x: 0, y: h };
  const fill = it.fill || (it.kind === 'verteller' ? '#fff6b3' : '#fff'), sw = f(clamp(Math.min(w, h) * 0.03, 2.5, 6));
  const st = `fill="${fill}" stroke="${OL}" stroke-width="${sw}" stroke-linejoin="round"`;
  const nd = Math.hypot(t.x / rx, t.y / ry), th = Math.atan2(t.y / ry, t.x / rx), hasTail = nd > 1.08;
  const E = a => `${f(rx * Math.cos(a))},${f(ry * Math.sin(a))}`;
  switch (it.kind) {
    case 'denk': {
      const P = Math.PI * Math.sqrt((rx * rx + ry * ry) / 2) * 2 * 0.82, n = clamp(Math.round(P / (Math.min(rx, ry) * 0.6)), 8, 16), rb = P / n * 0.62;
      const cs = []; for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n; cs.push([rx * 0.8 * Math.cos(a), ry * 0.76 * Math.sin(a), rb]); }
      let s = '';
      if (hasTail) { const ex = rx * Math.cos(th), ey = ry * Math.sin(th), m = Math.min(rx, ry);[[0.3, 0.2], [0.62, 0.14], [0.92, 0.09]].forEach(([k, r]) => { s += `<circle cx="${f(ex + (t.x - ex) * k)}" cy="${f(ey + (t.y - ey) * k)}" r="${f(m * r)}" ${st}/>`; }); }
      s += cs.map(c => `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(c[2])}" fill="${fill}" stroke="${OL}" stroke-width="${sw * 2}"/>`).join('');
      s += cs.map(c => `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(c[2])}" fill="${fill}"/>`).join('') + `<ellipse rx="${f(rx * 0.84)}" ry="${f(ry * 0.8)}" fill="${fill}"/>`;
      return { s, box: [w * 0.66, h * 0.58] };
    }
    case 'roep': {
      const N = 14, R = ART.rng(ART.hashStr(it.id)), pts = [];
      for (let k = 0; k < N * 2; k++) { const a = Math.PI * k / N, j = R(); const r = k % 2 ? 0.74 + j * 0.06 : 1 - j * 0.07; pts.push([rx * r * Math.cos(a), ry * r * Math.sin(a), a]); }
      if (hasTail) { let best = 0, bd = 9; for (let k = 0; k < N * 2; k += 2) { let d = Math.abs(((pts[k][2] - th + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (d < bd) { bd = d; best = k; } } pts[best] = [t.x, t.y]; }
      return { s: `<path d="M${pts.map(p => f(p[0]) + ',' + f(p[1])).join(' L')}Z" ${st}/>`, box: [w * 0.58, h * 0.52], bold: true };
    }
    case 'verteller':
      return { s: `<rect x="${f(-w / 2 + 3)}" y="${f(-h / 2 + 3)}" width="${f(w - 6)}" height="${f(h - 6)}" rx="6" ${st}/>`, box: [w - 34, h - 22] };
    default: { // spraak & fluister
      const dash = it.kind === 'fluister' ? ` stroke-dasharray="${f(sw * 3)} ${f(sw * 2.2)}"` : '';
      if (!hasTail) return { s: `<ellipse rx="${f(rx)}" ry="${f(ry)}" ${st}${dash}/>`, box: [w * 0.74, h * 0.64] };
      const d = clamp(0.28 / Math.max(1, nd * 0.5), 0.12, 0.25);
      return { s: `<path d="M${E(th + d)} A${f(rx)},${f(ry)} 0 1 1 ${E(th - d)} L${f(t.x)},${f(t.y)}Z" ${st}${dash}/>`, box: [w * 0.74, h * 0.64] };
    }
  }
}
function renderItemInner(it) {
  if (it.type === 'bubble') {
    const b = bubbleShape(it);
    return b.s + textSvg(it.text, b.box[0], b.box[1], it.fs || 30, { bold: b.bold || it.bold, color: it.color || OL, });
  }
  if (it.type === 'text') {
    const st = it.style || 'gewoon';
    const o = st === 'knal' ? { bold: true, color: it.color || '#ffd23f', stroke: OL, strokeW: 0.2 } : st === 'vet' ? { bold: true, color: it.color || OL, stroke: '#fff', strokeW: 0.14 } : { bold: false, color: it.color || OL };
    const tx = textSvg(it.text, it.w * 0.98, it.h * 0.98, it.fs || 40, o);
    return `<rect x="${f(-it.w / 2)}" y="${f(-it.h / 2)}" width="${f(it.w)}" height="${f(it.h)}" fill="transparent"/>` + (st === 'knal' ? `<g transform="rotate(-4)">${tx}</g>` : tx);
  }
  let vb, svg, hit = '';
  if (it.type === 'image') { vb = it.vb; svg = `<image href="${strip.assets[it.asset] || ''}" width="${vb[0]}" height="${vb[1]}" preserveAspectRatio="none"/>`; }
  else if (it.type === 'draw') { vb = it.vb; svg = `<path d="${it.d}" fill="none" stroke="${it.color}" stroke-width="${it.sw}" stroke-linecap="round" stroke-linejoin="round"/>`; hit = `<rect x="${f(-it.w / 2)}" y="${f(-it.h / 2)}" width="${f(it.w)}" height="${f(it.h)}" fill="transparent"/>`; }
  else { const a = getArt(it.flip && it.type === 'object' && (ART.OBJ_MAP[it.kind] || {}).tekst ? Object.assign({}, it, { opt: Object.assign({}, it.opt, { gespiegeld: true }) }) : it); vb = a.vb; svg = a.svg; } // gespiegeld: getypte tekst blijft leesbaar
  return hit + `<g transform="scale(${it.flip ? -1 : 1} 1)"><svg x="${f(-it.w / 2)}" y="${f(-it.h / 2)}" width="${f(it.w)}" height="${f(it.h)}" viewBox="0 0 ${vb[0]} ${vb[1]}" preserveAspectRatio="none" overflow="visible">${svg}</svg></g>`;
}
// De binnenste groep (bw) is er voor beweging: daar kan de kijker iets laten opkomen of meewippen zonder dat de plek verandert.
// Daarbinnen vijf groepen (b0 t/m b4) voor de bewegingen die het kind koos (anim.js): elke beweging heeft een eigen laag.
// bw = { r: het vakje, nu: seconden, stil: id van het ding dat nu stil moet staan } of niets (plaatje, print: alles staat stil).
function renderItem(it, bw) {
  // Tijdens het maken blijft het beginpunt grijpbaar, ook na een lange reis.
  if (bw?.editor && it.route) return renderItem(it);
  const rit = bw && it.id !== bw.stil && Beweegpad.reis(it, bw.r);
  if (rit) it = Beweegpad.onderweg(it, rit);
  const kl = bw && it.id !== bw.stil ? ANIM.klassen(it) : '';
  const svg = `<g class="item${kl ? ' ' + kl : ''}" data-id="${it.id}"${kl ? ` style="${ANIM.maten(it, bw.r, bw.nu)}"` : ''} transform="translate(${f(it.x)} ${f(it.y)}) rotate(${f(it.rot || 0)})"${it.op != null && it.op < 1 ? ` opacity="${it.op}"` : ''}>` // i18n-ok: SVG
    + `<g class="bw"><g class="b0"><g class="b1"><g class="b2"><g class="b3"><g class="b4">${renderItemInner(it)}</g></g></g></g></g></g></g>`; // i18n-ok: SVG
  return rit || (kl && bw.kijker) ? Beweegpad.groep(it, rit, svg, bw.kijker) : svg;
}
// Het weer van een vakje (sneeuw, regen...) komt boven de figuren, maar onder de wolkjes en tekst die bovenop liggen.
function itemsMetWeer(p, r, j, bw) {
  const praat = it => it.type === 'bubble' || it.type === 'text';
  let k = p.items.length; while (k > 0 && praat(p.items[k - 1])) k--;
  const weer = ANIM.weer(p.weer, r.w, r.h, { beweeg: !!bw, zaad: j + 1 });
  return p.items.slice(0, k).map(it => renderItem(it, bw)).join('') + weer + p.items.slice(k).map(it => renderItem(it, bw)).join('');
}
// Bewegen de dingen nu? Alleen als het kind het voor deze strip heeft aangezet.
const beweegt = () => !!(strip && strip.beweeg);

// leef = de plek beweegt (wolken drijven, sterren twinkelen): het kind zet dat per vakje aan, zie ANIM.ONDERDELEN.
function bgSVG(bg, r, leef) {
  const rect = c => `<rect width="${f(r.w)}" height="${f(r.h)}" fill="${c}"/>`;
  if (!bg) return rect('#fff');
  if (bg.type === 'color') return rect(bg.color);
  if (bg.type === 'scene') return `<svg${leef ? ` class="a-plek" style="--ad:-${f(leef % 3600)}s"` : ''} width="${f(r.w)}" height="${f(r.h)}" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${ART.scene(bg.id)}</svg>`;
  if (bg.type === 'image') return rect('#fff') + `<image href="${strip.assets[bg.asset] || ''}" width="${f(r.w)}" height="${f(r.h)}" preserveAspectRatio="xMidYMid slice"/>`;
  return rect('#fff');
}

// Hoe breed een tekst ongeveer wordt (canvas meet het; zonder canvas een ruwe schatting).
function tekstBreed(t, font) {
  const c = tekstBreed.c || (tekstBreed.c = document.createElement('canvas').getContext('2d'));
  if (!c) return String(t).length * parseFloat(font.replace(/^bold /, '')) * 0.55;
  c.font = font; return c.measureText(String(t)).width;
}
function pageSVG(i, o = {}) {
  const page = strip.pages[i]; syncPanels(page);
  const [W, H] = pageSize(), rects = layoutRects(page), sc = o.scale || 1, ed = !!o.editor;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" class="page" viewBox="0 0 ${W} ${H}" width="${f(W * sc)}" height="${f(H * sc)}">`;
  s += `<defs>${o.fontCss ? `<style>${o.fontCss}</style>` : ''}${rects.map((r, j) => `<clipPath id="${o.idp || 'cp'}${j}"><rect width="${f(r.w)}" height="${f(r.h)}" rx="6"/></clipPath>`).join('')}</defs>`;
  s += `<rect width="${W}" height="${H}" fill="#fff"/>`;
  const title = strip.title || (ed ? tr('strip.editor.titel') : '');
  const right = [strip.author || ed ? tr('strip.pagina.door', { auteur: strip.author || '…' }) : '', strip.pages.length > 1 ? tr('strip.pagina.blad', { nr: i + 1, totaal: strip.pages.length }) : ''].filter(Boolean).join('  ·  ');
  // Past de titel niet naast "gemaakt door ...", dan wordt hij kleiner (en zo nodig smaller); anders precies als altijd.
  const ruimte = W - 2 * MARGIN - (right ? tekstBreed(right, '26px ' + fontStack()) + 30 : 0), tb = tekstBreed(title, 'bold 58px ' + fontStack());
  let tf = 58, tl = '';
  if (tb > ruimte) { tf = Math.max(34, Math.floor(58 * ruimte / tb)); if (tb * tf / 58 > ruimte) tl = ` textLength="${f(ruimte)}" lengthAdjust="spacingAndGlyphs"`; }
  s += `<text x="${MARGIN}" y="80" font-family="${fontStack()}" font-size="${tf}" font-weight="bold"${tl} fill="${strip.title ? OL : '#cfc9e3'}">${esc(title)}</text>`;
  if (right) s += `<text x="${W - MARGIN}" y="80" text-anchor="end" font-family="${fontStack()}" font-size="26" fill="${strip.author || !ed ? '#6b6585' : '#b9b2d3'}"${ed ? ' data-auteur="1" style="cursor:pointer"' : ''}>${esc(right)}</text>`;
  rects.forEach((r, j) => {
    const p = page.panels[j];
    s += `<g data-panel="${j}" transform="translate(${f(r.x)} ${f(r.y)})"><g clip-path="url(#${o.idp || 'cp'}${j})">${bgSVG(p.bg, r, o.beweeg && p.leef ? (o.nu || 0) + 1 : 0)}`;
    if (ed && sel?.pi === j && selItem()?.route && groepKeuze[groepSoort(selItem())] === 'beweging') {
      const it = selItem(), rit = Beweegpad.reis(it, r);
      if (rit) s += Beweegpad.spoor(it, rit, Math.min(1 / sc, r.w / 75, r.h / 75));
    }
    s += itemsMetWeer(p, r, j, o.beweeg ? { r, nu: o.nu || 0, stil: o.stil, kijker: !ed, editor: ed } : null);
    if (ed && drawing && drawing.pi === j && drawing.pts.length) s += `<path d="${pathD(drawing.pts)}" fill="none" stroke="${drawOpts.color}" stroke-width="${drawOpts.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `</g><rect width="${f(r.w)}" height="${f(r.h)}" rx="6" fill="none" stroke="${OL}" stroke-width="5"/>`;
    if (ed) {
      // Vaknummers blijven leesbaar wanneer het blad op een telefoon klein wordt afgebeeld.
      const z = clamp(0.78 / sc, 1, Math.min(r.w, r.h) / 46);
      s += `<g pointer-events="none" transform="scale(${f(z)})"><circle cx="22" cy="22" r="15" fill="${j === activePanel ? 'var(--paars)' : '#fff'}" stroke="#fff" stroke-width="2"/><text x="22" y="28" text-anchor="middle" font-family="SchooltasKop, sans-serif" font-weight="bold" font-size="17" fill="${j === activePanel ? '#fff' : OL}">${j + 1}</text></g>`;
    }
    if (ed && window.SFX && tab === 'geluid' && !sel) { const n = SFX.soundsFor(p).length, own = Array.isArray(p.sfx); if (n || own) s += `<g data-sfxbadge="${j}" style="cursor:pointer"><title>${esc(tr('strip.geluid.inDitVakje'))}</title><rect x="${f(r.w - 68)}" y="7" width="60" height="30" rx="15" fill="${own ? '#ffd84d' : '#fff'}" stroke="${OL}" stroke-width="2" opacity=".9"/><text x="${f(r.w - 38)}" y="29" text-anchor="middle" font-size="17" font-family="Segoe UI, sans-serif" font-weight="bold" fill="${OL}">${n ? '🔊' + n : '🔇'}</text></g>`; }
    s += `</g>`;
  });
  if (ed) {
    const r = rects[activePanel];
    if (r && !sel && tool === 'select') s += `<rect x="${f(r.x - 7)}" y="${f(r.y - 7)}" width="${f(r.w + 14)}" height="${f(r.h + 14)}" rx="10" fill="none" stroke="var(--paars)" stroke-width="${f(4 / zoom)}" pointer-events="none"/>`;
    const it = selItem(); if (it && rects[sel.pi]) s += overlay(it, rects[sel.pi]);
    else if (tool === 'select' && !drawing) s += randGrepen(page, rects, 1 / zoom);
  }
  return s + '</svg>';
}
function overlay(it, r) {
  const z = 1 / zoom, hw = it.w / 2, hh = it.h / 2, pad = 6 * z, hr = 11 * z;
  const H = (x, y, h, fill = '#fff', rr = hr) => `<circle data-h="${h}" cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="${fill}" stroke="var(--paars)" stroke-width="${f(3 * z)}"/>`;
  let s = `<g transform="translate(${f(r.x + it.x)} ${f(r.y + it.y)}) rotate(${f(it.rot || 0)})">`;
  s += `<rect x="${f(-hw - pad)}" y="${f(-hh - pad)}" width="${f(it.w + 2 * pad)}" height="${f(it.h + 2 * pad)}" fill="none" stroke="var(--paars)" stroke-width="${f(2.5 * z)}" stroke-dasharray="${f(8 * z)} ${f(5 * z)}" pointer-events="none"/>`;
  const top = -hh - pad - 40 * z;
  s += `<path d="M0,${f(-hh - pad)} V${f(top)}" stroke="var(--paars)" stroke-width="${f(2.5 * z)}" pointer-events="none"/>`;
  for (const [x, y, h] of [[0, -hh - pad, 'n'], [0, hh + pad, 's'], [-hw - pad, 0, 'w'], [hw + pad, 0, 'e']]) s += `<rect data-h="${h}" x="${f(x - 8 * z)}" y="${f(y - 8 * z)}" width="${f(16 * z)}" height="${f(16 * z)}" rx="${f(3 * z)}" fill="#fff" stroke="var(--paars)" stroke-width="${f(3 * z)}"/>`;
  for (const [x, y, h] of [[-hw - pad, -hh - pad, 'nw'], [hw + pad, -hh - pad, 'ne'], [-hw - pad, hh + pad, 'sw'], [hw + pad, hh + pad, 'se']]) s += H(x, y, h);
  s += H(0, top, 'rot', '#2ecc71', 13 * z) + `<text x="0" y="${f(top + 6 * z)}" text-anchor="middle" font-size="${f(17 * z)}" fill="#fff" pointer-events="none">⟳</text>`;
  if (it.type === 'bubble' && it.kind !== 'verteller' && it.tail) s += H(it.tail.x, it.tail.y, 'tail', '#ff8c42', 13 * z);
  return s + '</g>';
}
const pathD = pts => pts.length === 1 ? `M${f(pts[0][0])},${f(pts[0][1])} l0.1,0` : 'M' + pts.map(p => f(p[0]) + ',' + f(p[1])).join(' L');

/* ================= tekenen op scherm ================= */
let rq = 0;
function render() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; renderNow(); }); }
function renderNow() {
  if (strip) document.documentElement.style.setProperty('--strip-letter', fontStack());
  if (!strip) return;
  if (zoomFit) fitZoom();
  // Wat je gekozen hebt staat stil (dan kun je het rustig slepen), behalve als je net de bewegingen bekijkt.
  const kijkt = sel && !selItem()?.route && groepKeuze[groepSoort(selItem())] === 'beweging' && !drag;
  $('#stage').innerHTML = pageSVG(pageIdx, { editor: true, scale: zoom, beweeg: beweegt(), nu: performance.now() / 1000, stil: sel && !kijkt ? sel.id : null });
  $('#btnBeweeg').classList.toggle('aan', beweegt()); $('#btnBeweeg').setAttribute('aria-pressed', beweegt() ? 'true' : 'false'); $('#beweegStand').textContent = tr(beweegt() ? 'strip.anim.aan' : 'strip.anim.uit');
  $('#stage').classList.toggle('draw', tool === 'draw');
  renderSelbar(); renderPagebar(); renderZweef();
}
function fitZoom() {
  const [W, H] = pageSize(), box = $('#stageScroll');
  const pad = parseFloat(getComputedStyle($('#stage')).paddingLeft) * 2 + 4;
  const zw = (box.clientWidth - pad) / W, zh = (box.clientHeight - pad) / H;
  zoom = clamp(strip.orient === 'liggend' ? Math.min(zw, zh * 1.0) : Math.max(Math.min(zw, zh), Math.min(zw, 0.75)), 0.2, 1.6);
}
function renderPagebar() {
  $('#zoomFit').classList.toggle('passend', zoomFit);
  $('#pgVakjes').classList.toggle('on', tab === 'blad' && !sel);
  $('#pgLabel').textContent = tr('strip.blad.label', { nr: pageIdx + 1, totaal: strip.pages.length });
  const eenBlad = strip.pages.length === 1;
  for (const id of ['#pgPrev', '#pgNext', '#pgDel']) $(id).classList.toggle('hidden', eenBlad);
  $('#pgPrev').disabled = pageIdx === 0; $('#pgNext').disabled = pageIdx >= strip.pages.length - 1;
}
// De uitleg bovenaan heb je na een paar keer niet meer nodig: alleen in een lege strip en de eerste 5 keer.
let uitlegKeren = null;
function uitlegNodig() {
  if (uitlegKeren == null) { try { uitlegKeren = +localStorage.getItem('strip-uitleg-' + mijnId) || 0; localStorage.setItem('strip-uitleg-' + mijnId, String(uitlegKeren + 1)); } catch { uitlegKeren = 0; } }
  return uitlegKeren < 5 || !strip.pages.some(pg => pg.panels.some(p => p.items.length));
}
function renderSelbar() {
  const bar = $('#selbar'), it = selItem(), tel = document.body.classList.contains('tel-staand');
  bar.classList.toggle('hidden', tool !== 'draw' && !uitlegNodig());
  if (tool === 'draw') { bar.innerHTML = `<span class="hint">${esc(tr('strip.balk.tekenen'))}</span><span class="spacer"></span><button class="sb on" data-act="stopdraw">${icoon('check')}<small>${esc(tr('strip.balk.klaar'))}</small></button>`; return; }
  const uitleg = tr(it ? (tel ? 'strip.balk.gekozenTel' : 'strip.balk.gekozen') : (tel ? 'strip.balk.uitlegTel' : 'strip.balk.uitleg'), { naam: it ? dingNaam(it) : '' });
  bar.innerHTML = `<span class="hint">${uitleg}</span><button class="zeg" data-zeg="${esc(uitleg)}" title="${esc(tr('strip.voorlezen'))}">${icoon('read')}</button>`;
}

/* ================= acties ================= */
function selectItem(pi, id) { const ander = (sel && sel.id) !== id; sel = id ? { pi, id } : null; if (id) activePanel = pi; render(); renderSide(); if (id && ander) requestAnimationFrame(inBeeld); }
function doAct(act) {
  if (act === 'stopdraw') { tool = 'select'; render(); renderSide(); return; }
  if (act === 'desel') { selectItem(0, null); return; }
  const it = selItem(); if (!it) return;
  const items = curPage().panels[sel.pi].items;
  snapshot();
  switch (act) {
    case 'del': items.splice(items.indexOf(it), 1); sel = null; break;
    case 'laag': { const voor = items.length > 1 && items[items.length - 1] === it; items.splice(items.indexOf(it), 1); if (voor) items.unshift(it); else items.push(it); break; }
    case 'dup': { const c = clone(it); c.id = uid(); c.x += 24; c.y += 24; items.push(c); sel = { pi: sel.pi, id: c.id }; break; }
    case 'flip': if (it.type === 'bubble') { if (it.tail) it.tail.x = -it.tail.x; } else it.flip = !it.flip; break;
    case 'rotl': it.rot = ((it.rot || 0) - 15) % 360; break;
    case 'rotr': it.rot = ((it.rot || 0) + 15) % 360; break;
    case 'straight': it.rot = 0; break;
    case 'front': items.push(items.splice(items.indexOf(it), 1)[0]); break;
    case 'back': items.unshift(items.splice(items.indexOf(it), 1)[0]); break;
    case 'bigger': case 'smaller': { const k = act === 'bigger' ? 1.15 : 1 / 1.15; it.w *= k; it.h *= k; if (it.fs) it.fs *= k; if (it.tail) { it.tail.x *= k; it.tail.y *= k; } break; }
  }
  render(); markDirty(); if (act === 'del' || act === 'dup') renderSide();
}
/* ---- zwevend balkje bij het gekozen ding ----
   Vier knoppen: Kopie, Spiegel, Naar voren (staat het al vooraan: naar achter) en, apart achteraan, Weg.
   Groter maken en draaien doe je met de bolletjes; doorzichtig staat bij Aanpassen (groep Kleur). */
const vooraan = it => { const items = curPage().panels[sel.pi].items; return items.length > 1 && items[items.length - 1] === it; };
function renderZweef() {
  const z = $('#zweef'), it = selItem();
  if (!it || tool === 'draw' || (drag && drag.moved)) { z.classList.add('hidden'); return; }
  const el = $(`#stage .item[data-id="${it.id}"]`); if (!el) { z.classList.add('hidden'); return; }
  const b = (act, ic, sl, cls = '') => { const n = tr('strip.balk.' + sl); return `<button class="zb ${cls}" data-act="${act}" title="${esc(n)}" data-zeg="${esc(n)}">${ic}</button>`; };
  const voor = vooraan(it);
  const h = `<div class="zrij">` + b('dup', '📄', 'kopie') + (it.type === 'text' ? '' : b('flip', '↔️', 'spiegel'))
    + b('laag', voor ? '⬇️' : '⬆️', voor ? 'naarAchter' : 'naarVoren') + `<span class="zscheid"></span>` + b('del', '🗑️', 'weg', 'red') + `</div>`;
  if (z.innerHTML !== h) z.innerHTML = h;
  z.classList.remove('hidden');
  plaatsZweef();
}
function plaatsZweef() {
  const z = $('#zweef'), it = selItem(); if (!it || z.classList.contains('hidden')) return;
  const el = $(`#stage .item[data-id="${it.id}"]`); if (!el) return;
  const r = el.getBoundingClientRect(), w = $('.stagewrap').getBoundingClientRect(), sc = $('#stageScroll').getBoundingClientRect();
  const zw = z.offsetWidth, zh = z.offsetHeight;
  const x = clamp(r.left + r.width / 2 - zw / 2 - w.left, 6, w.width - zw - 6);
  const lo = sc.top - w.top + 4, hi = sc.bottom - w.top - zh - 4;
  // Twee plekken: boven het ding (boven het draai-bolletje) of eronder. Kies die waar het balkje het minst
  // van een ander ding bedekt, zoals het wolkje erboven. Bij gelijkspel: boven.
  const andere = [...document.querySelectorAll('#stage .item')].filter(e => e !== el).map(e => e.getBoundingClientRect());
  const bedekt = y => andere.reduce((som, o) => som + Math.max(0, Math.min(o.right, w.left + x + zw) - Math.max(o.left, w.left + x)) * Math.max(0, Math.min(o.bottom, w.top + y + zh) - Math.max(o.top, w.top + y)), 0);
  const boven = r.top - zh - 26 - w.top, onder = r.bottom + 14 - w.top;
  const kan = [boven, onder].filter(y => y >= lo && y <= hi);
  const y = kan.length ? kan.reduce((a, b) => bedekt(b) < bedekt(a) ? b : a) : clamp(boven, lo, hi);
  z.style.left = x + 'px'; z.style.top = y + 'px';
}
// Het gekozen ding in beeld schuiven (bijvoorbeeld in vak 3, onder de rand).
function inBeeld() {
  const it = selItem(); if (!it) return;
  const el = $(`#stage .item[data-id="${it.id}"]`), sc = $('#stageScroll'); if (!el) return;
  const r = el.getBoundingClientRect(), b = sc.getBoundingClientRect();
  if (r.bottom > b.bottom - 20 || r.top < b.top + 20) sc.scrollBy({ top: r.top - b.top - (b.height - Math.min(r.height, b.height * 0.6)) / 2, behavior: 'smooth' });
}

/* ---- voorlezen ----
   Houd een knop even vast (of tik op 🔊): dan zegt de computer wat het is. Zo kan een kind dat nog leert
   lezen alles zelf vinden. Met de spraak van de browser, in de taal van de app.
   Het echte voorlezen doet Spraak (../spraak.js), dat ook op tablets werkt. */
function zeg(tekst) {
  if (!window.Spraak || !tekst) return;
  const t = String(tekst).replace(/<[^>]*>/g, ' ').replace(/\p{Extended_Pictographic}|\u{FE0F}|\u{200D}|…/gu, ' ').replace(/\s+/g, ' ').trim(); if (!t) return;
  Spraak.zeg(t, { rate: 0.9, pitch: 1.05 });
}
const ZEG_DOEL = '[data-zeg], .tab, .groep, .pal, .thema, .sfxbtn, .sb, .zb, .chip';
let lang = null, langGedrukt = false;
function langDrukStart(e) {
  if (e.button > 0) return;
  const el = e.target.closest(ZEG_DOEL); if (!el || el.closest('textarea, input')) return;
  clearTimeout(lang && lang.t);
  lang = { x: e.clientX, y: e.clientY, t: setTimeout(() => {
    const tekst = el.dataset.zeg || el.title || el.innerText; if (!tekst) return;
    langGedrukt = true; palDrag = null; $('#ghost').classList.add('hidden'); el.classList.add('zegt'); setTimeout(() => el.classList.remove('zegt'), 700);
    zeg(tekst);
  }, 550) };
}
function langDrukStop(e) { if (!lang) return; if (e.type !== 'pointermove' || Math.hypot(e.clientX - lang.x, e.clientY - lang.y) > 10) { clearTimeout(lang.t); lang = null; } }

/* ---- instappen: sleep een poppetje op een voertuig ---- */
function stapIn(it, pi) {
  if (it.type !== 'person' || !it.preset) return false;
  const items = curPage().panels[pi].items;
  const v = items.slice().reverse().find(o => o !== it && o.type === 'object' && (ART.OBJ_MAP[o.kind] || {}).zit
    && Math.abs(it.x - o.x) < o.w / 2 && Math.abs(it.y - o.y) < o.h / 2);
  if (!v) return false;
  const plekken = ART.OBJ_MAP[v.kind].zit, opt = v.opt || {};
  const plek = plekken.find(k => !opt[k] || opt[k] === 'niemand') || plekken[0];
  v.opt = Object.assign({}, opt, { [plek]: it.preset });
  items.splice(items.indexOf(it), 1);
  sel = { pi, id: v.id }; groepKeuze['o:' + v.kind] = plek;
  toast(tr('strip.aanpassen.stapIn', { wie: dingNaam(it) }));
  return true;
}

function addItem(it, pi = activePanel, pos) {
  const page = curPage(), rects = layoutRects(page); if (pi >= rects.length) pi = 0;
  const r = rects[pi]; snapshot(); syncPanels(page);
  it.id = uid(); it.rot = it.rot || 0;
  const n = page.panels[pi].items.length;
  it.x = pos ? pos.x : r.w / 2 + ((n % 5) - 2) * r.w * 0.06;
  it.y = pos ? pos.y : (it.y != null ? it.y : r.h / 2);
  page.panels[pi].items.push(it);
  sel = { pi, id: it.id }; activePanel = pi; tool = 'select';
  render(); renderSide(); markDirty();
  return it;
}
function sizeFor(kind, r, extra) {
  switch (kind) {
    case 'person': { const h = Math.min(r.h * 0.78 * (extra || 0.9), r.w * 1.05); return { w: h * 0.625, h, y: r.h - h / 2 - r.h * 0.04 }; }
    case 'animal': { const s = Math.min(r.w, r.h) * 0.42; return { w: s, h: s, y: r.h - s / 2 - r.h * 0.05 }; }
    case 'object': { const o = ART.OBJ_MAP[extra]; let h = r.h * (o.k || 0.3) * 1.2, w = h * o.vb[0] / o.vb[1]; if (w > r.w * 0.85) { w = r.w * 0.85; h = w * o.vb[1] / o.vb[0]; } return { w, h }; }
  }
}
function newBubble(kind, pi = activePanel) {
  const r = layoutRects(curPage())[pi] || layoutRects(curPage())[0];
  const w = clamp(r.w * 0.5, 160, 420), h = w * (kind === 'verteller' ? 0.32 : 0.62);
  return { type: 'bubble', kind, text: tr(kind === 'verteller' ? 'strip.wolkje.beginVerteller' : 'strip.wolkje.beginTekst'), w, h, y: h / 2 + 14, fs: clamp(r.w * 0.075, 22, 46), tail: kind === 'verteller' ? null : { x: -w * 0.18, y: h * 0.85 } };
}

/* ================= muis / vinger ================= */
const stageEl = () => $('#stage');
function toPage(e) { const svg = stageEl().querySelector('svg.page'); const m = svg.getScreenCTM().inverse(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return { x: p.x, y: p.y }; }
function panelAt(pt) { return layoutRects(curPage()).findIndex(r => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h); }
/* Vingers: met twee vingers knijpen = in- of uitzoomen; met één vinger op een leeg stuk schuiven =
   de pagina verschuiven (tikken zonder schuiven kiest het vakje, zoals met de muis). */
const vingers = new Map();
let knijp = null, schuif = null;
function startKnijp() {
  if (drawing) drawing = null;
  if (drag) { if (drag.moved) markDirty(); drag = null; }
  schuif = null;
  const [a, b] = [...vingers.values()], sc = $('#stageScroll'), rc = sc.getBoundingClientRect();
  const mx = (a.x + b.x) / 2 - rc.left, my = (a.y + b.y) / 2 - rc.top;
  knijp = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: zoom, cx: sc.scrollLeft + mx, cy: sc.scrollTop + my, mx, my };
  render();
}
function knijpBeweeg() {
  if (vingers.size < 2) return;
  const [a, b] = [...vingers.values()], sc = $('#stageScroll'), rc = sc.getBoundingClientRect();
  const z = clamp(knijp.z0 * Math.hypot(a.x - b.x, a.y - b.y) / knijp.d0, 0.2, 3);
  if (Math.abs(z - zoom) < 0.005) return;
  const k = z / knijp.z0, mx = (a.x + b.x) / 2 - rc.left, my = (a.y + b.y) / 2 - rc.top;
  zoomFit = false; zoom = z; renderNow();
  sc.scrollLeft = knijp.cx * k - mx; sc.scrollTop = knijp.cy * k - my;
}
function onDown(e) {
  if (!strip || e.button > 0) return;
  if (e.pointerType === 'touch') {
    vingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); stageEl().setPointerCapture(e.pointerId);
    if (vingers.size === 2 && !knijp) { startKnijp(); return; }
    if (vingers.size > 1 || knijp) return;
  }
  const svg = stageEl().querySelector('svg.page'); if (!svg) return;
  const badge = e.target.closest && e.target.closest('[data-sfxbadge]');
  if (badge) { e.preventDefault(); activePanel = +badge.dataset.sfxbadge; sel = null; render(); groepKeuze.geluid = 'geluidjes'; showTab('geluid'); SFX.playList(SFX.soundsFor(curPage().panels[activePanel]), 0.05); return; }
  if (e.target.closest && e.target.closest('[data-auteur]')) { e.preventDefault(); vraagTekst(tr('strip.editor.auteurVraag'), strip.author).then(t => { if (t == null) return; snapshot(); strip.author = t; render(); markDirty(); }); return; }
  const pt = toPage(e), rects = layoutRects(curPage());
  const rand = e.target.closest && e.target.closest('[data-rand]');
  if (rand && tool === 'select') { e.preventDefault(); startRand(rand, pt); stageEl().setPointerCapture(e.pointerId); return; }
  if (tool === 'draw') {
    const pi = panelAt(pt); if (pi < 0) return;
    drawing = { pi, pts: [[pt.x - rects[pi].x, pt.y - rects[pi].y]] }; activePanel = pi;
    stageEl().setPointerCapture(e.pointerId); render(); return;
  }
  const hEl = e.target.closest('[data-h]'), itEl = e.target.closest('.item');
  if (hEl && sel) {
    startDrag(hEl.dataset.h, e, pt); return;
  }
  if (itEl) {
    const pi = +itEl.closest('[data-panel]').dataset.panel, id = itEl.dataset.id;
    if (!sel || sel.id !== id) selectItem(pi, id);
    startDrag('move', e, pt); return;
  }
  if (e.pointerType === 'touch') { // pas bij loslaten kiezen: misschien wil de vinger schuiven
    const sc = $('#stageScroll');
    schuif = { x: e.clientX, y: e.clientY, sl: sc.scrollLeft, st: sc.scrollTop, pt, moved: false };
    stageEl().setPointerCapture(e.pointerId); return;
  }
  kiesPlek(pt);
}
function kiesPlek(pt) {
  const pi = panelAt(pt);
  if (pi >= 0) { activePanel = pi; sel = null; render(); renderSide(); }
  else if (sel) selectItem(0, null);
}
function startDrag(mode, e, pt) {
  const it = selItem(); if (!it) return;
  const r = layoutRects(curPage())[sel.pi];
  drag = { mode, it, r, start: clone(it), p0: { x: pt.x - r.x, y: pt.y - r.y }, moved: false };
  stageEl().setPointerCapture(e.pointerId);
}
function onMove(e) {
  if (vingers.has(e.pointerId)) vingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (knijp) { knijpBeweeg(); return; }
  if (randDrag) { randBeweeg(toPage(e)); return; }
  if (schuif) {
    const dx = e.clientX - schuif.x, dy = e.clientY - schuif.y;
    if (!schuif.moved && Math.hypot(dx, dy) > 8) schuif.moved = true;
    if (schuif.moved) { const sc = $('#stageScroll'); sc.scrollLeft = schuif.sl - dx; sc.scrollTop = schuif.st - dy; }
    return;
  }
  if (drawing) {
    const r = layoutRects(curPage())[drawing.pi], pt = toPage(e), p = [pt.x - r.x, pt.y - r.y], last = drawing.pts[drawing.pts.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 2) { drawing.pts.push(p); render(); }
    return;
  }
  if (!drag) return;
  const pt = toPage(e), p = { x: pt.x - drag.r.x, y: pt.y - drag.r.y }, it = drag.it, s0 = drag.start;
  if (!drag.moved) { if (Math.hypot(p.x - drag.p0.x, p.y - drag.p0.y) < 3) return; drag.moved = true; snapshot(); }
  const rot = (s0.rot || 0) * Math.PI / 180;
  const local = (q) => { const dx = q.x - s0.x, dy = q.y - s0.y; return { x: dx * Math.cos(-rot) - dy * Math.sin(-rot), y: dx * Math.sin(-rot) + dy * Math.cos(-rot) }; };
  switch (drag.mode) {
    case 'move': it.x = s0.x + p.x - drag.p0.x; it.y = s0.y + p.y - drag.p0.y; break;
    case 'nw': case 'ne': case 'sw': case 'se': {
      const d0 = Math.hypot(drag.p0.x - s0.x, drag.p0.y - s0.y) || 1, d1 = Math.hypot(p.x - s0.x, p.y - s0.y);
      const k = Math.max(d1 / d0, 24 / Math.min(s0.w, s0.h));
      it.w = s0.w * k; it.h = s0.h * k; if (s0.fs) it.fs = s0.fs * k; if (s0.tail) it.tail = { x: s0.tail.x * k, y: s0.tail.y * k }; break;
    }
    case 'e': case 'w': { const l0 = Math.abs(local(drag.p0).x) || 1, l1 = Math.abs(local(p).x); it.w = Math.max(20, s0.w * l1 / l0); if (s0.tail) it.tail = { x: s0.tail.x * it.w / s0.w, y: s0.tail.y }; break; }
    case 'n': case 's': { const l0 = Math.abs(local(drag.p0).y) || 1, l1 = Math.abs(local(p).y); it.h = Math.max(20, s0.h * l1 / l0); if (s0.tail) it.tail = { x: s0.tail.x, y: s0.tail.y * it.h / s0.h }; break; }
    case 'rot': { let a = Math.atan2(p.y - s0.y, p.x - s0.x) * 180 / Math.PI + 90; if (a > 180) a -= 360; for (const sn of [-180, -90, 0, 90, 180]) if (Math.abs(a - sn) < 7) a = sn; it.rot = Math.round(a); break; }
    case 'tail': it.tail = local(p); break;
  }
  render();
}
function onUp(e) {
  vingers.delete(e.pointerId);
  if (knijp) { if (!vingers.size) knijp = null; return; }
  if (randDrag) { const d = randDrag; randDrag = null; if (d.moved) { markDirty(); renderSide(); } else { past.pop(); updateUndo(); } return; }
  if (schuif) { const s = schuif; schuif = null; if (!s.moved && e.type === 'pointerup') kiesPlek(s.pt); return; }
  if (drawing) {
    const d = drawing; drawing = null;
    if (d.pts.length) {
      const sw = drawOpts.width, xs = d.pts.map(p => p[0]), ys = d.pts.map(p => p[1]);
      const minx = Math.min(...xs) - sw, miny = Math.min(...ys) - sw, w = Math.max(...xs) + sw - minx, h = Math.max(...ys) + sw - miny;
      snapshot();
      curPage().panels[d.pi].items.push({ id: uid(), type: 'draw', d: pathD(d.pts.map(p => [p[0] - minx, p[1] - miny])), vb: [f(w), f(h)], color: drawOpts.color, sw, x: minx + w / 2, y: miny + h / 2, w, h, rot: 0 });
      markDirty();
    }
    render(); return;
  }
  if (!drag) return;
  const dd = drag; drag = null;
  if (dd.moved && dd.mode === 'move') {
    // naar een ander vakje gesleept?
    const pt = toPage(e), pi = panelAt(pt), rects = layoutRects(curPage());
    if (pi >= 0 && pi !== sel.pi) {
      const items = curPage().panels[sel.pi].items; items.splice(items.indexOf(dd.it), 1);
      dd.it.x += rects[sel.pi].x - rects[pi].x; dd.it.y += rects[sel.pi].y - rects[pi].y;
      curPage().panels[pi].items.push(dd.it); sel = { pi, id: dd.it.id }; activePanel = pi;
    }
  }
  if (dd.moved && dd.mode === 'move' && stapIn(dd.it, sel.pi)) { markDirty(); render(); renderSide(); return; }
  if (dd.moved) { markDirty(); render(); }
}

/* ================= zijbalk =================
   Twee standen. Niets gekozen = Toevoegen: bovenaan twee rijen knoppen,
   daaronder wat je in het gekozen vak kunt zetten. Iets gekozen = Aanpassen: bovenaan het ding zelf met 🔊 en Klaar,
   daaronder groepen (Houding, Gezicht, Kleren...) waarvan je er één tegelijk ziet. Elke soort heeft dezelfde volgorde. */
// 'blad' (de vakjes en het blad) staat niet in de rij: die open je met ▦ Vakjes onder de strip.
const TABS = [['achtergrond', 'map'], ['personen', 'users'], ['dieren', 'paw'], ['spullen', 'box'], ['praten', 'speech'], ['tekenen', 'pencil'],
  ['geluid', 'volume']].map(([id, ic]) => [id, icoon(ic), tr('strip.tab.' + id)]);
const OUDE_TABS = { vakken: 'blad', wolkjes: 'praten', tekst: 'praten', muziek: 'geluid', aanpassen: 'personen', plaatjes: 'spullen' };
const bestaatTab = t => t === 'blad' || TABS.some(x => x[0] === t);
const bewerken = () => !!selItem() && tool !== 'draw';
function renderTabs() {
  const b = bewerken();
  $('#tabs').innerHTML = TABS.map(([id, ic, n]) => `<button class="tab ${!b && tab === id ? 'active' : ''}" aria-pressed="${!b && tab === id}" data-tab="${id}" data-zeg="${esc(n)}">${ic}<small>${esc(n)}</small></button>`).join('')
    + `<button class="tab idee" data-idee="1" data-zeg="${esc(tr('strip.idee.knop'))}">${icoon('bulb')}<small>${esc(tr('strip.idee.knop'))}</small></button>`;
}
// Een knop in de rij: naar Toevoegen, met dat onderwerp (wat gekozen was laat je los).
function showTab(t) {
  if (t === 'plaatjes') bibThema = 'fotos';
  t = OUDE_TABS[t] || t;
  if (window.MUSIC && !(t === 'geluid' && groepKeuze.geluid === 'muziek')) MUSIC.stop(); if (window.SFX) SFX.stop();
  tab = t; if (sel) { sel = null; render(); }
  if (t !== 'tekenen' && tool === 'draw') { tool = 'select'; render(); }
  render(); renderSide(); $('#tabBody').scrollTop = 0; // render: de knop Vakjes en de geluid-bolletjes
}
const mini = (vb, svg) => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet">${svg}</svg>`;
const thumbCache = new Map();
function thumb(key, fn) { if (!thumbCache.has(key)) thumbCache.set(key, fn()); return thumbCache.get(key); }
function pal(data, inner, label, cls = '') { return `<div class="pal ${cls}" data-add='${esc(JSON.stringify(data))}'${label ? ` data-zeg="${esc(label)}"` : ''}>${inner}${label ? `<span>${esc(label)}</span>` : ''}</div>`; }
function swatches(list, cur, attr) { return `<div class="swatches">${list.map(c => `<button class="sw ${c === cur ? 'sel' : ''}" style="background:${c}" data-${attr}="${c}" title="${c}"></button>`).join('')}</div>`; }
function chips(list, cur, attr) { return `<div class="chips">${list.map(([v, n]) => `<button class="chip ${v === cur ? 'sel' : ''}" data-${attr}="${v}" data-zeg="${esc(n)}">${esc(n)}</button>`).join('')}</div>`; }
// Een keuze als plaatje met een woord eronder (data = de data-* van de keuze, als [naam, waarde]).
function keuze([attr, waarde], plaatje, label, aan) { return `<div class="pal ${aan ? 'sel' : ''}" data-${attr}='${esc(waarde)}' data-zeg="${esc(label)}">${plaatje}<span>${esc(label)}</span></div>`; }
// Het nummer in de vraag heeft dezelfde kleur als de rand om het gekozen vak.
function vraag(tekst, nr) {
  const vak = nr ? tr('strip.editor.vak', { nr }) : '';
  const label = vak ? `<strong>${esc(vak)}</strong> · ` : '';
  const voorlezen = vak ? vak + '. ' + tekst : tekst;
  return `<h3 class="vraag"><span>${label}${esc(tekst)}</span><button class="zeg" data-zeg="${esc(voorlezen)}" title="${esc(tr('strip.voorlezen'))}">${icoon('read')}</button></h3>`;
}
function kopje(ic, tekst) { return `<h3 class="kopje"><b>${ic}</b>${esc(tekst)}</h3>`; }

// Groepen: een rij knoppen met een plaatje; je ziet de inhoud van één groep tegelijk.
// De keuze wordt onthouden per soort ding, zodat het volgende poppetje op dezelfde groep opent.
const groepKeuze = { praten: 'wolkjes', geluid: 'geluidjes' };
function groepen(soort, lijst) { // lijst: [{ id, ic, n, html() }]
  let cur = lijst.find(g => g.id === groepKeuze[soort]); if (!cur) cur = lijst[0];
  const rij = lijst.length < 2 ? '' : `<div class="groepen">${lijst.map(g => `<button class="groep ${g === cur ? 'sel' : ''}" data-groep="${soort}|${g.id}" data-zeg="${esc(g.n)}"><b>${g.ic}</b><span>${esc(g.n)}</span></button>`).join('')}</div>`;
  return { rij, inhoud: cur ? cur.html() : '' };
}

function renderSide() {
  renderTabs();
  const body = $('#tabBody'), b = bewerken();
  $('.side').classList.toggle('bewerk', b);
  body.innerHTML = b ? bewerkHTML() : toevoegHTML();
  if (b) { const ta = body.querySelector('textarea'); if (ta && focusTextNext) { ta.focus(); ta.select(); } }
  focusTextNext = false;
}
let focusTextNext = false;

function toevoegHTML() {
  let h = '';
  const vakNr = activePanel + 1;
  switch (tab) {
    case 'blad': {
      const [W, H] = pageSize();
      const eigen = curPage().rows || curPage().hs;
      h += `<h3>${esc(tr('strip.vakken.ditVakje', { nr: vakNr }))}</h3><div class="chips"><button class="chip" data-vak="breder">${esc(tr('strip.vakken.knopBreder'))}</button><button class="chip" data-vak="splits">${esc(tr('strip.vakken.knopSplits'))}</button>`
        + (eigen ? `<button class="chip" data-vak="gelijk">${esc(tr('strip.vakken.knopGelijk'))}</button>` : '') + `</div><p class="note">${esc(tr('strip.vakken.uitlegMaat'))}</p>`;
      h += vraag(tr('strip.vakken.hoeveel')) + `<div class="grid layout-pick">` + LAYOUTS.map(L => {
        const rects = layoutRects({ layout: L.id }), n = tr('strip.vakken.aantal', { aantal: rects.length });
        return `<div class="pal ${curPage().layout === L.id ? 'sel' : ''}" data-layout="${L.id}" data-zeg="${esc(n)}">${mini(`0 ${HEADER - 20} ${W} ${H - HEADER + 20}`, rects.map(r => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#fff" stroke="${OL}" stroke-width="22"/>`).join(''))}<span>${esc(n)}</span></div>`;
      }).join('') + `</div><p class="note">${esc(tr('strip.vakken.geenZorgen'))}</p>`;
      h += `<h3>${esc(tr('strip.vakken.blad'))}</h3>${chips([['staand', tr('strip.vakken.staand')], ['liggend', tr('strip.vakken.liggend')]], strip.orient, 'orient')}`;
      h += letterKeuze();
      break;
    }
    case 'achtergrond': {
      // Kan de plek van dit vakje bewegen, dan staat er bovenaan een knop met een bewegend voorbeeld.
      const leeft = () => {
        const p = curPage().panels[activePanel]; if (!p.bg || p.bg.type !== 'scene' || !ANIM.plekKan(p.bg.id)) return '';
        const n = tr(p.leef ? 'strip.plek.stil' : 'strip.plek.beweeg');
        return `<div class="pal plekleeft ${p.leef ? 'sel' : ''}" data-leef="1" data-zeg="${esc(n)}"><i class="a-plek">${mini('0 0 400 300', ART.scene(p.bg.id))}</i><span>✨ ${esc(n)}</span></div>`;
      };
      const plek = () => vraag(tr('strip.achtergrond.voorVak'), vakNr) + `<div class="grid big">`
        + ART.SCENES.map(sc => { const n = naam('s', sc.id, sc.n); return `<div class="pal" data-bg='${JSON.stringify({ type: 'scene', id: sc.id })}' data-zeg="${esc(n)}">${thumb('sc' + sc.id, () => mini('0 0 400 300', ART.scene(sc.id)))}<span>${esc(n)}</span></div>`; }).join('') + `</div>`
        + `<h3>${esc(tr('strip.achtergrond.ofKleur'))}</h3>` + `<div class="swatches">${ART.BGCOLORS.map(c => `<button class="sw" style="background:${c}" data-bg='${JSON.stringify({ type: 'color', color: c })}'></button>`).join('')}</div>`
        + `<button class="bigbtn yellow" data-act2="bgimg">${esc(tr('strip.achtergrond.eigenFoto'))}</button><div class="row"><button class="chip" data-act2="bgall">${esc(tr('strip.achtergrond.alleVakjes'))}</button><button class="chip" data-bg='null'>${esc(tr('strip.achtergrond.leeg'))}</button></div>`;
      // Weer: elke tegel laat het weer zien op de achtergrond van dit vakje. Je kunt er meer dan één kiezen.
      const weer = () => {
        const p = curPage().panels[activePanel], nu = (p.weer || []).filter(w => ANIM.WEER.includes(w));
        const achter = p.bg && p.bg.type === 'scene' ? ART.scene(p.bg.id) : `<rect width="400" height="300" fill="${p.bg && p.bg.type === 'color' ? p.bg.color : '#bfe3ff'}"/>`;
        const tegel = (id, n, aan) => keuze(['weer', id], mini('0 0 400 300', achter + ANIM.weer(id ? [id] : [], 400, 300, { beweeg: true, zaad: 3, groot: 2.2 })), n, aan);
        return leeft() + vraag(tr('strip.weer.voorVak'), vakNr) + `<div class="grid big weer">` + tegel('', tr('strip.weer.geen'), !nu.length)
          + ANIM.WEER.map(id => tegel(id, tr('strip.weer.' + id), nu.includes(id))).join('') + '</div>';
      };
      const g = groepen('achtergrond', [{ id: 'plek', ic: '🏞️', n: tr('strip.achtergrond.groepPlek'), html: plek }, { id: 'weer', ic: '✨', n: tr('strip.weer.groep'), html: weer }]);
      h += g.rij + g.inhoud;
      break;
    }
    case 'personen':
      h += vraag(tr('strip.personen.kies'), vakNr) + `<div class="grid">`
        + ART.PEOPLE.filter(toonPersoon).map(pp => pal({ type: 'person', preset: pp.id }, thumb('pp' + pp.id, () => { const a = ART.person(pp.p); return mini('0 0 200 320', a.svg); }), naam('p', pp.id, pp.n))).join('') + '</div>';
      break;
    case 'dieren':
      h += vraag(tr('strip.dieren.titel'), vakNr) + `<div class="grid">` + ART.ANIMALS.map(a => pal({ type: 'animal', kind: a.id }, thumb('an' + a.id, () => mini('0 0 200 200', ART.animal(a.id).svg)), naam('a', a.id, a.n))).join('') + '</div>';
      break;
    case 'spullen':
      h += bibliotheekHtml();
      break;
    case 'praten': {
      const g = groepen('praten', [
        { id: 'wolkjes', ic: '💬', n: tr('strip.praten.wolkjes'), html: () => vraag(tr('strip.wolkjes.titel'), vakNr) + `<div class="grid">` + BUBBLES.map(([k, n]) => pal({ type: 'bubble', kind: k }, bubbleThumb(k), n)).join('') + '</div>' },
        { id: 'tekst', ic: '🔤', n: tr('strip.tab.tekst'), html: () => vraag(tr('strip.tekst.toevoegen'), vakNr) + `<button class="bigbtn" data-act2="text-gewoon">${esc(tr('strip.tekst.gewoon'))}</button><button class="bigbtn" data-act2="text-vet" style="background:#2b2536">${esc(tr('strip.tekst.dik'))}</button>` },
        { id: 'knal', ic: '💥', n: tr('strip.praten.knal'), html: () => vraag(tr('strip.tekst.knalwoorden'), vakNr) + `<div class="grid small">` + POW_WORDS.map((w, i) => pal({ type: 'pow', text: w, color: POW_COLORS[i % POW_COLORS.length] }, thumb('pw' + w, () => mini('-80 -40 160 80', textSvg(w, 150, 70, 40, { bold: true, color: POW_COLORS[i % POW_COLORS.length], stroke: OL, strokeW: 0.2 }))), '')).join('') + '</div>' },
      ]);
      h += g.rij + g.inhoud;
      break;
    }
    case 'tekenen':
      h += vraag(tr('strip.tekenen.titel')) + `<button class="bigbtn ${tool === 'draw' ? 'yellow' : ''}" data-act2="drawtoggle">${esc(tr(tool === 'draw' ? 'strip.tekenen.klaar' : 'strip.tekenen.begin'))}</button>`;
      h += `<p class="note">${esc(tr('strip.tekenen.uitleg'))}</p>`;
      h += `<h3>${esc(tr('strip.kleur'))}</h3>${swatches(DRAWCOLORS, drawOpts.color, 'dcolor')}<h3>${esc(tr('strip.tekenen.dikte'))}</h3>${chips([[3, 'dun'], [6, 'normaal'], [12, 'dik'], [24, 'heelDik']].map(([v, n]) => [String(v), tr('strip.tekenen.' + n)]), String(drawOpts.width), 'dwidth')}`;
      break;
    case 'geluid': {
      const g = groepen('geluid', [{ id: 'geluidjes', ic: '🔊', n: tr('strip.geluid.groep'), html: geluidjesHTML }, { id: 'muziek', ic: '🎵', n: tr('strip.tab.muziek'), html: muziekHTML }]);
      h += g.rij + g.inhoud;
      break;
    }
  }
  return h;
}
// Foto's (een thema in Spullen): zoeken op internet, een eigen foto, en de foto's die je al eerder gebruikte.
function fotosHTML() {
  setTimeout(loadLibrary, 0);
  return `<h3>${esc(tr('strip.plaatjes.zoekTitel'))}</h3><div class="row"><input id="webQ" class="webinput" placeholder="${esc(tr('strip.plaatjes.zoekVoorbeeld'))}" value="${esc(webSearch.q)}"><button class="chip sel" data-act2="websearch">${esc(tr('strip.plaatjes.zoek'))}</button></div>`
    + `<div class="row" style="margin-top:6px">${chips([['tekening', tr('strip.plaatjes.tekeningen')], ['foto', tr('strip.plaatjes.fotos')]], webSearch.soort, 'websoort')}</div><div id="webGrid">${webGridHTML()}</div>`
    + `<h3>${esc(tr('strip.plaatjes.computerTitel'))}</h3><button class="bigbtn yellow" data-act2="upload">${esc(tr('strip.plaatjes.kies'))}</button><h3>${esc(tr('strip.plaatjes.mijn'))}</h3><div id="libGrid" class="grid"><span class="note">${esc(tr('strip.evenLaden'))}</span></div>`;
}
function muziekHTML() {
  const cur = strip.music || '', on = window.MUSIC ? MUSIC.playing() : null;
  return vraag(tr('strip.muziek.titel')) + `<p class="note">${tr('strip.muziek.uitleg')}</p><div class="musiclist">`
    + `<div class="mrow ${cur ? '' : 'sel'}"><button class="mpick" data-music="">${esc(tr('strip.muziek.geen'))}</button></div>`
    + MUSIC.TUNES.map(t => `<div class="mrow ${cur === t.id ? 'sel' : ''}"><button class="mpick" data-music="${t.id}">${t.e} ${esc(naam('m', t.id, t.n))}${cur === t.id ? ' ✔️' : ''}</button><button class="mplay ${on === t.id ? 'on' : ''}" data-mplay="${t.id}" title="${esc(tr('strip.luister'))}">${on === t.id ? '⏹️' : '🔊'}</button></div>`).join('') + `</div>`;
}
function geluidjesHTML() {
  const vakNr = activePanel + 1, p = curPage().panels[activePanel], own = Array.isArray(p.sfx), cur = SFX.soundsFor(p);
  const row = id => { const x = SFX.get(id); return `<div class="mrow"><button class="mpick" data-sfxplay="${id}">${x.e} ${esc(naam('g', id, x.n))}${x.amb ? ` <small>${esc(tr('strip.geluid.achtergrondKort'))}</small>` : ''}</button><button class="mplay" data-sfxplay="${id}" title="${esc(tr('strip.luister'))}">🔊</button><button class="mplay" data-sfxdel="${id}" title="${esc(tr('strip.geluid.weghalen'))}">✖</button></div>`; };
  let h = vraag(tr('strip.geluid.inVak', { nr: vakNr }));
  h += cur.length ? `<div class="musiclist">${cur.map(row).join('')}</div>` : `<p class="note">${esc(tr('strip.geluid.nogGeen'))}</p>`;
  if (own) h += `<div class="row" style="margin-top:6px"><button class="chip" data-sfxact="auto">${esc(tr('strip.geluid.appKiest'))}</button></div>`;
  h += `<h3>${esc(tr('strip.geluid.kiesZelf'))}</h3><div class="sfxgrid">` + SFX.LIST.map(x => `<button class="sfxbtn ${x.amb ? 'amb' : ''} ${cur.includes(x.id) ? 'sel' : ''}" data-sfxadd="${x.id}"${x.amb ? ` title="${esc(tr('strip.geluid.achtergrond'))}"` : ''}><b>${x.e}</b>${esc(naam('g', x.id, x.n))}</button>`).join('') + `</div>`;
  return h;
}

function bubbleThumb(k) { return thumb('bu' + k, () => { const b = newBubble(k, 0); b.id = 'demo' + k; b.w = 200; b.h = k === 'verteller' ? 80 : 124; b.tail = k === 'verteller' ? null : { x: -40, y: 100 }; b.text = ''; return mini('-120 -80 240 190', bubbleShape(b).s); }); }

/* ---- aanpassen ---- */
// Naam en plaatje van een ding, voor het kopje bovenaan.
function dingNaam(it) {
  switch (it.type) {
    case 'person': { const pp = it.preset && ART.PEOPLE.find(p => p.id === it.preset); return pp ? naam('p', pp.id, pp.n) : tr('strip.aanpassen.poppetje'); }
    case 'animal': { const a = ART.ANIMALS.find(x => x.id === it.kind); return a ? naam('a', a.id, a.n) : ''; }
    case 'object': { const o = ART.OBJ_MAP[it.kind]; return o ? naam('o', it.kind, o.n) : ''; }
    case 'bubble': return tr('strip.aanpassen.wolkje');
    case 'text': return tr(it.style === 'knal' ? 'strip.praten.knal' : 'strip.tab.tekst');
    case 'draw': return tr('strip.aanpassen.streep');
    case 'image': return tr('strip.aanpassen.plaatje');
  }
  return '';
}
function dingPlaatje(it) {
  if (it.type === 'bubble') return bubbleThumb(it.kind);
  if (it.type === 'image') { const src = (strip.assets || {})[it.asset]; return src ? `<img src="${esc(src)}" alt="">` : '🖼️'; }
  if (it.type === 'text') return `<b class="kopletter">Aa</b>`;
  if (it.type === 'draw') return `<b class="kopletter">✏️</b>`;
  const vb = it.type === 'person' ? '0 0 200 320' : it.type === 'animal' ? '-20 -40 240 250' : (o => `-10 -10 ${o.vb[0] + 20} ${o.vb[1] + 20}`)(ART.OBJ_MAP[it.kind]);
  return mini(vb, getArt(it).svg);
}
const groepSoort = it => !it ? '' : it.type === 'object' ? 'o:' + it.kind : it.type;
// Doorzichtig maken: een groot schuifje, onderaan de groep Kleur.
function doorzichtigHTML(it) {
  const n = tr('strip.aanpassen.doorzichtig');
  return kopje('👻', n) + `<label class="doorzichtig" data-zeg="${esc(n)}"><input type="range" min="20" max="100" value="${Math.round((it.op != null ? it.op : 1) * 100)}" data-op="1"></label>`;
}
function bewerkHTML() {
  const it = selItem(), n = dingNaam(it), lijst = groepenVoor(it);
  const kleur = lijst.find(g => g.id === 'kleur') || lijst[lijst.length - 1];
  if (kleur) { const h = kleur.html; kleur.html = () => h() + doorzichtigHTML(it); }
  const g = groepen(groepSoort(it), [...lijst, beweegGroep(it)]);
  return `<div class="bewerkkop"><div class="kop"><div class="kopplaatje">${dingPlaatje(it)}</div><div class="kopnaam">${esc(n)}</div>`
    + `<button class="zeg groot" data-zeg="${esc(n)}" title="${esc(tr('strip.voorlezen'))}">${icoon('read')}</button><button class="klaar" data-act2="klaar" data-zeg="${esc(tr('strip.balk.klaar'))}">${icoon('check')} ${esc(tr('strip.balk.klaar'))}</button></div>${g.rij}</div>`
    + `<div class="groepinhoud">${g.inhoud}</div>`;
}
/* ---- beweging: elk ding kan bewegen, het kind kiest het zelf (anim.js) ----
   Een tegel laat het ding zelf zien terwijl het die beweging maakt: dan hoef je de woorden niet te kunnen lezen. */
function animMini(it, id) {
  const kl = ANIM.klassen({ anim: Array.isArray(id) ? id : [id] });
  return `<div class="animmini ${kl}" style="--s:64px;--pw:120px;--r0:-90px;--r1:90px;--rt:2.4s;--u0:70px;--u1:-70px"><div class="bw"><div class="b0"><div class="b1"><div class="b2"><div class="b3"><div class="b4">${dingPlaatje(it)}</div></div></div></div></div></div></div>`;
}
function beweegGroep(it) {
  const T = k => tr('strip.anim.' + k), v = ANIM.voor(it, ['object', 'person', 'animal'].includes(it.type) ? getArt(it).svg : ''), aan = (it.anim || []).filter(id => ANIM.LIJST[id]);
  const tegel = id => keuze(['anim', id], animMini(it, id), T(id), aan.includes(id));
  const losse = () => `<div class="grid groot beweeg">` + v.deel.concat(v.past).map(tegel).join('') + '</div>'
    + (v.gek.length ? kopje('🤪', T('gek')) + `<div class="grid beweeg">` + v.gek.map(tegel).join('') + '</div>' : '')
    + (aan.length > 1 ? `<p class="note">${esc(T('samen'))}</p>` : '');
  return { id: 'beweging', ic: '✨', n: T('groep'), html: () =>
    Beweegkeuze.html(it, curPage().panels[sel.pi], animMini).replace('<!--losse-->', losse) };
}
// Bewegen aan of uit voor deze strip (de knop bovenaan). Bij aanzetten een tip als er nog niets beweegt.
function zetBeweeg(aan) {
  if (!strip || beweegt() === !!aan) return;
  if (aan) strip.beweeg = true; else delete strip.beweeg;
  const iets = strip.pages.some(pg => pg.panels.some(p => (p.weer || []).length || p.leef || p.items.some(i => i.route || i.anim?.length)));
  toast(tr(!aan ? 'strip.anim.uitToast' : iets ? 'strip.anim.aanToast' : 'strip.anim.aanTip'), aan && !iets ? 4500 : 2200);
  render(); renderSide(); markDirty();
}
const HOUDING_BIJ = { person: { zwaai: 'zwaaien', juich: 'juichen', loop: 'lopen' }, animal: { loop: 'lopen' } };

function doeBeweging(it, opdracht) {
  const [soort, waarde] = opdracht.split(':');
  const vak = curPage().panels[sel.pi];
  const pasAan = fn => {
    if (it !== selItem()) return;
    const body = $('#tabBody'), boven = body.scrollTop;
    snapshot();
    fn();
    if (it.anim?.length || it.route) strip.beweeg = true;
    else { delete it.anim; delete it.wanneer; }
    render(); renderSide(); markDirty();
    if (soort === 'los') {
      body.querySelector('.bk-losse').open = true;
      body.scrollTop = boven;
    }
  };
  if (soort === 'test') {
    const data = kijkData(true);
    Kijker.open(data, { mode: 'vakjes', startVak: { pi: pageIdx, n: sel.pi }, alleenVak: true,
      meteen: true, speel: true, lees: openViewer.lees !== false, muted: !!openViewer.muted,
      sfxOff: !!openViewer.sfxOff, rustig: !!openViewer.rustig,
      onClose: ({ muted, sfxOff, lees, rustig }) => { Object.assign(openViewer, { muted, sfxOff, lees, rustig }); render(); } });
    return;
  }
  if (soort === 'route') {
    Beweegpad.kies(it, vak, layoutRects(curPage())[sel.pi], doel => pasAan(() => {
      it.route = doel;
      if (it.anim) it.anim = it.anim.filter(id => !Beweegpad.pad(id));
    }));
    return;
  }
  if (soort === 'wisroute') return pasAan(() => { delete it.route; });
  if (soort === 'tempo' && it.route) return pasAan(() => { it.route.tempo = Number(waarde); });
  if (soort === 'tijd') return pasAan(() => { if (waarde === 'nu') delete it.wanneer; else it.wanneer = waarde; });
  if (soort === 'stil') return pasAan(() => { delete it.route; delete it.anim; });
  if (soort !== 'los' && soort !== 'set') return;
  const set = soort === 'set' ? Beweegkeuze.sets(it).find(s => s.id === waarde) : null;
  if (!set && soort === 'set') return;
  pasAan(() => {
    it.anim = set ? set.anim.slice() : ANIM.zet(it.anim, waarde);
    if (it.anim.some(Beweegpad.pad)) delete it.route;
    if (set?.opt) it.opt = { ...it.opt, ...set.opt };
    const houding = set?.pose || (it.anim.includes(waarde) && HOUDING_BIJ[it.type]?.[waarde]);
    if (houding) { if (it.type === 'person') it.p.pose = houding; else it.pose = houding; }
  });
}
const PV = '0 0 200 320', HOOFD = '40 -6 120 124', BOVEN = '22 -14 156 196', ONDER = '30 150 140 170';
function groepenVoor(it) {
  const T = k => tr('strip.aanpassen.' + k);
  if (it.type === 'person') {
    const P = Object.assign({}, it.p), lijf = (extra, vb = PV) => mini(vb, getArt({ type: 'person', p: Object.assign({}, P, extra) }).svg);
    return [
      { id: 'houding', ic: '🤸', n: T('houding'), html: () => `<div class="grid groot">` + Object.entries(ART.POSES).map(([k, po]) => keuze(['pp', JSON.stringify({ pose: k })], lijf({ pose: k }), naam('h', k, po.n), P.pose === k)).join('') + '</div>' },
      { id: 'gezicht', ic: lijf({ expr: 'blij' }, HOOFD), n: T('gezicht'), html: () => `<div class="grid">` + ART.EXPRS.map(([k, n]) => keuze(['pp', JSON.stringify({ expr: k })], lijf({ expr: k }, HOOFD), naam('gezicht', k, n), P.expr === k)).join('') + '</div>'
        + kopje('🖐️', T('huid')) + swatches(ART.SKINS, P.skin, 'pskin') },
      { id: 'haar', ic: '💇', n: T('haar'), html: () => `<div class="grid">` + ART.HAIRS.map(([k, n]) => keuze(['pp', JSON.stringify({ hair: k })], lijf({ hair: k, expr: 'blij' }, HOOFD), naam('haar', k, n), P.hair === k)).join('') + '</div>'
        + kopje('🎨', T('haarkleur')) + swatches(ART.HAIRCOLORS, P.hairColor, 'phair') },
      { id: 'kleren', ic: '👕', n: T('kleren'), html: () => kopje('👕', T('shirt')) + `<div class="grid">` + [['kort', T('korteMouwen')], ['lang', T('langeMouwen')]].map(([k, n]) => keuze(['psleeves', k], lijf({ sleeves: k, pose: 'armenopen' in ART.POSES ? 'armenopen' : P.pose }, BOVEN), n, (P.sleeves || 'kort') === k)).join('') + '</div>'
        + `<div style="margin-top:8px">${swatches(ART.COLORS, P.shirt, 'pshirt')}</div>`
        + kopje('👖', T('broekOfRok')) + `<div class="grid">` + [['broek', T('langeBroek')], ['kort', T('korteBroek')], ['rok', T('rok')]].map(([k, n]) => keuze(['pbottom', k], lijf({ bottom: k, pose: 'staan' }, ONDER), n, P.bottom === k)).join('') + '</div>'
        + `<div style="margin-top:8px">${swatches(ART.COLORS, P.pants, 'ppants')}</div>`
        + kopje('👟', T('schoenen')) + swatches(ART.COLORS, P.shoes, 'pshoes') },
      { id: 'extra', ic: '🎩', n: T('extras'), html: () => `<div class="grid">` + ART.ACCS.map(([k, n]) => keuze(['pacc', k], lijf({ acc: [k], expr: 'blij', pose: 'staan' }, BOVEN), naam('extra', k, n), (P.acc || []).includes(k))).join('') + '</div>'
        + kopje('🎨', T('kleurExtra')) + swatches(ART.COLORS, P.accColor || '#d6334a', 'paccc') },
    ];
  }
  if (it.type === 'animal') {
    const pose = it.pose || 'staan', a = ART.ANIMALS.find(x => x.id === it.kind);
    return [
      { id: 'houding', ic: '🤸', n: T('houding'), html: () => `<div class="grid groot">` + ART.ANIMAL_POSES.map(([k, n]) => keuze(['apose', k], mini('-20 -40 240 250', getArt({ type: 'animal', kind: it.kind, expr: it.expr, color: it.color, pose: k }).svg), naam('dierhouding', k, n), pose === k)).join('') + '</div>'
        + (pose === 'slapen' ? `<p class="note">${esc(T('slapen'))}</p>` : '') },
      { id: 'gezicht', ic: mini('0 0 200 200', ART.animal(it.kind, 'blij', it.color).svg), n: T('gezicht'), html: () => `<div class="grid">` + ART.EXPRS.map(([k, n]) => keuze(['ap', k], mini('0 0 200 200', ART.animal(it.kind, k, it.color).svg), naam('gezicht', k, n), it.expr === k)).join('') + '</div>' },
      { id: 'kleur', ic: '🎨', n: tr('strip.kleur'), html: () => swatches([a.c, ...ART.COLORS], it.color || a.c, 'acolor') },
    ];
  }
  if (it.type === 'object') {
    const o = ART.OBJ_MAP[it.kind], vb = `-10 -10 ${o.vb[0] + 20} ${o.vb[1] + 20}`, lijst = [];
    // zelf iets typen op het ding (zoals een naam op de taart): staat vooraan
    if (o.tekst) lijst.push({ id: 'otekst', ic: '🔤', n: naam('optie', it.kind + '.' + o.tekst.k, o.tekst.n),
      html: () => `<input class="textedit" data-otekst="${esc(o.tekst.k)}" maxlength="${o.tekst.max || 20}" placeholder="${esc(T('typNaam'))}" value="${esc((it.opt || {})[o.tekst.k] || '')}" autocomplete="off">` });
    for (const [k, optNaam, keuzes] of (o.opts || [])) {
      const cur = ((it.opt || {})[k]) || keuzes[0][0];
      // een zitplaats (wie zit erin?): de personen als hoofd en schouders, 'niemand' als het lege voertuig
      const zit = (o.zit || []).includes(k), pp = v => zit && ART.PEOPLE.find(x => x.id === v);
      const plaatje = v => pp(v) ? thumb('zit' + v, () => mini('30 14 140 140', ART.person(pp(v).p).svg)) : mini(vb, getArt({ type: 'object', kind: it.kind, color: it.color, opt: Object.assign({}, it.opt, { [k]: v }) }).svg);
      const label = (v, n) => pp(v) ? naam('p', v, n) : naam('optie', it.kind + '.' + k + '_' + v, n);
      // het knopje van de groep: bij een zitplaats een gezichtje, anders het ding met de andere keuze
      const ic = zit ? '🧑' : plaatje((keuzes.find(([v]) => v !== keuzes[0][0]) || keuzes[0])[0]);
      lijst.push({ id: k, ic, n: naam('optie', it.kind + '.' + k, optNaam), html: () => `<div class="grid${zit ? '' : ' groot'}">` + keuzes.filter(([v]) => !pp(v) || toonPersoon(pp(v)) || cur === v).map(([v, n]) => keuze(['oopt', JSON.stringify({ [k]: v })], plaatje(v), label(v, n), cur === v)).join('') + '</div>'
        + (zit ? `<p class="note">${esc(tr('strip.aanpassen.zitSlepen'))}</p>` : '') });
    }
    lijst.push({ id: 'kleur', ic: '🎨', n: tr('strip.kleur'), html: () => swatches([o.c, ...ART.COLORS.filter(c => c !== o.c)], it.color || o.c, 'ocolor') });
    return lijst;
  }
  if (it.type === 'bubble') return [
    { id: 'tekst', ic: '🔤', n: tr('strip.tab.tekst'), html: () => `<textarea class="textedit" data-text="1" placeholder="${esc(T('typTekst'))}">${esc(it.text || '')}</textarea>`
      + kopje('💬', T('soortWolkje')) + `<div class="grid small">` + BUBBLES.map(([k, n]) => keuze(['bkind', k], bubbleThumb(k), n, it.kind === k)).join('') + '</div>' + `<p class="note">${tr('strip.aanpassen.tipPuntje')}</p>` },
    { id: 'letters', ic: '🔠', n: T('letters'), html: () => `<div class="row"><button class="chip" data-fs="-1">A−  ${esc(T('kleiner'))}</button><button class="chip" data-fs="1">A+  ${esc(T('groter'))}</button><button class="chip ${it.bold ? 'sel' : ''}" data-bold="1">𝗕 ${esc(T('dik'))}</button></div><div style="margin-top:8px">${swatches(TEXTCOLORS, it.color || OL, 'tcolor')}</div>` },
    { id: 'kleur', ic: '🎨', n: tr('strip.kleur'), html: () => swatches(['#ffffff', '#fff6b3', '#ffe0e3', '#d4f1ff', '#e0ffd8', '#efe6ff', '#ffd6a5', '#2b2536'], it.fill || (it.kind === 'verteller' ? '#fff6b3' : '#ffffff'), 'bfill') },
  ];
  if (it.type === 'text') return [
    { id: 'tekst', ic: '🔤', n: tr('strip.tab.tekst'), html: () => `<textarea class="textedit" data-text="1" placeholder="${esc(T('typTekst'))}">${esc(it.text || '')}</textarea>`
      + kopje('✨', T('stijl')) + chips([['gewoon', T('gewoon')], ['vet', T('dik')], ['knal', T('knal')]], it.style || 'gewoon', 'tstyle')
      + kopje('🔠', T('grootte')) + `<div class="row"><button class="chip" data-fs="-1">A− ${esc(T('kleiner'))}</button><button class="chip" data-fs="1">A+ ${esc(T('groter'))}</button></div>` },
    { id: 'kleur', ic: '🎨', n: tr('strip.kleur'), html: () => swatches([...TEXTCOLORS, ...POW_COLORS], it.color || (it.style === 'knal' ? '#ffd23f' : OL), 'tcolor') },
  ];
  if (it.type === 'draw') return [{ id: 'kleur', ic: '🎨', n: tr('strip.kleur'), html: () => kopje('🎨', tr('strip.kleur')) + swatches(DRAWCOLORS, it.color, 'drcolor') }];
  if (it.type === 'image') return [{ id: 'info', ic: '🖼️', n: T('plaatje'), html: () => `<p class="note">${esc(T('plaatjeUitleg'))}</p>${it.credit ? `<p class="note">${esc(tr('strip.aanpassen.gemaaktDoor', { wie: it.credit }))}</p>` : ''}` }];
  return [];
}

/* ---- bibliotheek: spullen, dieren, personen en achtergronden per thema (zie pakketten/) ---- */
// Thema-knoppen bovenaan (eerst ⭐ Favorieten en 🕘 Laatst gebruikt), daaronder alleen dat thema, of wat
// er bij de zoekwoorden past. Favorieten en laatst gebruikt staan per kind op de server.
// Geheime figuren (geheim: true in ART.PEOPLE) zie je pas als je het geheime woord zoekt; daarna blijven ze (per kind).
const GEHEIM_WOORD = 'geheim';
const geheimOpen = () => { try { return localStorage.getItem('strip-geheim-' + mijnId) === '1'; } catch { return false; } };
const toonPersoon = pp => !pp.geheim || geheimOpen();
function zoekGeheim(tekst) {
  if (geheimOpen() || Pakketten.norm(tekst) !== GEHEIM_WOORD) return;
  try { localStorage.setItem('strip-geheim-' + mijnId, '1'); } catch { }
  toast(tr('strip.geheim.gevonden'), 4500); SFX.play('tada');
}
let bib = { favorieten: [], recent: [] }, bibThema = null, bibZoek = '', bibTimer = 0;
async function laadBibliotheek() {
  try { bib = await api('GET', 'api/bibliotheek'); } catch { }
  try { bibThema = localStorage.getItem('strip-thema-' + mijnId); } catch { }
  if (tab === 'spullen' && strip) renderSide();
}
function bewaarBibliotheek() { clearTimeout(bibTimer); bibTimer = setTimeout(() => api('PUT', 'api/bibliotheek', bib).catch(() => { }), 800); }
function gebruikt(sl) { bib.recent = [sl, ...bib.recent.filter(k => k !== sl)].slice(0, 24); bewaarBibliotheek(); }
function zetFavoriet(sl) {
  const aan = !bib.favorieten.includes(sl);
  bib.favorieten = aan ? [sl, ...bib.favorieten] : bib.favorieten.filter(k => k !== sl);
  bewaarBibliotheek(); renderSide(); toast(tr(aan ? 'strip.bib.favorietAan' : 'strip.bib.favorietUit'));
}
function bibItem(sl) { // sleutel -> { sleutel, naam, html }
  const [t, id] = sl.split(':');
  if (t === 'o') { const o = ART.OBJ_MAP[id]; return o && { sleutel: sl, naam: naam('o', id, o.n), data: { type: 'object', kind: id }, svg: () => thumb('ob' + id, () => mini(`0 0 ${o.vb[0]} ${o.vb[1]}`, ART.object(id).svg)) }; }
  if (t === 'a') { const a = ART.ANIMALS.find(x => x.id === id); return a && { sleutel: sl, naam: naam('a', id, a.n), data: { type: 'animal', kind: id }, svg: () => thumb('an' + id, () => mini('0 0 200 200', ART.animal(id).svg)) }; }
  if (t === 'p') { const pp = ART.PEOPLE.find(x => x.id === id); return pp && { sleutel: sl, naam: naam('p', id, pp.n), data: { type: 'person', preset: id }, svg: () => thumb('pp' + id, () => mini('0 0 200 320', ART.person(pp.p).svg)) }; }
  if (t === 's') { const sc = ART.SCENES.find(x => x.id === id); return sc && { sleutel: sl, naam: naam('s', id, sc.n), bg: { type: 'scene', id }, svg: () => thumb('sc' + id, () => mini('0 0 400 300', ART.scene(id))) }; }
  return null;
}
const alleItems = () => [...ART.OBJECTS.map(o => 'o:' + o.id), ...ART.ANIMALS.map(a => 'a:' + a.id), ...ART.PEOPLE.filter(toonPersoon).map(p => 'p:' + p.id), ...ART.SCENES.map(x => 's:' + x.id)].map(bibItem).filter(Boolean);
function bibTegel(it) {
  const fav = bib.favorieten.includes(it.sleutel);
  const ster = `<button class="ster ${fav ? 'aan' : ''}" data-ster="${it.sleutel}" title="${esc(tr(fav ? 'strip.bib.nietFavoriet' : 'strip.bib.favorietMaken'))}" aria-label="${esc(tr('strip.bib.favoriet'))}">${fav ? '⭐' : '☆'}</button>`;
  if (it.bg) return `<div class="pal bibbg" data-bg='${esc(JSON.stringify(it.bg))}' title="${esc(tr('strip.bib.achtergrondTitel'))}">${it.svg()}<span>${esc(it.naam)}</span>${ster}</div>`;
  return `<div class="pal" data-add='${esc(JSON.stringify(it.data))}'>${it.svg()}<span>${esc(it.naam)}</span>${ster}</div>`;
}
function bibLijst(items, leeg) {
  if (!items.length) return `<p class="note">${esc(leeg)}</p>`;
  const dingen = items.filter(x => !x.bg), plekken = items.filter(x => x.bg);
  let h = dingen.length ? `<div class="grid bibgrid">${dingen.map(bibTegel).join('')}</div>` : '';
  if (plekken.length) h += `<h3>${esc(tr('strip.bib.achtergronden'))} <small>${esc(tr('strip.bib.voorVak', { nr: activePanel + 1 }))}</small></h3><div class="grid bibgrid">${plekken.map(bibTegel).join('')}</div>`;
  return h;
}
function bibInhoud() {
  if (bibZoek.trim()) return bibLijst(Pakketten.zoek(bibZoek, alleItems()).slice(0, 40), tr('strip.bib.nietsGevonden', { zoek: bibZoek }));
  if (bibThema === 'favorieten') return bibLijst(bib.favorieten.map(bibItem).filter(Boolean), tr('strip.bib.geenFavorieten'));
  if (bibThema === 'recent') return bibLijst(bib.recent.map(bibItem).filter(Boolean), tr('strip.bib.geenRecent'));
  const t = Pakketten.THEMAS.find(x => x.id === bibThema) || bibThemas()[0];
  return bibLijst([...new Set(t.inhoud)].map(bibItem).filter(Boolean), tr('strip.bib.themaLeeg'));
}
const EIGEN_TAB = ['dieren', 'personen'];
const bibThemas = () => Pakketten.zichtbaar().filter(t => !EIGEN_TAB.includes(t.id));
function bibliotheekHtml() {
  if (!window.Pakketten) return '';
  if (!bibThema || (!['favorieten', 'recent', 'fotos'].includes(bibThema) && !bibThemas().some(t => t.id === bibThema))) bibThema = bib.recent.length ? 'recent' : bibThemas()[0].id;
  const knop = (id, e, n) => `<button class="thema ${(!bibZoek || id === 'fotos') && bibThema === id ? 'sel' : ''}" data-thema="${id}"><b>${e}</b>${esc(n)}</button>`;
  const rij = `<div class="themas">${knop('favorieten', '⭐', tr('strip.bib.favorieten'))}${knop('recent', '🕘', tr('strip.bib.laatst'))}${knop('fotos', '📷', tr('strip.tab.plaatjes'))}${bibThemas().map(t => knop(t.id, t.e, naam('t', t.id, t.n))).join('')}</div>`;
  if (bibThema === 'fotos') return rij + fotosHTML();
  return rij + `<input class="bibzoek" data-bibzoek type="search" placeholder="${esc(tr('strip.bib.zoeken'))}" value="${esc(bibZoek)}" autocomplete="off">`
    + `<p class="note">${esc(tr('strip.bib.uitleg', { nr: activePanel + 1 }))}</p><div id="bibGrid">${bibInhoud()}</div>`;
}

function letterKeuze() {
  if (!window.Letters) return '';
  return `<h3>${esc(tr('strip.letters.titel'))}</h3><div class="chips letterkeuze">${Letters.LIJST.map(l => `<button class="chip ${l.id === stripLetter() ? 'sel' : ''}" data-sletter="${l.id}" style="font-family:${Letters.stack(l.id)}">${esc(l.naam)}</button>`).join('')}</div>`;
}

/* ---- klikken in de zijbalk ---- */
function onSideClick(e) {
  if (langGedrukt) return;
  const t = e.target.closest('button, .pal, [data-bg]'); if (!t) return;
  const d = t.dataset;
  if (d.zeg !== undefined && t.classList.contains('zeg')) { zeg(d.zeg); return; }
  if (d.tab) { showTab(d.tab); return; }
  if (d.idee) { Idee.open(); return; }
  if (d.groep) { const [soort, id] = d.groep.split('|'); groepKeuze[soort] = id; if (soort === 'geluid' && window.MUSIC) MUSIC.stop(); renderSide(); render(); $('#tabBody').scrollTop = 0; return; }
  if (d.layout) { snapshot(); curPage().layout = d.layout; delete curPage().rows; delete curPage().hs; const n = layoutRects(curPage()).length; if (activePanel >= n) activePanel = 0; if (sel && sel.pi >= n) sel = null; render(); renderSide(); markDirty(); return; }
  if (d.vak) {
    if (d.vak === 'breder') vakBreder(activePanel);
    else if (d.vak === 'splits') vakSplitsen(activePanel);
    else { snapshot(); delete curPage().rows; delete curPage().hs; const n = layoutRects(curPage()).length; if (activePanel >= n) activePanel = 0; sel = null; render(); renderSide(); markDirty(); }
    return;
  }
  if (d.sletter) { if (stripLetter() === d.sletter) return; snapshot(); strip.font = d.sletter; Letters.laad(d.sletter).then(() => { render(); renderSide(); }); render(); renderSide(); markDirty(); toast(tr('strip.letters.anders')); return; }
  if (d.orient) { if (strip.orient === d.orient) return; snapshot(); strip.orient = d.orient; zoomFit = true; render(); renderSide(); markDirty(); return; }
  if (d.ster) { zetFavoriet(d.ster); return; }
  if (d.thema !== undefined) { bibThema = d.thema; bibZoek = ''; try { localStorage.setItem('strip-thema-' + mijnId, bibThema); } catch { } renderSide(); $('#tabBody').scrollTop = 0; return; }
  if (d.bg !== undefined) { snapshot(); const p = curPage().panels[activePanel]; p.bg = JSON.parse(d.bg); if (p.bg.type === 'scene') gebruikt('s:' + p.bg.id); render(); markDirty(); toast(tr('strip.achtergrond.gezet', { nr: activePanel + 1 })); return; }
  if (d.leef !== undefined) { // de plek van dit vakje beweegt, of staat weer stil
    snapshot(); const p = curPage().panels[activePanel];
    if (p.leef) delete p.leef; else { p.leef = true; if (!beweegt()) { strip.beweeg = true; toast(tr('strip.anim.aanToast')); } }
    render(); renderSide(); markDirty(); return;
  }
  if (d.weer !== undefined) { // weer in dit vakje: tik zet aan of uit, 'geen' haalt alles weg
    snapshot(); const p = curPage().panels[activePanel], nu = (p.weer || []).filter(w => ANIM.WEER.includes(w));
    if (!d.weer) delete p.weer; else { p.weer = nu.includes(d.weer) ? nu.filter(w => w !== d.weer) : [...nu, d.weer]; if (!p.weer.length) delete p.weer; else if (!beweegt()) { strip.beweeg = true; toast(tr('strip.anim.aanToast')); } }
    render(); renderSide(); markDirty(); return;
  }
  if (d.act2) return sideAct(d.act2);
  if (d.music !== undefined) { if ((strip.music || '') !== d.music) { snapshot(); strip.music = d.music || undefined; markDirty(); } if (d.music) MUSIC.play(d.music); else MUSIC.stop(); renderSide(); toast(tr(d.music ? 'strip.muziek.gekozen' : 'strip.muziek.geenToast')); return; }
  if (d.sfxplay) { SFX.play(d.sfxplay); return; }
  if (d.sfxadd || d.sfxdel || d.sfxact) {
    const p = curPage().panels[activePanel];
    snapshot();
    if (d.sfxact === 'auto') delete p.sfx;
    else {
      let list = SFX.soundsFor(p).slice();
      if (d.sfxdel) list = list.filter(x => x !== d.sfxdel);
      if (d.sfxadd) { if (list.includes(d.sfxadd)) list = list.filter(x => x !== d.sfxadd); else { if (SFX.get(d.sfxadd).amb) list = list.filter(x => !SFX.get(x).amb); list.push(d.sfxadd); if (list.length > 6) list.shift(); SFX.play(d.sfxadd); } }
      p.sfx = list;
    }
    render(); renderSide(); markDirty(); return;
  }
  if (d.mplay) { MUSIC.playing() === d.mplay ? MUSIC.stop() : MUSIC.play(d.mplay); renderSide(); return; }
  if (d.websoort) { webSearch.soort = d.websoort; renderSide(); if (webSearch.q) doWebSearch(1); return; }
  if (d.dcolor) { drawOpts.color = d.dcolor; if (tool !== 'draw') { tool = 'draw'; render(); } renderSide(); return; }
  if (d.dwidth) { drawOpts.width = +d.dwidth; if (tool !== 'draw') { tool = 'draw'; render(); } renderSide(); return; }
  const it = selItem(); if (!it) return;
  const change = fn => { snapshot(); fn(); render(); renderSide(); markDirty(); };
  if (d.doe) return doeBeweging(it, d.doe);
  if (d.anim) return doeBeweging(it, 'los:' + d.anim);
  if (d.pp) return change(() => Object.assign(it.p, JSON.parse(d.pp)));
  if (d.pskin) return change(() => it.p.skin = d.pskin);
  if (d.phair) return change(() => it.p.hairColor = d.phair);
  if (d.pshirt) return change(() => it.p.shirt = d.pshirt);
  if (d.psleeves) return change(() => it.p.sleeves = d.psleeves);
  if (d.pbottom) return change(() => it.p.bottom = d.pbottom);
  if (d.ppants) return change(() => it.p.pants = d.ppants);
  if (d.pshoes) return change(() => it.p.shoes = d.pshoes);
  if (d.paccc) return change(() => it.p.accColor = d.paccc);
  if (d.pacc) return change(() => { const a = new Set(it.p.acc || []); a.has(d.pacc) ? a.delete(d.pacc) : a.add(d.pacc); it.p.acc = [...a]; });
  if (d.ap) return change(() => it.expr = d.ap);
  if (d.apose) return change(() => { if (d.apose === 'staan') delete it.pose; else it.pose = d.apose; });
  if (d.oopt) return change(() => { it.opt = Object.assign({}, it.opt, JSON.parse(d.oopt)); });
  if (d.acolor) return change(() => it.color = d.acolor);
  if (d.ocolor) return change(() => it.color = d.ocolor);
  if (d.drcolor) return change(() => it.color = d.drcolor);
  if (d.bkind) return change(() => { it.kind = d.bkind; if (d.bkind === 'verteller') it.tail = null; else if (!it.tail) it.tail = { x: -it.w * 0.18, y: it.h * 0.85 }; });
  if (d.fs) return change(() => { it.fs = clamp((it.fs || 30) * (d.fs > 0 ? 1.15 : 1 / 1.15), 8, 300); });
  if (d.bold) return change(() => it.bold = !it.bold);
  if (d.tcolor) return change(() => it.color = d.tcolor);
  if (d.bfill) return change(() => it.fill = d.bfill);
  if (d.tstyle) return change(() => { it.style = d.tstyle; it.color = null; });
}
function sideAct(a) {
  const r = layoutRects(curPage())[activePanel];
  switch (a) {
    case 'klaar': selectItem(0, null); break;
    case 'text-gewoon': case 'text-vet': { const w = r.w * 0.6, h = r.h * 0.2; focusTextNext = true; addItem({ type: 'text', text: tr('strip.tekst.begin'), style: a === 'text-vet' ? 'vet' : 'gewoon', w, h, fs: clamp(r.w * 0.08, 22, 60), y: h / 2 + 14 }); break; }
    case 'drawtoggle': tool = tool === 'draw' ? 'select' : 'draw'; sel = null; render(); renderSide(); break;
    case 'upload': uploadMode = 'item'; $('#fileInput').click(); break;
    case 'bgimg': uploadMode = 'bg'; $('#fileInput').click(); break;
    case 'websearch': doWebSearch(1); break;
    case 'webmore': doWebSearch(webSearch.page + 1); break;
    case 'bgall': { const bg = curPage().panels[activePanel].bg; snapshot(); curPage().panels.forEach(p => p.bg = bg ? clone(bg) : null); render(); markDirty(); toast(tr('strip.achtergrond.allemaalGezet')); break; }
  }
}
function addFromPalette(data, pi = activePanel, pos) {
  const sl = { person: 'p:' + data.preset, animal: 'a:' + data.kind, object: 'o:' + data.kind }[data.type]; if (sl) gebruikt(sl);
  const rects = layoutRects(curPage()); if (pi >= rects.length) pi = 0; const r = rects[pi];
  if (data.type === 'person') { const pp = ART.PEOPLE.find(p => p.id === data.preset); const sz = sizeFor('person', r, pp.k); return addItem({ type: 'person', preset: pp.id, p: Object.assign({ pose: 'staan', expr: 'blij', acc: [] }, clone(pp.p)), ...sz }, pi, pos); }
  if (data.type === 'animal') return addItem({ type: 'animal', kind: data.kind, expr: 'blij', ...sizeFor('animal', r) }, pi, pos);
  if (data.type === 'object') { const o = ART.OBJ_MAP[data.kind]; return addItem({ type: 'object', kind: data.kind, ...(o && o.start ? { opt: o.start() } : {}), ...sizeFor('object', r, data.kind) }, pi, pos); } // start: opties waarmee een nieuw spul begint (het jaartal van nu)
  if (data.type === 'bubble') { focusTextNext = true; return addItem(newBubble(data.kind, pi), pi, pos); }
  if (data.type === 'pow') { const w = r.w * 0.5, h = w * 0.4; return addItem({ type: 'text', style: 'knal', text: data.text, color: data.color, w, h, fs: 200, y: h / 2 + 20 }, pi, pos); }
  if (data.type === 'lib') return addLibImage(data.url, pi, pos);
  if (data.type === 'web') return addWebImage(data.url, data.credit, pi, pos);
}

/* ---- slepen vanuit de zijbalk ---- */
let palDrag = null;
function onPalDown(e) {
  const p = e.target.closest('.pal[data-add]'); if (!p || e.button > 0 || e.target.closest('[data-ster]')) return;
  e.preventDefault(); palDrag = { el: p, data: JSON.parse(p.dataset.add), x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
  p.setPointerCapture(e.pointerId);
}
function onPalMove(e) {
  if (!palDrag) return;
  if (!palDrag.moved && Math.hypot(e.clientX - palDrag.x, e.clientY - palDrag.y) > 8) { palDrag.moved = true; const g = $('#ghost'); g.innerHTML = palDrag.el.querySelector('svg, img').outerHTML; g.classList.remove('hidden'); }
  if (palDrag.moved) { const g = $('#ghost'); g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; }
}
function onPalUp(e) {
  if (!palDrag) return; const d = palDrag; palDrag = null; $('#ghost').classList.add('hidden');
  if (!d.moved) { addFromPalette(d.data); return; }
  const svg = stageEl().querySelector('svg.page'); if (!svg) return;
  const b = svg.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return;
  const pt = toPage(e), pi = panelAt(pt); if (pi < 0) { toast(tr('strip.loslatenBovenVakje')); return; }
  const r = layoutRects(curPage())[pi];
  addFromPalette(d.data, pi, { x: pt.x - r.x, y: pt.y - r.y });
}

/* ---- tekst typen / doorzichtig ---- */
let typing = false;
function onSideInput(e) {
  if (e.target.dataset.bibzoek !== undefined) { bibZoek = e.target.value; zoekGeheim(bibZoek); const g = $('#bibGrid'); if (g) g.innerHTML = bibInhoud(); document.querySelectorAll('.themas [data-thema]').forEach(b => b.classList.toggle('sel', !bibZoek.trim() && b.dataset.thema === bibThema)); return; }
  const it = selItem(); if (!it) return;
  if (e.target.dataset.text) { if (!typing) { snapshot(); typing = true; } it.text = e.target.value; render(); markDirty(); }
  if (e.target.dataset.otekst && it.type === 'object') { if (!typing) { snapshot(); typing = true; } it.opt = Object.assign({}, it.opt, { [e.target.dataset.otekst]: e.target.value }); render(); markDirty(); }
  if (e.target.dataset.op) { if (!typing) { snapshot(); typing = true; } it.op = e.target.value / 100; render(); markDirty(); }
}

/* ================= plaatjes ================= */
let uploadMode = 'item';
function fileToDataUrl(file, max = 1400) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
        const png = /png|gif|webp/.test(file.type);
        res({ url: c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.88), w, h });
      };
      img.onerror = () => rej(new Error(tr('strip.plaatjes.kanNietOpenen')));
      img.src = fr.result;
    };
    fr.onerror = rej; fr.readAsDataURL(file);
  });
}
function srcToSized(src, png, max = 1400) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      let iw = img.naturalWidth || 600, ih = img.naturalHeight || 600;
      const k = Math.min(1, max / Math.max(iw, ih)), w = Math.round(iw * k), h = Math.round(ih * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      res({ url: c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.88), w, h });
    };
    img.onerror = () => rej(new Error(tr('strip.plaatjes.kanNietOpenen')));
    img.src = src;
  });
}
let webSearch = { q: '', soort: 'tekening', page: 1, results: [], busy: false, msg: '', more: false };
function webGridHTML() {
  const s = webSearch;
  if (s.busy) return `<p class="note">${esc(tr('strip.plaatjes.zoeken'))}</p>`;
  let h = s.msg ? `<p class="note">${esc(s.msg)}</p>` : '';
  if (s.results.length) {
    h += '<div class="grid">' + s.results.map(r => `<div class="pal webimg" title="${esc(r.title + (r.credit ? ' · ' + r.credit : ''))}" data-add='${esc(JSON.stringify({ type: 'web', url: r.url, thumb: r.thumb, credit: r.credit }))}'><img src="${esc(r.thumb)}" alt="" loading="lazy" onerror="this.closest('.pal').remove()"></div>`).join('') + '</div>';
    if (s.more) h += `<button class="chip" style="margin-top:8px" data-act2="webmore">${esc(tr('strip.plaatjes.meer'))}</button>`;
    h += `<p class="note">${esc(tr('strip.plaatjes.vrij'))}</p>`;
  }
  return h;
}
async function doWebSearch(page = 1) {
  const q = ($('#webQ') ? $('#webQ').value : webSearch.q).trim(); if (!q) { toast(tr('strip.plaatjes.typEerst')); return; }
  Object.assign(webSearch, { q, page, busy: true, msg: '' }); if ($('#webGrid')) $('#webGrid').innerHTML = webGridHTML();
  try {
    const r = await api('GET', `api/websearch?q=${encodeURIComponent(q)}&soort=${webSearch.soort}&page=${page}`);
    webSearch.results = r.results || []; webSearch.more = !!r.more;
    webSearch.msg = r.blocked ? tr('strip.plaatjes.nietZoeken') : (!webSearch.results.length ? tr('strip.plaatjes.nietsGevonden') : '');
  } catch (e) { webSearch.results = []; webSearch.msg = tr('strip.plaatjes.zoekenMislukt'); }
  webSearch.busy = false; if ($('#webGrid')) $('#webGrid').innerHTML = webGridHTML();
}
async function addWebImage(url, credit, pi = activePanel, pos) {
  toast(tr('strip.plaatjes.ophalen'), 6000);
  try {
    const r = await fetch('api/webimage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || tr('strip.plaatjes.ophalenMislukt'));
    const isPng = /^data:image\/(png|gif|webp|svg)/.test(j.dataUrl);
    const { url: small, w, h } = await srcToSized(j.dataUrl, isPng);
    api('POST', 'api/images', { dataUrl: small }).catch(() => { });
    uploadMode = 'item'; placeImage(addAsset(small), w, h, pi, pos);
    const it = selItem(); if (it && credit) { it.credit = credit; renderSide(); }
    toast(tr('strip.plaatjes.gelukt'));
  } catch (e) { toast(e.message, 5000); }
}
function addAsset(url) { const id = 'a' + ART.hashStr(url.slice(0, 2000) + url.length).toString(36) + url.length.toString(36); strip.assets[id] = url; return id; }
function placeImage(asset, w0, h0, pi = activePanel, pos) {
  const r = layoutRects(curPage())[pi] || layoutRects(curPage())[0];
  if (uploadMode === 'bg') { snapshot(); curPage().panels[pi].bg = { type: 'image', asset }; render(); markDirty(); uploadMode = 'item'; return; }
  let w = r.w * 0.55, h = w * h0 / w0; if (h > r.h * 0.8) { h = r.h * 0.8; w = h * w0 / h0; }
  addItem({ type: 'image', asset, vb: [w0, h0], w, h }, pi, pos);
}
async function onFiles(e) {
  const files = [...e.target.files]; e.target.value = '';
  for (const file of files) {
    try {
      const { url, w, h } = await fileToDataUrl(file);
      api('POST', 'api/images', { dataUrl: url }).catch(() => { });
      placeImage(addAsset(url), w, h);
    } catch (err) { toast(err.message); }
  }
  if (tab === 'spullen' && bibThema === 'fotos') setTimeout(loadLibrary, 400);
}
const libCache = new Map();
async function urlToData(url) {
  if (libCache.has(url)) return libCache.get(url);
  const blob = await (await fetch(url)).blob();
  const data = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  const dim = await new Promise(r => { const i = new Image(); i.onload = () => r([i.width, i.height]); i.src = data; });
  const v = { data, w: dim[0], h: dim[1] }; libCache.set(url, v); return v;
}
async function addLibImage(url, pi, pos) { try { const v = await urlToData(url); uploadMode = 'item'; placeImage(addAsset(v.data), v.w, v.h, pi, pos); } catch { toast(tr('strip.plaatjes.ladenMislukt')); } }
async function loadLibrary() {
  const g = $('#libGrid'); if (!g) return;
  try {
    const list = await api('GET', 'api/images');
    g.innerHTML = list.length ? list.map(u => `<div class="pal libimg" data-add='${esc(JSON.stringify({ type: 'lib', url: u }))}'><img src="${esc(u)}" alt=""><button class="x" data-dellib="${esc(u)}"title="${esc(tr('strip.plaatjes.weggooien'))}">✖</button></div>`).join('') : `<span class="note">${esc(tr('strip.plaatjes.nogGeen'))}</span>`;
  } catch { g.innerHTML = `<span class="note">${esc(tr('strip.plaatjes.kanNietLaden'))}</span>`; }
}

/* ================= opslaan ================= */
const OPSLAAN_IC = { klaar: icoon('cloud'), niet: '…', bezig: '⏳', mislukt: '⚠️' };
function setSaveState(k) {
  const el = $('#saveState'), t = k ? tr('strip.opslaan.' + k) : '';
  el.innerHTML = k ? `<b>${OPSLAAN_IC[k]}</b><span>${esc(t)}</span>` : ''; el.title = t; el.classList.toggle('mis', k === 'mislukt');
}
// Wanneer er bewaard wordt, opnieuw proberen en botsen met een ander apparaat: zie bewaren.js.
const bewaar = StripBewaren.maak({
  stuur: (s, basis) => api('PUT', 'api/strips/' + s.id + (basis ? '?basis=' + basis : ''), s, 60000),
  voorbereiden: async (s, metPlaatje) => { if (metPlaatje || Date.now() - lastThumb > 20000 || !s.thumb) { s.thumb = await makeThumb(); lastThumb = Date.now(); } },
  toon: (stand, fout, nee) => { setSaveState(stand); if (fout) toast(nee ? fout.message : tr('strip.opslaan.misluktUitleg'), 5000); },
  botsing: s => {
    s.id = 's' + uid(); s.created = Date.now(); s.title = tr('strip.galerij.kopieTitel', { titel: s.title || tr('strip.galerij.strip') });
    history.replaceState(null, '', '#strip=' + s.id);
    syncInputs(); render(); toast(tr('strip.opslaan.kopie'), 9000);
  },
});
const markDirty = () => bewaar.veranderd();
// Voor de strip dichtgaat. Lukt bewaren niet, dan blijft hij open en probeert bewaren.js het steeds opnieuw.
async function eerstBewaren() {
  if (!strip || await bewaar.alles()) return true;
  toast(tr('strip.opslaan.blijftOpen'), 6000);
  return false;
}
// Is deze strip intussen op een ander apparaat veranderd en is hier niets nieuws? Dan halen we die versie op.
async function kijkOfNieuwer() {
  const s = strip, druk = () => strip !== s || bewaar.vuil() || bewaar.bezig() || drag || drawing || palDrag || dialoogOpen() || $('#routeVenster').open;
  if (!s || document.hidden || druk()) return;
  try {
    const { updated } = await api('GET', `api/strips/${s.id}/versie`);
    if (bewaar.kent(updated)) return;
    const nieuw = await api('GET', 'api/strips/' + s.id);
    if (druk() || bewaar.kent(nieuw.updated)) return;
    const blad = pageIdx;
    openStrip(nieuw); gotoPage(blad); toast(tr('strip.opslaan.opgehaald'), 5000);
  } catch { /* geen verbinding, of de strip is nog niet bewaard: later weer */ }
}
// Een plaatje van een SVG kan de letters van de pagina niet gebruiken: daarom gaan ze mee in de SVG.
const letterCss = async () => window.Letters ? Letters.ingebakken([stripLetter()]).catch(() => '') : '';
const letterKlaar = () => window.Letters ? Letters.laad(stripLetter()) : Promise.resolve();
async function pageCanvas(i, scale) {
  await letterKlaar();
  const [W, H] = pageSize(), svg = pageSVG(i, { scale, fontCss: await letterCss() });
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(H * scale);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
async function makeThumb() { const c = await pageCanvas(0, 300 / pageSize()[0]); return c.toDataURL('image/jpeg', 0.8); }
const fileName = (i) => ((strip.title || tr('strip.bestandsnaam')).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'strip') + (strip.pages.length > 1 ? '-' + tr('strip.bestandBlad', { nr: i + 1 }) : '') + '.png';
async function exportPng() {
  toast(tr('strip.plaatjeMaken'));
  for (let i = 0; i < strip.pages.length; i++) {
    const c = await pageCanvas(i, 2);
    const a = document.createElement('a'); a.download = fileName(i); a.href = c.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
    await new Promise(r => setTimeout(r, 300));
  }
  toast(tr('strip.plaatjeKlaar'), 3000);
}
async function printStrip() {
  toast(tr('strip.printen'));
  const area = $('#printArea'); area.innerHTML = '';
  for (let i = 0; i < strip.pages.length; i++) { const c = await pageCanvas(i, 1.6); const img = new Image(); img.src = c.toDataURL('image/png'); area.appendChild(img); }
  await Promise.all([...area.querySelectorAll('img')].map(i => i.decode().catch(() => { })));
  window.print();
}

/* ================= galerij ================= */
async function showGallery() {
  if (!await eerstBewaren()) return;
  bewaar.dicht();
  if (window.MUSIC) MUSIC.stop(); if (window.SFX) SFX.stop();
  strip = null; sel = null; tool = 'select';
  $('#editor').classList.add('hidden'); $('#gallery').classList.remove('hidden');
  if (location.hash) history.replaceState(null, '', location.pathname);
  const list = $('#stripList'); list.innerHTML = `<p>${esc(tr('strip.evenLaden'))}</p>`;
  let strips;
  try { strips = await api('GET', 'api/strips'); } catch { list.innerHTML = `<p>${esc(tr('strip.galerij.geenServer'))}</p>`; return; }
  const fmt = t => I18N.datum(t, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  list.innerHTML = `<div class="card new" data-new="1"><div class="plus">＋</div>${esc(tr('strip.galerij.nieuw'))}</div><div class="card new idee" data-idee="1"><div class="plus">💡</div>${esc(tr('strip.galerij.idee'))}</div>` + strips.map(s => `
    <div class="card" data-open="${s.id}">
      <div class="thumb" style="${s.thumb ? `background-image:url(${s.thumb})` : ''}">${s.thumb ? '' : '📖'}</div>
      <div class="info"><div class="t">${esc(s.title || tr('strip.galerij.zonderTitel'))}</div><div class="d">${esc(fmt(s.updated))}${s.pages > 1 ? ` · ${esc(tr('strip.galerij.bladen', { aantal: s.pages }))}` : ''}</div></div>
      <div class="acts"><button data-open="${s.id}">${esc(tr('strip.galerij.verder'))}</button><button data-copy="${s.id}">${esc(tr('strip.galerij.kopie'))}</button><button data-delete="${s.id}" data-title="${esc(s.title || tr('strip.galerij.zonderTitel'))}">🗑️</button></div>
    </div>`).join('');
  if (window.Nieuws) Nieuws.kijk(); // terug op "Mijn strips": nu mag het nieuws komen
}
async function onGalleryClick(e) {
  const t = e.target.closest('[data-new],[data-idee],[data-open],[data-copy],[data-delete]'); if (!t) return;
  e.stopPropagation();
  if (t.dataset.new) return openStrip(newStrip(), true);
  if (t.dataset.idee) return Idee.open();
  if (t.dataset.delete) { if (await ask(tr('strip.galerij.weggooien', { titel: t.dataset.title }), tr('strip.galerij.jaWeg'), tr('strip.vraag.nee'))) { await api('DELETE', 'api/strips/' + t.dataset.delete); showGallery(); } return; }
  if (t.dataset.copy) { const s = await api('GET', 'api/strips/' + t.dataset.copy); s.id = 's' + uid(); s.title = tr('strip.galerij.kopieTitel', { titel: s.title || tr('strip.galerij.strip') }); s.created = s.updated = Date.now(); await api('PUT', 'api/strips/' + s.id, s); showGallery(); return; }
  if (t.dataset.open) { try { openStrip(await api('GET', 'api/strips/' + t.dataset.open)); } catch { toast(tr('strip.galerij.kanNietOpenen')); } }
}
function openStrip(s, isNew) {
  if (isNew && !s.author && mijnNaam) s.author = mijnNaam;
  strip = s; strip.assets = strip.assets || {}; strip.orient = strip.orient || 'staand';
  strip.pages.forEach(p => { while (p.panels.length < MAXP) p.panels.push(newPanel()); });
  pageIdx = 0; sel = null; activePanel = 0; past = []; future = []; bewaar.open(s, isNew); zoomFit = true; tool = 'select'; lastThumb = 0;
  $('#gallery').classList.add('hidden'); $('#editor').classList.remove('hidden');
  history.replaceState(null, '', '#strip=' + strip.id);
  syncInputs(); updateUndo(); setSaveState(isNew ? '' : 'klaar');
  tab = 'personen'; render(); renderSide();
  if (window.Letters) Letters.laad(stripLetter()).then(() => { if (strip === s) { render(); renderSide(); } });
  if (isNew) { markDirty(); setTimeout(() => $('#titleInput').focus(), 100); }
}
function syncInputs() { $('#titleInput').value = strip.title || ''; }

/* ================= pagina's & zoom ================= */
function gotoPage(i) { pageIdx = clamp(i, 0, strip.pages.length - 1); sel = null; activePanel = 0; render(); renderSide(); }

/* ================= toetsenbord ================= */
function onKey(e) {
  if (!strip || $('#editor').classList.contains('hidden') || $('#routeVenster').open || Kijker.isOpen()) return;
  const inField = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === 'z' && !inField) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (ctrl && e.key.toLowerCase() === 'y' && !inField) { e.preventDefault(); redo(); return; }
  if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); bewaar.nu(true).then(ok => { if (ok) toast(tr('strip.opslaan.toast')); }); return; }
  if (inField) return;
  const it = selItem();
  if (ctrl && e.key.toLowerCase() === 'c' && it) { clipboard = clone(it); toast(tr('strip.gekopieerd')); return; }
  if (ctrl && e.key.toLowerCase() === 'v' && clipboard) { const c = clone(clipboard); delete c.id; addItem(c, activePanel, { x: c.x + 20, y: c.y + 20 }); return; }
  if (ctrl && e.key.toLowerCase() === 'd' && it) { e.preventDefault(); doAct('dup'); return; }
  if (!it) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); doAct('del'); return; } // i18n-ok: toetsnamen
  if (e.key === 'Escape') { selectItem(0, null); return; }
  const step = e.shiftKey ? 20 : 4, mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (mv) { e.preventDefault(); if (!onKey.nudging) { snapshot(); onKey.nudging = true; setTimeout(() => onKey.nudging = false, 800); } it.x += mv[0]; it.y += mv[1]; render(); markDirty(); }
}

/* ================= opstarten ================= */
// Wie is er ingelogd? (een ouder kan meekijken bij een kind)
let mijnId = '', mijnNaam = '';
async function showWho() {
  try {
    const ik = await api('GET', 'api/ik');
    mijnId = ik.id || ik.naam || ''; mijnNaam = ik.naam || '';
    laadBibliotheek();
    const el = $('#wie');
    el.textContent = `${ik.avatar} ${ik.naam}` + (ik.meekijken ? ' ' + tr('strip.kijktMee', { naam: ik.ingelogd }) : '');
    el.classList.toggle('meekijken', !!ik.meekijken);
  } catch { /* api() stuurt bij 401 al terug naar het startscherm */ }
  $('#btnWissel').onclick = async () => {
    if (!await eerstBewaren()) return;
    await fetch('../api/logout', { method: 'POST' }).catch(() => { });
    location.href = '../';
  };
}
// Wat is er nieuw? Niet midden in het tekenen: alleen vanzelf op "Mijn strips" (of net na een
// update, zie hieronder); in de editor krijgt de knop terug een rood stipje.
const dialoogOpen = () => !!document.querySelector('.modal:not(.hidden), .kijker:not(.dicht), .nws-overlay');
let naUpdate = false; // net stilletjes ververst vanwege een nieuwe versie: dan mag het nieuws meteen komen
function koppelNieuws() {
  if (!window.Nieuws) return;
  Nieuws.koppel({
    knoppen: () => [$('#naarSchool'), $('#btnHome')],
    magTonen: () => { if (naUpdate) { naUpdate = false; return true; } return !$('#gallery').classList.contains('hidden') && !dialoogOpen(); },
    opNieuweVersie: () => { if (!nieuweVersie) { nieuweVersie = true; probeerVerversen(); } return true; },
  });
}

/* ---- nieuwe versie live: eerst opslaan, dan stilletjes verversen ---- */
// We wachten op een rustig moment (niet slepen of tekenen, geen venster open, niet aan het typen,
// een paar tellen niets gedaan of het tabblad is weg), slaan op via de gewone weg en verversen pas
// als dat gelukt is. Na het verversen staat alles weer op dezelfde plek (zie herstelNaUpdate).
let nieuweVersie = false, laatsteActie = Date.now();
['pointerdown', 'pointermove', 'keydown', 'input', 'wheel'].forEach(t => window.addEventListener(t, () => { laatsteActie = Date.now(); }, { capture: true, passive: true }));
function rustigMoment() {
  if (drag || drawing || palDrag || bewaar.bezig() || dialoogOpen() || webSearch.busy) return false;
  const a = document.activeElement, typt = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
  const stil = Date.now() - laatsteActie;
  if (document.visibilityState === 'hidden') return !typt || stil > 3000;
  return stil > (typt ? 15000 : 4000);
}
async function probeerVerversen() {
  if (!rustigMoment()) { setTimeout(probeerVerversen, 2000); return; }
  if (strip && bewaar.vuil()) {
    await bewaar.nu();
    if (bewaar.vuil()) { setTimeout(probeerVerversen, 10000); return; } // opslaan mislukt (of meteen weer iets veranderd): later opnieuw
    if (!rustigMoment()) { setTimeout(probeerVerversen, 2000); return; }
  }
  if (strip) {
    const sc = $('.stage-scroll'), tb = $('.tabbody');
    sessionStorage.setItem('strip-na-update', JSON.stringify({ id: strip.id, pageIdx, activePanel, tab, groepen: groepKeuze, zoom, zoomFit, sx: sc ? sc.scrollLeft : 0, sy: sc ? sc.scrollTop : 0, ty: tb ? tb.scrollTop : 0 }));
  } else {
    const g = $('.gallery-main'); sessionStorage.setItem('strip-na-update', JSON.stringify({ gy: g ? g.scrollTop : 0 }));
  }
  location.reload();
}
// Na het verversen: dezelfde strip, hetzelfde blad, vakje, tabblad en scrollplek.
function herstelNaUpdate() {
  let na = null; try { na = JSON.parse(sessionStorage.getItem('strip-na-update') || 'null'); } catch { }
  sessionStorage.removeItem('strip-na-update');
  if (!na) return;
  naUpdate = true;
  if (na.id && strip && strip.id === na.id) {
    pageIdx = clamp(na.pageIdx | 0, 0, strip.pages.length - 1); activePanel = na.activePanel | 0;
    zoomFit = na.zoomFit !== false; if (!zoomFit && na.zoom) zoom = na.zoom;
    tab = OUDE_TABS[na.tab] || na.tab || tab; if (!bestaatTab(tab)) tab = 'personen'; Object.assign(groepKeuze, na.groepen || {});
    render(); renderSide();
    requestAnimationFrame(() => { const sc = $('.stage-scroll'), tb = $('.tabbody'); if (sc) { sc.scrollLeft = na.sx || 0; sc.scrollTop = na.sy || 0; } if (tb) tb.scrollTop = na.ty || 0; });
  } else if (na.gy != null) {
    requestAnimationFrame(() => { const g = $('.gallery-main'); if (g) g.scrollTop = na.gy; });
  }
}
/* ================= telefoon ================= */
// Op de telefoon verhuizen enkele knoppen naar het menu ⋯. Dezelfde elementen behouden hun
// acties en status wanneer het scherm van formaat verandert.
const TEL_STAAND = matchMedia('(max-width: 700px), (orientation: portrait) and (max-width: 1100px)');
const TEL_LIGGEND = matchMedia('(orientation: landscape) and (min-width: 470px) and (max-width: 1000px) and (max-height: 500px)');
const VERHUIS = ['saveState', 'btnRedo', 'pgAdd', 'pgDel'];
const plekVan = new Map();
let wasTel = null;
function telefoon() {
  // Ook bij een smalle telefoon dwars past het palet beter naast het blad dan eronder.
  const staand = TEL_STAAND.matches && !TEL_LIGGEND.matches, tel = staand || TEL_LIGGEND.matches;
  document.body.classList.toggle('aanraak', matchMedia('(pointer: coarse)').matches);
  document.body.classList.toggle('tel', tel);
  document.body.classList.toggle('tel-staand', staand);
  document.body.classList.toggle('tel-liggend', tel && !staand);
  if (tel === wasTel) return; wasTel = tel;
  meerMenu(false);
  for (const id of VERHUIS) {
    const el = document.getElementById(id);
    if (!plekVan.has(id)) { const m = document.createComment(id); el.before(m); plekVan.set(id, m); }
    if (!tel) plekVan.get(id).after(el);
    else $('#btnBeweeg').before(el);
  }
  render();
}
function meerMenu(open) {
  $('#meerMenu').classList.toggle('hidden', !open);
  $('#btnMeer').setAttribute('aria-expanded', String(!!open));
}
function paneel(open) {
  document.body.classList.toggle('sheet-dicht', !open);
  const g = $('#sheetGreep'); g.setAttribute('aria-expanded', String(open));
  g.title = tr(open ? 'strip.paneel.dicht' : 'strip.paneel.open');
}

function init() {
  for (const el of document.querySelectorAll('[data-icoon]')) el.insertAdjacentHTML('afterbegin', icoon(el.dataset.icoon));
  showWho();
  telefoon();
  TEL_STAAND.addEventListener('change', telefoon); TEL_LIGGEND.addEventListener('change', telefoon);
  $('#btnMeer').onclick = e => { e.stopPropagation(); meerMenu($('#meerMenu').classList.contains('hidden')); };
  $('#meerMenu').addEventListener('click', e => { if (e.target.closest('button')) setTimeout(() => meerMenu(false), 0); });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#meerMenu, #btnMeer')) meerMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#meerMenu').classList.contains('hidden')) {
      e.stopPropagation(); meerMenu(false); $('#btnMeer').focus();
    }
  });
  $('#sheetGreep').onclick = () => paneel(document.body.classList.contains('sheet-dicht'));
  $('#tabs').addEventListener('click', () => paneel(true), true);
  // het podium verandert van maat (paneel open/dicht, telefoon draaien): opnieuw passend maken
  if (window.ResizeObserver) new ResizeObserver(() => { if (strip && zoomFit) render(); }).observe($('#stageScroll'));
  const st = $('#stage');
  st.addEventListener('pointerdown', onDown);
  st.addEventListener('pointermove', onMove);
  st.addEventListener('pointerup', onUp);
  st.addEventListener('pointercancel', onUp);
  st.addEventListener('dblclick', e => { if (e.target.closest('.item') && selItem() && /bubble|text/.test(selItem().type)) { focusTextNext = true; groepKeuze[selItem().type] = 'tekst'; renderSide(); } });
  $('#selbar').addEventListener('click', e => { const z = e.target.closest('.zeg'); if (z) { zeg(z.dataset.zeg); return; } const b = e.target.closest('[data-act]'); if (b) doAct(b.dataset.act); });
  const zw = $('#zweef');
  zw.addEventListener('click', e => { if (langGedrukt) return; const b = e.target.closest('[data-act]'); if (b) doAct(b.dataset.act); });
  zw.addEventListener('input', onSideInput);
  zw.addEventListener('change', () => { typing = false; });
  $('#stageScroll').addEventListener('scroll', plaatsZweef, { passive: true });
  // voorlezen: een knop even vasthouden; de klik die daarna komt telt niet
  const ed = $('#editor'), idee = $('#ideeModal');
  for (const el of [ed, idee]) { el.addEventListener('pointerdown', langDrukStart); el.addEventListener('pointermove', langDrukStop); el.addEventListener('pointerup', langDrukStop); el.addEventListener('pointercancel', langDrukStop); }
  document.addEventListener('click', e => { if (langGedrukt) { langGedrukt = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest('#editor .side, #zweef, #ideeModal')) e.preventDefault(); });
  idee.addEventListener('click', e => { if (langGedrukt) return; Idee.klik(e); });
  $('#tabs').addEventListener('click', onSideClick);
  const tb = $('#tabBody');
  tb.addEventListener('click', e => { if (e.target.closest('[data-dellib]')) { e.stopPropagation(); const u = e.target.closest('[data-dellib]').dataset.dellib; ask(tr('strip.plaatjes.weggooienVraag')).then(ok => ok && api('DELETE', 'api/images/' + u.split('/').pop()).then(loadLibrary)); return; } onSideClick(e); });
  tb.addEventListener('pointerdown', e => { if (e.target.closest('[data-dellib]')) return; onPalDown(e); });
  tb.addEventListener('pointermove', onPalMove);
  tb.addEventListener('pointerup', onPalUp);
  tb.addEventListener('pointercancel', () => { palDrag = null; $('#ghost').classList.add('hidden'); });
  tb.addEventListener('input', onSideInput);
  tb.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.id === 'webQ') { e.preventDefault(); doWebSearch(1); } });
  tb.addEventListener('focusout', () => { typing = false; });
  $('#fileInput').addEventListener('change', onFiles);
  $('#btnHome').onclick = showGallery;
  $('#btnUndo').onclick = undo; $('#btnRedo').onclick = redo;
  $('#btnView').onclick = () => openViewer();
  $('#btnBeweeg').onclick = () => zetBeweeg(!beweegt());
  ANIM.stijl();
  const routeStijl = document.createElement('style');
  routeStijl.textContent = Beweegpad.css;
  document.head.appendChild(routeStijl);
  $('#btnPng').onclick = exportPng; $('#btnPrint').onclick = printStrip;
  $('#btnMail').onclick = openMail;
  $('#mailModal').addEventListener('click', onMailClick);
  $('#titleInput').addEventListener('focus', () => snapshot());
  $('#titleInput').addEventListener('input', e => { strip.title = e.target.value; render(); markDirty(); });
  $('#pgVakjes').onclick = () => { showTab(tab === 'blad' ? 'personen' : 'blad'); paneel(true); render(); };
  $('#pgPrev').onclick = () => gotoPage(pageIdx - 1);
  $('#pgNext').onclick = () => gotoPage(pageIdx + 1);
  $('#pgAdd').onclick = () => { snapshot(); strip.pages.splice(pageIdx + 1, 0, newPage(curPage().layout)); gotoPage(pageIdx + 1); markDirty(); toast(tr('strip.blad.erbij')); };
  $('#pgDel').onclick = async () => { if (strip.pages.length < 2) return; if (!(await ask(tr('strip.blad.weggooien', { nr: pageIdx + 1 })))) return; snapshot(); strip.pages.splice(pageIdx, 1); gotoPage(Math.min(pageIdx, strip.pages.length - 1)); markDirty(); };
  $('#zoomIn').onclick = () => { zoomFit = false; zoom = clamp(zoom * 1.15, 0.2, 3); render(); };
  $('#zoomOut').onclick = () => { zoomFit = false; zoom = clamp(zoom / 1.15, 0.2, 3); render(); };
  $('#zoomFit').onclick = () => { zoomFit = true; render(); };
  $('#stripList').addEventListener('click', onGalleryClick);
  window.addEventListener('resize', () => { if (strip && zoomFit) render(); });
  window.addEventListener('keydown', onKey);
  window.addEventListener('beforeunload', e => { if (bewaar.vuil() || bewaar.bezig()) { bewaar.nu(); e.preventDefault(); e.returnValue = ''; } });
  // Een tablet sluit een app zonder iets te vragen: bewaar meteen als het scherm weggaat, en kijk bij terugkomst (en af en toe).
  document.addEventListener('visibilitychange', () => { if (document.hidden) bewaar.nu(); else kijkOfNieuwer(); });
  window.addEventListener('focus', kijkOfNieuwer);
  setInterval(kijkOfNieuwer, 30000);
  const m = /strip=([a-z0-9]+)/.exec(location.hash);
  const klaar = () => { herstelNaUpdate(); koppelNieuws(); };
  if (m) api('GET', 'api/strips/' + m[1]).then(s => { openStrip(s); klaar(); }).catch(() => showGallery().then(klaar));
  else showGallery().then(klaar);
}
init();


/* ================= bekijken (groot op het scherm) ================= */
// De kijker zelf staat in kijker.js, zodat hij ook in de losse HTML bij de mail kan.
// kijkData maakt de strip klaar voor de kijker: per blad de svg (met "asset:<id>" waar een plaatje hoort),
// de vakjes met inhoud en de geluidjes.
function kijkData(metBeweging = beweegt()) {
  const echte = strip.assets || {};
  strip.assets = Object.fromEntries(Object.keys(echte).map(id => [id, 'asset:' + id]));
  try {
    const [W, H] = pageSize();
    const pages = strip.pages.map((page, pi) => {
      const svg = pageSVG(pi, { idp: 'vw', beweeg: metBeweging });
      const ps = layoutRects(page).map((r, j) => ({ r, p: page.panels[j] }));
      const snd = p => (window.SFX ? SFX.soundsFor(p) : []);
      return {
        W, H, svg, sounds: ps.map(x => snd(x.p)).flat(),
        panels: ps.map((x, n) => ({ ...x, n })).filter(x => x.p.items.length || x.p.bg).map(x => ({
          r: x.r, sounds: snd(x.p), n: x.n, beurten: ANIM.beurten(x.p),
          acties: metBeweging ? Beweegpad.acties(x.p, x.r) : [],
        })),
      };
    });
    return { title: strip.title || '', author: strip.author || '', music: strip.music || null, assets: { ...echte }, pages };
  } finally { strip.assets = echte; }
}
function openViewer(mode = 'vakjes') {
  if (!strip) return;
  sel = null; tool = 'select'; render(); renderSide();
  Kijker.open(kijkData(), {
    mode, fullscreen: true, muted: !!openViewer.muted, sfxOff: !!openViewer.sfxOff, meteen: true,
    speel: !!openViewer.speel, lees: openViewer.lees !== false, rustig: !!openViewer.rustig,
    onClose: st => { Object.assign(openViewer, { muted: st.muted, sfxOff: st.sfxOff, speel: st.speel, lees: st.lees, rustig: st.rustig }); },
  });
}

/* ================= losse HTML om te bekijken (gaat mee met de mail) ================= */
// Eén HTML-bestand met de kijker, muziek, geluidjes en alle plaatjes erin. Werkt zonder internet,
// zonder server en zonder inloggen: dubbelklikken en kijken.
const HTML_MAX = 15 * 1024 * 1024;
const htmlNaam = () => ((strip.title || tr('strip.bestandsnaam')).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'strip').slice(0, 40) + '.html';
function alsDataUrl(url) {
  return fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then(b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); }));
}
async function stripHtml({ opnames: metOpnames = true } = {}) {
  const d = kijkData(), nodig = new Set();
  d.pages.forEach(p => p.svg.replace(/href="asset:([^"]+)"/g, (m, id) => nodig.add(id)));
  const assets = {};
  for (const id of nodig) {
    const u = d.assets[id] || '';
    assets[id] = /^data:/.test(u) || !u ? u : await alsDataUrl(u).catch(() => '');
  }
  d.assets = assets;
  // de echte opnames (geluiden/*.mp3) die in deze strip klinken, zodat ze ook zonder server werken
  const opnames = metOpnames && window.SFX && SFX.ingebakken ? await SFX.ingebakken(d.pages.flatMap(p => [...(p.sounds || []), ...(p.panels || []).flatMap(x => x.sounds || [])])).catch(() => '') : '';
  const letters = window.Letters ? await Letters.ingebakken([stripLetter(), Letters.KOP]).catch(() => '') : '';
  // de pakketten gaan mee voor hun geluiden (hun tekeningen staan al in de SVG's)
  const pakNamen = [...document.querySelectorAll('script[src^="pakketten/"]')].map(x => x.getAttribute('src'));
  const [music, sfx, kijker, i18n, spraak, anim, ...pakken] = await Promise.all(['music.js', 'sfx.js', 'kijker.js', '../i18n.js', '../spraak.js', 'anim.js', ...pakNamen].map(n => fetch(n).then(r => { if (!r.ok) throw new Error(n); return r.text(); })));
  const js = t => t.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
  const json = JSON.stringify(d).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="${esc(I18N.taal)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(strip.title || tr('strip.mijnStrip'))}</title>
<style>${letters}
${Beweegpad.css}
:root { --kop: 'Comic Neue', ${fontStack()}; --lees: ${fontStack()}; }
html, body { margin: 0; height: 100%; background: #1b1530; overflow: hidden; font-family: var(--lees); }</style>
</head>
<body>
<!-- ${esc(tr('strip.losseHtml.commentaar'))} -->
<noscript><p style="color:#fff;font:20px sans-serif;padding:20px">${esc(tr('strip.losseHtml.noscript'))}</p></noscript>
<script>${js(I18N.alsScript())}</script>
<script>${js(i18n)}</script>
<script>${js(spraak)}</script>
<script>${js(music)}</script>
${opnames ? `<script>${js(opnames)}</script>
` : ''}<script>${js(sfx)}</script>
<script>${pakken.map(js).join(';')}</script>
<script>${js(anim)}</script>
<script>${js(kijker)}</script>
<script>Kijker.open(${json}, ${JSON.stringify({ speel: !!openViewer.speel, lees: openViewer.lees !== false, rustig: !!openViewer.rustig })});</script>
</body>
</html>
`;
}

/* ================= mailen ================= */
let mail = null;
async function stripPngData() { // alle bladen onder elkaar in één plaatje
  const cs = []; for (let i = 0; i < strip.pages.length; i++) cs.push(await pageCanvas(i, strip.pages.length > 2 ? 1 : 1.4));
  if (cs.length === 1) return cs[0].toDataURL('image/png');
  const gap = 30, W = Math.max(...cs.map(c => c.width)), H = cs.reduce((a, c) => a + c.height, 0) + gap * (cs.length - 1);
  const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); let y = 0; for (const c of cs) { g.drawImage(c, 0, y); y += c.height + gap; }
  return out.toDataURL('image/png');
}
// Wat er meegaat: 'plaatje' (PNG) of 'filmpje' (het losse bekijk-bestand). De laatste keuze wordt per
// kind onthouden (op dit apparaat).
const soortSleutel = () => 'strip-mailsoort-' + mijnId;
function onthoudSoort(s) { try { localStorage.setItem(soortSleutel(), s); } catch { } }
function vorigeSoort() { try { return localStorage.getItem(soortSleutel()) === 'filmpje' ? 'filmpje' : 'plaatje'; } catch { return 'plaatje'; } }
async function maakFilmpje() { // vult mail.html: tekst, of '' als het niet lukt of te groot is
  if (!mail || mail.html != null || mail.htmlBezig) return;
  mail.htmlBezig = true;
  try {
    // te groot met de opnames erin? dan zonder: het filmpje maakt die geluidjes dan zelf
    let h = await stripHtml(); if (new Blob([h]).size > HTML_MAX) h = await stripHtml({ opnames: false });
    if (mail) mail.html = new Blob([h]).size <= HTML_MAX ? h : ''; if (mail && !mail.html) mail.teGroot = true;
  } catch (err) { console.warn('bekijk-bestand:', err); if (mail) mail.html = ''; }
  if (mail) { mail.htmlBezig = false; if (mail.teGroot && mail.soort === 'filmpje') mail.soort = 'plaatje'; renderMail(); }
}
async function openMail() {
  if (!strip) return;
  bewaar.nu();
  mail = { info: null, to: null, busy: false, done: false, soort: vorigeSoort(), html: null };
  $('#mailModal').classList.remove('hidden'); renderMail();
  try { mail.info = await api('GET', 'api/mail'); } catch { mail.info = { ingesteld: false, ontvangers: [] }; }
  if (!mail) return;
  mail.png = await stripPngData(); renderMail();
  if (mail && mail.soort === 'filmpje') maakFilmpje();
}
const mailKlaar = () => mail.soort === 'filmpje' ? !!mail.html : !!mail.png;
function closeMail() { mail = null; $('#mailModal').classList.add('hidden'); }
function renderMail() {
  if (!mail) return; const b = $('#mailBody');
  const film = mail.soort === 'filmpje';
  const keuze = `<h3>${esc(tr('strip.mail.watSturen'))}</h3><div class="msoort">
      <button class="msoortbtn ${film ? '' : 'sel'}" data-msoort="plaatje"><span class="mi">🖼️</span><b>${esc(tr('strip.mail.plaatje'))}</b><small>${esc(tr('strip.mail.plaatjeUitleg'))}</small></button>
      <button class="msoortbtn ${film ? 'sel' : ''}" data-msoort="filmpje" ${mail.teGroot ? 'disabled' : ''}><span class="mi">🎬</span><b>${esc(tr('strip.mail.filmpje'))}</b><small>${esc(tr('strip.mail.filmpjeUitleg'))}</small></button>
    </div>` + (mail.teGroot ? `<p class="note waarsch">${esc(tr('strip.mail.teGroot'))}</p>` : '');
  const prev = keuze + (!mail.png ? `<div class="mprev wait">${esc(tr('strip.plaatjeMaken'))}</div>`
    : `<div class="mprevwrap${film ? ' film' : ''}"><img class="mprev" src="${mail.png}" alt="">${film ? `<span class="mplay">${mail.html ? '▶️' : '⏳'}</span>` : ''}</div>`)
    + (film && mail.html == null ? `<p class="note">${esc(tr('strip.mail.filmpjeMaken'))}</p>` : '');
  if (mail.done) { b.innerHTML = `<div class="mdone">${esc(tr('strip.mail.verstuurd', { naam: '\u0001' })).replace('\u0001', `<b>${esc(mail.to)}</b>`)}</div><div class="modal-btns"><button class="tb green" data-m="close">${esc(tr('strip.balk.klaar'))}</button></div>`; return; }
  if (!mail.info) { b.innerHTML = prev + `<p class="note">${esc(tr('strip.mail.evenKijken'))}</p>`; return; }
  if (!mail.info.ingesteld) {
    b.innerHTML = prev + `<p>${esc(tr('strip.mail.nietIngesteld'))}</p>
      <p class="note">${esc(tr(film ? 'strip.mail.zelfFilmpje' : 'strip.mail.zelfPlaatje'))}</p>
      <div class="modal-btns"><button class="tb" data-m="close">${esc(tr('strip.knop.sluiten'))}</button><button class="tb green" data-m="manual" ${mailKlaar() ? '' : 'disabled'}>${esc(tr(film ? 'strip.mail.bewaarFilmpje' : 'strip.mail.bewaarPlaatje'))}</button></div>`;
    return;
  }
  b.innerHTML = prev + `<h3>${esc(tr('strip.mail.naarWie'))}</h3><div class="mto">${mail.info.ontvangers.map(n => `<button class="mtobtn ${mail.to === n ? 'sel' : ''}" data-mto="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    <h3>${esc(tr('strip.mail.ietsSchrijven'))} <small>${esc(tr('strip.mail.hoeftNiet'))}</small></h3><textarea id="mailMsg" maxlength="500" rows="3" placeholder="${esc(tr('strip.mail.voorbeeld'))}">${esc(mail.msg || '')}</textarea>
    <div class="modal-btns"><button class="tb" data-m="close">${esc(tr('strip.knop.sluiten'))}</button><button class="tb green" data-m="send" ${!mail.to || !mailKlaar() || mail.busy ? 'disabled' : ''}>${esc(mail.busy ? tr('strip.mail.versturenBezig') : mail.to ? tr('strip.mail.versturenNaar', { naam: mail.to }) : tr('strip.mail.versturen'))}</button></div>`;
}
async function onMailClick(e) {
  if (e.target.id === 'mailModal') return closeMail();
  const t = e.target.closest('[data-m],[data-mto],[data-msoort]'); if (!t || !mail) return;
  const ta = $('#mailMsg'); if (ta) mail.msg = ta.value;
  if (t.dataset.msoort) { if (t.disabled) return; mail.soort = t.dataset.msoort; onthoudSoort(mail.soort); renderMail(); if (mail.soort === 'filmpje') maakFilmpje(); return; }
  if (t.dataset.mto) { mail.to = t.dataset.mto; renderMail(); return; }
  const a = t.dataset.m;
  if (a === 'close') return closeMail();
  if (a === 'manual') {
    if (!mailKlaar()) return;
    const dl = (naam, href) => { const l = document.createElement('a'); l.download = naam; l.href = href; document.body.appendChild(l); l.click(); l.remove(); };
    const film = mail.soort === 'filmpje';
    if (film) { const hurl = URL.createObjectURL(new Blob([mail.html], { type: 'text/html' })); dl(htmlNaam(), hurl); setTimeout(() => URL.revokeObjectURL(hurl), 60000); }
    else dl(fileName(0), mail.png);
    const titel = strip.title || tr('strip.mijnStrip');
    const subj = tr('strip.mail.onderwerp', { titel }), body = tr('strip.mail.zelfTekst', { titel }) + ' ' + tr(film ? 'strip.mail.zelfBijlage' : 'strip.mail.plaatjeErbij', { bestand: htmlNaam() }) + `\n\n${strip.author || ''}`;
    setTimeout(() => { location.href = 'mailto:?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body); }, 800);
    toast(tr(film ? 'strip.mail.filmpjeInDownloads' : 'strip.mail.plaatjeInDownloads'), 5000); return;
  }
  if (a === 'send' && mail.to && mailKlaar() && !mail.busy) {
    mail.busy = true; renderMail();
    const film = mail.soort === 'filmpje';
    try { await api('POST', 'api/mail', { naar: mail.to, titel: strip.title, auteur: strip.author, bericht: mail.msg || '', soort: mail.soort, ...(film ? { html: mail.html } : { png: mail.png }) }); mail.done = true; if (window.SFX) SFX.play('tada'); }
    catch (err) { toast(tr('strip.mail.mislukt', { reden: err.message || err }), 5000); }
    if (mail) { mail.busy = false; renderMail(); }
  }
}
