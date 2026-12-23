// Knikkerbaan – de maanbasis (#basis): hier wonen de ruimtevriendjes die je bevrijd hebt. Tik op een vriendje: het danst,
// vertelt iets en speelt zijn eigen stukje muziek. Samen zijn ze een bandje; alles past altijd bij elkaar (vijf tonen).
// Voor sterren uit de ruimte komen er spullen bij om mee te spelen.
'use strict';
const Basis = (() => {
  // vanaf = hoeveel sterren uit de ruimte je nodig hebt
  const SPULLEN = [['vlag', 3], ['eend', 9], ['disco', 16], ['koe', 24], ['kijker', 32], ['orgel', 40], ['ufo', 50], ['bever', 60]];
  // Per vriendje: welk instrument, en 16 tellen. Een cijfer is een toon (0-9), x een klap, een punt is stil.
  const MUZIEK = [
    ['bas', '0..0..3...2.1...'], ['bel', '..5...7...9...7.'], ['blok', '0.3.5.3.2.3.5.3.'], ['oeh', '5.......4...3...'], ['boem', 'x...x...x...x...'],
    ['drup', '7.....9.....5...'], ['tsj', '..x...x...x...x.'], ['prrt', 'x.....x...x.....'], ['pling', '9.7.5.7.9...5...'], ['oeps', '......5.......3.'],
    ['bubbel', '..5..3....7..5..'], ['toeter', '5...5.7.5...3...'], ['klap', '....x.......x...'], ['fluit', '7.8.9.......7.5.'], ['miauw', '....5.......7...'],
    ['harp', '0235532002355320'], ['orgel', '0...2...3...2...'], ['bel', '9.....8.....7...'], ['brom', '0.......1.......'], ['toeter', '7.......9.7.5...'],
  ];
  const speelt = new Set(); let klok = null, stap = 0, straks = 0;
  const INK = Teken.INK, om = `stroke="${INK}" stroke-width="3.400" stroke-linejoin="round" stroke-linecap="round"`;
  const DING = {
    vlag: `<path d="M-40 0V-150" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M-40 0V-150" stroke="#e6e9f8" stroke-width="4.500" stroke-linecap="round"/><g class="wapper"><path d="M-37 -148Q0 -164 34 -148T62 -148V-84Q30 -70 0 -84T-37 -84Z" fill="#ff8a3d" ${om}/><path d="${Teken.ster5(12, -116, 21, 10)}" fill="#ffe14d" ${om}/></g>`,
    eend: `<path d="M-66 -36H66L54 0H-54Z" fill="#fff" ${om}/><path d="M-66 -40Q-50 -56 -32 -44Q-14 -60 4 -45Q24 -60 42 -44Q58 -54 66 -40Z" fill="#dff6ff" ${om}/><g transform="translate(0 -62) scale(.86)">${Heelal.eend}</g>`,
    disco: `<path d="M0 -168V-130" stroke="${INK}" stroke-width="4"/><g class="disco"><circle cy="-88" r="42" fill="#c6cdec" ${om}/><path d="M-41 -96H41M-41 -80H41M-34 -112H34M-34 -64H34M0 -130V-46M-21 -124Q-34 -88 -21 -52M21 -124Q34 -88 21 -52" stroke="#7d86ad" stroke-width="2.600" fill="none"/><path d="M-20 -110h14v12h-14zM8 -94h14v12h-14zM-14 -78h12v12h-12z" fill="#ff8fd0"/><path d="M6 -112h12v12h-12zM-34 -94h12v12h-12zM8 -62h12v-12h-12z" fill="#8ff0ff"/></g><g class="stralenkrans"><path d="M-52 -40L-90 0H-50ZM-10 -34L-22 0H22L10 -34ZM52 -40L90 0H50Z" fill="#fff27a" opacity=".55"/></g>`,
    koe: `<path d="M-58 -8L-46 -30M58 -8L46 -30" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M-64 -30H64V-20H-64Z" fill="#ff86a8" ${om}/><g class="hopkoe" transform="translate(0 -62)">${RuimteTeken.koe}</g>`,
    kijker: `<path d="M0 -60L-34 0M0 -60L34 0M0 -60V0" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M0 -60L-34 0M0 -60L34 0M0 -60V0" stroke="#e9b872" stroke-width="3.600" stroke-linecap="round"/><g transform="translate(0 -68) rotate(-32)"><path d="M-54 -13H20V13H-54Z" fill="#38a9f0" ${om}/><path d="M20 -20H56V20H20Z" fill="#5cc4f5" ${om}/><path d="M-66 -8H-54V8H-66Z" fill="#ffd23f" ${om}/></g>`,
    orgel: `<path d="M-62 -58H62V0H-62Z" fill="#8d63e8" ${om}/>${[-48, -29, -10, 9, 28, 47].map((x, i) => `<path class="pijpje" style="animation-delay:${-i * .13}s" d="M${x - 8} -58V${-96 - Math.abs(i - 2.5) * 16}H${x + 8}V-58Z" fill="${Teken.TONEN[i]}" ${om}/>`).join('')}<path d="M-54 -36H54V-16H-54Z" fill="#fff" ${om}/><path d="M-36 -36V-16M-18 -36V-16M0 -36V-16M18 -36V-16M36 -36V-16" stroke="${INK}" stroke-width="2.600"/>`,
    ufo: `<g transform="translate(0 -84)" class="zweef">${RuimteTeken.ufoTekening(false)}</g><ellipse cx="0" cy="-4" rx="52" ry="7" fill="${INK}" opacity=".2"/>`,
    bever: `<path d="M-60 -22H60V0H-60Z" fill="#c6cdec" ${om}/><path d="${Teken.ster5(0, -11, 9, 4.4)}" fill="#ffd23f"/><g class="goud" transform="translate(0 -22) scale(.84)">${Teken.bever('blij')}</g>`,
  };

  const gered = n => O.sterren[n + FASE2 + 1] !== undefined;
  const tekst = n => ({ naam: tr('knikker.vriend.' + n + '.naam'), zegt: tr('knikker.vriend.' + n + '.zegt'), weetje: tr('knikker.vriend.' + n + '.weetje') });

  function muziek() {
    if (!speelt.size) { clearInterval(klok); klok = null; return; }
    if (klok) return;
    stap = 0; straks = 0;
    klok = setInterval(() => {
      const nu = Geluid.nu(); if (!nu) return; if (!straks || straks < nu - .3) straks = nu + .06;
      while (straks < nu + .18) {
        for (const n of speelt) { const [soort, maat] = MUZIEK[n], c = maat[stap % 16]; if (c !== '.') { Geluid.noot(soort, c === 'x' ? 0 : +c, straks - nu); const el = document.querySelector(`[data-vriend="${n}"] svg`); if (el && !STIL) setTimeout(() => el.animate([{ transform: 'none' }, { transform: 'translateY(-9%) scale(.97,1.05)' }, { transform: 'scale(1.05,.95)' }, { transform: 'none' }], 260), Math.max(0, (straks - nu) * 1000)); } }
        stap++; straks += .139;
      }
    }, 50);
  }
  function stil() { speelt.clear(); clearInterval(klok); klok = null; }
  function sluit() { stil(); }

  function praat(html, voorlezen) {
    const p = $('#basisPraat'); p.innerHTML = html + (voorlezen ? `<button class="lees" id="lees" aria-label="${esc(tr('knikker.bouw.lees'))}" title="${esc(tr('knikker.bouw.lees'))}">${Schooltas.icoon('volume')}</button>` : '');
    if (voorlezen) $('#lees').onclick = () => { if (Spraak.bezig()) Spraak.stop(); else { stil(); knoppen(); Spraak.zeg(voorlezen, { rate: .9 }); } };
  }
  function knoppen() {
    document.querySelectorAll('[data-vriend]').forEach(k => k.setAttribute('aria-pressed', speelt.has(+k.dataset.vriend)));
    const k = $('#band'); if (k) k.innerHTML = speelt.size ? '⏹ ' + esc(tr('knikker.basis.stil')) : '🎵 ' + esc(tr('knikker.basis.band'));
    document.querySelector('.basis').classList.toggle('feest', speelt.size > 2);
  }
  function tikVriend(n) {
    Spraak.stop();
    if (!gered(n)) { Geluid.tik(200); praat(`<p>${esc(tr('knikker.basis.nogvast', { nr: n + FASE2 + 1 }))}</p>`); return; }
    if (speelt.has(n)) speelt.delete(n); else { speelt.add(n); Geluid.stem(n); }
    const t = tekst(n);
    praat(`<p><b>${esc(t.naam)}</b> „${esc(t.zegt)}”<small>💡 ${esc(tr('knikker.ruimte.wist'))} ${esc(t.weetje)}</small></p>`, `${t.naam}. ${t.zegt} ${tr('knikker.ruimte.wist')} ${t.weetje}`);
    knoppen(); muziek();
  }
  function tikDing(id) {
    const [, vanaf] = SPULLEN.find(q => q[0] === id), n = ruimteSterren(), el = document.querySelector(`[data-ding="${id}"]`);
    if (n < vanaf) { Geluid.tik(200); praat(`<p>${esc(tr('knikker.basis.nogsterren', { aantal: vanaf - n }))}</p>`); return; }
    praat(`<p>${esc(tr('knikker.basis.ding.' + id))}</p>`);
    ({ vlag: () => Geluid.feest(), eend: () => Geluid.kwak(), disco: () => Geluid.omkeer(), koe: () => { Geluid.veer(); Geluid.boe(); }, kijker: () => Geluid.ster(1), orgel: () => [0, 2, 4, 5, 7].forEach((t, i) => Geluid.noot('orgel', t, i * .14)), ufo: () => Geluid.ufo(), bever: () => Geluid.feest() })[id]();
    if (!STIL) { el.classList.remove('doe'); void el.offsetWidth; el.classList.add('doe'); setTimeout(() => el.classList.remove('doe'), 2600); }
  }

  function open() {
    sluitBord(); sluit(); fase = 3; zetBos('basis'); document.body.dataset.scherm = 'basis';
    const n = ruimteSterren(), aantal = MUZIEK.filter((_, i) => gered(i)).length, volgende = SPULLEN.find(q => q[1] > n);
    const vriendje = i => { const vrij = gered(i), naam = vrij ? tekst(i).naam : tr('knikker.basis.onbekend'); return `<button class="woont${vrij ? '' : ' vast'}" data-vriend="${i}" aria-pressed="false" aria-label="${esc(naam)}" title="${esc(naam)}">${vriendPlaatje(i, O.sterren[i + FASE2 + 1] === 3)}${vrij ? '' : '<b>?</b>'}</button>`; };
    const ding = ([id, vanaf]) => { const naam = tr('knikker.basis.naam.' + id), dicht = n < vanaf; return `<button class="ding2${dicht ? ' vast' : ''}" data-ding="${id}" aria-label="${esc(naam)}" title="${esc(naam)}"><svg viewBox="-92 -176 184 184" aria-hidden="true">${DING[id]}</svg>${dicht ? `<b>⭐ ${vanaf}</b>` : ''}</button>`; };
    $('#scherm').innerHTML = `<div class="basis"><div class="basiskop"><h1>${esc(tr('knikker.basis.titel'))}</h1><span>${esc(tr('knikker.basis.aantal', { aantal, van: MUZIEK.length }))}</span><button class="knop groen" id="band"></button></div>
      <div class="spullen">${SPULLEN.map(ding).join('')}</div><div class="vrienden">${MUZIEK.map((_, i) => vriendje(i)).join('')}</div><div class="praat" id="basisPraat" aria-live="polite"></div></div>`;
    praat(`<p>${esc(tr(aantal ? 'knikker.basis.uitleg' : 'knikker.basis.leeg'))}${volgende && aantal ? ' ' + esc(tr('knikker.basis.nogsterren', { aantal: volgende[1] - n })) : ''}</p>`);
    document.querySelectorAll('[data-vriend]').forEach(k => { k.onclick = () => tikVriend(+k.dataset.vriend); });
    document.querySelectorAll('[data-ding]').forEach(k => { k.onclick = () => tikDing(k.dataset.ding); });
    $('#band').onclick = () => { Spraak.stop(); if (speelt.size) stil(); else MUZIEK.forEach((_, i) => { if (gered(i)) speelt.add(i); }); if (!speelt.size) Geluid.klik(); knoppen(); muziek(); };
    knoppen(); balk(tr('knikker.basis.titel')); meet();
  }
  return { open, sluit, SPULLEN, MUZIEK, DING };
})();
if (typeof module !== 'undefined') module.exports = Basis;
