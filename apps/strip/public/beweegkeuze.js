// De eerste tegels combineren bewegingen. Losse delen blijven beschikbaar om zelf te mengen.
'use strict';
window.Beweegkeuze = (() => {
  const tekst = k => tr('strip.beweegkeuze.' + k);
  const icoon = naam => Schooltas.icoon(naam);
  const vlag = `<svg class="bk-vlag" viewBox="0 0 64 40" fill="none" stroke="currentColor"
      stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" aria-hidden="true">
    <path d="M7 28C12 3 35 15 26 26S38 38 47 28" stroke-dasharray="3 5"/>
    <circle cx="7" cy="30" r="4.5" fill="#ffcf47"/>
    <path d="M46 30V5l15 5-15 6" fill="#ff706e"/>
  </svg>`;

  function sets(it) {
    const lijst = [];
    const voeg = (id, anim, extra) => {
      // Een gekozen eindpunt gaat voor op een vaste baan van rand naar rand.
      if (anim.some(a => !ANIM.LIJST[a] || (it.route && ANIM.LIJST[a].laag === 'pad'))) return;
      lijst.push({ id, anim, ...extra });
    };
    if (it.type === 'person') {
      if (!ART.POSES[it.p?.pose]?.vast) {
        voeg('begroet', ['zwaai', 'knipper'], { pose: 'zwaaien' });
        voeg('juich', ['juich', 'hup'], { pose: 'juichen' });
      }
      voeg('dans', ['wiebel', 'knik']);
    } else if (it.type === 'animal') {
      const delen = ANIM.voor(it).deel;
      if (it.kind === 'draak') voeg('vuurspuw', ['vuurspuw']);
      if (it.kind === 'vis') voeg('zwem', ['drijf', 'kwispel', 'zweef']);
      if (['vogel', 'uil', 'draak', 'spook'].includes(it.kind)) voeg('vlieg', ['vlieg', 'zweef']);
      if (delen.includes('kwispel')) voeg('blij', ['hup', 'kwispel']);
      else voeg('spring', ['hup', 'wiebel']);
      voeg('groet', ['zwaai', 'knik'], { pose: 'zwaaien' });
    } else if (it.type === 'object') {
      if (['auto', 'bus', 'fiets', 'raceauto', 'rallyauto', 'skateboard'].includes(it.kind)) {
        voeg('rijden', ['rijd', 'wielen']);
        voeg('bots', ['bots']);
      }
      if (it.kind === 'raket') voeg('lanceer', ['stijg', 'tril', 'vlammen'], { opt: { vuur: 'aan' } });
      if (it.kind === 'ufo') voeg('vlieg', ['vlieg', 'zweef', 'lampjes']);
      if (it.kind === 'boot') voeg('vaar', ['drijf', 'dobber']);
      if (it.kind === 'vliegtuig') voeg('vlieg', ['vlieg', 'zweef']);
      if (it.kind === 'publiek') voeg('feest', ['klap', 'dans']);
      if (['strandbal', 'voetbal'].includes(it.kind)) voeg('stuiter', ['stuiter', 'draai']);
    }

    // Ook bij een eigen foto, tekst of nieuwe tekening staan er meteen voorbeelden.
    // Kies alleen onderdelen die echt in deze uitvoering van de tekening zitten.
    if (lijst.length < 2) {
      const svg = it.type === 'object' ? getArt(it).svg : '';
      const { deel, past, gek } = ANIM.voor(it, svg);
      // Wat vanzelf meedoet bij een route (zoals draaiende wielen) is geen extra keuze.
      const vanzelf = it.route ? Beweegpad.onderweg({ ...it, anim: [] }).anim : [];
      for (const id of [...deel, ...past, ...gek]) {
        if (lijst.length >= 2) break;
        if (!vanzelf.includes(id) && !lijst.some(s => s.anim.includes(id))) voeg(id, [id], { los: true });
      }
    }
    return lijst.slice(0, 3);
  }

  function knop(actie, naam, beeld = '', aan = null, klasse = '') {
    const status = aan === null ? '' : ` aria-pressed="${aan}"`;
    return `<button type="button" class="${klasse}" data-doe="${esc(actie)}" data-zeg="${esc(naam)}"${status}>
      ${beeld}<span>${esc(naam)}</span></button>`;
  }

  function tegels(it, miniatuur) {
    const aan = it.anim || [];
    const keuzes = sets(it).map(s => {
      const naam = s.los ? tr('strip.anim.' + s.id) : tekst(s.id);
      const demo = { ...it };
      if (s.opt) demo.opt = { ...it.opt, ...s.opt };
      if (s.pose) {
        if (it.type === 'person') demo.p = { ...it.p, pose: s.pose };
        else demo.pose = s.pose;
      }
      const gekozen = aan.length === s.anim.length && s.anim.every(a => aan.includes(a));
      const vinkje = gekozen ? `<i class="bk-vink">${icoon('check')}</i>` : '';
      return knop('set:' + s.id, naam, miniatuur(demo, s.anim) + vinkje, gekozen, 'bk-set');
    });
    return `<div class="bk-sets">${keuzes.join('')}</div>`;
  }

  function route(it) {
    if (it.type === 'text' || it.type === 'bubble') return '';
    return knop('route', tekst(it.route ? 'verplaats' : 'route'), vlag, null, 'bk-route');
  }

  function snelheid(it) {
    if (!it.route) return '';
    const tempo = ['traag', 'normaal', 'snel'].map((k, i) =>
      knop('tempo:' + i, tekst(k), '', i === (it.route.tempo ?? 1))).join('');
    return `<div class="bk-rij bk-tempo" role="group" aria-label="${esc(tekst('tempo'))}">${tempo}</div>`;
  }

  function wanneer(it, vak) {
    const zinnen = ANIM.beurten(vak).filter(b => b.id !== it.id);
    const tijd = it.wanneer === 'na' || zinnen.some(b => b.id === it.wanneer) ? it.wanneer : 'nu';
    const nu = knop('tijd:nu', tekst('nu'), icoon('zap'), tijd === 'nu');
    const na = knop('tijd:na', tekst('na'), icoon('right'), tijd === 'na');
    const wolkjes = zinnen.map(b => knop('tijd:' + b.id, b.tekst, icoon('speech'), tijd === b.id, 'bk-zin'));
    return `<div class="bk-start"><h3>${esc(tekst('wanneer'))}</h3>
      <div class="bk-rij">${nu}${na}</div>
      ${wolkjes.length ? `<p>${esc(tekst('tekst'))}</p>${wolkjes.join('')}` : ''}</div>`;
  }

  function html(it, vak, miniatuur) {
    const beweegt = it.route || it.anim?.length;
    const proberen = knop('test', tekst('test'), icoon('play'), null, 'bk-test');
    const stil = knop('stil', tr('strip.anim.stil'), '<i class="bk-stop" aria-hidden="true"></i>');
    const wis = it.route ? knop('wisroute', tekst('wisroute')) : '';
    const start = route(it) + (beweegt ? proberen : '');
    return `<div class="beweegkeuze">
      ${start ? `<div class="bk-rij">${start}</div>` : ''}
      ${snelheid(it)}
      ${tegels(it, miniatuur)}
      ${beweegt ? `<div class="bk-rij">${wis}${it.anim?.length ? stil : ''}</div>${wanneer(it, vak)}` : ''}
      <details class="bk-losse">
        <summary data-zeg="${esc(tekst('meer'))}">${icoon('sparkles')}${esc(tekst('meer'))}${icoon('next')}</summary>
        <!--losse-->
      </details>
    </div>`;
  }

  return { html, sets };
})();
