// Startscherm: kiezen wie je bent, inloggen met een plaatjescode, de apps, en het ouderscherm.
// Alle gegevens komen van /api/site (de server); codes worden alleen als plaatjesnummers verstuurd.
'use strict';
const PLAATJES = ['🐶', '🐱', '🦁', '🐸', '🐵', '🐧', '🍎', '🍌', '🚗', '🚀', '⭐', '🌈'];
const AVATARS = ['🦖', '🦄', '🐯', '🐼', '🦊', '🐨', '🐙', '🦋', '🐳', '🦉', '🐲', '🌻'];
const KLEUREN = ['#ff8c42', '#ff7eb6', '#2ecc71', '#3498db', '#9b59b6', '#e74c3c', '#16a085', '#f39c12'];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let site = null;
let ouderModus = false; // ouderscherm open?

async function api(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch { }
  if (!r.ok) { const e = new Error(j.error || tr('school.fout.algemeen')); e.status = r.status; e.wacht = j.wacht; throw e; }
  return j;
}
const groet = () => { const u = new Date().getHours(); return tr(u < 12 ? 'school.groet.ochtend' : u < 18 ? 'school.groet.middag' : 'school.groet.avond'); };

async function laad() {
  try { site = await api('GET', 'api/site'); }
  catch { $('#scherm').innerHTML = `<p class="fout">${esc(tr('school.fout.server'))}</p>`; return; }
  document.title = site.titel;
  document.body.classList.toggle('appkeuze', !!site.ik && !ouderModus);
  $('#titel').innerHTML = site.ik && !ouderModus
    ? `<span class="taslogo">${Schooltas.icoon('tas')}</span><span>${esc(site.titel)}</span>`
    : '🏫 ' + esc(site.titel);
  // Letters van wie er werkt (bij meekijken: die van het kind); niemand ingelogd: de standaard.
  Letters.zet(site.ik ? (site.ik.als || site.ik).letters : Letters.STANDAARD);
  if (!site.ik) { ouderModus = false; Nieuws.stop(); return kiesScherm(); }
  if (site.ik.rol === 'ouder' && ouderModus) return ouderScherm();
  return appsScherm();
}

function topKnoppen(html) { $('#topKnoppen').innerHTML = html; }

/* ---------- wie ben jij? ---------- */
function kiesScherm() {
  topKnoppen('');
  const kids = site.gebruikers.filter(u => u.rol === 'kind');
  $('#scherm').innerHTML = `<h1>${esc(tr('school.kies.groet', { groet: groet() }))}</h1><p class="sub">${esc(tr('school.kies.wieBenJij'))}</p>
    <div class="tegels">${kids.map(u => `<button class="tegel" style="--kleur:${esc(u.kleur)}" data-login="${esc(u.id)}">
      <span class="icoon">${esc(u.avatar)}</span><span class="naam">${esc(u.naam)}</span></button>`).join('') || `<p class="fout">${esc(tr('school.kies.geenKinderen'))}</p>`}</div>
    <button class="ouderlink" id="naarOuders">${esc(tr('school.kies.ouders'))}</button>`;
  $('#scherm').querySelectorAll('[data-login]').forEach(b => b.onclick = () => login(site.gebruikers.find(u => u.id === b.dataset.login)));
  $('#naarOuders').onclick = oudersKiezen;
}

function oudersKiezen() {
  const ouders = site.gebruikers.filter(u => u.rol === 'ouder');
  topKnoppen(`<button class="topknop" id="terug">${esc(tr('school.knop.terug'))}</button>`);
  $('#terug').onclick = kiesScherm;
  const setup = site.setupNodig;
  $('#scherm').innerHTML = `<h1>${esc(tr('school.ouders.titel'))}</h1>
    <p class="sub">${esc(tr(setup ? 'school.ouders.eersteKeer' : 'school.ouders.tikOpJezelf'))}</p>
    <div class="tegels">${ouders.map(u => `<button class="tegel klein" style="--kleur:${esc(u.kleur)}" data-ouder="${esc(u.id)}">
      <span class="icoon">${esc(u.avatar)}</span><span class="naam">${esc(u.naam)}</span></button>`).join('') || `<p class="fout">${esc(tr('school.ouders.geenOuders'))}</p>`}</div><div id="appTip"></div>`;
  Pwa.toon();
  $('#scherm').querySelectorAll('[data-ouder]').forEach(b => b.onclick = () => {
    const u = site.gebruikers.find(x => x.id === b.dataset.ouder);
    if (setup) return nieuweCode(u, 'api/setup', tr('school.ouders.bedenkCode'), () => { ouderModus = true; laad(); });
    login(u, () => { ouderModus = true; });
  });
}

/* ---------- plaatjescode ---------- */
// klaar gooit een fout als de code niet klopt. Open het volgende scherm pas als de
// codekaart dicht is, anders kan die de nieuwskaart bij het inloggen tegenhouden.
function codePad({ wie, lengte, uitleg, klaar, daarna }) {
  const ov = $('#code'), grid = $('#codeGrid'), mel = $('#codeMelding');
  let code = [], bezig = false;
  $('#codeWie').innerHTML = `<span class="av">${esc(wie.avatar)}</span>${esc(wie.naam)}`;
  $('#codeUitleg').textContent = uitleg;
  mel.textContent = ''; mel.className = 'melding';
  grid.innerHTML = PLAATJES.map((p, i) => `<button class="plaatje" data-i="${i}" aria-label="${esc(tr('school.code.plaatje', { nummer: i + 1 }))}">${p}</button>`).join('');
  const teken = () => { $('#codeStipjes').innerHTML = Array.from({ length: lengte }, (_, i) => `<span class="stipje${i < code.length ? ' vol' : ''}">${i < code.length ? PLAATJES[code[i]] : ''}</span>`).join(''); };
  const sluit = () => { ov.classList.add('hidden'); document.removeEventListener('keydown', toets); };
  const toets = e => { if (e.key === 'Escape') sluit(); if (e.key === 'Backspace') { code.pop(); teken(); } };
  const zetUit = (aan) => grid.querySelectorAll('button').forEach(b => b.disabled = aan);
  grid.onclick = async e => {
    const b = e.target.closest('[data-i]'); if (!b || bezig || code.length >= lengte) return;
    code.push(Number(b.dataset.i)); teken(); mel.textContent = '';
    if (code.length < lengte) return;
    bezig = true;
    try {
      const vervolg = await klaar(code.slice());
      if (vervolg) { code = []; teken(); mel.className = 'melding goed'; mel.textContent = vervolg; bezig = false; return; }
      mel.className = 'melding goed'; mel.textContent = tr('school.code.goedZo');
      setTimeout(() => { sluit(); daarna?.(); }, 500);
    } catch (err) {
      mel.className = 'melding fout'; mel.textContent = err.message;
      $('.codekaart').classList.remove('schud'); void $('.codekaart').offsetWidth; $('.codekaart').classList.add('schud');
      code = []; teken();
      if (err.wacht) { zetUit(true); setTimeout(() => { zetUit(false); mel.textContent = tr('school.code.weer'); mel.className = 'melding goed'; }, err.wacht * 1000); }
    }
    bezig = false;
  };
  $('#codeWis').onclick = () => { code.pop(); teken(); };
  $('#codeWis').classList.toggle('hidden', !lengte);
  $('#codeTerug').onclick = sluit;
  document.addEventListener('keydown', toets);
  teken(); ov.classList.remove('hidden');
  return sluit;
}

function login(u, daarna) {
  if (!u.heeftCode) {
    if (u.rol === 'kind') return codeMeldingZonderCode(u);
  }
  codePad({
    wie: u, lengte: u.codeLengte, uitleg: tr(u.rol === 'kind' ? 'school.code.tikKind' : 'school.code.ouder', { aantal: u.codeLengte }),
    klaar: async code => { await api('POST', 'api/login', { id: u.id, code }); },
    daarna: () => { daarna?.(); laad(); },
  });
}
function codeMeldingZonderCode(u) {
  codePad({ wie: u, lengte: 0, uitleg: '', klaar: async () => { } });
  $('#codeGrid').innerHTML = ''; $('#codeStipjes').innerHTML = '';
  $('#codeMelding').className = 'melding'; $('#codeMelding').textContent = tr('school.code.geenCode');
}

// Twee keer dezelfde code kiezen; daarna naar `url` sturen met { id, code }.
function nieuweCode(u, url, uitleg, klaar) {
  let eerste = null;
  codePad({
    wie: u, lengte: u.codeLengte, uitleg: tr('school.code.metAantal', { uitleg, aantal: u.codeLengte }),
    klaar: async code => {
      if (!eerste) { eerste = code; return tr('school.code.nogEens'); }
      if (eerste.join() !== code.join()) { eerste = null; throw new Error(tr('school.code.nietHetzelfde')); }
      await api('POST', url, { id: u.id, code });
    },
    daarna: klaar,
  });
}

/* ---------- apps ---------- */
function appTegel(a) {
  const tekening = { strip: 'dino', raadsels: 'nacht', tafels: 'auto', knikker: 'bever' }[a.id];
  const plaat = tekening
    ? `<img src="schooltas/${tekening}.svg" alt="">`
    : `<span class="icoon">${esc(a.icoon)}</span>`;
  return `<a class="appkaart" href="${esc(a.url)}" style="--kleur:${esc(a.kleur)}">
    <span class="prent" aria-hidden="true">${plaat}${a.id === 'strip' ? `<span class="hoi">${esc(tr('school.apps.hoi'))}</span>` : ''}</span>
    <span class="kaartvoet"><span><strong>${esc(a.naam)}</strong><span class="uitleg">${esc(a.uitleg)}</span></span>
    <span class="pijl">${Schooltas.icoon('right')}</span></span></a>`;
}

async function toonLaatsteStrip(vak, profiel) {
  try {
    const { gebruiker, strip } = await api('GET', 'strip/api/laatste-strip');
    if (!vak.isConnected || profiel !== gebruiker || !strip) return;
    const plaat = /^data:image\/(jpeg|png|webp);base64,/.test(strip.thumb) ? strip.thumb : 'schooltas/dino.svg';
    vak.innerHTML = `<a class="verder" href="strip/#strip=${encodeURIComponent(strip.id)}">
      <img alt="" src="${esc(plaat)}"><span><small>${esc(tr('school.apps.verder'))}</small>
      ${esc(strip.title || tr('strip.galerij.zonderTitel'))}</span>${Schooltas.icoon('next')}</a>`;
  } catch { /* De apps blijven beschikbaar als de miniatuur niet kan worden geladen. */ }
}

function appsScherm() {
  const ik = site.ik, ouder = ik.rol === 'ouder';
  const knop = (id, icoon, tekst, titel = tekst) => `<button class="topknop" id="${id}" title="${esc(titel)}" aria-label="${esc(tekst)}">${Schooltas.icoon(icoon)}<span>${esc(tekst)}</span></button>`;
  topKnoppen(knop('nieuwKnop', 'news', tr('school.knop.nieuw'))
    + knop('letterKnop', 'type', tr('school.knop.letters'), tr('school.knop.lettersTitel'))
    + (ouder ? knop('ouderscherm', 'users', tr('school.knop.ouderscherm')) : '')
    + knop('wissel', 'switch', tr('school.knop.wisselen'))
    + `<span class="profiel" aria-hidden="true">${esc(ik.avatar)}</span>`);
  $('#nieuwKnop').onclick = () => Nieuws.knop();
  $('#letterKnop').onclick = async () => { await Letters.kiesZelf(); laad(); };
  $('#wissel').onclick = async () => { await api('POST', 'api/logout'); ouderModus = false; laad(); };
  if (ouder) $('#ouderscherm').onclick = () => { ouderModus = true; laad(); };
  const mee = ik.als ? `<div class="balk">${esc(tr('school.apps.meekijken', { avatar: ik.als.avatar, naam: ik.als.naam }))} <button class="knop klein zacht" id="stopMee">${esc(tr('school.apps.stoppen'))}</button></div>` : '';
  $('#scherm').innerHTML = `${mee}
    <div class="welkom"><h1>${esc(tr('school.apps.groet', { naam: ik.naam }))}</h1><p class="sub">${esc(tr('school.apps.watGaanWeDoen'))}</p></div>
    <div class="appkaarten">${site.apps.map(appTegel).join('')}</div>
    <div id="laatsteStrip"></div>`;
  if (site.apps.some(a => a.id === 'strip')) toonLaatsteStrip($('#laatsteStrip'), (ik.als || ik).id);
  $('.welkom').classList.toggle('lang', ik.naam.length > 6);
  if (ik.als) $('#stopMee').onclick = async () => { await api('POST', 'api/ouders/als', {}); laad(); };
  // Wat is er nieuw? Bij elke keer laden (ook F5) en daarna af en toe: een kind krijgt nieuwe
  // berichtjes vanzelf te zien, een ouder alleen het rode stipje (zie nieuws.js).
  Nieuws.koppel({
    knoppen: () => $('#nieuwKnop'),
    magTonen: () => $('#code').classList.contains('hidden'),
    // Nieuwe versie live gezet terwijl het startscherm openstaat: stilletjes verversen (hier is niets
    // op te slaan). Staat er net een venster open, dan bij de volgende keer kijken.
    opNieuweVersie: () => { if (!Nieuws.open && $('#code').classList.contains('hidden')) location.reload(); return true; },
  });
}

/* ---------- ouderscherm ---------- */
function ouderScherm() {
  topKnoppen(`<button class="topknop" id="naarApps">${esc(tr('school.knop.naarApps'))}</button><button class="topknop" id="uit">${esc(tr('school.knop.uitloggen'))}</button>`);
  $('#naarApps').onclick = () => { ouderModus = false; laad(); };
  $('#uit').onclick = async () => { await api('POST', 'api/logout'); ouderModus = false; laad(); };
  const talen = site.talen || [];
  const rij = u => `<div class="rij">
    <span class="av" style="background:${esc(u.kleur)}">${esc(u.avatar)}</span>
    <span class="info"><b>${esc(u.naam)}</b><small>${esc(tr(u.rol === 'ouder' ? 'school.ouderscherm.rolOuder' : 'school.ouderscherm.rolKind'))} · ${esc(tr(u.heeftCode ? 'school.ouderscherm.heeftCode' : 'school.ouderscherm.geenCode'))}</small></span>
    <button class="knop klein" data-code="${esc(u.id)}">${esc(tr(u.heeftCode ? 'school.ouderscherm.nieuweCode' : 'school.ouderscherm.codeInstellen'))}</button>
    <button class="knop klein zacht" data-letters="${esc(u.id)}" title="${esc(tr('school.ouderscherm.lettersVoor', { naam: u.naam }))}">🔤 ${esc(Letters.naam(u.letters))}</button>
    ${talen.length > 1 ? `<select class="knop klein zacht" data-taal="${esc(u.id)}" title="${esc(tr('school.ouderscherm.taalVoor', { naam: u.naam }))}">${talen.map(t => `<option value="${esc(t.code)}"${t.code === u.taal ? ' selected' : ''}>🌐 ${esc(t.naam)}</option>`).join('')}</select>` : ''}
    ${u.rol === 'kind' ? `<button class="knop klein geel" data-mee="${esc(u.id)}">${esc(tr('school.ouderscherm.werkBekijken'))}</button>
    <button class="knop klein zacht" data-weg="${esc(u.id)}">${esc(tr('school.ouderscherm.verwijderen'))}</button>` : ''}</div>`;
  const kids = site.gebruikers.filter(u => u.rol === 'kind'), ouders = site.gebruikers.filter(u => u.rol === 'ouder');
  let av = AVATARS[0];
  $('#scherm').innerHTML = `<h1>${esc(tr('school.ouderscherm.titel'))}</h1>
    <p class="sub">${esc(tr('school.ouderscherm.uitleg'))}</p><div id="spraakTip"></div>
    <h2>${esc(tr('school.ouderscherm.kinderen'))}</h2><div class="lijst">${kids.map(rij).join('') || `<p>${esc(tr('school.ouderscherm.geenKinderen'))}</p>`}</div>
    <h2>${esc(tr('school.ouderscherm.kindToevoegen'))}</h2>
    <div class="toevoegen"><input id="nieuwNaam" placeholder="${esc(tr('school.ouderscherm.naam'))}" maxlength="30">
      <div class="avkeuze" id="avKeuze">${AVATARS.map((a, i) => `<button data-av="${a}" class="${i ? '' : 'aan'}">${a}</button>`).join('')}</div>
      <button class="knop" id="toevoegen">${esc(tr('school.ouderscherm.toevoegen'))}</button></div>
    <h2>${esc(tr('school.ouderscherm.ouders'))}</h2><div class="lijst">${ouders.map(rij).join('')}</div><div id="appTip"></div>`;
  const s = $('#scherm');
  Pwa.toon();
  // Voorlezen: werkt het niet op dit apparaat, of is er geen Nederlandse stem? Dan uitleg voor de ouder.
  const spraakTip = soort => {
    const el = $('#spraakTip'); if (!el) return;
    el.innerHTML = `<div class="spraaktip"><b>${esc(tr('school.ouderscherm.spraak.titel'))}</b><p>${esc(tr('school.ouderscherm.spraak.' + soort))}</p>${soort === 'geenStem' ? `<p>${esc(tr('school.ouderscherm.spraak.android'))}</p><p>${esc(tr('school.ouderscherm.spraak.ipad'))}</p>` : ''}</div>`;
  };
  if (!window.Spraak || !Spraak.kan) spraakTip('geen');
  else Spraak.opStemmen(() => { if (Spraak.heeftStem() === false) spraakTip('geenStem'); });
  s.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { av = b.dataset.av; s.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('aan', x === b)); });
  s.querySelectorAll('[data-code]').forEach(b => b.onclick = () => {
    const u = site.gebruikers.find(x => x.id === b.dataset.code);
    nieuweCode(u, 'api/ouders/code', tr('school.ouderscherm.nieuweCodeVoor', { naam: u.naam }), laad);
  });
  s.querySelectorAll('[data-letters]').forEach(b => b.onclick = async () => {
    const u = site.gebruikers.find(x => x.id === b.dataset.letters);
    await Letters.kiezer({ huidig: u.letters, titel: esc(tr('school.ouderscherm.lettersTitel', { naam: u.naam })), opKies: id => api('POST', 'api/ouders/letters', { id: u.id, letters: id }) });
    laad();
  });
  // Taal per persoon (alleen te zien als er meer dan één taal te kiezen is). Een nieuwe taal voor jezelf:
  // de pagina opnieuw laden, dan komen alle teksten in die taal.
  s.querySelectorAll('[data-taal]').forEach(k => k.onchange = async () => {
    await api('POST', 'api/ouders/taal', { id: k.dataset.taal, taal: k.value });
    if (k.dataset.taal === site.ik.id) location.reload(); else laad();
  });
  s.querySelectorAll('[data-mee]').forEach(b => b.onclick = async () => { await api('POST', 'api/ouders/als', { id: b.dataset.mee }); ouderModus = false; laad(); });
  s.querySelectorAll('[data-weg]').forEach(b => b.onclick = async () => {
    const u = site.gebruikers.find(x => x.id === b.dataset.weg);
    if (!confirm(tr('school.ouderscherm.weghalen', { naam: u.naam }))) return;
    await api('DELETE', 'api/ouders/kind/' + encodeURIComponent(u.id)); laad();
  });
  $('#toevoegen').onclick = async () => {
    const naam = $('#nieuwNaam').value.trim(); if (!naam) return $('#nieuwNaam').focus();
    try { await api('POST', 'api/ouders/kind', { naam, avatar: av, kleur: KLEUREN[site.gebruikers.length % KLEUREN.length] }); laad(); }
    catch (e) { alert(e.message); }
  };
}

laad();
