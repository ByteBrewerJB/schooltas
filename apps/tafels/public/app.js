// Tafel×Turbo – browserkant. Tafels oefenen: het kind typt het antwoord (toetsenbord of de cijferknoppen).
// De sommen worden hier gemaakt en nagekeken; na een rondje gaat naar de server hoe het ging (api.js),
// die de sterren uitdeelt en onthoudt welke stappen klaar zijn en welke sommen lastig waren.
// Stappen per tafel: 'volgorde' (met het verhaal en meetellen), 'mix' (door elkaar), 'turbo' (op tijd,
// extra). 'alles' = tien sommen door elkaar uit de tafels die al op volgorde gedaan zijn.
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SOMMEN = 10;
const WACHT_GOED_MS = 1300, WACHT_TURBO_MS = 350;
let O = null;          // overzicht van de server: sterren, tafels, lastige sommen
let R = null;          // het rondje van nu
let timer = null, klok = null;

async function api(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch { }
  if (r.status === 401) { location.href = '../'; throw new Error('401'); }
  if (!r.ok) { const e = new Error(j.error || tr('tafels.fout.algemeen')); e.status = r.status; throw e; }
  return j;
}

/* ---------- voorlezen, geluidjes, meldingen ---------- */
// via Spraak (../spraak.js): één plek die ook op tablets werkt
function spreek(t) { if (window.Spraak) Spraak.zeg(t, { rate: 0.9, pitch: 1 }); }
let audio = null;
let geluidAan = true;
try { geluidAan = localStorage.getItem('tafels-geluid') !== 'uit'; } catch { }
function toon(noten, soort = 'sine') {
  if (!geluidAan) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const nu = audio.currentTime;
    noten.forEach(([f, t, d]) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = soort; o.frequency.value = f; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, nu + t); g.gain.exponentialRampToValueAtTime(0.16, nu + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, nu + t + d);
      o.start(nu + t); o.stop(nu + t + d + 0.05);
    });
  } catch { }
}
const geluid = {
  goed: () => toon([[659, 0, .12], [988, .09, .22]], 'triangle'),
  fout: () => toon([[220, 0, .2], [175, .15, .3]], 'sine'),
  klik: () => toon([[880, 0, .05]], 'square'),
  feest: () => toon([[523, 0, .16], [659, .12, .16], [784, .24, .16], [1047, .36, .2], [784, .5, .12], [1047, .62, .5]], 'triangle'),
  start: () => toon([[440, 0, .15], [440, .4, .15], [880, .8, .4]], 'square'),
};
function zetGeluidKnop() { const k = $('#knopGeluid'); k.textContent = geluidAan ? '🔊' : '🔇'; k.classList.toggle('uit', !geluidAan); }
$('#knopGeluid').onclick = () => {
  geluidAan = !geluidAan;
  try { localStorage.setItem('tafels-geluid', geluidAan ? 'aan' : 'uit'); } catch { }
  zetGeluidKnop(); geluid.klik();
};
zetGeluidKnop();
let meldTimer = null;
function meld(tekst) {
  const m = $('#melding');
  m.textContent = tekst; m.classList.remove('hidden');
  clearTimeout(meldTimer); meldTimer = setTimeout(() => m.classList.add('hidden'), 4000);
}

/* ---------- achtergrond en bovenbalk ---------- */
(function sterren() {
  let html = '';
  for (let i = 0; i < 60; i++) {
    const x = (Math.sin(i * 91.7) * .5 + .5) * 100, y = (Math.cos(i * 37.3) * .5 + .5) * 60, o = .25 + ((i * 7) % 10) / 14;
    html += `<i style="left:${x}vw;top:${y}vh;opacity:${o};animation-delay:${(i % 9) * .4}s"></i>`;
  }
  $('#sterren').innerHTML = html;
})();
function balk() {
  if (!O) return;
  $('#aantalSterren').textContent = O.sterren;
  $('#wie').textContent = (O.avatar ? O.avatar + ' ' : '') + O.naam;
  $('#meekijken').classList.toggle('hidden', !O.meekijken);
  const p = $('#pilReeks'), n = R ? R.reeks : 0;
  p.classList.toggle('hidden', n < 3);
  if (n >= 3) p.textContent = tr('tafels.som.opRij', { aantal: n });
}
function scherm(naam, html) {
  document.body.dataset.scherm = naam;
  $('#scherm').innerHTML = html;
  $('#scherm').scrollTop = 0;
  balk();
}
const tijd = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// Een verhaaltje: woorden tussen [haakjes] worden gemarkeerd.
const verhaalTekst = (n, a) => tr('tafels.verhaal.' + n, { aantal: a });
const metMarkering = t => esc(t).replace(/\[([^\]]+)\]/g, '<b>$1</b>');
const zonderMarkering = t => t.replace(/[[\]]/g, '');

/* ---------- kaart: welke tafel? ---------- */
const trap = t => `<span class="trap">${['volgorde', 'mix', 'turbo'].map(s => { const ok = s === 'turbo' ? t.turbo > 0 : t[s]; return `<span class="${ok ? 'ok' : ''}">${ok ? '✓ ' : ''}${esc(tr('tafels.stap.' + s))}</span>`; }).join('')}</span>`;
const volgendeTafel = () => [...O.basis, ...O.extra].find(n => !O.tafels[n].kampioen);

function kaart() {
  stopRonde();
  const nu = O.basis.find(n => !O.tafels[n].kampioen);
  const begonnen = n => O.tafels[n].volgorde || O.tafels[n].mix;
  const route = O.basis.map((n, i) => {
    const t = O.tafels[n];
    const klas = t.kampioen ? 'kamp' : n === nu ? 'nu' : begonnen(n) ? '' : 'straks';
    const badge = t.kampioen ? tr('tafels.kaart.kampioen') : n === nu ? tr('tafels.kaart.nu') : '';
    return `${i ? '<span class="pijl" aria-hidden="true">›</span>' : ''}
      <button class="tt ${klas}" style="--k:${Plaatjes.tegel(n)}" data-tafel="${n}">
        ${badge ? `<span class="badge">${esc(badge)}</span>` : ''}
        <span class="wat">${esc(tr('tafels.kaart.tafelVan'))}</span><span class="nr dik">${n}</span>
        <span class="verh">${Plaatjes.svg(n)}</span>
        <span class="vh">${esc(tr('tafels.ding.' + n))}</span>${trap(t)}
      </button>`;
  }).join('');
  const extra = O.extra.map(n => `<button class="et ${O.tafels[n].kampioen ? 'kamp' : ''}" data-tafel="${n}" title="${esc(tr('tafels.kies.titel', { n }))}">
      ${O.tafels[n].kampioen ? '<span class="badge">🏆</span>' : ''}<span class="nr dik">${n}</span>${Plaatjes.svg(n)}</button>`).join('');
  scherm('kaart', `
    <h1>${esc(tr('tafels.kaart.titel'))}</h1><p class="sub">${esc(tr('tafels.kaart.sub'))}</p>
    <div class="route">${route}</div>
    <div class="extra"><div class="lbl">${esc(tr('tafels.kaart.meer'))}<span>${esc(tr('tafels.kaart.meerSub'))}</span></div>
      ${extra}<span class="gat"></span><button class="knop roze" id="knopAlles">${esc(tr('tafels.kaart.alles'))}</button></div>`);
  document.querySelectorAll('[data-tafel]').forEach(b => { b.onclick = () => { geluid.klik(); kies(Number(b.dataset.tafel)); }; });
  $('#knopAlles').onclick = () => {
    if (!Object.values(O.tafels).some(t => t.volgorde)) return meld(tr('tafels.kaart.allesDicht'));
    begin(0, 'alles');
  };
}

/* ---------- venster: welke stap? ---------- */
function sluit() { $('#overlay').classList.add('hidden'); $('#overlay').innerHTML = ''; }
function kies(n) {
  const t = O.tafels[n];
  const aan = !t.volgorde ? 'volgorde' : !t.mix ? 'mix' : '';
  const lang = s => tr('tafels.stap.' + s + 'Lang'); // i18n-ok: stuk van een sleutel
  const uitleg = s => tr('tafels.stap.' + s + 'Uitleg'); // i18n-ok: stuk van een sleutel
  const stap = (s, icoon, open, dichtTekst) => `<button class="stapknop ${s} ${aan === s ? 'aan' : ''}" data-stap="${s}" ${open ? '' : 'disabled'}>
      <span class="ic">${open ? icoon : '🔒'}</span><b>${esc(lang(s))}${s === 'turbo' ? `<span class="tag">${esc(tr('tafels.stap.extra'))}</span>` : ''}</b>
      <small>${esc(open ? (s === 'turbo' && t.turbo ? tr('tafels.stap.turboRecord', { tijd: tijd(t.turbo) }) : uitleg(s)) : dichtTekst)}</small>
      <span class="st">${(s === 'turbo' ? t.turbo > 0 : t[s]) ? '✅' : ''}</span></button>`;
  const o = $('#overlay');
  o.innerHTML = `<div class="venster">
    <button class="sluit" id="knopSluit" title="${esc(tr('tafels.kies.sluit'))}">✕</button>
    <h2>${Plaatjes.svg(n)}${esc(tr('tafels.kies.titel', { n }))}</h2><p class="vh">${esc(tr('tafels.ding.' + n))}</p>
    ${stap('volgorde', '🔢', true, '')}
    ${stap('mix', '🎲', t.volgorde, tr('tafels.stap.mixDicht'))}
    ${stap('turbo', '🏎️', t.mix, tr('tafels.stap.turboDicht'))}
  </div>`;
  o.classList.remove('hidden');
  o.onclick = e => { if (e.target === o) sluit(); };
  $('#knopSluit').onclick = sluit;
  o.querySelectorAll('[data-stap]').forEach(b => { b.onclick = () => { sluit(); begin(n, b.dataset.stap); }; });
  const eerst = o.querySelector('.stapknop.aan') || o.querySelector('.stapknop'); if (eerst) eerst.focus();
}

/* ---------- een rondje ---------- */
function schud(l) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
function maakSommen(tafel, stap) {
  if (stap === 'alles') {
    // Uit de tafels die al op volgorde gedaan zijn; de lastige sommen eerst (hoogstens de helft).
    const open = Object.keys(O.tafels).map(Number).filter(n => O.tafels[n].volgorde);
    const lastig = schud(O.lastig.filter(([, n]) => open.includes(n))).slice(0, SOMMEN / 2);
    const rest = schud(open.flatMap(n => Array.from({ length: SOMMEN }, (_, i) => [i + 1, n]))).filter(([a, n]) => !lastig.some(l => l[0] === a && l[1] === n));
    return schud([...lastig, ...rest].slice(0, SOMMEN)).map(([a, n]) => ({ a, n, fout: 0 }));
  }
  const l = Array.from({ length: SOMMEN }, (_, i) => ({ a: i + 1, n: tafel, fout: 0 }));
  if (stap === 'volgorde') return l;
  // Door elkaar: nooit toevallig toch op volgorde beginnen.
  do schud(l); while (l[0].a === 1 && l[1].a === 2);
  return l;
}
function stopRonde() {
  clearTimeout(timer); clearInterval(klok); timer = klok = null;
  R = null;
  if (window.Spraak) Spraak.stop();
}
function begin(tafel, stap) {
  stopRonde();
  const lijst = maakSommen(tafel, stap);
  R = { tafel, stap, lijst, rij: lijst.map(som => ({ som, herhaal: false, mis: 0, klaar: false })), i: 0, invoer: '', fase: 'typ', reeks: 0, start: 0, ms: 0 };
  if (stap === 'turbo') return turboStart();
  toonSom();
}
const ronKop = () => (R.stap === 'alles' ? tr('tafels.som.kopAlles') : tr('tafels.som.kop', { n: R.tafel, stap: tr('tafels.stap.' + R.stap + 'Lang') })); // i18n-ok: stuk van een sleutel
const kopHtml = () => `<div class="rkop"><button class="knop zacht klein" id="knopTerug">${esc(tr('tafels.som.terug'))}</button><span class="kop">${esc(ronKop())}</span><span class="gat"></span></div>`;
const padHtml = () => `<div class="pad" id="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-c="${n}">${n}</button>`).join('')}
    <button class="w" data-c="wis" aria-label="${esc(tr('tafels.som.wis'))}">⌫</button><button data-c="0">0</button><button class="ok" data-c="ok" aria-label="${esc(tr('tafels.som.klaar'))}">✓</button></div>`;
function kaartjes() {
  return `<div class="kaartjes">${R.rij.map((it, i) => {
    const klas = i === R.i && !it.klaar ? 'nu' : it.klaar ? (it.mis ? 'mis' : 'ok') : '';
    return `<b class="${klas} ${it.herhaal ? 'terug' : ''}">${R.stap === 'volgorde' || i <= R.i ? `${it.som.a}×${it.som.n}` : '?'}</b>`;
  }).join('')}</div>`;
}
function koppelRonde() {
  $('#knopTerug').onclick = () => kaart();
  const pad = $('#pad');
  if (pad) pad.onclick = e => { const b = e.target.closest('[data-c]'); if (b) toets(b.dataset.c); };
  const k = $('#knopKlaar'); if (k) k.onclick = () => toets('ok');
  const v = $('#knopVoorlezen'); if (v) v.onclick = () => { const it = R.rij[R.i]; spreek(zonderMarkering(verhaalTekst(it.som.n, it.som.a))); };
}

// Het plaatje bij de som: a groepen, met eronder tot hoeveel je dan geteld hebt.
function verhaalHtml(it) {
  const { a, n } = it.som;
  const tel = R.stap === 'volgorde' || it.mis > 0;     // meetellen: altijd op volgorde, anders pas na een fout
  const verklap = it.klaar || it.mis >= 2;             // het laatste getal (het antwoord) pas als het goed is, of na twee fouten
  let html = '';
  for (let i = 1; i <= a; i++) {
    const laatste = i === a;
    html += `<div class="groep" style="animation-delay:${Math.min(i * 40, 400)}ms">${Plaatjes.svg(n, i - 1)}<span class="tel ${laatste ? (verklap ? 'af' : 'vraag') : ''}">${laatste && !verklap ? '?' : i * n}</span></div>`;
  }
  return `<div class="verhaal ${tel ? 'tel' : ''}" id="verhaal" data-a="${a}" data-n="${n}">${html}</div>`;
}
// Maakt de plaatjes zo groot als er past (aantal naast elkaar en de breedte).
function pasPlaatjes() {
  const v = $('#verhaal'); if (!v) return;
  const a = Number(v.dataset.a), vh = Plaatjes.verhouding(Number(v.dataset.n));
  v.style.setProperty('--pw', '8px'); v.style.setProperty('--kol', 1);
  const W = v.clientWidth, H = v.clientHeight, gat = 10, onder = 26;
  let best = 0, kol = 1;
  for (let c = 1; c <= a; c++) {
    const r = Math.ceil(a / c);
    const w = Math.min((W - gat * (c - 1)) / c, ((H - gat * (r - 1)) / r - onder) * vh);
    if (w > best + .5) { best = w; kol = c; }
  }
  const max = Math.min(190, 150 * Math.max(1, vh));
  v.style.setProperty('--pw', Math.max(20, Math.min(best, max)) + 'px'); v.style.setProperty('--kol', kol);
}
window.addEventListener('resize', pasPlaatjes);

function somHtml(it, klas = '') {
  const uit = it.som.a * it.som.n;
  const inhoud = it.klaar ? uit : `${esc(R.invoer)}<span class="cur"></span>`;
  return `<div class="som dik" aria-label="${esc(tr('tafels.som.spreek', { a: it.som.a, n: it.som.n }))}"><span><span>${it.som.a}</span><span class="x">×</span><span>${it.som.n}</span></span>
    <span><span class="is">=</span><span class="vak ${klas}" id="vak" aria-label="${esc(tr('tafels.som.antwoord'))}">${inhoud}</span></span></div>`;
}
function confetti() {
  const k = ['#ff3fa4', '#2de2f5', '#a6f03c', '#ffe14d', '#ff8a2b', '#c084fc'];
  return Array.from({ length: 14 }, (_, i) => `<i class="conf" style="left:${4 + ((i * 37) % 92)}%;background:${k[i % k.length]};--y:${260 + ((i * 53) % 260)}px;--r:${(i % 2 ? 1 : -1) * (200 + i * 30)}deg;animation-delay:${(i % 5) * 60}ms"></i>`).join('');
}

function toonSom(pas = '') {
  const it = R.rij[R.i];
  const goed = it.klaar, hulp = !goed && it.mis > 0;
  const label = hulp ? `<span class="label bijna">${esc(tr('tafels.som.bijna'))}</span>` : `<span class="label">${esc(tr('tafels.som.verhaal'))}</span>`;
  const hulpTekst = hulp ? `<p class="hulp">${esc(it.mis >= 2 ? tr('tafels.som.hetIs', { uit: it.som.a * it.som.n }) : tr('tafels.som.telMee'))}${it.herhaal || it.mis > 1 ? '' : ' ' + esc(tr('tafels.som.komtTerug'))}</p>` : '';
  scherm('som', `<div class="ronde ${R.stap}">
    ${kopHtml()}${kaartjes()}
    <div class="bord">
      ${goed ? `<div class="straal"></div><span class="boem">${esc(tr('tafels.som.goed'))}</span>${it.mis || it.herhaal ? '' : '<span class="boem ster">+1 ⭐</span>'}${confetti()}` : label}
      <div class="reken">${somHtml(it, goed ? 'goed' : pas)}
        <div class="acties">${goed ? `<button class="knop geel klein" id="knopKlaar">${esc(tr('tafels.som.volgende'))} ▶</button>`
          : `<button class="knop klein" id="knopVoorlezen">${esc(tr('tafels.som.voorlezen'))}</button><button class="knop groen klaar" id="knopKlaar">${esc(tr('tafels.som.klaar'))} ⏎</button>`}</div>
      </div>
      <div class="plaat">${verhaalHtml(it)}
        ${hulpTekst || `<p class="vtekst">${metMarkering(verhaalTekst(it.som.n, it.som.a))}</p>`}</div>
    </div>
    <p class="tip toets">${goed ? '' : esc(tr('tafels.som.typ'))}</p>
    ${padHtml()}</div>`);
  if (goed) $('#pad').classList.add('stil');
  koppelRonde(); pasPlaatjes();
}
function toonInvoer() {
  const v = $('#vak'); if (v) { v.classList.remove('mis'); v.innerHTML = `${esc(R.invoer)}<span class="cur"></span>`; }
}

function toets(c) {
  if (!R || !$('#overlay').classList.contains('hidden')) return;
  if (R.fase === 'goed') { if (c === 'ok') volgende(); return; }
  if (R.fase !== 'typ') return;
  if (c === 'ok') return antwoord();
  if (c === 'wis') R.invoer = R.invoer.slice(0, -1);
  else if (/^\d$/.test(c) && R.invoer.length < 3) R.invoer = (R.invoer === '0' ? '' : R.invoer) + c;
  geluid.klik(); toonInvoer();
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#overlay').classList.contains('hidden')) return sluit();
  if (!R || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^\d$/.test(e.key)) toets(e.key);
  else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); toets('wis'); } // i18n-ok: naam van een toets
  // Enter is altijd "klaar", ook als de laatste tik op een cijferknop was (anders typt Enter dat cijfer nog eens).
  else if (e.key === 'Enter' && R.fase !== 'start' && !(e.target && e.target.id === 'knopTerug')) { e.preventDefault(); toets('ok'); }
});

function antwoord() {
  if (R.invoer === '') return;
  const it = R.rij[R.i], turbo = R.stap === 'turbo';
  if (Number(R.invoer) === it.som.a * it.som.n) {
    it.klaar = true; R.fase = 'goed';
    R.reeks = it.mis ? 0 : R.reeks + 1;
    // Een som die fout ging komt aan het eind nog één keer terug (niet in turbo).
    if (it.mis && !it.herhaal && !turbo) R.rij.push({ som: it.som, herhaal: true, mis: 0, klaar: false });
    geluid.goed();
    if (turbo) toonTurbo('goed'); else toonSom();
    timer = setTimeout(volgende, turbo ? WACHT_TURBO_MS : WACHT_GOED_MS);
  } else {
    if (!it.herhaal) it.som.fout++;
    it.mis++; R.reeks = 0; R.invoer = '';
    geluid.fout();
    if (turbo) { toonInvoer(); const v = $('#vak'); void v.offsetWidth; v.classList.add('mis'); balk(); } else toonSom('mis');
  }
}
function volgende() {
  clearTimeout(timer); timer = null;
  if (!R || R.fase !== 'goed') return;
  R.i++; R.invoer = ''; R.fase = 'typ';
  if (R.i >= R.rij.length) return einde();
  if (R.stap === 'turbo') toonTurbo(); else toonSom();
}

/* ---------- turbo: tien sommen op tijd, tegen je eigen record ---------- */
function turboStart() {
  const t = O.tafels[R.tafel];
  R.fase = 'start';
  scherm('som', `<div class="ronde turbo">${kopHtml()}
    <div class="bord"><div class="startbord"><h2>🏎️ ${esc(tr('tafels.turbo.start'))}</h2><p>${esc(tr('tafels.turbo.uitleg'))}</p>
      <p>${esc(t.turbo ? tr('tafels.turbo.record', { tijd: tijd(t.turbo) }) : tr('tafels.turbo.geenRecord'))}</p>
      <button class="knop groen" id="knopStart">${esc(tr('tafels.turbo.ga'))}</button></div></div></div>`);
  $('#knopTerug').onclick = () => kaart();
  $('#knopStart').onclick = () => {
    geluid.start(); R.fase = 'typ'; R.start = Date.now();
    toonTurbo();
    klok = setInterval(tikTurbo, 200);
  };
  $('#knopStart').focus();
}
function tikTurbo() {
  if (!R || R.stap !== 'turbo' || !R.start) return;
  const ms = Date.now() - R.start, record = O.tafels[R.tafel].turbo;
  const k = $('#turboKlok'); if (k) k.textContent = '⏱️ ' + tijd(ms);
  const s = $('#spook'); if (s && record) s.style.left = `calc(${Math.min(1, ms / record)} * (100% - 40px - 18%))`;
}
function toonTurbo(pas = '') {
  const it = R.rij[R.i], klaar = R.rij.filter(x => x.klaar).length, record = O.tafels[R.tafel].turbo;
  const plek = `calc(${klaar / SOMMEN} * (100% - 40px - 18%))`;
  scherm('som', `<div class="ronde turbo">${kopHtml()}
    <div class="tstand"><span class="pil">${esc(tr('tafels.turbo.som', { aantal: Math.min(SOMMEN, klaar + (pas === 'goed' ? 0 : 1)) }))}</span><span class="pil" id="turboKlok">⏱️ ${tijd(Date.now() - R.start)}</span>
      <span class="pil geel">${esc(record ? tr('tafels.turbo.record', { tijd: tijd(record) }) : tr('tafels.turbo.geenRecord'))}</span></div>
    <div class="baan"><div class="spoor" style="width:${plek}"></div><div class="finish"></div>
      ${record ? `<div class="racer spook" id="spook" data-naam="${esc(tr('tafels.turbo.spook'))}">${Plaatjes.auto('#2de2f5')}</div>` : ''}
      <div class="racer" style="left:${plek}">${Plaatjes.auto('#ff3fa4')}</div></div>
    <div class="bord"><div class="reken">${somHtml(it, pas)}</div></div>
    ${padHtml()}</div>`);
  koppelRonde(); tikTurbo();
}

/* ---------- klaar ---------- */
async function einde() {
  const klaar = R; clearInterval(klok); klok = null;
  klaar.ms = klaar.stap === 'turbo' ? Date.now() - klaar.start : 0;
  klaar.fase = 'uit';
  let uit = null;
  const inEenKeer = klaar.lijst.filter(s => !s.fout).length;
  if (!O.meekijken) {
    try {
      uit = await api('POST', 'api/ronde', { tafel: klaar.tafel, stap: klaar.stap, sommen: klaar.lijst, ms: klaar.ms });
      O = { ...O, sterren: uit.sterren, tafels: uit.tafels, lastig: uit.lastig };
    } catch (e) { meld(e.message); }
  }
  if (R !== klaar) return; // intussen weggegaan
  toonUit(klaar, uit || { erbij: 0, inEenKeer, kampioen: false, record: false, vorig: 0, ms: klaar.ms, nietBewaard: true });
}
function toonUit(k, uit) {
  const n = k.tafel, turbo = k.stap === 'turbo', alles = k.stap === 'alles';
  const titel = uit.kampioen ? 'kampioen' : turbo ? (uit.record && uit.vorig ? 'record' : 'finish') : 'gelukt';
  const tekst = uit.kampioen ? tr('tafels.uit.kampioenTekst', { n, naam: O.naam })
    : turbo ? tr(uit.record && uit.vorig ? 'tafels.uit.turboRecordTekst' : 'tafels.uit.turboTekst', { tijd: tijd(uit.ms) })
    : alles ? tr('tafels.uit.allesTekst', { naam: O.naam })
    : k.stap === 'volgorde' ? tr('tafels.uit.volgordeTekst', { n }) : tr('tafels.uit.mixTekst', { n });
  const lastig = k.lijst.filter(s => s.fout);
  const rij = (l, w) => `<div class="rij"><span>${esc(l)}</span><span>${esc(w)}</span></div>`;
  const verder = volgendeTafel();
  const t = alles ? null : O.tafels[n];
  // Wat nu? Na op volgorde: door elkaar. Daarna de volgende tafel; turbo mag, hoeft niet.
  const knoppen = [];
  if (!alles && k.stap === 'volgorde') knoppen.push(['geel', tr('tafels.uit.naarMix'), () => begin(n, 'mix')]);
  else if (verder && verder !== n) knoppen.push(['geel', tr('tafels.uit.naarTafel', { n: verder }), () => { kaart(); kies(verder); }]);
  if (!alles && k.stap === 'mix' && t.mix) knoppen.push(['', tr('tafels.uit.naarTurbo'), () => begin(n, 'turbo')]);
  knoppen.push(['zacht', tr('tafels.uit.nogEens'), () => begin(n, k.stap)], ['zacht', tr('tafels.uit.naarKaart'), () => kaart()]);
  scherm('uit', `<div class="uit">
    <div class="medaille"><div class="straal"></div><div class="schijf"><div>${alles ? `<span class="dik klein">🎲</span><small>${esc(tr('tafels.uit.mix'))}</small>`
      : `<small>${esc(tr('tafels.uit.tafelVan'))}</small><span class="dik">${n}</span>`}</div></div>${uit.kampioen || uit.record ? confetti() : ''}</div>
    <div class="titel dik geel">${esc(tr('tafels.uit.' + titel))}</div>
    <p class="tekst">${esc(tekst)}</p>
    <div class="uitslag">
      ${turbo ? rij(tr('tafels.uit.tijd'), tijd(uit.ms)) + (uit.vorig ? rij(tr('tafels.uit.vorig'), tijd(uit.vorig)) : '') : ''}
      ${rij(tr('tafels.uit.inEenKeer'), tr('tafels.uit.vanTien', { aantal: uit.inEenKeer }))}
      ${uit.nietBewaard ? '' : rij(tr('tafels.uit.sterren'), '+' + uit.erbij)}
      ${lastig.length ? `<div class="lastig">${esc(tr('tafels.uit.lastig'))} ${lastig.map(s => `<b>${s.a}×${s.n}</b>`).join('')}<br>${esc(tr('tafels.uit.lastigUitleg'))}</div>` : `<div class="foutloos">${esc(tr('tafels.uit.foutloos'))}</div>`}
      ${O.meekijken ? `<div class="lastig">${esc(tr('tafels.uit.nietBewaard'))}</div>` : ''}
    </div>
    <div class="acties">${knoppen.map(([klas, tekstKnop], i) => `<button class="knop ${klas}" data-knop="${i}">${esc(tekstKnop)}</button>`).join('')}</div>
  </div>`);
  document.querySelectorAll('[data-knop]').forEach(b => { b.onclick = knoppen[Number(b.dataset.knop)][2]; });
  R = null; balk();
  if (uit.kampioen || uit.record) geluid.feest(); else geluid.goed();
}

/* ---------- start ---------- */
(async () => {
  try { O = await api('GET', 'api/overzicht'); kaart(); }
  catch (e) { if (e.message !== '401') scherm('kaart', `<p class="sub">${esc(e.message)}</p>`); }
})();
