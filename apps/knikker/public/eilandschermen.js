// Knikkerbaan – de andere schermen van het Vulkaaneiland (fase 4): de sterrenbrug (#brug), de kaart in de vulkaan, het
// uitvindersboek (#boek) en de machinedraak (#draak). Het bord zelf staat in eilandbord.js, de tekeningen in eilanddecor.js.
'use strict';
const BOEKICOON = '<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 6C9 4 6 4 3 5V19C6 18 9 18 12 20C15 18 18 18 21 19V5C18 4 15 4 12 6V20" fill="#fff"/></svg>';
const BOEKDELEN = [ // de hoofdstukken: welke onderdelen, de kleur, en het plaatje op de rug
  ...[['water', 'rad'], ['vuur', 'niesdraakje'], ['stoom', 'ketel'], ['kracht', 'grijper'], ['slim', 'dynamo']].map(([id, icoon]) => ({ id, kleur: MINIKLEUR[id], icoon, delen: EILANDDOOS[id] })),
  { id: 'stoffen', kleur: '#e2a05a', icoon: 'goud', delen: Eiland.STOFFEN },
];
const boekNu = { hoofd: 'water', ding: 'kraan' };
let boekVan = '', brugGezien = false, brugWas = 0;
const deelTel = () => Levels.filter(l => l.id > FASE3 && O.sterren[l.id] !== undefined).length; // elke opdracht op het eiland geeft een deel van de draak
const kamerNaam = k => tr('knikker.eiland.kamer.' + k + '.naam'), inKamer = k => { const n = kamerNaam(k); return n[0].toLowerCase() + n.slice(1); };

// Een eigen scherm, zoals de maanbasis: het bord gaat dicht en de lucht boven zee staat erachter.
function eilandScherm(naam, titel, html) {
  sluitBord(); Basis.sluit(); Spraak.stop(); zetBos('vulkaan'); document.body.dataset.scherm = naam;
  const m = $('#scherm'), hoog = m.dataset.was === naam ? m.scrollTop : 0; m.dataset.was = naam;
  m.innerHTML = html; m.scrollTop = hoog; balk(titel); meet();
}
const leesKnop = (id = 'lees') => `<button class="lees" id="${id}" aria-label="${esc(tr('knikker.bouw.lees'))}" title="${esc(tr('knikker.bouw.lees'))}">${Schooltas.icoon('volume')}</button>`;
const leesVoor = (knop, tekst) => { knop.onclick = () => { if (Spraak.bezig()) Spraak.stop(); else Spraak.zeg(tekst(), { rate: .9 }); }; };

/* ---------- de sterrenbrug ---------- */
// Elke ster is een plank. Zo ziet een kind hoe ver het nog is naar het eiland.
function openBrug() {
  const n = Math.min(EilandDecor.PLANKEN, O.totaal), af = n >= EilandDecor.PLANKEN, tekst = af ? tr('knikker.brug.afUitleg') : tr('knikker.brug.uitleg', { aantal: EilandDecor.PLANKEN - n });
  eilandScherm('brug', tr('knikker.brug.titel'), `<div class="brug"><div class="brugplaat">${EilandDecor.brug(n)}</div>
    <div class="brugkaart"><h1>${esc(tr(af ? 'knikker.brug.af' : 'knikker.brug.titel'))}</h1><p>${esc(tekst)} ${leesKnop()}</p><div class="brugtel">${Schooltas.icoon('star')}<b>${n}</b><span>${esc(tr('knikker.brug.van', { aantal: EilandDecor.PLANKEN }))}</span></div>
    ${af ? `<button class="knop groen" id="overkant">${esc(tr('knikker.brug.naar'))} ${Schooltas.icoon('next')}</button>` : `<button class="knop" id="sparen">${esc(tr('knikker.brug.sparen'))}</button>`}</div></div>`);
  leesVoor($('#lees'), () => tekst);
  // Op een smal scherm kijkt het beeld met de bever mee.
  const g = $('.brugplaat svg'), r = g.getBoundingClientRect(), vw = 900 * r.width / r.height, x = EilandDecor.brugPlek(n)[0];
  if (vw < 1600) g.setAttribute('viewBox', `${Teken.f(klem(x - vw * .5, 0, 1600 - vw))} 0 ${Teken.f(vw)} 900`);
  if (af) $('#overkant').onclick = () => { Geluid.klik(); brugGezien = true; fase = 4; location.hash = ''; }; else $('#sparen').onclick = () => { Geluid.klik(); location.hash = ''; };
  // De planken leggen zichzelf neer, met een toontje per plank. Wat je al zag, ligt er meteen.
  const nieuw = [...g.querySelectorAll('.e-ligt')], begin = brugWas; brugWas = n;
  if (STIL || n - begin < 1) { if (af) Geluid.feest(); return; }
  const loper = g.querySelector('.e-loper2'), zet = i => { const [bx, by] = EilandDecor.brugPlek(i); loper.style.transform = `translate(${Teken.f(bx)}px,${Teken.f(by)}px)`; };
  nieuw.forEach(e => { if (+e.dataset.plank >= begin) e.classList.remove('e-ligt'); }); zet(begin);
  let i = begin; const stap = Math.max(26, Math.min(110, 2600 / (n - begin)));
  const leg = () => {
    if (!g.isConnected) return;
    g.querySelectorAll(`[data-plank="${i}"]`).forEach(e => e.classList.add('e-ligt')); if (i % 5 === 4) Geluid.plank(i / 5 | 0);
    zet(++i); if (i < n) setTimeout(leg, stap); else if (af) Geluid.feest();
  };
  setTimeout(leg, 500);
}

/* ---------- de kaart ---------- */
const eilandPlek = l => { const [x, y] = EilandDecor.plek(l.id - FASE3 - 1); return `--x:${Teken.f(x / 10)}%;--y:${Teken.f(y / 6.4)}%`; };
function eilandKaart() {
  return EilandDecor.kaart(deelTel()) + KAMERS.map(k => { const q = EilandDecor.GROT[k]; return `<button class="grotnaam" data-grot="${k}" style="left:${(q.x1 + q.x2) / 20}%;top:${Teken.f((q.y1 + 17) / 6.4)}%">${esc(kamerNaam(k))}</button>`; }).join('');
}
const draakKnop = () => `<button class="drakenkaart" id="naarDraak"><svg viewBox="0 -30 920 660" aria-hidden="true">${EilandDecor.draak(deelTel())}</svg><span class="knop geel">${esc(tr('knikker.draak.titel'))}</span><small>${esc(tr('knikker.draak.aantal', { aantal: deelTel(), van: EilandDecor.DELEN.length }))}</small></button>
  <button class="knop boekrug" id="naarBoek">${BOEKICOON} ${esc(tr('knikker.boek.titel'))}</button>`;
function eilandKaartKnoppen() {
  const bak = $('.routebak'), hier = $('.vulkaanroute .bal.nu') || $('.vulkaanroute .bal'); bak.scrollLeft = hier.offsetLeft - bak.clientWidth / 2; // op een telefoon schuif je de kaart opzij, i18n-ok
  $('#naarDraak').onclick = () => { Geluid.klik(); location.hash = 'draak'; };
  $('#naarBoek').onclick = naarBoek;
  $('#reus').onclick = () => { Geluid.klik(); location.hash = 'reus'; };
  document.querySelectorAll('[data-grot]').forEach(k => { k.onclick = () => { const t = tr('knikker.eiland.kamer.' + k.dataset.grot + '.uitleg'); Geluid.bubbel(); meld(t); Spraak.zeg(t, { rate: .9 }); }; });
}

/* ---------- het uitvindersboek ---------- */
// Bij de onderdelen staat een raadselzin. Bij de materialen staat alleen wat het kind zelf al ontdekt heeft; de rest is een vraagteken.
function naarBoek() {
  Geluid.klik(); boekVan = !V ? '' : V.vrij ? (V.stukken.length && !O.meekijken ? 'baan=' + V.id : location.hash.slice(1)) : String(V.level.id); nieuwInBoek = 0;
  if (V && V.eiland) { const s = V.stukken[V.sel], w = s && sleutel(s), h = w && BOEKDELEN.find(q => q.delen.includes(w)); if (h) Object.assign(boekNu, { hoofd: h.id, ding: w }); }
  location.hash = 'boek';
}
function eigenschap(m, e) {
  const q = Eiland.stof(m);
  return tr('knikker.boek.waarde.' + (e === 'heet' ? q.heet : e === 'zwaar' ? ['licht', 'zwaar', 'loodzwaar'][q.zwaar] : (e === 'drijft' ? q.drijft > 0 : q[e]) ? 'ja' : 'nee'));
}
function openBoek() {
  const h = BOEKDELEN.find(q => q.id === boekNu.hoofd), mat = h.id === 'stoffen'; if (!h.delen.includes(boekNu.ding)) boekNu.ding = h.delen[0];
  const d = boekNu.ding, weet = new Set(O.ontdekt || []), plaatje = w => (Eiland.STOF[w] ? EilandTeken.balIcoon(w) : WerkTeken.icoon(w)), naam = w => (Eiland.STOF[w] ? tr('knikker.stof.' + w + '.naam') : naamVan(w));
  const zin = mat ? tr('knikker.stof.' + d + '.zegt') : uitlegVan(d), tel = m => Eiland.EIGENSCHAPPEN.filter(e => weet.has(m + '.' + e)).length;
  eilandScherm('boek', tr('knikker.boek.titel'), `<div class="boek"><div class="ruggen" role="tablist" aria-label="${esc(tr('knikker.boek.hoofdstukken'))}">${BOEKDELEN.map(q => `<button role="tab" aria-selected="${q === h}" data-hoofd="${q.id}" style="--c:${q.kleur}">${plaatje(q.icoon)}<span>${esc(tr('knikker.werk.la.' + q.id))}</span></button>`).join('')}</div>
    <div class="open2"><div class="blad"><h2>${esc(tr('knikker.werk.la.' + h.id))}</h2><div class="vakjes">${h.delen.map(w => `<button class="vakje" data-ding="${w}" aria-pressed="${w === d}">${plaatje(w)}<span>${esc(naam(w))}</span>${mat ? `<i class="stippen" aria-hidden="true">${Eiland.EIGENSCHAPPEN.map((_, i) => `<b class="${i < tel(w) ? 'vol' : ''}"></b>`).join('')}</i>` : ''}</button>`).join('')}</div></div>
    <div class="blad rechterblad"><div class="groot${mat ? ' bol' : ''}">${plaatje(d)}</div><h1>${esc(naam(d))}</h1><p>${esc(zin)}</p>
    ${mat ? `<dl>${Eiland.EIGENSCHAPPEN.map(e => { const k = weet.has(d + '.' + e); return `<div class="${k ? '' : 'onbekend'}"><dt>${esc(tr('knikker.boek.eig.' + e))}</dt><dd>${k ? esc(eigenschap(d, e)) : '?'}</dd></div>`; }).join('')}</dl><p class="uitproberen">${esc(tr(tel(d) === Eiland.EIGENSCHAPPEN.length ? 'knikker.boek.alles' : 'knikker.boek.zelf'))}</p>` : ''}
    ${leesKnop()}</div></div></div>`);
  leesVoor($('#lees'), () => `${naam(d)}. ${zin}`);
  const weer = (k, w) => { openBoek(); const b = $(`[data-${k}="${w}"]`); b.focus({ preventScroll: true }); if (k === 'hoofd') b.scrollIntoView({ block: 'nearest', inline: 'center' }); else if (innerWidth <= 860) $('.rechterblad').scrollIntoView({ block: 'nearest', behavior: STIL ? 'auto' : 'smooth' }); };
  document.querySelectorAll('[data-hoofd]').forEach(k => { k.onclick = () => { boekNu.hoofd = k.dataset.hoofd; Geluid.pak(); weer('hoofd', boekNu.hoofd); }; });
  document.querySelectorAll('[data-ding]').forEach(k => { k.onclick = () => { boekNu.ding = k.dataset.ding; Geluid.leg(); weer('ding', boekNu.ding); }; });
}

/* ---------- de machinedraak ---------- */
let deelNu = null;
function openDraak() {
  const heeft = i => O.sterren[FASE3 + 1 + i] !== undefined, n = deelTel(), klaar = n >= EilandDecor.DELEN.length;
  if (deelNu === null) deelNu = Math.max(0, n - 1);
  const deel = i => tr('knikker.draak.deel.' + i), zin = () => `${deel(deelNu)}: ${heeft(deelNu) ? tr('knikker.draak.gevonden', { nr: FASE3 + 1 + deelNu }) : tr('knikker.draak.nogergens', { kamer: inKamer(KAMERS[Math.floor(deelNu / 5)]) })}`;
  eilandScherm('draak', tr('knikker.draak.titel'), `<div class="hangar"><div class="tekentafel"><svg id="draaksvg" viewBox="-50 -40 990 690" role="img" aria-label="${esc(tr('knikker.draak.aantal', { aantal: n, van: EilandDecor.DELEN.length }))}">${EilandDecor.draak(n)}</svg></div>
    <div class="plankje"><div><h1>${esc(klaar ? tr('knikker.draak.leeft') : tr('knikker.draak.aantal', { aantal: n, van: EilandDecor.DELEN.length }))}</h1><p id="deelzin" aria-live="polite">${esc(klaar ? tr('knikker.draak.tik') : zin())}</p></div>
    <div class="deeltjes">${EilandDecor.DELEN.map((_, i) => `<button class="${heeft(i) ? '' : 'nogniet'}" data-d="${i}" aria-pressed="${deelNu === i}" aria-label="${esc(deel(i))}" title="${esc(deel(i))}">${EilandDecor.deelIcoon(i)}</button>`).join('')}</div>
    <button class="knop groen" id="verder">${esc(tr(klaar ? 'knikker.draak.kaart' : 'knikker.draak.zoeken'))}</button></div></div>`);
  document.querySelectorAll('[data-d]').forEach(k => { k.onclick = () => {
    deelNu = +k.dataset.d; Geluid.leg(); document.querySelectorAll('[data-d]').forEach(q => q.setAttribute('aria-pressed', q === k));
    $('#deelzin').textContent = zin();
    const g = $(`#draaksvg [data-deel="${deelNu}"]`); if (g) { g.classList.remove('e-wijst'); void g.getBoundingClientRect(); g.classList.add('e-wijst'); }
  }; });
  $('#verder').onclick = () => { Geluid.klik(); fase = 4; location.hash = klaar ? '' : O.openEiland; };
  $('#draaksvg').onclick = () => { const g = $('#draaksvg .e-draak'); if (!klaar) { Geluid.tik(200); return; } g.classList.add('e-brult', 'e-flapt'); Geluid.brul(); setTimeout(() => g.classList.remove('e-brult', 'e-flapt'), 2200); };
}
