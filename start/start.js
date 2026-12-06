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
  if (!r.ok) { const e = new Error(j.error || 'Er ging iets mis'); e.status = r.status; e.wacht = j.wacht; throw e; }
  return j;
}
const groet = () => { const u = new Date().getHours(); return u < 12 ? 'Goedemorgen' : u < 18 ? 'Hoi' : 'Goedenavond'; };

async function laad() {
  try { site = await api('GET', 'api/site'); }
  catch { $('#scherm').innerHTML = '<p class="fout">Kan de server niet bereiken 😕</p>'; return; }
  document.title = site.titel;
  $('#titel').textContent = '🏫 ' + site.titel;
  if (!site.ik) { ouderModus = false; return kiesScherm(); }
  if (site.ik.rol === 'ouder' && ouderModus) return ouderScherm();
  return appsScherm();
}

function topKnoppen(html) { $('#topKnoppen').innerHTML = html; }

/* ---------- wie ben jij? ---------- */
function kiesScherm() {
  topKnoppen('');
  const kids = site.gebruikers.filter(u => u.rol === 'kind');
  $('#scherm').innerHTML = `<h1>${groet()}!</h1><p class="sub">Wie ben jij?</p>
    <div class="tegels">${kids.map(u => `<button class="tegel" style="--kleur:${esc(u.kleur)}" data-login="${esc(u.id)}">
      <span class="icoon">${esc(u.avatar)}</span><span class="naam">${esc(u.naam)}</span></button>`).join('') || '<p class="fout">Er zijn nog geen kinderen. Vraag papa of mama!</p>'}</div>
    <button class="ouderlink" id="naarOuders">👪 Ouders</button>`;
  $('#scherm').querySelectorAll('[data-login]').forEach(b => b.onclick = () => login(site.gebruikers.find(u => u.id === b.dataset.login)));
  $('#naarOuders').onclick = oudersKiezen;
}

function oudersKiezen() {
  const ouders = site.gebruikers.filter(u => u.rol === 'ouder');
  topKnoppen('<button class="topknop" id="terug">⬅ Terug</button>');
  $('#terug').onclick = kiesScherm;
  const setup = site.setupNodig;
  $('#scherm').innerHTML = `<h1>Ouders</h1>
    <p class="sub">${setup ? 'Eerste keer: tik op jezelf en bedenk een geheime code van plaatjes. Daarna kun je codes voor de kinderen maken.' : 'Tik op jezelf en vul je code in.'}</p>
    <div class="tegels">${ouders.map(u => `<button class="tegel klein" style="--kleur:${esc(u.kleur)}" data-ouder="${esc(u.id)}">
      <span class="icoon">${esc(u.avatar)}</span><span class="naam">${esc(u.naam)}</span></button>`).join('') || '<p class="fout">Er staan geen ouders in de configuratie.</p>'}</div>`;
  $('#scherm').querySelectorAll('[data-ouder]').forEach(b => b.onclick = () => {
    const u = site.gebruikers.find(x => x.id === b.dataset.ouder);
    if (setup) return nieuweCode(u, 'api/setup', 'Bedenk jouw geheime code', () => { ouderModus = true; laad(); });
    login(u, () => { ouderModus = true; });
  });
}

/* ---------- plaatjescode ---------- */
// mode: { wie, lengte, uitleg, klaar(code) -> Promise } ; klaar gooit een fout als het niet klopt.
function codePad({ wie, lengte, uitleg, klaar }) {
  const ov = $('#code'), grid = $('#codeGrid'), mel = $('#codeMelding');
  let code = [], bezig = false;
  $('#codeWie').innerHTML = `<span class="av">${esc(wie.avatar)}</span>${esc(wie.naam)}`;
  $('#codeUitleg').textContent = uitleg;
  mel.textContent = ''; mel.className = 'melding';
  grid.innerHTML = PLAATJES.map((p, i) => `<button class="plaatje" data-i="${i}" aria-label="plaatje ${i + 1}">${p}</button>`).join('');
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
      mel.className = 'melding goed'; mel.textContent = 'Goed zo! 🎉';
      setTimeout(sluit, 500);
    } catch (err) {
      mel.className = 'melding fout'; mel.textContent = err.message;
      $('.codekaart').classList.remove('schud'); void $('.codekaart').offsetWidth; $('.codekaart').classList.add('schud');
      code = []; teken();
      if (err.wacht) { zetUit(true); setTimeout(() => { zetUit(false); mel.textContent = 'Probeer het maar weer!'; mel.className = 'melding goed'; }, err.wacht * 1000); }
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
    wie: u, lengte: u.codeLengte, uitleg: u.rol === 'kind' ? `Tik je ${u.codeLengte} geheime plaatjes` : `Jouw code van ${u.codeLengte} plaatjes`,
    klaar: async code => { await api('POST', 'api/login', { id: u.id, code }); if (daarna) daarna(); setTimeout(laad, 450); },
  });
}
function codeMeldingZonderCode(u) {
  codePad({ wie: u, lengte: 0, uitleg: '', klaar: async () => { } });
  $('#codeGrid').innerHTML = ''; $('#codeStipjes').innerHTML = '';
  $('#codeMelding').className = 'melding'; $('#codeMelding').textContent = 'Je hebt nog geen code. Vraag papa of mama om een code! 🙂';
}

// Twee keer dezelfde code kiezen; daarna naar `url` sturen met { id, code }.
function nieuweCode(u, url, uitleg, klaar) {
  let eerste = null;
  codePad({
    wie: u, lengte: u.codeLengte, uitleg: `${uitleg} (${u.codeLengte} plaatjes)`,
    klaar: async code => {
      if (!eerste) { eerste = code; return 'Nog een keer dezelfde plaatjes, ter controle'; }
      if (eerste.join() !== code.join()) { eerste = null; throw new Error('Die waren niet hetzelfde. Begin opnieuw.'); }
      await api('POST', url, { id: u.id, code });
      if (klaar) setTimeout(klaar, 450);
    },
  });
}

/* ---------- apps ---------- */
function appsScherm() {
  const ik = site.ik, ouder = ik.rol === 'ouder';
  topKnoppen('<button class="topknop" id="nieuwKnop">📣 Wat is er nieuw?</button>' + (ouder ? '<button class="topknop" id="ouderscherm">👪 Ouderscherm</button>' : '') + '<button class="topknop" id="wissel">🔄 Wisselen</button>');
  $('#nieuwKnop').onclick = () => nieuwsTonen('knop');
  $('#wissel').onclick = async () => { await api('POST', 'api/logout'); ouderModus = false; laad(); };
  if (ouder) $('#ouderscherm').onclick = () => { ouderModus = true; laad(); };
  const mee = ik.als ? `<div class="balk">👀 Je kijkt mee bij ${esc(ik.als.avatar)} ${esc(ik.als.naam)} <button class="knop klein zacht" id="stopMee">Stoppen</button></div>` : '';
  $('#scherm').innerHTML = `${mee}<h1>${groet()} ${esc(ik.naam)}! ${esc(ik.avatar)}</h1><p class="sub">Wat gaan we doen?</p>
    <div class="tegels">${site.apps.map(a => `<a class="tegel" href="${esc(a.url)}" style="--kleur:${esc(a.kleur)}">
      <span class="icoon">${esc(a.icoon)}</span><span class="naam">${esc(a.naam)}</span><span class="uitleg">${esc(a.uitleg)}</span></a>`).join('')}
      <div class="tegel binnenkort"><span class="icoon">✨</span><span class="naam">Binnenkort</span><span class="uitleg">Er komen nog meer apps!</span></div></div>`;
  if (ik.als) $('#stopMee').onclick = async () => { await api('POST', 'api/ouders/als', {}); laad(); };
  // Een kind krijgt na het inloggen vanzelf te zien wat er nieuw is (nog niet gezien).
  nieuwsTonen(!ouder && !ik.als ? 'vanzelf' : 'stip');
}

/* ---------- wat is er nieuw? ---------- */
const spraak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const zonderEmoji = t => t.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
function nlStem() {
  const vs = speechSynthesis.getVoices();
  return vs.find(v => /^nl[-_]NL/i.test(v.lang)) || vs.find(v => /^nl/i.test(v.lang)) || null;
}
if (spraak) speechSynthesis.getVoices(); // laadt de stemmen alvast (Chrome laadt ze pas na de eerste vraag)
function voorlezen(tekst, knop) {
  if (!spraak) return;
  if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
  const u = new SpeechSynthesisUtterance(zonderEmoji(tekst));
  u.lang = 'nl-NL'; const v = nlStem(); if (v) u.voice = v; // geen Nederlandse stem? dan kiest de browser zelf
  u.rate = 0.85; u.pitch = 1.05;
  if (knop) { knop.textContent = '⏹ Stop'; u.onend = u.onerror = () => { knop.textContent = '🔊 Voorlezen'; }; }
  speechSynthesis.speak(u);
}
// wijze: 'vanzelf' = na het inloggen, alleen als er iets ongeziens is (max. 3);
// 'knop' = via de knop, de laatste 5; 'stip' = alleen het rode stipje op de knop bijwerken.
async function nieuwsTonen(wijze) {
  const vanzelf = wijze === 'vanzelf';
  let lijst; try { lijst = (await api('GET', 'api/nieuws')).berichten || []; } catch { return; }
  const ongezien = lijst.filter(b => !b.gezien);
  const knop = $('#nieuwKnop'); if (knop) knop.classList.toggle('stip', ongezien.length > 0);
  const tonen = vanzelf ? ongezien.slice(0, 3) : lijst.slice(0, 5);
  if (wijze === 'stip' || (vanzelf && !tonen.length)) return;
  const ov = $('#nieuws');
  const voorleesTekst = tonen.map(b => `${b.titel}. ${b.tekst}`).join(' ... ');
  ov.innerHTML = `<div class="nieuwskaart">
    <h2>📣 Wat is er nieuw?</h2>
    ${tonen.length ? tonen.map(b => `<div class="bericht${b.gezien ? '' : ' nieuw'}"><span class="bemoji">${esc(b.emoji)}</span><div><b>${esc(b.titel)}</b><p>${esc(b.tekst)}</p></div></div>`).join('') : '<p>Er is nog geen nieuws.</p>'}
    <div class="nieuwsknoppen">
      ${spraak && tonen.length ? '<button class="knop geel groot" id="nieuwsLees">🔊 Voorlezen</button>' : ''}
      <button class="knop groot" id="nieuwsOk">👍 Leuk!</button>
    </div></div>`;
  ov.classList.remove('hidden');
  const dicht = async () => {
    if (spraak) speechSynthesis.cancel();
    ov.classList.add('hidden'); ov.innerHTML = '';
    const ids = tonen.filter(b => !b.gezien).map(b => b.id);
    if (ids.length) { try { await api('POST', 'api/nieuws/gezien', { ids }); } catch { } }
    if (knop) knop.classList.toggle('stip', ongezien.length > ids.length);
  };
  $('#nieuwsOk').onclick = dicht;
  ov.onclick = e => { if (e.target === ov) dicht(); };
  if ($('#nieuwsLees')) $('#nieuwsLees').onclick = e => voorlezen(voorleesTekst, e.currentTarget);
}

/* ---------- ouderscherm ---------- */
function ouderScherm() {
  topKnoppen('<button class="topknop" id="naarApps">🏫 Naar de apps</button><button class="topknop" id="uit">🚪 Uitloggen</button>');
  $('#naarApps').onclick = () => { ouderModus = false; laad(); };
  $('#uit').onclick = async () => { await api('POST', 'api/logout'); ouderModus = false; laad(); };
  const rij = u => `<div class="rij">
    <span class="av" style="background:${esc(u.kleur)}">${esc(u.avatar)}</span>
    <span class="info"><b>${esc(u.naam)}</b><small>${u.rol === 'ouder' ? 'ouder' : 'kind'} · ${u.heeftCode ? 'heeft een code ✅' : 'nog geen code ⚠️'}</small></span>
    <button class="knop klein" data-code="${esc(u.id)}">${u.heeftCode ? 'Nieuwe code' : 'Code instellen'}</button>
    ${u.rol === 'kind' ? `<button class="knop klein geel" data-mee="${esc(u.id)}">Werk bekijken</button>
    <button class="knop klein zacht" data-weg="${esc(u.id)}">Verwijderen</button>` : ''}</div>`;
  const kids = site.gebruikers.filter(u => u.rol === 'kind'), ouders = site.gebruikers.filter(u => u.rol === 'ouder');
  let av = AVATARS[0];
  $('#scherm').innerHTML = `<h1>Ouderscherm</h1>
    <p class="sub">Codes instellen, meekijken en kinderen beheren.</p>
    <h2>Kinderen</h2><div class="lijst">${kids.map(rij).join('') || '<p>Nog geen kinderen.</p>'}</div>
    <h2>Kind toevoegen</h2>
    <div class="toevoegen"><input id="nieuwNaam" placeholder="Naam" maxlength="30">
      <div class="avkeuze" id="avKeuze">${AVATARS.map((a, i) => `<button data-av="${a}" class="${i ? '' : 'aan'}">${a}</button>`).join('')}</div>
      <button class="knop" id="toevoegen">Toevoegen</button></div>
    <h2>Ouders</h2><div class="lijst">${ouders.map(rij).join('')}</div>`;
  const s = $('#scherm');
  s.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { av = b.dataset.av; s.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('aan', x === b)); });
  s.querySelectorAll('[data-code]').forEach(b => b.onclick = () => {
    const u = site.gebruikers.find(x => x.id === b.dataset.code);
    nieuweCode(u, 'api/ouders/code', `Nieuwe code voor ${u.naam}`, laad);
  });
  s.querySelectorAll('[data-mee]').forEach(b => b.onclick = async () => { await api('POST', 'api/ouders/als', { id: b.dataset.mee }); ouderModus = false; laad(); });
  s.querySelectorAll('[data-weg]').forEach(b => b.onclick = async () => {
    const u = site.gebruikers.find(x => x.id === b.dataset.weg);
    if (!confirm(`${u.naam} uit de lijst halen? Het werk blijft bewaard op de server.`)) return;
    await api('DELETE', 'api/ouders/kind/' + encodeURIComponent(u.id)); laad();
  });
  $('#toevoegen').onclick = async () => {
    const naam = $('#nieuwNaam').value.trim(); if (!naam) return $('#nieuwNaam').focus();
    try { await api('POST', 'api/ouders/kind', { naam, avatar: av, kleur: KLEUREN[site.gebruikers.length % KLEUREN.length] }); laad(); }
    catch (e) { alert(e.message); }
  };
}

laad();
