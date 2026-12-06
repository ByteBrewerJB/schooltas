// Idee-knop: "Ik weet niet wat ik wil maken". Drie dobbelstenen met plaatjes (Wie? Waar? Wat gebeurt er?),
// een korte zin die wordt voorgelezen, en met één tik een nieuwe strip met 4 vakken om verder te maken.
// Alles zit in de app zelf: geen internet en geen AI. Alleen dingen die al getekend zijn; een id die (nog) niet
// bestaat wordt overgeslagen. De zinnen staan in locales/nl.json onder strip.idee.
// Draait in de Stripmaker en gebruikt daarvan tr, esc, naam, mini, zeg, openStrip, addFromPalette en layoutRects.
'use strict';
window.Idee = (() => {
  // Wie? Mensen (p:) en een paar dieren (a:).
  const WIE = ['p:sam', 'p:lotte', 'p:daan', 'p:noor', 'p:mees', 'p:fien', 'p:opa', 'p:oma', 'p:juf', 'p:meester', 'p:koning', 'p:prinses', 'p:held',
    'p:piraat', 'p:heks', 'p:robin', 'a:hond', 'a:kat', 'a:konijn', 'a:beer', 'a:pinguin', 'a:dino', 'a:robot', 'a:uil'];
  // Waar? Achtergronden; elke plek heeft een zinnetje in strip.idee.plek.<id>.
  const WAAR = ['park', 'strand', 'zee', 'stad', 'bos', 'bergen', 'woestijn', 'ruimte', 'onderwater', 'nacht', 'kamer', 'klas', 'boerderij', 'speeltuin',
    'kasteelberg', 'jungle', 'heuvels', 'straat'];
  // Wat gebeurt er? Een ding (o:) of dier (a:) met een zin in strip.idee.gebeurt.<id> en een titel in strip.idee.ding.<id>.
  const WAT = ['a:draak', 'o:ufo', 'a:monster', 'a:spook', 'a:alien', 'a:robot', 'o:schatkist', 'o:regenwolk', 'o:bliksem', 'o:taart', 'o:cadeau',
    'o:voetbal', 'o:ballon', 'o:toverstaf', 'o:raket', 'a:dino', 'a:leeuw'];
  // Per seizoen (maand 1-12) krijgen een paar dingen en plekken meer kans.
  const SEIZOEN = [
    { maanden: [12, 1, 2], wat: ['o:kerstboom', 'o:sneeuwpop', 'o:rendier', 'o:cadeau'], waar: ['kerstkamer', 'sneeuwstraat', 'vuurwerknacht', 'bergen'] },
    { maanden: [3, 4, 5], wat: ['o:ballon', 'o:paraplu'], waar: ['park', 'boerderij', 'speeltuin'] },
    { maanden: [6, 7, 8], wat: ['o:ijsje', 'o:strandbal'], waar: ['strand', 'zee', 'speeltuin'] },
    { maanden: [9, 10, 11], wat: ['o:paraplu', 'o:paddenstoel', 'a:spook'], waar: ['bos', 'nacht'] },
  ];
  const bestaat = sl => { const [s, id] = sl.split(':'); return s === 'p' ? ART.PEOPLE.some(x => x.id === id) : s === 'a' ? ART.ANIMALS.some(x => x.id === id) : s === 'o' ? !!ART.OBJ_MAP[id] : ART.SCENES.some(x => x.id === id); };
  const metKans = (lijst, extra) => [...lijst, ...extra, ...extra].filter(x => bestaat(x.includes(':') ? x : 's:' + x));
  const kies = (lijst, niet) => { const l = lijst.filter(x => x !== niet); return l[Math.floor(Math.random() * l.length)]; };
  const nu = () => SEIZOEN.find(s => s.maanden.includes(new Date().getMonth() + 1)) || { wat: [], waar: [] };

  const hoofd = s => s.charAt(0).toUpperCase() + s.slice(1);
  // deze mensen heten in een zin "de juf", "de piraat"; de anderen bij hun naam
  const ROLLEN = ['juf', 'meester', 'koning', 'prinses', 'held', 'piraat', 'heks'];
  function wieNaam(sl) {
    const [s, id] = sl.split(':');
    if (s === 'p') { const p = ART.PEOPLE.find(x => x.id === id), n = naam('p', id, p.n); return ROLLEN.includes(id) ? tr('strip.idee.dier', { dier: n.toLowerCase() }) : n; }
    const a = ART.ANIMALS.find(x => x.id === id); return tr('strip.idee.dier', { dier: naam('a', id, a.n).toLowerCase() });
  }
  function plaatje(sl) {
    const [s, id] = sl.split(':');
    if (s === 'p') return mini('0 0 200 320', ART.person(Object.assign({}, ART.PEOPLE.find(x => x.id === id).p, { pose: 'zwaaien' })).svg);
    if (s === 'a') return mini('0 0 200 200', ART.animal(id).svg);
    if (s === 'o') { const o = ART.OBJ_MAP[id]; return mini(`-10 -10 ${o.vb[0] + 20} ${o.vb[1] + 20}`, ART.object(id).svg); }
    return mini('0 0 400 300', ART.scene(id));
  }
  let toe = null; // { wie, waar, wat, vast: { wie, waar, wat } }
  const zinnen = () => {
    const wie = wieNaam(toe.wie), Wie = hoofd(wie), id = toe.wat.split(':')[1];
    const waar = tr('strip.idee.plek.' + toe.waar), wat = tr('strip.idee.gebeurt.' + id, { wie });
    return { wie, Wie, waar, wat, zin: tr('strip.idee.zin', { wie, Wie, waar, wat }), titel: tr('strip.idee.titel', { wie: Wie, ding: tr('strip.idee.ding.' + id) }) };
  };
  function gooi(alleen) {
    const s = nu(), vast = toe ? toe.vast : {};
    const n = { vast };
    for (const k of ['wie', 'waar', 'wat']) n[k] = toe && (vast[k] || (alleen && alleen !== k)) ? toe[k] : null;
    n.wie = n.wie || kies(metKans(WIE, []), toe && toe.wie);
    n.waar = n.waar || kies(metKans(WAAR, s.waar), toe && toe.waar);
    n.wat = n.wat || kies(metKans(WAT, s.wat).filter(x => x !== n.wie), toe && toe.wat);
    toe = n; teken(true);
  }
  const knop = (cls, data, ic, sleutel) => `<button class="tb ${cls}" ${data}>${ic} ${esc(tr(sleutel))}</button>`;
  function teken(praat) {
    const z = zinnen(), dob = (k, ic, sl, woord) => `<div class="idee-dob" data-idee-gooi="${k}" data-zeg="${esc(woord)}">
      <div class="lbl">${ic} ${esc(tr('strip.idee.vraag.' + k))}</div>${plaatje(sl)}<div class="w">${esc(woord)}</div>
      <button class="slot ${toe.vast[k] ? 'aan' : ''}" data-idee-slot="${k}" title="${esc(tr(toe.vast[k] ? 'strip.idee.losmaken' : 'strip.idee.vastzetten'))}">${toe.vast[k] ? '🔒' : '🔓'}</button></div>`;
    const sc = ART.SCENES.find(x => x.id === toe.waar), watId = toe.wat.split(':')[1];
    const watNaam = toe.wat.startsWith('a:') ? naam('a', watId, ART.ANIMALS.find(x => x.id === watId).n) : naam('o', watId, ART.OBJ_MAP[watId].n);
    $('#ideeBody').innerHTML = `<div class="idee-dobbels">${dob('wie', '🧒', toe.wie, z.Wie)}${dob('waar', '🏞️', 's:' + toe.waar, naam('s', sc.id, sc.n))}${dob('wat', '😮', toe.wat, watNaam)}</div>
      <button class="idee-zin" data-zeg="${esc(z.zin)}">🔊 ${esc(z.zin)}</button>
      <div class="idee-knoppen">${knop('idee-nog', 'data-idee-gooi=""', '🎲', 'strip.idee.nog')}${knop('green idee-maak', 'data-idee-maak="1"', '✨', 'strip.idee.maak')}</div>`;
    if (praat) zeg(z.zin);
  }
  function open() {
    toe = null; $('#ideeModal').classList.remove('hidden'); gooi();
  }
  function dicht() { $('#ideeModal').classList.add('hidden'); if (window.speechSynthesis) speechSynthesis.cancel(); }
  async function maak() {
    const z = zinnen(), keus = toe; dicht();
    if (strip && dirty) await save(true);
    openStrip(newStrip(), true); document.activeElement.blur();
    strip.title = z.titel; syncInputs();
    curPage().layout = '4'; syncPanels(curPage());
    const rects = layoutRects(curPage());
    const zet = (pi, sl, fx, fy, extra, k = 1) => {
      const [s, id] = sl.split(':'), r = rects[pi];
      const data = s === 'p' ? { type: 'person', preset: id } : s === 'a' ? { type: 'animal', kind: id } : { type: 'object', kind: id };
      const it = addFromPalette(data, pi, { x: r.w * fx, y: r.h * fy }); if (it && extra) { if (it.type === 'person') Object.assign(it.p, extra); else Object.assign(it, extra); }
      if (it) { it.w *= k; it.h *= k; }
      return it;
    };
    const verteller = (pi, tekst) => { const r = rects[pi], it = addFromPalette({ type: 'bubble', kind: 'verteller' }, pi, { x: r.w / 2, y: r.h * 0.12 }); if (it) it.text = tekst; };
    for (let pi = 0; pi < 4; pi++) curPage().panels[pi].bg = { type: 'scene', id: keus.waar };
    zet(0, keus.wie, 0.4, 0.64, { pose: 'zwaaien' }, 0.8); verteller(0, tr('strip.idee.vak1', { wie: z.wie, waar: z.waar }));
    zet(1, keus.wie, 0.27, 0.66, { expr: 'verbaasd' }, 0.8); zet(1, keus.wat, 0.7, 0.56, null, 1.25); verteller(1, z.wat);
    zet(2, keus.wie, 0.5, 0.64, null, 0.8); verteller(2, tr('strip.idee.vak3'));
    zet(3, keus.wie, 0.5, 0.64, keus.wie.startsWith('p:') ? { pose: 'juichen' } : null, 0.8); verteller(3, tr('strip.idee.vak4'));
    sel = null; activePanel = 2; focusTextNext = false; render(); showTab('personen'); markDirty();
    toast(tr('strip.idee.klaar'), 3500);
  }
  function klik(e) {
    const t = e.target.closest('[data-idee-slot], [data-idee-gooi], [data-idee-maak], [data-idee-dicht], .idee-zin'); if (!t) { if (e.target.id === 'ideeModal') dicht(); return; }
    const d = t.dataset;
    if (d.ideeSlot) { e.stopPropagation(); toe.vast[d.ideeSlot] = !toe.vast[d.ideeSlot]; teken(false); return; }
    if (d.ideeGooi !== undefined) { if (d.ideeGooi && toe.vast[d.ideeGooi]) return; gooi(d.ideeGooi || null); return; }
    if (d.ideeMaak) { maak(); return; }
    if (d.ideeDicht !== undefined) { dicht(); return; }
    if (t.classList.contains('idee-zin')) zeg(zinnen().zin);
  }
  return { open, dicht, klik };
})();
