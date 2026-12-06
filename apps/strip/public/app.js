/* Stripmaker – de editor */
'use strict';
const $ = s => document.querySelector(s);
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
  { id: '4b', rows: [[2, 1], [1, 2]] }, { id: '5', rows: [[1, 1], [1], [1, 1]] }, { id: '6', rows: [[1, 1], [1, 1], [1, 1]] },
  { id: '6b', rows: [[1, 1, 1], [1, 1, 1]] }, { id: '7', rows: [[1, 1], [1, 1, 1], [1, 1]] }, { id: '8', rows: [[1, 1], [1, 1], [1, 1], [1, 1]] },
  { id: '9', rows: [[1, 1, 1], [1, 1, 1], [1, 1, 1]] },
];
const BUBBLES = [['spraak', 'Praten'], ['denk', 'Denken'], ['roep', 'Roepen'], ['fluister', 'Fluisteren'], ['verteller', 'Verteller']];
const POW_WORDS = ['BOEM!', 'POW!', 'KRAK!', 'WAUW!', 'HAHA!', 'AU!', 'ZOEF!', 'PLONS!', 'KLETS!', 'JAAA!', 'OEPS!', 'SPLASH!', 'BAM!', 'HUH?', 'GRRR!', 'TOET!'];
const POW_COLORS = ['#ffd23f', '#ff595e', '#5ec4e8', '#7ed957', '#ff9ecd', '#ff8c42', '#b69cff'];
const TEXTCOLORS = [OL, '#ffffff', '#e74c3c', '#ff8c42', '#f4c542', '#2ecc71', '#3498db', '#9b59b6', '#e35d9a', '#8d5a3b'];
const DRAWCOLORS = [OL, '#ffffff', '#e74c3c', '#ff8c42', '#f4c542', '#7ed957', '#2ecc71', '#5ec4e8', '#3498db', '#9b59b6', '#e35d9a', '#8d5a3b', '#9e9e9e'];

let strip = null, pageIdx = 0, sel = null, activePanel = 0, zoom = 1, zoomFit = true, tab = 'personen', tool = 'select';
let drawOpts = { color: OL, width: 6 }, drawing = null, drag = null, clipboard = null;
let past = [], future = [], dirty = false, saveTimer = null, lastThumb = 0, saving = false;
let personTarget = null; // geselecteerd poppetje voor 'aanpassen'

/* ================= hulpjes ================= */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); }
function ask(text, yes = 'Ja', no = 'Nee') {
  return new Promise(res => {
    $('#modalText').textContent = text; $('#modalYes').textContent = yes; $('#modalNo').textContent = no; $('#modal').classList.remove('hidden');
    const done = v => { $('#modal').classList.add('hidden'); $('#modalYes').onclick = $('#modalNo').onclick = null; res(v); };
    $('#modalYes').onclick = () => done(true); $('#modalNo').onclick = () => done(false);
  });
}
async function api(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) { location.href = '../'; throw new Error('Eerst inloggen'); }
  if (!r.ok) { let m = ''; try { m = (await r.json()).error; } catch { } throw new Error(m || 'Server zegt ' + r.status); }
  return r.json();
}

/* ================= strip-gegevens ================= */
const newPanel = () => ({ bg: null, items: [], rw: 0, rh: 0 });
const newPage = (layout = '6') => ({ layout, panels: Array.from({ length: MAXP }, newPanel) });
const newStrip = () => ({ id: 's' + uid(), title: '', author: '', font: window.Letters ? Letters.huidig : 'andika', orient: 'staand', pages: [newPage('6')], assets: {}, created: Date.now(), updated: Date.now() });
const curPage = () => strip.pages[pageIdx];
const pageSize = () => PAGE[strip.orient] || PAGE.staand;

function layoutRects(page) {
  const [W, H] = pageSize(); const L = LAYOUTS.find(l => l.id === page.layout) || LAYOUTS[0];
  const aw = W - 2 * MARGIN, ah = H - HEADER - MARGIN, rows = L.rows;
  const rh = (ah - GUTTER * (rows.length - 1)) / rows.length, out = [];
  rows.forEach((cols, ri) => {
    const tot = cols.reduce((a, b) => a + b, 0), cw = aw - GUTTER * (cols.length - 1); let x = MARGIN;
    cols.forEach(c => { const w = cw * c / tot; out.push({ x, y: HEADER + ri * (rh + GUTTER), w, h: rh }); x += w + GUTTER; });
  });
  return out;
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
const snapState = () => JSON.stringify({ title: strip.title, author: strip.author, orient: strip.orient, font: strip.font, pages: strip.pages, pageIdx });
function snapshot() { past.push(snapState()); if (past.length > 100) past.shift(); future = []; updateUndo(); }
function restore(s) { const o = JSON.parse(s); strip.title = o.title; strip.author = o.author; strip.orient = o.orient; strip.font = o.font; strip.pages = o.pages; pageIdx = clamp(o.pageIdx || 0, 0, strip.pages.length - 1); sel = null; syncInputs(); render(); renderSide(); markDirty(); updateUndo(); }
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
  else { const a = getArt(it); vb = a.vb; svg = a.svg; }
  return hit + `<g transform="scale(${it.flip ? -1 : 1} 1)"><svg x="${f(-it.w / 2)}" y="${f(-it.h / 2)}" width="${f(it.w)}" height="${f(it.h)}" viewBox="0 0 ${vb[0]} ${vb[1]}" preserveAspectRatio="none" overflow="visible">${svg}</svg></g>`;
}
const renderItem = it => `<g class="item" data-id="${it.id}" transform="translate(${f(it.x)} ${f(it.y)}) rotate(${f(it.rot || 0)})"${it.op != null && it.op < 1 ? ` opacity="${it.op}"` : ''}>${renderItemInner(it)}</g>`;

function bgSVG(bg, r) {
  const rect = c => `<rect width="${f(r.w)}" height="${f(r.h)}" fill="${c}"/>`;
  if (!bg) return rect('#fff');
  if (bg.type === 'color') return rect(bg.color);
  if (bg.type === 'scene') return `<svg width="${f(r.w)}" height="${f(r.h)}" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${ART.scene(bg.id)}</svg>`;
  if (bg.type === 'image') return rect('#fff') + `<image href="${strip.assets[bg.asset] || ''}" width="${f(r.w)}" height="${f(r.h)}" preserveAspectRatio="xMidYMid slice"/>`;
  return rect('#fff');
}

function pageSVG(i, o = {}) {
  const page = strip.pages[i]; syncPanels(page);
  const [W, H] = pageSize(), rects = layoutRects(page), sc = o.scale || 1, ed = !!o.editor;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" class="page" viewBox="0 0 ${W} ${H}" width="${f(W * sc)}" height="${f(H * sc)}">`;
  s += `<defs>${o.fontCss ? `<style>${o.fontCss}</style>` : ''}${rects.map((r, j) => `<clipPath id="${o.idp || 'cp'}${j}"><rect width="${f(r.w)}" height="${f(r.h)}" rx="6"/></clipPath>`).join('')}</defs>`;
  s += `<rect width="${W}" height="${H}" fill="#fff"/>`;
  const title = strip.title || (ed ? 'Titel van je strip' : '');
  s += `<text x="${MARGIN}" y="80" font-family="${fontStack()}" font-size="58" font-weight="bold" fill="${strip.title ? OL : '#cfc9e3'}">${esc(title)}</text>`;
  const right = [strip.author ? 'door ' + strip.author : '', strip.pages.length > 1 ? `blad ${i + 1}/${strip.pages.length}` : ''].filter(Boolean).join('  ·  ');
  if (right) s += `<text x="${W - MARGIN}" y="80" text-anchor="end" font-family="${fontStack()}" font-size="26" fill="#6b6585">${esc(right)}</text>`;
  rects.forEach((r, j) => {
    const p = page.panels[j];
    s += `<g data-panel="${j}" transform="translate(${f(r.x)} ${f(r.y)})"><g clip-path="url(#${o.idp || 'cp'}${j})">${bgSVG(p.bg, r)}${p.items.map(renderItem).join('')}`;
    if (ed && drawing && drawing.pi === j && drawing.pts.length) s += `<path d="${pathD(drawing.pts)}" fill="none" stroke="${drawOpts.color}" stroke-width="${drawOpts.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `</g><rect width="${f(r.w)}" height="${f(r.h)}" rx="6" fill="none" stroke="${OL}" stroke-width="5"/>`;
    if (ed) s += `<g pointer-events="none"><circle cx="22" cy="22" r="15" fill="${j === activePanel ? '#7b61ff' : '#fff'}" stroke="${OL}" stroke-width="2" opacity=".85"/><text x="22" y="28" text-anchor="middle" font-family="Segoe UI, sans-serif" font-weight="bold" font-size="17" fill="${j === activePanel ? '#fff' : OL}">${j + 1}</text></g>`;
    if (ed && window.SFX) { const n = SFX.soundsFor(p).length, own = Array.isArray(p.sfx); if (n || own) s += `<g data-sfxbadge="${j}" style="cursor:pointer"><title>Geluiden in dit vakje</title><rect x="${f(r.w - 68)}" y="7" width="60" height="30" rx="15" fill="${own ? '#ffd84d' : '#fff'}" stroke="${OL}" stroke-width="2" opacity=".9"/><text x="${f(r.w - 38)}" y="29" text-anchor="middle" font-size="17" font-family="Segoe UI, sans-serif" font-weight="bold" fill="${OL}">${n ? '🔊' + n : '🔇'}</text></g>`; }
    s += `</g>`;
  });
  if (ed) {
    const r = rects[activePanel];
    if (r && !sel && tool === 'select') s += `<rect x="${f(r.x - 7)}" y="${f(r.y - 7)}" width="${f(r.w + 14)}" height="${f(r.h + 14)}" rx="10" fill="none" stroke="#7b61ff" stroke-width="${f(4 / zoom)}" stroke-dasharray="${f(14 / zoom)} ${f(8 / zoom)}" pointer-events="none"/>`;
    const it = selItem(); if (it && rects[sel.pi]) s += overlay(it, rects[sel.pi]);
  }
  return s + '</svg>';
}
function overlay(it, r) {
  const z = 1 / zoom, hw = it.w / 2, hh = it.h / 2, pad = 6 * z, hr = 11 * z;
  const H = (x, y, h, fill = '#fff', rr = hr) => `<circle data-h="${h}" cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="${fill}" stroke="#7b61ff" stroke-width="${f(3 * z)}"/>`;
  let s = `<g transform="translate(${f(r.x + it.x)} ${f(r.y + it.y)}) rotate(${f(it.rot || 0)})">`;
  s += `<rect x="${f(-hw - pad)}" y="${f(-hh - pad)}" width="${f(it.w + 2 * pad)}" height="${f(it.h + 2 * pad)}" fill="none" stroke="#7b61ff" stroke-width="${f(2.5 * z)}" stroke-dasharray="${f(8 * z)} ${f(5 * z)}" pointer-events="none"/>`;
  const top = -hh - pad - 40 * z;
  s += `<path d="M0,${f(-hh - pad)} V${f(top)}" stroke="#7b61ff" stroke-width="${f(2.5 * z)}" pointer-events="none"/>`;
  for (const [x, y, h] of [[0, -hh - pad, 'n'], [0, hh + pad, 's'], [-hw - pad, 0, 'w'], [hw + pad, 0, 'e']]) s += `<rect data-h="${h}" x="${f(x - 8 * z)}" y="${f(y - 8 * z)}" width="${f(16 * z)}" height="${f(16 * z)}" rx="${f(3 * z)}" fill="#fff" stroke="#7b61ff" stroke-width="${f(3 * z)}"/>`;
  for (const [x, y, h] of [[-hw - pad, -hh - pad, 'nw'], [hw + pad, -hh - pad, 'ne'], [-hw - pad, hh + pad, 'sw'], [hw + pad, hh + pad, 'se']]) s += H(x, y, h);
  s += H(0, top, 'rot', '#2ecc71', 13 * z) + `<text x="0" y="${f(top + 6 * z)}" text-anchor="middle" font-size="${f(17 * z)}" fill="#fff" pointer-events="none">⟳</text>`;
  // weg-knop
  const dx = hw + pad + 30 * z, dy = -hh - pad - 10 * z;
  s += `<g data-h="del"><circle cx="${f(dx)}" cy="${f(dy)}" r="${f(16 * z)}" fill="#ff4d5e" stroke="#fff" stroke-width="${f(3 * z)}"/><path d="M${f(dx - 6 * z)},${f(dy - 6 * z)} L${f(dx + 6 * z)},${f(dy + 6 * z)} M${f(dx + 6 * z)},${f(dy - 6 * z)} L${f(dx - 6 * z)},${f(dy + 6 * z)}" stroke="#fff" stroke-width="${f(3.5 * z)}" stroke-linecap="round"/></g>`;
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
  $('#stage').innerHTML = pageSVG(pageIdx, { editor: true, scale: zoom });
  $('#stage').classList.toggle('draw', tool === 'draw');
  renderSelbar(); renderPagebar();
}
function fitZoom() {
  const [W, H] = pageSize(), box = $('#stageScroll');
  const zw = (box.clientWidth - 52) / W, zh = (box.clientHeight - 52) / H;
  zoom = clamp(strip.orient === 'liggend' ? Math.min(zw, zh * 1.0) : Math.max(Math.min(zw, zh), Math.min(zw, 0.75)), 0.2, 1.6);
}
function renderPagebar() {
  $('#pgLabel').textContent = `Blad ${pageIdx + 1} van ${strip.pages.length}`;
  $('#pgPrev').disabled = pageIdx === 0; $('#pgNext').disabled = pageIdx >= strip.pages.length - 1; $('#pgDel').disabled = strip.pages.length < 2;
}
function renderSelbar() {
  const bar = $('#selbar'), it = selItem();
  if (tool === 'draw') { bar.innerHTML = `<span class="hint">✏️ Je bent aan het tekenen in de vakjes. Kies rechts een kleur en dikte.</span><span class="spacer"></span><button class="sb on" data-act="stopdraw">✔️<small>Klaar</small></button>`; return; }
  if (!it) { bar.innerHTML = `<span class="hint">👉 Klik op een vakje en kies rechts wat je erin wilt zetten. Je kunt dingen ook naar een vakje <b>slepen</b>!</span>`; return; }
  const b = (act, ic, label, cls = '') => `<button class="sb ${cls}" data-act="${act}" title="${label}">${ic}<small>${label}</small></button>`;
  bar.innerHTML = b('del', '🗑️', 'Weg', 'red') + b('dup', '📄', 'Kopie') + (it.type === 'text' ? '' : b('flip', '↔️', 'Spiegel')) + b('rotl', '↺', 'Draai') + b('rotr', '↻', 'Draai')
    + b('front', '⬆️', 'Naar voren') + b('back', '⬇️', 'Naar achter') + b('bigger', '➕', 'Groter') + b('smaller', '➖', 'Kleiner')
    + (it.rot ? b('straight', '📐', 'Recht') : '') + `<span class="spacer"></span>` + b('desel', '✔️', 'Klaar');
}

/* ================= acties ================= */
function selectItem(pi, id) { sel = id ? { pi, id } : null; if (id) activePanel = pi; render(); if (id) showTab('aanpassen'); else if (tab === 'aanpassen') showTab(lastTab || 'personen'); }
let lastTab = 'personen';
function doAct(act) {
  if (act === 'stopdraw') { tool = 'select'; render(); renderSide(); return; }
  if (act === 'desel') { selectItem(0, null); return; }
  const it = selItem(); if (!it) return;
  const items = curPage().panels[sel.pi].items;
  snapshot();
  switch (act) {
    case 'del': items.splice(items.indexOf(it), 1); sel = null; showTab(lastTab || 'personen'); break;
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
function addItem(it, pi = activePanel, pos) {
  const page = curPage(), rects = layoutRects(page); if (pi >= rects.length) pi = 0;
  const r = rects[pi]; snapshot(); syncPanels(page);
  it.id = uid(); it.rot = it.rot || 0;
  const n = page.panels[pi].items.length;
  it.x = pos ? pos.x : r.w / 2 + ((n % 5) - 2) * r.w * 0.06;
  it.y = pos ? pos.y : (it.y != null ? it.y : r.h / 2);
  page.panels[pi].items.push(it);
  sel = { pi, id: it.id }; activePanel = pi; tool = 'select';
  render(); showTab('aanpassen'); markDirty();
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
  return { type: 'bubble', kind, text: kind === 'verteller' ? 'Op een dag…' : 'Hallo!', w, h, y: h / 2 + 14, fs: clamp(r.w * 0.075, 22, 46), tail: kind === 'verteller' ? null : { x: -w * 0.18, y: h * 0.85 } };
}

/* ================= muis / vinger ================= */
const stageEl = () => $('#stage');
function toPage(e) { const svg = stageEl().querySelector('svg.page'); const m = svg.getScreenCTM().inverse(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return { x: p.x, y: p.y }; }
function panelAt(pt) { return layoutRects(curPage()).findIndex(r => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h); }
function onDown(e) {
  if (!strip || e.button > 0) return;
  const svg = stageEl().querySelector('svg.page'); if (!svg) return;
  const badge = e.target.closest && e.target.closest('[data-sfxbadge]');
  if (badge) { e.preventDefault(); activePanel = +badge.dataset.sfxbadge; sel = null; render(); showTab('geluid'); SFX.playList(SFX.soundsFor(curPage().panels[activePanel]), 0.05); return; }
  const pt = toPage(e), rects = layoutRects(curPage());
  if (tool === 'draw') {
    const pi = panelAt(pt); if (pi < 0) return;
    drawing = { pi, pts: [[pt.x - rects[pi].x, pt.y - rects[pi].y]] }; activePanel = pi;
    stageEl().setPointerCapture(e.pointerId); render(); return;
  }
  const hEl = e.target.closest('[data-h]'), itEl = e.target.closest('.item');
  if (hEl && sel) {
    const h = hEl.dataset.h; if (h === 'del') { doAct('del'); return; }
    startDrag(h, e, pt); return;
  }
  if (itEl) {
    const pi = +itEl.closest('[data-panel]').dataset.panel, id = itEl.dataset.id;
    if (!sel || sel.id !== id) selectItem(pi, id);
    startDrag('move', e, pt); return;
  }
  const pi = panelAt(pt);
  if (pi >= 0) { activePanel = pi; sel = null; render(); if (tab === 'aanpassen') showTab(lastTab); else renderSide(); }
  else if (sel) selectItem(0, null);
}
function startDrag(mode, e, pt) {
  const it = selItem(); if (!it) return;
  const r = layoutRects(curPage())[sel.pi];
  drag = { mode, it, r, start: clone(it), p0: { x: pt.x - r.x, y: pt.y - r.y }, moved: false };
  stageEl().setPointerCapture(e.pointerId);
}
function onMove(e) {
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
  if (dd.moved) { markDirty(); render(); if (tab === 'aanpassen' && (dd.it.type === 'bubble' || dd.it.type === 'text')) {/* tekstvak laten staan */ } }
}

/* ================= zijbalk ================= */
const TABS = [['vakken', '▦', 'Vakken'], ['achtergrond', '🏞️', 'Achtergrond'], ['personen', '🧒', 'Personen'], ['dieren', '🐶', 'Dieren'], ['spullen', '🌳', 'Spullen'],
  ['wolkjes', '💬', 'Wolkjes'], ['tekst', '🔤', 'Tekst'], ['tekenen', '✏️', 'Tekenen'], ['plaatjes', '📷', 'Plaatjes'], ['muziek', '🎵', 'Muziek'], ['geluid', '🔊', 'Geluiden'], ['aanpassen', '🎨', 'Aanpassen']];
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([id, ic, n]) => `<button class="tab ${tab === id ? 'active' : ''} ${id === 'aanpassen' && sel && tab !== id ? 'attn' : ''}" data-tab="${id}">${ic}<small>${n}</small></button>`).join('');
}
function showTab(t) { if (t !== 'muziek' && window.MUSIC) MUSIC.stop(); if (window.SFX) SFX.stop(); if (t !== 'aanpassen') lastTab = t; tab = t; if (t !== 'tekenen' && tool === 'draw') { tool = 'select'; render(); } renderSide(); }
const mini = (vb, svg) => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet">${svg}</svg>`;
const thumbCache = new Map();
function thumb(key, fn) { if (!thumbCache.has(key)) thumbCache.set(key, fn()); return thumbCache.get(key); }
function pal(data, inner, label, cls = '') { return `<div class="pal ${cls}" data-add='${esc(JSON.stringify(data))}'>${inner}${label ? `<span>${esc(label)}</span>` : ''}</div>`; }
function swatches(list, cur, attr) { return `<div class="swatches">${list.map(c => `<button class="sw ${c === cur ? 'sel' : ''}" style="background:${c}" data-${attr}="${c}" title="${c}"></button>`).join('')}</div>`; }
function chips(list, cur, attr) { return `<div class="chips">${list.map(([v, n]) => `<button class="chip ${v === cur ? 'sel' : ''}" data-${attr}="${v}">${esc(n)}</button>`).join('')}</div>`; }

function renderSide() {
  renderTabs();
  const body = $('#tabBody'); let h = '';
  const vakNr = activePanel + 1;
  switch (tab) {
    case 'vakken': {
      const [W, H] = pageSize();
      h += `<h3>Hoeveel vakjes?</h3><div class="grid layout-pick">` + LAYOUTS.map(L => {
        const rects = layoutRects({ layout: L.id });
        return `<div class="pal ${curPage().layout === L.id ? 'sel' : ''}" data-layout="${L.id}">${mini(`0 ${HEADER - 20} ${W} ${H - HEADER + 20}`, rects.map(r => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#fff" stroke="${OL}" stroke-width="22"/>`).join(''))}<span>${rects.length} ${rects.length === 1 ? 'vak' : 'vakken'}</span></div>`;
      }).join('') + `</div><p class="note">Geen zorgen: als je minder vakjes kiest, blijft alles bewaard. Kies je weer meer, dan komt het terug.</p>`;
      h += `<h3>Blad</h3>${chips([['staand', '📄 Staand'], ['liggend', '📃 Liggend']], strip.orient, 'orient')}`;
      h += letterKeuze();
      break;
    }
    case 'achtergrond': {
      h += `<h3>Achtergrond voor vak ${vakNr}</h3><p class="note">Klik eerst op een vakje in je strip, en kies dan hieronder.</p><div class="grid big">`
        + ART.SCENES.map(sc => `<div class="pal" data-bg='${JSON.stringify({ type: 'scene', id: sc.id })}'>${thumb('sc' + sc.id, () => mini('0 0 400 300', ART.scene(sc.id)))}<span>${sc.n}</span></div>`).join('') + `</div>`;
      h += `<h3>Of een kleur</h3>` + `<div class="swatches">${ART.BGCOLORS.map(c => `<button class="sw" style="background:${c}" data-bg='${JSON.stringify({ type: 'color', color: c })}'></button>`).join('')}</div>`;
      h += `<button class="bigbtn yellow" data-act2="bgimg">📷 Eigen foto als achtergrond</button><div class="row"><button class="chip" data-act2="bgall">🔁 Deze achtergrond in álle vakjes</button><button class="chip" data-bg='null'>⬜ Leeg maken</button></div>`;
      break;
    }
    case 'personen':
      h += `<h3>Kies een persoon</h3><p class="note">Daarna kun je bij 🎨 <b>Aanpassen</b> de houding, het gezicht en de kleren veranderen!</p><div class="grid">`
        + ART.PEOPLE.map(pp => pal({ type: 'person', preset: pp.id }, thumb('pp' + pp.id, () => { const a = ART.person(pp.p); return mini('0 0 200 320', a.svg); }), pp.n)).join('') + '</div>';
      break;
    case 'dieren':
      h += `<h3>Dieren & figuren</h3><div class="grid">` + ART.ANIMALS.map(a => pal({ type: 'animal', kind: a.id }, thumb('an' + a.id, () => mini('0 0 200 200', ART.animal(a.id).svg)), a.n)).join('') + '</div>';
      break;
    case 'spullen':
      h += bibliotheekHtml();
      break;
    case 'wolkjes':
      h += `<h3>Spreekwolkjes</h3><div class="grid">` + BUBBLES.map(([k, n]) => pal({ type: 'bubble', kind: k }, bubbleThumb(k), n)).join('') + '</div>';
      h += `<h3>Effecten</h3><div class="grid small">` + ART.OBJECTS.filter(o => o.cat === 'effect').map(o => pal({ type: 'object', kind: o.id }, thumb('ob' + o.id, () => mini(`-10 -10 ${o.vb[0] + 20} ${o.vb[1] + 20}`, ART.object(o.id).svg)), o.n)).join('') + '</div>';
      break;
    case 'tekst':
      h += letterKeuze();
      h += `<h3>Tekst toevoegen</h3><button class="bigbtn" data-act2="text-gewoon">🔤 Gewone tekst</button><button class="bigbtn" data-act2="text-vet" style="background:#2b2536">𝗕 Dikke tekst</button>`;
      h += `<h3>Knal-woorden 💥</h3><div class="grid small">` + POW_WORDS.map((w, i) => pal({ type: 'pow', text: w, color: POW_COLORS[i % POW_COLORS.length] }, thumb('pw' + w, () => mini('-80 -40 160 80', textSvg(w, 150, 70, 40, { bold: true, color: POW_COLORS[i % POW_COLORS.length], stroke: OL, strokeW: 0.2 }))), '')).join('') + '</div>';
      break;
    case 'tekenen':
      h += `<h3>Zelf tekenen</h3><button class="bigbtn ${tool === 'draw' ? 'yellow' : ''}" data-act2="drawtoggle">${tool === 'draw' ? '✔️ Klaar met tekenen' : '✏️ Begin met tekenen'}</button>`;
      h += `<p class="note">Teken met je muis of vinger in een vakje. Elke streep kun je later verplaatsen of weggooien.</p>`;
      h += `<h3>Kleur</h3>${swatches(DRAWCOLORS, drawOpts.color, 'dcolor')}<h3>Dikte</h3>${chips([[3, 'Dun'], [6, 'Normaal'], [12, 'Dik'], [24, 'Heel dik']].map(([v, n]) => [String(v), n]), String(drawOpts.width), 'dwidth')}`;
      break;
    case 'plaatjes':
      h += `<h3>🔎 Zoek een plaatje op internet</h3><div class="row"><input id="webQ" class="webinput" placeholder="Bijvoorbeeld: draak, auto, kasteel" value="${esc(webSearch.q)}"><button class="chip sel" data-act2="websearch">Zoek</button></div>`
        + `<div class="row" style="margin-top:6px">${chips([['tekening', '🖍️ Tekeningen'], ['foto', '📸 Foto\'s']], webSearch.soort, 'websoort')}</div><div id="webGrid">${webGridHTML()}</div>`;
      h += `<h3>🔗 Plak een link</h3><div class="row"><input id="webUrl" class="webinput" placeholder="Plak hier de link van een plaatje"><button class="chip sel" data-act2="weburl">Toevoegen</button></div><p class="note">Tip: klik met rechts op een plaatje op een website en kies "Afbeeldingsadres kopiëren". Plak het dan hier.</p>`;
      h += `<h3>📷 Van je computer</h3><button class="bigbtn yellow" data-act2="upload">📷 Kies een plaatje of foto</button><h3>Mijn plaatjes</h3><p class="note">Plaatjes die je toevoegt worden bewaard, zodat je ze later nog eens kunt gebruiken.</p><div id="libGrid" class="grid"><span class="note">Even laden…</span></div>`;
      setTimeout(loadLibrary, 0);
      break;
    case 'muziek': {
      const cur = strip.music || '', on = window.MUSIC ? MUSIC.playing() : null;
      h += `<h3>🎵 Muziek bij je strip</h3><p class="note">Kies een muziekje. Het speelt als je je strip gaat <b>▶️ Bekijken</b>. Klik op 🔊 om het eerst te luisteren.</p><div class="musiclist">`
        + `<div class="mrow ${cur ? '' : 'sel'}"><button class="mpick" data-music="">🔇 Geen muziek</button></div>`
        + MUSIC.TUNES.map(t => `<div class="mrow ${cur === t.id ? 'sel' : ''}"><button class="mpick" data-music="${t.id}">${t.e} ${esc(t.n)}${cur === t.id ? ' ✔️' : ''}</button><button class="mplay ${on === t.id ? 'on' : ''}" data-mplay="${t.id}" title="Luister">${on === t.id ? '⏹️' : '🔊'}</button></div>`).join('') + `</div>`;
      break;
    }
    case 'geluid': {
      const p = curPage().panels[activePanel], own = Array.isArray(p.sfx), cur = SFX.soundsFor(p);
      const row = id => { const x = SFX.get(id); return `<div class="mrow"><button class="mpick" data-sfxplay="${id}">${x.e} ${esc(x.n)}${x.amb ? ' <small>(achtergrond)</small>' : ''}</button><button class="mplay" data-sfxplay="${id}" title="Luister">🔊</button><button class="mplay" data-sfxdel="${id}" title="Weghalen">✖</button></div>`; };
      h += `<h3>🔊 Geluiden in vak ${vakNr}</h3><p class="note">${own ? '✋ Deze geluiden heb je zelf gekozen.' : '🪄 De app heeft geluiden gekozen die passen bij wat er in je vakje staat. Je kunt ze veranderen!'} Ze klinken als je je strip gaat <b>▶️ Bekijken</b>.</p>`;
      h += cur.length ? `<div class="musiclist">${cur.map(row).join('')}</div><div class="row" style="margin-top:8px"><button class="chip sel" data-sfxact="all">▶ Alles afspelen</button></div>` : `<p class="note"><b>Nog geen geluid in dit vakje.</b> ${own ? '' : 'Zet er iets in (zoals een dier, een knal of een wolkje met BOEM!) of kies hieronder zelf een geluid.'}</p>`;
      h += `<div class="row" style="margin-top:6px">${own ? '<button class="chip" data-sfxact="auto">🪄 Laat de app kiezen</button>' : ''}${cur.length ? '<button class="chip" data-sfxact="none">🔇 Geen geluid in dit vakje</button>' : ''}</div>`;
      const gt = geluidThema && window.Pakketten ? Pakketten.THEMAS.find(t => t.id === geluidThema) : null, inThema = x => !gt || gt.geluiden.includes(x.id);
      h += `<h3>Kies zelf een geluid</h3><p class="note">Klik om het in vak ${vakNr} te zetten.</p>`;
      if (window.Pakketten) h += `<div class="themas klein"><button class="thema ${!gt ? 'sel' : ''}" data-gthema=""><b>🔊</b>Alles</button>${Pakketten.THEMAS.filter(t => t.geluiden.length).map(t => `<button class="thema ${gt === t ? 'sel' : ''}" data-gthema="${t.id}"><b>${t.e}</b>${esc(t.n)}</button>`).join('')}</div>`;
      h += `<div class="sfxgrid">` + SFX.LIST.filter(x => !x.amb && inThema(x)).map(x => `<button class="sfxbtn ${cur.includes(x.id) ? 'sel' : ''}" data-sfxadd="${x.id}"><b>${x.e}</b>${esc(x.n)}</button>`).join('') + `</div>`;
      h += `<h3>Achtergrondgeluid</h3><p class="note">Dit blijft zachtjes klinken zolang je het vakje bekijkt.</p><div class="sfxgrid">` + SFX.LIST.filter(x => x.amb && inThema(x)).map(x => `<button class="sfxbtn ${cur.includes(x.id) ? 'sel' : ''}" data-sfxadd="${x.id}"><b>${x.e}</b>${esc(x.n)}</button>`).join('') + `</div>`;
      h += `<div class="row" style="margin-top:10px"><button class="chip" data-sfxact="allauto">🪄 In álle vakjes de app laten kiezen</button></div>`;
      break;
    }
    case 'aanpassen': h += propsHTML(); break;
  }
  body.innerHTML = h;
  if (tab === 'aanpassen') { const ta = body.querySelector('textarea'); if (ta && focusTextNext) { ta.focus(); ta.select(); } }
  focusTextNext = false;
}
let focusTextNext = false;

function bubbleThumb(k) { return thumb('bu' + k, () => { const b = newBubble(k, 0); b.id = 'demo' + k; b.w = 200; b.h = k === 'verteller' ? 80 : 124; b.tail = k === 'verteller' ? null : { x: -40, y: 100 }; b.text = ''; return mini('-120 -80 240 190', bubbleShape(b).s); }); }
function propsHTML() {
  const it = selItem();
  if (!it) return `<h3>Aanpassen</h3><p class="note">Klik op iets in je strip om het aan te passen.</p>`;
  let h = '';
  if (it.type === 'person') {
    const P = Object.assign({}, it.p);
    const headVB = '40 -6 120 124';
    h += `<h3>Houding</h3><div class="grid small">` + Object.entries(ART.POSES).map(([k, po]) => `<div class="pal ${P.pose === k ? 'sel' : ''}" data-pp='${JSON.stringify({ pose: k })}'>${mini('0 0 200 320', getArt({ type: 'person', p: Object.assign({}, P, { pose: k }) }).svg)}<span>${po.n}</span></div>`).join('') + '</div>';
    h += `<h3>Gezicht</h3><div class="grid small">` + ART.EXPRS.map(([k, n]) => `<div class="pal ${P.expr === k ? 'sel' : ''}" data-pp='${JSON.stringify({ expr: k })}'>${mini(headVB, getArt({ type: 'person', p: Object.assign({}, P, { expr: k }) }).svg)}<span>${n}</span></div>`).join('') + '</div>';
    h += `<h3>Huid</h3>${swatches(ART.SKINS, P.skin, 'pskin')}`;
    h += `<h3>Haar</h3><div class="grid small">` + ART.HAIRS.map(([k, n]) => `<div class="pal ${P.hair === k ? 'sel' : ''}" data-pp='${JSON.stringify({ hair: k })}'>${mini(headVB, getArt({ type: 'person', p: Object.assign({}, P, { hair: k, expr: 'blij' }) }).svg)}<span>${n}</span></div>`).join('') + '</div>';
    h += `<h3>Haarkleur</h3>${swatches(ART.HAIRCOLORS, P.hairColor, 'phair')}`;
    h += `<h3>Shirt</h3>${swatches(ART.COLORS, P.shirt, 'pshirt')}<div class="row" style="margin-top:8px">${chips([['kort', 'Korte mouwen'], ['lang', 'Lange mouwen']], P.sleeves || 'kort', 'psleeves')}</div>`;
    h += `<h3>Broek of rok</h3>${chips([['broek', 'Lange broek'], ['kort', 'Korte broek'], ['rok', 'Rok / jurk']], P.bottom, 'pbottom')}<div style="margin-top:8px">${swatches(ART.COLORS, P.pants, 'ppants')}</div>`;
    h += `<h3>Schoenen</h3>${swatches(ART.COLORS, P.shoes, 'pshoes')}`;
    h += `<h3>Extra's</h3><div class="chips">${ART.ACCS.map(([k, n]) => `<button class="chip ${(P.acc || []).includes(k) ? 'sel' : ''}" data-pacc="${k}">${n}</button>`).join('')}</div>`;
    h += `<h3>Kleur van pet / cape / masker</h3>${swatches(ART.COLORS, P.accColor || '#d6334a', 'paccc')}`;
  } else if (it.type === 'animal') {
    const pose = it.pose || 'staan';
    h += `<h3>Houding</h3><div class="grid small">` + ART.ANIMAL_POSES.map(([k, n]) => `<div class="pal ${pose === k ? 'sel' : ''}" data-apose="${k}">${mini('-20 -40 240 250', getArt({ type: 'animal', kind: it.kind, expr: it.expr, color: it.color, pose: k }).svg)}<span>${n}</span></div>`).join('') + '</div>';
    h += `<h3>Gezicht</h3><div class="grid small">` + ART.EXPRS.map(([k, n]) => `<div class="pal ${it.expr === k ? 'sel' : ''}" data-ap="${k}">${mini('0 0 200 200', ART.animal(it.kind, k, it.color).svg)}<span>${n}</span></div>`).join('') + '</div>';
    if (pose === 'slapen') h += `<p class="note">Bij slapen zijn de ogen altijd dicht.</p>`;
    h += `<h3>Kleur</h3>${swatches([ART.ANIMALS.find(a => a.id === it.kind).c, ...ART.COLORS], it.color || ART.ANIMALS.find(a => a.id === it.kind).c, 'acolor')}`;
  } else if (it.type === 'bubble') {
    h += `<h3>Wat zegt hij/zij?</h3><textarea class="textedit" data-text="1" placeholder="Typ hier je tekst…">${esc(it.text || '')}</textarea>`;
    h += `<h3>Soort wolkje</h3><div class="grid small">` + BUBBLES.map(([k, n]) => `<div class="pal ${it.kind === k ? 'sel' : ''}" data-bkind="${k}">${bubbleThumb(k)}<span>${n}</span></div>`).join('') + '</div>';
    h += `<h3>Letters</h3><div class="row"><button class="chip" data-fs="-1">A−  kleiner</button><button class="chip" data-fs="1">A+  groter</button><button class="chip ${it.bold ? 'sel' : ''}" data-bold="1">𝗕 Dik</button></div><div style="margin-top:8px">${swatches(TEXTCOLORS, it.color || OL, 'tcolor')}</div>`;
    h += `<h3>Kleur van het wolkje</h3>${swatches(['#ffffff', '#fff6b3', '#ffe0e3', '#d4f1ff', '#e0ffd8', '#efe6ff', '#ffd6a5', '#2b2536'], it.fill || (it.kind === 'verteller' ? '#fff6b3' : '#ffffff'), 'bfill')}`;
    h += `<p class="note">Tip: sleep het <b style="color:#ff8c42">oranje bolletje</b> om het puntje van het wolkje naar iemand te laten wijzen.</p>`;
  } else if (it.type === 'text') {
    h += `<h3>Tekst</h3><textarea class="textedit" data-text="1" placeholder="Typ hier je tekst…">${esc(it.text || '')}</textarea>`;
    h += `<h3>Stijl</h3>${chips([['gewoon', 'Gewoon'], ['vet', 'Dik'], ['knal', '💥 Knal!']], it.style || 'gewoon', 'tstyle')}`;
    h += `<h3>Kleur</h3>${swatches([...TEXTCOLORS, ...POW_COLORS], it.color || (it.style === 'knal' ? '#ffd23f' : OL), 'tcolor')}`;
    h += `<h3>Grootte</h3><div class="row"><button class="chip" data-fs="-1">A− kleiner</button><button class="chip" data-fs="1">A+ groter</button></div>`;
  } else if (it.type === 'object') {
    const o = ART.OBJ_MAP[it.kind];
    h += `<h3>${esc(o.n)}</h3>${mini(`-10 -10 ${o.vb[0] + 20} ${o.vb[1] + 20}`, getArt(it).svg).replace('<svg', '<svg style="height:120px;width:100%"')}`;
    for (const [k, naam, keuzes] of (o.opts || [])) {
      const cur = ((it.opt || {})[k]) || keuzes[0][0], vb = `-10 -10 ${o.vb[0] + 20} ${o.vb[1] + 20}`;
      h += `<h3>${esc(naam)}</h3><div class="grid small">` + keuzes.map(([v, n]) => `<div class="pal ${cur === v ? 'sel' : ''}" data-oopt='${JSON.stringify({ [k]: v })}'>${mini(vb, getArt({ type: 'object', kind: it.kind, color: it.color, opt: Object.assign({}, it.opt, { [k]: v }) }).svg)}<span>${esc(n)}</span></div>`).join('') + '</div>';
    }
    h += `<h3>Kleur</h3>${swatches([o.c, ...ART.COLORS.filter(c => c !== o.c)], it.color || o.c, 'ocolor')}`;
  } else if (it.type === 'draw') {
    h += `<h3>Getekende streep</h3><h3>Kleur</h3>${swatches(DRAWCOLORS, it.color, 'drcolor')}`;
  } else if (it.type === 'image') {
    h += `<h3>Plaatje</h3><p class="note">Versleep het, maak het groter of kleiner met de bolletjes op de hoeken, of draai het met het groene bolletje.</p>${it.credit ? `<p class="note">Gemaakt door: ${esc(it.credit)}</p>` : ''}`;
  }
  h += `<h3>Doorzichtig</h3><input type="range" min="20" max="100" value="${Math.round((it.op != null ? it.op : 1) * 100)}" data-op="1" style="width:100%">`;
  return h;
}

/* ---- bibliotheek: spullen, dieren, personen en achtergronden per thema (zie pakketten/) ---- */
// Thema-knoppen bovenaan (eerst ⭐ Favorieten en 🕘 Laatst gebruikt), daaronder alleen dat thema, of wat
// er bij de zoekwoorden past. Favorieten en laatst gebruikt staan per kind op de server.
let bib = { favorieten: [], recent: [] }, bibThema = null, bibZoek = '', geluidThema = '', bibTimer = 0;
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
  bewaarBibliotheek(); renderSide(); toast(aan ? '⭐ Bij je favorieten gezet' : 'Niet meer bij je favorieten');
}
function bibItem(sl) { // sleutel -> { sleutel, naam, html }
  const [t, id] = sl.split(':');
  if (t === 'o') { const o = ART.OBJ_MAP[id]; return o && { sleutel: sl, naam: o.n, data: { type: 'object', kind: id }, svg: () => thumb('ob' + id, () => mini(`0 0 ${o.vb[0]} ${o.vb[1]}`, ART.object(id).svg)) }; }
  if (t === 'a') { const a = ART.ANIMALS.find(x => x.id === id); return a && { sleutel: sl, naam: a.n, data: { type: 'animal', kind: id }, svg: () => thumb('an' + id, () => mini('0 0 200 200', ART.animal(id).svg)) }; }
  if (t === 'p') { const pp = ART.PEOPLE.find(x => x.id === id); return pp && { sleutel: sl, naam: pp.n, data: { type: 'person', preset: id }, svg: () => thumb('pp' + id, () => mini('0 0 200 320', ART.person(pp.p).svg)) }; }
  if (t === 's') { const sc = ART.SCENES.find(x => x.id === id); return sc && { sleutel: sl, naam: sc.n, bg: { type: 'scene', id }, svg: () => thumb('sc' + id, () => mini('0 0 400 300', ART.scene(id))) }; }
  return null;
}
const alleItems = () => [...ART.OBJECTS.map(o => 'o:' + o.id), ...ART.ANIMALS.map(a => 'a:' + a.id), ...ART.PEOPLE.map(p => 'p:' + p.id), ...ART.SCENES.map(x => 's:' + x.id)].map(bibItem).filter(Boolean);
function bibTegel(it) {
  const fav = bib.favorieten.includes(it.sleutel);
  const ster = `<button class="ster ${fav ? 'aan' : ''}" data-ster="${it.sleutel}" title="${fav ? 'Niet meer favoriet' : 'Favoriet maken'}" aria-label="Favoriet">${fav ? '⭐' : '☆'}</button>`;
  if (it.bg) return `<div class="pal bibbg" data-bg='${esc(JSON.stringify(it.bg))}' title="Achtergrond voor het gekozen vakje">${it.svg()}<span>${esc(it.naam)}</span>${ster}</div>`;
  return `<div class="pal" data-add='${esc(JSON.stringify(it.data))}'>${it.svg()}<span>${esc(it.naam)}</span>${ster}</div>`;
}
function bibLijst(items, leeg) {
  if (!items.length) return `<p class="note">${leeg}</p>`;
  const dingen = items.filter(x => !x.bg), plekken = items.filter(x => x.bg);
  let h = dingen.length ? `<div class="grid bibgrid">${dingen.map(bibTegel).join('')}</div>` : '';
  if (plekken.length) h += `<h3>Achtergronden <small>(voor vak ${activePanel + 1})</small></h3><div class="grid bibgrid">${plekken.map(bibTegel).join('')}</div>`;
  return h;
}
function bibInhoud() {
  if (bibZoek.trim()) return bibLijst(Pakketten.zoek(bibZoek, alleItems()).slice(0, 40), `Niets gevonden voor "${esc(bibZoek)}". Probeer een ander woord, of kies een thema hierboven.`);
  if (bibThema === 'favorieten') return bibLijst(bib.favorieten.map(bibItem).filter(Boolean), 'Nog geen favorieten. Tik op het ☆ sterretje bij iets wat je vaak gebruikt!');
  if (bibThema === 'recent') return bibLijst(bib.recent.map(bibItem).filter(Boolean), 'Hier komt te staan wat je net gebruikt hebt.');
  const t = Pakketten.THEMAS.find(x => x.id === bibThema) || Pakketten.THEMAS[0];
  return bibLijst([...new Set(t.inhoud)].map(bibItem).filter(Boolean), 'Dit thema is nog leeg.');
}
function bibliotheekHtml() {
  if (!window.Pakketten) return '';
  if (!bibThema || (!['favorieten', 'recent'].includes(bibThema) && !Pakketten.THEMAS.some(t => t.id === bibThema))) bibThema = bib.recent.length ? 'recent' : Pakketten.THEMAS[0].id;
  const knop = (id, e, n) => `<button class="thema ${!bibZoek && bibThema === id ? 'sel' : ''}" data-thema="${id}"><b>${e}</b>${esc(n)}</button>`;
  return `<div class="themas">${knop('favorieten', '⭐', 'Favorieten')}${knop('recent', '🕘', 'Laatst')}${Pakketten.THEMAS.map(t => knop(t.id, t.e, t.n)).join('')}</div>`
    + `<input class="bibzoek" data-bibzoek type="search" placeholder="🔍 Zoeken…" value="${esc(bibZoek)}" autocomplete="off">`
    + `<p class="note">Tik op iets om het in vak ${activePanel + 1} te zetten, of sleep het naar een vakje.</p><div id="bibGrid">${bibInhoud()}</div>`;
}

function letterKeuze() {
  if (!window.Letters) return '';
  return `<h3>Letters in deze strip</h3><div class="chips letterkeuze">${Letters.LIJST.map(l => `<button class="chip ${l.id === stripLetter() ? 'sel' : ''}" data-sletter="${l.id}" style="font-family:${Letters.stack(l.id)}">${esc(l.naam)}</button>`).join('')}</div>`;
}

/* ---- klikken in de zijbalk ---- */
function onSideClick(e) {
  const t = e.target.closest('button, [data-layout], [data-pp], [data-ap], [data-apose], [data-oopt], [data-bkind], [data-bg]'); if (!t) return;
  const d = t.dataset;
  if (d.tab) { showTab(d.tab); return; }
  if (d.layout) { snapshot(); curPage().layout = d.layout; const n = layoutRects(curPage()).length; if (activePanel >= n) activePanel = 0; if (sel && sel.pi >= n) sel = null; render(); renderSide(); markDirty(); return; }
  if (d.sletter) { if (stripLetter() === d.sletter) return; snapshot(); strip.font = d.sletter; Letters.laad(d.sletter).then(() => { render(); renderSide(); }); render(); renderSide(); markDirty(); toast('Andere letters ✓'); return; }
  if (d.orient) { if (strip.orient === d.orient) return; snapshot(); strip.orient = d.orient; zoomFit = true; render(); renderSide(); markDirty(); return; }
  if (d.ster) { zetFavoriet(d.ster); return; }
  if (d.thema !== undefined) { bibThema = d.thema; bibZoek = ''; try { localStorage.setItem('strip-thema-' + mijnId, bibThema); } catch { } renderSide(); $('#tabBody').scrollTop = 0; return; }
  if (d.gthema !== undefined) { geluidThema = d.gthema; renderSide(); return; }
  if (d.bg !== undefined) { snapshot(); const p = curPage().panels[activePanel]; p.bg = JSON.parse(d.bg); if (p.bg.type === 'scene') gebruikt('s:' + p.bg.id); render(); markDirty(); toast(`Achtergrond voor vak ${activePanel + 1} ✓`); return; }
  if (d.act2) return sideAct(d.act2);
  if (d.music !== undefined) { if ((strip.music || '') !== d.music) { snapshot(); strip.music = d.music || undefined; markDirty(); } if (d.music) MUSIC.play(d.music); else MUSIC.stop(); renderSide(); toast(d.music ? 'Muziek gekozen ✓' : 'Geen muziek'); return; }
  if (d.sfxplay) { SFX.play(d.sfxplay); return; }
  if (d.sfxadd || d.sfxdel || d.sfxact) {
    const p = curPage().panels[activePanel];
    if (d.sfxact === 'all') { SFX.playList(SFX.soundsFor(p), 0.05); return; }
    snapshot();
    if (d.sfxact === 'auto') delete p.sfx;
    else if (d.sfxact === 'none') p.sfx = [];
    else if (d.sfxact === 'allauto') { strip.pages.forEach(pg => pg.panels.forEach(q => delete q.sfx)); toast('De app kiest weer overal de geluiden 🪄'); }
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
    case 'text-gewoon': case 'text-vet': { const w = r.w * 0.6, h = r.h * 0.2; focusTextNext = true; addItem({ type: 'text', text: 'Typ hier…', style: a === 'text-vet' ? 'vet' : 'gewoon', w, h, fs: clamp(r.w * 0.08, 22, 60), y: h / 2 + 14 }); break; }
    case 'drawtoggle': tool = tool === 'draw' ? 'select' : 'draw'; sel = null; render(); renderSide(); break;
    case 'upload': uploadMode = 'item'; $('#fileInput').click(); break;
    case 'bgimg': uploadMode = 'bg'; $('#fileInput').click(); break;
    case 'websearch': doWebSearch(1); break;
    case 'webmore': doWebSearch(webSearch.page + 1); break;
    case 'weburl': { const u = ($('#webUrl').value || '').trim(); if (!u) { toast('Plak eerst een link'); break; } addWebImage(u, ''); $('#webUrl').value = ''; break; }
    case 'bgall': { const bg = curPage().panels[activePanel].bg; snapshot(); curPage().panels.forEach(p => p.bg = bg ? clone(bg) : null); render(); markDirty(); toast('Alle vakjes hebben nu dezelfde achtergrond'); break; }
  }
}
function addFromPalette(data, pi = activePanel, pos) {
  const sl = { person: 'p:' + data.preset, animal: 'a:' + data.kind, object: 'o:' + data.kind }[data.type]; if (sl) gebruikt(sl);
  const rects = layoutRects(curPage()); if (pi >= rects.length) pi = 0; const r = rects[pi];
  if (data.type === 'person') { const pp = ART.PEOPLE.find(p => p.id === data.preset); const sz = sizeFor('person', r, pp.k); return addItem({ type: 'person', p: Object.assign({ pose: 'staan', expr: 'blij', acc: [] }, clone(pp.p)), ...sz }, pi, pos); }
  if (data.type === 'animal') return addItem({ type: 'animal', kind: data.kind, expr: 'blij', ...sizeFor('animal', r) }, pi, pos);
  if (data.type === 'object') return addItem({ type: 'object', kind: data.kind, ...sizeFor('object', r, data.kind) }, pi, pos);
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
  const pt = toPage(e), pi = panelAt(pt); if (pi < 0) { toast('Laat het los bóven een vakje'); return; }
  const r = layoutRects(curPage())[pi];
  addFromPalette(d.data, pi, { x: pt.x - r.x, y: pt.y - r.y });
}

/* ---- tekst typen / doorzichtig ---- */
let typing = false;
function onSideInput(e) {
  if (e.target.dataset.bibzoek !== undefined) { bibZoek = e.target.value; const g = $('#bibGrid'); if (g) g.innerHTML = bibInhoud(); document.querySelectorAll('.themas [data-thema]').forEach(b => b.classList.toggle('sel', !bibZoek.trim() && b.dataset.thema === bibThema)); return; }
  const it = selItem(); if (!it) return;
  if (e.target.dataset.text) { if (!typing) { snapshot(); typing = true; } it.text = e.target.value; render(); markDirty(); }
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
      img.onerror = () => rej(new Error('Dit plaatje kan ik niet openen'));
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
    img.onerror = () => rej(new Error('Dit plaatje kan ik niet openen'));
    img.src = src;
  });
}
let webSearch = { q: '', soort: 'tekening', page: 1, results: [], busy: false, msg: '', more: false };
function webGridHTML() {
  const s = webSearch;
  if (s.busy) return '<p class="note">Zoeken… 🔎</p>';
  let h = s.msg ? `<p class="note">${esc(s.msg)}</p>` : '';
  if (s.results.length) {
    h += '<div class="grid">' + s.results.map(r => `<div class="pal webimg" title="${esc(r.title + (r.credit ? ' · ' + r.credit : ''))}" data-add='${esc(JSON.stringify({ type: 'web', url: r.url, thumb: r.thumb, credit: r.credit }))}'><img src="${esc(r.thumb)}" alt="" loading="lazy" onerror="this.closest('.pal').remove()"></div>`).join('') + '</div>';
    if (s.more) h += `<button class="chip" style="margin-top:8px" data-act2="webmore">Meer plaatjes ➜</button>`;
    h += '<p class="note">Deze plaatjes zijn vrij te gebruiken. Zet ze in een vakje door erop te klikken of ze te slepen.</p>';
  }
  return h;
}
async function doWebSearch(page = 1) {
  const q = ($('#webQ') ? $('#webQ').value : webSearch.q).trim(); if (!q) { toast('Typ eerst wat je zoekt'); return; }
  Object.assign(webSearch, { q, page, busy: true, msg: '' }); if ($('#webGrid')) $('#webGrid').innerHTML = webGridHTML();
  try {
    const r = await api('GET', `api/websearch?q=${encodeURIComponent(q)}&soort=${webSearch.soort}&page=${page}`);
    webSearch.results = r.results || []; webSearch.more = !!r.more;
    webSearch.msg = r.blocked ? 'Daar zoeken we niet naar. Probeer iets anders!' : (!webSearch.results.length ? 'Niets gevonden. Probeer een ander woord, of zoek in het Engels.' : '');
  } catch (e) { webSearch.results = []; webSearch.msg = 'Zoeken lukte niet. Is er internet? Of probeer het zo nog eens.'; }
  webSearch.busy = false; if ($('#webGrid')) $('#webGrid').innerHTML = webGridHTML();
}
async function addWebImage(url, credit, pi = activePanel, pos) {
  toast('Plaatje ophalen… ⏳', 6000);
  try {
    const r = await fetch('api/webimage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Ophalen lukte niet');
    const isPng = /^data:image\/(png|gif|webp|svg)/.test(j.dataUrl);
    const { url: small, w, h } = await srcToSized(j.dataUrl, isPng);
    api('POST', 'api/images', { dataUrl: small }).catch(() => { });
    uploadMode = 'item'; placeImage(addAsset(small), w, h, pi, pos);
    const it = selItem(); if (it && credit) { it.credit = credit; renderSide(); }
    toast('Gelukt! 🎉');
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
  if (tab === 'plaatjes') setTimeout(loadLibrary, 400);
}
const libCache = new Map();
async function urlToData(url) {
  if (libCache.has(url)) return libCache.get(url);
  const blob = await (await fetch(url)).blob();
  const data = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  const dim = await new Promise(r => { const i = new Image(); i.onload = () => r([i.width, i.height]); i.src = data; });
  const v = { data, w: dim[0], h: dim[1] }; libCache.set(url, v); return v;
}
async function addLibImage(url, pi, pos) { try { const v = await urlToData(url); uploadMode = 'item'; placeImage(addAsset(v.data), v.w, v.h, pi, pos); } catch { toast('Plaatje laden lukte niet'); } }
async function loadLibrary() {
  const g = $('#libGrid'); if (!g) return;
  try {
    const list = await api('GET', 'api/images');
    g.innerHTML = list.length ? list.map(u => `<div class="pal libimg" data-add='${esc(JSON.stringify({ type: 'lib', url: u }))}'><img src="${u}" alt=""><button class="x" data-dellib="${u}" title="Weggooien">✖</button></div>`).join('') : '<span class="note">Nog geen eigen plaatjes.</span>';
  } catch { g.innerHTML = '<span class="note">Kon de plaatjes niet laden.</span>'; }
}

/* ================= opslaan ================= */
function setSaveState(t) { $('#saveState').textContent = t; }
function markDirty() { if (!strip) return; dirty = true; setSaveState('✏️ Niet opgeslagen'); clearTimeout(saveTimer); saveTimer = setTimeout(() => save(), 2500); }
async function save(withThumb) {
  if (!strip || saving) { if (saving) { clearTimeout(saveTimer); saveTimer = setTimeout(() => save(withThumb), 800); } return; }
  saving = true; clearTimeout(saveTimer); setSaveState('💾 Bezig…');
  try {
    if (withThumb || Date.now() - lastThumb > 20000 || !strip.thumb) { try { strip.thumb = await makeThumb(); lastThumb = Date.now(); } catch { /* geen plaatje dan */ } }
    strip.updated = Date.now(); const wasDirty = dirty; dirty = false;
    await api('PUT', 'api/strips/' + strip.id, strip);
    setSaveState(dirty ? '✏️ Niet opgeslagen' : '✓ Opgeslagen');
    if (!wasDirty && withThumb) toast('Opgeslagen! 👍');
  } catch (err) {
    dirty = true; setSaveState('⚠️ Opslaan mislukt'); toast('Opslaan lukte niet. Staat de computer met de server aan?', 4000);
  } finally { saving = false; }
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
const fileName = (i) => ((strip.title || 'mijn-strip').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'strip') + (strip.pages.length > 1 ? `-blad${i + 1}` : '') + '.png';
async function exportPng() {
  toast('Plaatje maken…');
  for (let i = 0; i < strip.pages.length; i++) {
    const c = await pageCanvas(i, 2);
    const a = document.createElement('a'); a.download = fileName(i); a.href = c.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
    await new Promise(r => setTimeout(r, 300));
  }
  toast('Plaatje staat in je Downloads 🎉', 3000);
}
async function printStrip() {
  toast('Printen voorbereiden…');
  const area = $('#printArea'); area.innerHTML = '';
  for (let i = 0; i < strip.pages.length; i++) { const c = await pageCanvas(i, 1.6); const img = new Image(); img.src = c.toDataURL('image/png'); area.appendChild(img); }
  await Promise.all([...area.querySelectorAll('img')].map(i => i.decode().catch(() => { })));
  window.print();
}

/* ================= galerij ================= */
async function showGallery() {
  if (strip && dirty) await save(true);
  if (window.MUSIC) MUSIC.stop(); if (window.SFX) SFX.stop();
  strip = null; sel = null; tool = 'select';
  $('#editor').classList.add('hidden'); $('#gallery').classList.remove('hidden');
  if (location.hash) history.replaceState(null, '', location.pathname);
  const list = $('#stripList'); list.innerHTML = '<p>Even laden…</p>';
  let strips = [];
  try { strips = await api('GET', 'api/strips'); } catch { list.innerHTML = '<p>Kan de server niet bereiken 😕</p>'; return; }
  const fmt = t => new Date(t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  list.innerHTML = `<div class="card new" data-new="1"><div class="plus">＋</div>Nieuwe strip</div>` + strips.map(s => `
    <div class="card" data-open="${s.id}">
      <div class="thumb" style="${s.thumb ? `background-image:url(${s.thumb})` : ''}">${s.thumb ? '' : '📖'}</div>
      <div class="info"><div class="t">${esc(s.title || 'Zonder titel')}</div><div class="d">${fmt(s.updated)}${s.pages > 1 ? ` · ${s.pages} bladen` : ''}</div></div>
      <div class="acts"><button data-open="${s.id}">✏️ Verder</button><button data-copy="${s.id}">📄 Kopie</button><button data-delete="${s.id}" data-title="${esc(s.title || 'Zonder titel')}">🗑️</button></div>
    </div>`).join('');
  if (window.Nieuws) Nieuws.kijk(); // terug op "Mijn strips": nu mag het nieuws komen
}
async function onGalleryClick(e) {
  const t = e.target.closest('[data-new],[data-open],[data-copy],[data-delete]'); if (!t) return;
  e.stopPropagation();
  if (t.dataset.new) return openStrip(newStrip(), true);
  if (t.dataset.delete) { if (await ask(`"${t.dataset.title}" weggooien?`, 'Ja, weg ermee', 'Nee')) { await api('DELETE', 'api/strips/' + t.dataset.delete); showGallery(); } return; }
  if (t.dataset.copy) { const s = await api('GET', 'api/strips/' + t.dataset.copy); s.id = 's' + uid(); s.title = (s.title || 'Strip') + ' (kopie)'; s.created = s.updated = Date.now(); await api('PUT', 'api/strips/' + s.id, s); showGallery(); return; }
  if (t.dataset.open) { try { openStrip(await api('GET', 'api/strips/' + t.dataset.open)); } catch { toast('Deze strip kan ik niet openen'); } }
}
function openStrip(s, isNew) {
  strip = s; strip.assets = strip.assets || {}; strip.orient = strip.orient || 'staand';
  strip.pages.forEach(p => { while (p.panels.length < MAXP) p.panels.push(newPanel()); });
  pageIdx = 0; sel = null; activePanel = 0; past = []; future = []; dirty = false; zoomFit = true; tool = 'select'; lastThumb = 0;
  $('#gallery').classList.add('hidden'); $('#editor').classList.remove('hidden');
  history.replaceState(null, '', '#strip=' + strip.id);
  syncInputs(); updateUndo(); setSaveState(isNew ? '' : '✓ Opgeslagen');
  tab = 'personen'; lastTab = 'personen'; render(); renderSide();
  if (window.Letters) Letters.laad(stripLetter()).then(() => { if (strip === s) { render(); renderSide(); } });
  if (isNew) { markDirty(); setTimeout(() => $('#titleInput').focus(), 100); }
}
function syncInputs() { $('#titleInput').value = strip.title || ''; $('#authorInput').value = strip.author || ''; }

/* ================= pagina's & zoom ================= */
function gotoPage(i) { pageIdx = clamp(i, 0, strip.pages.length - 1); sel = null; activePanel = 0; render(); renderSide(); }

/* ================= toetsenbord ================= */
function onKey(e) {
  if (!strip || $('#editor').classList.contains('hidden')) return;
  const inField = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === 'z' && !inField) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (ctrl && e.key.toLowerCase() === 'y' && !inField) { e.preventDefault(); redo(); return; }
  if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); save(true); return; }
  if (inField) return;
  const it = selItem();
  if (ctrl && e.key.toLowerCase() === 'c' && it) { clipboard = clone(it); toast('Gekopieerd'); return; }
  if (ctrl && e.key.toLowerCase() === 'v' && clipboard) { const c = clone(clipboard); delete c.id; addItem(c, activePanel, { x: c.x + 20, y: c.y + 20 }); return; }
  if (ctrl && e.key.toLowerCase() === 'd' && it) { e.preventDefault(); doAct('dup'); return; }
  if (!it) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); doAct('del'); return; }
  if (e.key === 'Escape') { selectItem(0, null); return; }
  const step = e.shiftKey ? 20 : 4, mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (mv) { e.preventDefault(); if (!onKey.nudging) { snapshot(); onKey.nudging = true; setTimeout(() => onKey.nudging = false, 800); } it.x += mv[0]; it.y += mv[1]; render(); markDirty(); }
}

/* ================= opstarten ================= */
// Wie is er ingelogd? (een ouder kan meekijken bij een kind)
let mijnId = '';
async function showWho() {
  try {
    const ik = await api('GET', 'api/ik');
    mijnId = ik.id || ik.naam || '';
    laadBibliotheek();
    const el = $('#wie');
    el.textContent = `${ik.avatar} ${ik.naam}` + (ik.meekijken ? ` (${ik.ingelogd} kijkt mee)` : '');
    el.classList.toggle('meekijken', !!ik.meekijken);
  } catch { /* api() stuurt bij 401 al terug naar het startscherm */ }
  $('#btnWissel').onclick = async () => {
    if (dirty) await save();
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
  if (drag || drawing || palDrag || saving || dialoogOpen() || webSearch.busy) return false;
  const a = document.activeElement, typt = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
  const stil = Date.now() - laatsteActie;
  if (document.visibilityState === 'hidden') return !typt || stil > 3000;
  return stil > (typt ? 15000 : 4000);
}
async function probeerVerversen() {
  if (!rustigMoment()) { setTimeout(probeerVerversen, 2000); return; }
  if (strip && dirty) {
    await save();
    if (dirty) { setTimeout(probeerVerversen, 10000); return; } // opslaan mislukt (of meteen weer iets veranderd): later opnieuw
    if (!rustigMoment()) { setTimeout(probeerVerversen, 2000); return; }
  }
  if (strip) {
    const sc = $('.stage-scroll'), tb = $('.tabbody');
    sessionStorage.setItem('strip-na-update', JSON.stringify({ id: strip.id, pageIdx, activePanel, tab, lastTab, zoom, zoomFit, sx: sc ? sc.scrollLeft : 0, sy: sc ? sc.scrollTop : 0, ty: tb ? tb.scrollTop : 0 }));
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
    lastTab = na.lastTab || lastTab; tab = na.tab === 'aanpassen' ? lastTab : (na.tab || tab);
    render(); renderSide();
    requestAnimationFrame(() => { const sc = $('.stage-scroll'), tb = $('.tabbody'); if (sc) { sc.scrollLeft = na.sx || 0; sc.scrollTop = na.sy || 0; } if (tb) tb.scrollTop = na.ty || 0; });
  } else if (na.gy != null) {
    requestAnimationFrame(() => { const g = $('.gallery-main'); if (g) g.scrollTop = na.gy; });
  }
}
function init() {
  showWho();
  const st = $('#stage');
  st.addEventListener('pointerdown', onDown);
  st.addEventListener('pointermove', onMove);
  st.addEventListener('pointerup', onUp);
  st.addEventListener('pointercancel', onUp);
  st.addEventListener('dblclick', e => { if (e.target.closest('.item') && selItem() && /bubble|text/.test(selItem().type)) { focusTextNext = true; showTab('aanpassen'); } });
  $('#selbar').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) doAct(b.dataset.act); });
  $('#tabs').addEventListener('click', onSideClick);
  const tb = $('#tabBody');
  tb.addEventListener('click', e => { if (e.target.closest('[data-dellib]')) { e.stopPropagation(); const u = e.target.closest('[data-dellib]').dataset.dellib; ask('Dit plaatje uit je verzameling weggooien?').then(ok => ok && api('DELETE', 'api/images/' + u.split('/').pop()).then(loadLibrary)); return; } onSideClick(e); });
  tb.addEventListener('pointerdown', e => { if (e.target.closest('[data-dellib]')) return; onPalDown(e); });
  tb.addEventListener('pointermove', onPalMove);
  tb.addEventListener('pointerup', onPalUp);
  tb.addEventListener('pointercancel', () => { palDrag = null; $('#ghost').classList.add('hidden'); });
  tb.addEventListener('input', onSideInput);
  tb.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.id === 'webQ') { e.preventDefault(); doWebSearch(1); } if (e.target.id === 'webUrl') { e.preventDefault(); sideAct('weburl'); } });
  tb.addEventListener('focusout', () => { typing = false; });
  $('#fileInput').addEventListener('change', onFiles);
  $('#btnHome').onclick = showGallery;
  $('#btnUndo').onclick = undo; $('#btnRedo').onclick = redo;
  $('#btnSave').onclick = () => save(true);
  $('#btnView').onclick = () => openViewer();
  $('#btnPng').onclick = exportPng; $('#btnPrint').onclick = printStrip;
  $('#btnMail').onclick = openMail;
  $('#mailModal').addEventListener('click', onMailClick);
  $('#titleInput').addEventListener('focus', () => snapshot());
  $('#titleInput').addEventListener('input', e => { strip.title = e.target.value; render(); markDirty(); });
  $('#authorInput').addEventListener('focus', () => snapshot());
  $('#authorInput').addEventListener('input', e => { strip.author = e.target.value; render(); markDirty(); });
  $('#pgPrev').onclick = () => gotoPage(pageIdx - 1);
  $('#pgNext').onclick = () => gotoPage(pageIdx + 1);
  $('#pgAdd').onclick = () => { snapshot(); strip.pages.splice(pageIdx + 1, 0, newPage(curPage().layout)); gotoPage(pageIdx + 1); markDirty(); toast('Nieuw blad erbij!'); };
  $('#pgDel').onclick = async () => { if (strip.pages.length < 2) return; if (!(await ask(`Blad ${pageIdx + 1} weggooien?`))) return; snapshot(); strip.pages.splice(pageIdx, 1); gotoPage(Math.min(pageIdx, strip.pages.length - 1)); markDirty(); };
  $('#zoomIn').onclick = () => { zoomFit = false; zoom = clamp(zoom * 1.15, 0.2, 3); render(); };
  $('#zoomOut').onclick = () => { zoomFit = false; zoom = clamp(zoom / 1.15, 0.2, 3); render(); };
  $('#zoomFit').onclick = () => { zoomFit = true; render(); };
  $('#stripList').addEventListener('click', onGalleryClick);
  window.addEventListener('resize', () => { if (strip && zoomFit) render(); });
  window.addEventListener('keydown', onKey);
  window.addEventListener('beforeunload', e => { if (dirty) { save(); e.preventDefault(); e.returnValue = ''; } });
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
function kijkData() {
  const echte = strip.assets || {};
  strip.assets = Object.fromEntries(Object.keys(echte).map(id => [id, 'asset:' + id]));
  try {
    const [W, H] = pageSize();
    const pages = strip.pages.map((page, pi) => {
      const svg = pageSVG(pi, { idp: 'vw' });
      const ps = layoutRects(page).map((r, j) => ({ r, p: page.panels[j] }));
      const snd = p => (window.SFX ? SFX.soundsFor(p) : []);
      return {
        W, H, svg, sounds: ps.map(x => snd(x.p)).flat(),
        panels: ps.filter(x => x.p.items.length || x.p.bg).map(x => ({ r: x.r, sounds: snd(x.p) })),
      };
    });
    return { title: strip.title || '', author: strip.author || '', music: strip.music || null, assets: { ...echte }, pages };
  } finally { strip.assets = echte; }
}
function openViewer(mode = 'vakjes') {
  if (!strip) return;
  sel = null; tool = 'select'; render();
  Kijker.open(kijkData(), {
    mode, fullscreen: true, muted: !!openViewer.muted, sfxOff: !!openViewer.sfxOff,
    onClose: st => { openViewer.muted = st.muted; openViewer.sfxOff = st.sfxOff; },
  });
}

/* ================= losse HTML om te bekijken (gaat mee met de mail) ================= */
// Eén HTML-bestand met de kijker, muziek, geluidjes en alle plaatjes erin. Werkt zonder internet,
// zonder server en zonder inloggen: dubbelklikken en kijken.
const HTML_MAX = 15 * 1024 * 1024;
const htmlNaam = () => ((strip.title || 'mijn-strip').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'strip').slice(0, 40) + '.html';
function alsDataUrl(url) {
  return fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then(b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); }));
}
async function stripHtml() {
  const d = kijkData(), nodig = new Set();
  d.pages.forEach(p => p.svg.replace(/href="asset:([^"]+)"/g, (m, id) => nodig.add(id)));
  const assets = {};
  for (const id of nodig) {
    const u = d.assets[id] || '';
    assets[id] = /^data:/.test(u) || !u ? u : await alsDataUrl(u).catch(() => '');
  }
  d.assets = assets;
  // de echte opnames (geluiden/*.mp3) die in deze strip klinken, zodat ze ook zonder server werken
  const opnames = window.SFX && SFX.ingebakken ? await SFX.ingebakken(d.pages.flatMap(p => [...(p.sounds || []), ...(p.panels || []).flatMap(x => x.sounds || [])])).catch(() => '') : '';
  const letters = window.Letters ? await Letters.ingebakken([stripLetter(), Letters.KOP]).catch(() => '') : '';
  // de pakketten gaan mee voor hun geluiden (hun tekeningen staan al in de SVG's)
  const pakNamen = [...document.querySelectorAll('script[src^="pakketten/"]')].map(x => x.getAttribute('src'));
  const [music, sfx, kijker, ...pakken] = await Promise.all(['music.js', 'sfx.js', 'kijker.js', ...pakNamen].map(n => fetch(n).then(r => { if (!r.ok) throw new Error(n); return r.text(); })));
  const js = t => t.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
  const json = JSON.stringify(d).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(strip.title || 'Mijn strip')}</title>
<style>${letters}
:root { --kop: 'Comic Neue', ${fontStack()}; --lees: ${fontStack()}; }
html, body { margin: 0; height: 100%; background: #1b1530; overflow: hidden; font-family: var(--lees); }</style>
</head>
<body>
<!-- Gemaakt met de Stripmaker. Open dit bestand in een webbrowser om de strip te bekijken. -->
<noscript><p style="color:#fff;font:20px sans-serif;padding:20px">Open dit bestand in een webbrowser (bijvoorbeeld Chrome, Safari of Edge) om de strip te bekijken.</p></noscript>
<script>${js(music)}</script>
<script>${js(opnames)}</script>
<script>${js(sfx)}</script>
<script>${pakken.map(js).join(';')}</script>
<script>${js(kijker)}</script>
<script>Kijker.open(${json});</script>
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
  try { const h = await stripHtml(); if (mail) mail.html = new Blob([h]).size <= HTML_MAX ? h : ''; if (mail && !mail.html) mail.teGroot = true; }
  catch (err) { console.warn('bekijk-bestand:', err); if (mail) mail.html = ''; }
  if (mail) { mail.htmlBezig = false; if (mail.teGroot && mail.soort === 'filmpje') mail.soort = 'plaatje'; renderMail(); }
}
async function openMail() {
  if (!strip) return;
  if (dirty) save();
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
  if (!mail) return; const b = $('#mailBody'); const t = esc(strip.title || 'Mijn strip');
  const film = mail.soort === 'filmpje';
  const keuze = `<h3>Wat wil je sturen?</h3><div class="msoort">
      <button class="msoortbtn ${film ? '' : 'sel'}" data-msoort="plaatje"><span class="mi">🖼️</span><b>Plaatje</b><small>Je hele strip in één plaatje</small></button>
      <button class="msoortbtn ${film ? 'sel' : ''}" data-msoort="filmpje" ${mail.teGroot ? 'disabled' : ''}><span class="mi">🎬</span><b>Filmpje</b><small>Vakje voor vakje, met muziek en geluidjes</small></button>
    </div>` + (mail.teGroot ? `<p class="note waarsch">😕 Je filmpje is te groot om te mailen. Stuur het plaatje maar!</p>` : '');
  const prev = keuze + (!mail.png ? `<div class="mprev wait">Plaatje maken…</div>`
    : `<div class="mprevwrap${film ? ' film' : ''}"><img class="mprev" src="${mail.png}" alt="">${film ? `<span class="mplay">${mail.html ? '▶️' : '⏳'}</span>` : ''}</div>`)
    + (film && mail.html == null ? `<p class="note">Filmpje maken…</p>` : '');
  if (mail.done) { b.innerHTML = `<div class="mdone">✅ Verstuurd naar <b>${esc(mail.to)}</b>!</div><div class="modal-btns"><button class="tb green" data-m="close">Klaar</button></div>`; return; }
  if (!mail.info) { b.innerHTML = prev + '<p class="note">Even kijken…</p>'; return; }
  if (!mail.info.ingesteld) {
    b.innerHTML = prev + `<p>Mailen met één klik is nog niet ingesteld. Vraag papa of mama om het in te stellen.</p>
      <p class="note">Wat wel kan: druk hieronder. Het ${film ? 'filmpje' : 'plaatje'} komt in je Downloads en er gaat een nieuwe mail open. Sleep het ${film ? 'filmpje' : 'plaatje'} dan in de mail.</p>
      <div class="modal-btns"><button class="tb" data-m="close">Sluiten</button><button class="tb green" data-m="manual" ${mailKlaar() ? '' : 'disabled'}>⬇️ ${film ? 'Filmpje' : 'Plaatje'} bewaren en mail openen</button></div>`;
    return;
  }
  b.innerHTML = prev + `<h3>Naar wie?</h3><div class="mto">${mail.info.ontvangers.map(n => `<button class="mtobtn ${mail.to === n ? 'sel' : ''}" data-mto="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    <h3>Wil je er iets bij schrijven? <small>(hoeft niet)</small></h3><textarea id="mailMsg" maxlength="500" rows="3" placeholder="Bijvoorbeeld: Kijk eens wat ik gemaakt heb!">${esc(mail.msg || '')}</textarea>
    <div class="modal-btns"><button class="tb" data-m="close">Sluiten</button><button class="tb green" data-m="send" ${!mail.to || !mailKlaar() || mail.busy ? 'disabled' : ''}>${mail.busy ? 'Versturen…' : '📧 Versturen' + (mail.to ? ' naar ' + esc(mail.to) : '')}</button></div>`;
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
    const subj = 'Een strip voor jou: ' + (strip.title || 'Mijn strip'), body = `Hoi!\n\nKijk eens, ik heb een strip gemaakt: "${strip.title || 'Mijn strip'}". ${film ? `Open de bijlage ${htmlNaam()} om de strip te bekijken, vakje voor vakje, met muziek en geluid.` : 'Het plaatje zit bij deze mail.'}\n\n${strip.author || ''}`;
    setTimeout(() => { location.href = 'mailto:?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body); }, 800);
    toast(film ? 'Het filmpje staat in je Downloads. Sleep het in je mail!' : 'Het plaatje staat in je Downloads. Sleep het in je mail!', 5000); return;
  }
  if (a === 'send' && mail.to && mailKlaar() && !mail.busy) {
    mail.busy = true; renderMail();
    const film = mail.soort === 'filmpje';
    try { await api('POST', 'api/mail', { naar: mail.to, titel: strip.title, auteur: strip.author, bericht: mail.msg || '', soort: mail.soort, ...(film ? { html: mail.html } : { png: mail.png }) }); mail.done = true; if (window.SFX) SFX.play('tada'); }
    catch (err) { toast('Versturen lukte niet: ' + (err.message || err), 5000); }
    if (mail) { mail.busy = false; renderMail(); }
  }
}
