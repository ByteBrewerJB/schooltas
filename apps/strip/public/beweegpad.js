// Een route bewaart alleen de bestemming als deel van het vak. Het vertrekpunt is
// de gewone plek van het plaatje. Afdrukken en oude strips hebben geen route nodig.
'use strict';
window.Beweegpad = (() => {
  const grens = (getal, min, max) => Math.max(min, Math.min(getal, max));
  const pad = id => ANIM.LIJST[id]?.laag === 'pad';

  function bestemming(it, vak, x, y, tempo = 1) {
    // Houd het plaatje zo veel mogelijk binnen het vak, ook bij draaien.
    const hoek = (it.rot || 0) * Math.PI / 180;
    const c = Math.abs(Math.cos(hoek)), s = Math.abs(Math.sin(hoek));
    const mx = Math.min(.5, (it.w * c + it.h * s) / (2 * vak.w));
    const my = Math.min(.5, (it.h * c + it.w * s) / (2 * vak.h));
    return { x: grens(x, mx, 1 - mx), y: grens(y, my, 1 - my), tempo: [0, 1, 2].includes(tempo) ? tempo : 1 };
  }

  function reis(it, vak) {
    const r = it.route;
    if (!r || !Number.isFinite(r.x) || !Number.isFinite(r.y)) return null;
    const doel = bestemming(it, vak, r.x, r.y, r.tempo);
    const dx = doel.x * vak.w - it.x, dy = doel.y * vak.h - it.y;
    const afstand = Math.hypot(dx, dy);
    const duur = grens(afstand / Math.max(50, Math.hypot(it.w, it.h) * .8), 1.15, 3.8) * [1.55, 1, .6][doel.tempo];
    return { dx, dy, duur: Math.round(duur * 100) / 100, tempo: doel.tempo };
  }

  // Lopende benen en draaiende wielen zijn een eigenschap van de reis. Ze
  // verdwijnen vanzelf als de route wordt gewist. Losse keuzes blijven bestaan.
  function onderweg(it, rit) {
    const delen = ANIM.ONDERDELEN[ANIM.sleutelVan(it)] || [];
    const anim = (it.anim || []).filter(id => !pad(id));
    for (const id of ['loop', 'wielen', 'kwispel']) {
      if (delen.includes(id) && !anim.includes(id) && (id !== 'kwispel' || it.kind === 'vis')) anim.push(id);
    }
    const kopie = { ...it, anim };
    // Alleen op de reis kijken dieren en voertuigen naar hun bestemming.
    // Bij een verticale route en een vooraanzicht blijft de eigen richting staan.
    if (rit && Math.abs(rit.dx) > Math.abs(rit.dy) * .15 && rit.dx) {
      const gezicht = it.type === 'animal' ? ART.ANIMAL_META[it.kind]?.face : null;
      if (gezicht === 'l') kopie.flip = rit.dx > 0;
      if (gezicht === 'r' || delen.includes('wielen')) kopie.flip = rit.dx < 0;
    }
    return kopie;
  }

  // Rond een gebaar af op het einde van een hele beweging (zie anim.js).
  const gebaren = { vuurspuw: 2.4, bots: 1.65, hup: 2.2, zwaai: 1.92, knik: 1.8 };
  function acties(vak, maat) {
    const spraak = new Set(ANIM.beurten(vak).map(b => b.id));
    const lijst = [];
    for (const it of vak.items) {
      const rit = reis(it, maat);
      if (!rit && !ANIM.klassen(it)) continue;
      const wanneer = it.wanneer === 'na' || (it.wanneer !== it.id && spraak.has(it.wanneer)) ? it.wanneer : 'nu';
      // Doorlopende animaties blijven doorlopen. Een gebaar dat op een
      // wolkje wacht, heeft een einde zodat de volgende actie kan beginnen.
      const gebaar = wanneer !== 'nu' && !it.anim?.some(pad);
      const duur = rit ? rit.duur : gebaar ? gebaren[it.anim.find(id => gebaren[id])] || 2.2 : 0;
      lijst.push({ id: it.id, wanneer, duur });
    }
    return lijst;
  }

  // Deze stijlen gaan ook mee in het losse bekijkbestand. De buitenste groep
  // verplaatst in vakcoördinaten, los van draaien en spiegelen van het plaatje.
  const css = `
    [data-actie].wacht .item .b0 *, [data-actie].wacht .item .b0,
    [data-actie].aangekomen .item .b0 *, [data-actie].aangekomen .item .b0 {
      animation: none !important;
    }
    [data-actie]:is(.wacht,.aangekomen) :is(.d-x,.botsing,.buig-rand) { display: none !important; }
    [data-actie]:is(.wacht,.aangekomen) .vaste-rand { display: inline !important; }
    .op-pad.speelt { animation: bestemming var(--reisduur) cubic-bezier(.27,.05,.67,1) both; }
    .op-pad.aangekomen { animation: none; transform: translate(var(--dx),var(--dy)); }
    .op-pad .item { --ad: 0s !important; }
    .op-pad .a-wielen .d-wiel { animation: band-op-pad var(--reisduur) cubic-bezier(.27,.05,.67,1) both; }
    .op-pad .a-hup :is(.b1,.d-oor,.d-haar) { animation-duration: var(--sprong); }
    .op-pad .a-bots :is(.b1,.b2,.botsing > g) { animation-duration: var(--reisduur); }
    [data-actie].op-cue .item { --ad: 0s !important; }
    @keyframes band-op-pad { to { transform: rotate(var(--draai)); } }
    @keyframes bestemming { from { transform: translate(0,0); } to { transform: translate(var(--dx),var(--dy)); } }
    @media print { .op-pad { transform: none !important; animation: none !important; } }
  `;
  function groep(it, rit, svg, wacht) {
    const klassen = [wacht ? 'wacht' : 'speelt'];
    let stijl = '';
    if ((it.wanneer && it.wanneer !== 'nu') || it.anim?.some(id => ['bots', 'vuurspuw', 'stijg'].includes(id))) klassen.push('op-cue');
    if (rit) {
      klassen.push('op-pad');
      const kant = Math.sign(rit.dx) * (it.flip ? -1 : 1);
      const draai = kant * Math.hypot(rit.dx, rit.dy) / Math.max(1, it.h * .9);
      const sprong = rit.duur / Math.max(1, Math.round(rit.duur / 1.1));
      stijl = `--dx:${rit.dx}px;--dy:${rit.dy}px;--reisduur:${rit.duur}s;--kijk:${kant};--draai:${draai.toFixed(2)}turn;--sprong:${sprong}s`;
    }
    return `<g data-actie="${esc(it.id)}" class="${klassen.join(' ')}" style="${stijl}">${svg}</g>`;
  }

  function spoor(it, rit, z) {
    const x = it.x + rit.dx, y = it.y + rit.dy;
    const d = `M${it.x} ${it.y} L${x} ${y}`;
    return `<g pointer-events="none" stroke-linecap="round" fill="none">
      <path d="${d}" stroke="#fff" stroke-width="${6*z}"/>
      <path d="${d}" stroke="#5534c4" stroke-width="${4*z}" stroke-dasharray="${3*z} ${9*z}"/>
      <circle cx="${it.x}" cy="${it.y}" r="${6*z}" fill="#6246da" stroke="white" stroke-width="${2*z}"/>
      <g transform="translate(${x} ${y}) scale(${z})">
        <circle r="9" stroke="#fff" stroke-width="3" fill="#6045d9"/>
        <path d="M0 0V-30L22 -23 0 -16Z" stroke="#242341" stroke-width="2.5" stroke-linejoin="round" fill="#ffcf47"/>
      </g></g>`;
  }

  // Toon één uitvergroot vak. Alle wijzigingen blijven lokaal tot het kind
  // op Klaar tikt. De originele positie kan dus nooit per ongeluk verschuiven.
  function kies(it, vak, maat, klaar) {
    const venster = document.getElementById('routeVenster');
    const bord = venster.querySelector('.routevak');
    const ok = venster.querySelector('.routeklaar');
    const weer = venster.querySelector('.routenog');
    const vraag = venster.querySelector('h2');
    const { w, h } = maat;
    let doel = it.route && { ...it.route };
    const id = it.id;
    const omgeving = bgSVG(vak.bg, maat, 0) + vak.items.filter(d => d.id !== id).map(d => renderItem(d)).join('');
    bord.setAttribute('viewBox', `0 0 ${w} ${h}`);
    // Tijdens slepen hoeft alleen de stippellijn opnieuw te worden getekend.
    bord.innerHTML = omgeving + '<g></g><g></g>';
    const figuur = bord.lastElementChild, padlaag = figuur.previousElementSibling;
    let aanHetSlepen = false;
    const teken = (speel = true) => {
      const rit = doel && reis({ ...it, route: doel }, maat);
      const geldig = !!rit && Math.hypot(rit.dx, rit.dy) > 2;
      ok.disabled = weer.disabled = !geldig;
      const titel = tr(geldig ? 'strip.route.goed' : 'strip.route.kies');
      if (vraag.textContent !== titel) vraag.textContent = titel;
      const schaal = Math.min(bord.clientWidth / w, bord.clientHeight / h);
      const z = Math.min(1 / (schaal || 1), w / 70, h / 70);
      padlaag.innerHTML = geldig ? spoor(it, rit, z) : '';
      if (speel || !aanHetSlepen) figuur.innerHTML = geldig && speel ? renderItem({ ...it, route: doel }, { r: maat }) : renderItem(it);
      aanHetSlepen = !speel;
    };
    function zet(e, speel) {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(bord.getScreenCTM().inverse());
      if (p.x < 0 || p.y < 0 || p.x > w || p.y > h) return;
      doel = bestemming(it, maat, p.x / w, p.y / h, doel?.tempo);
      teken(speel);
    }
    bord.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      bord.setPointerCapture(e.pointerId); zet(e, false);
    };
    bord.onpointermove = e => { if (bord.hasPointerCapture(e.pointerId)) zet(e, false); };
    bord.onpointerup = e => { if (bord.hasPointerCapture(e.pointerId)) teken(); };
    bord.onpointercancel = () => teken();
    bord.onanimationend = e => { if (e.animationName === 'bestemming') e.target.classList.add('aangekomen'); };
    venster.onkeydown = e => {
      e.stopPropagation();
      const stap = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!stap) return;
      e.preventDefault();
      doel = bestemming(it, maat, (doel?.x ?? it.x / w) + stap[0] * .06, (doel?.y ?? it.y / h) + stap[1] * .06, doel?.tempo);
      teken();
    };
    weer.onclick = () => teken();
    ok.onclick = () => { venster.close(); klaar(doel); };
    venster.querySelector('.routeweg').onclick = () => venster.close();
    venster.onclose = () => {
      bord.replaceChildren();
      bord.onpointerdown = bord.onpointermove = bord.onpointerup = bord.onpointercancel = bord.onanimationend = null;
      ok.onclick = weer.onclick = venster.onkeydown = venster.onclose = null;
    };
    venster.showModal();
    teken();
  }

  return { bestemming, reis, onderweg, acties, pad, css, groep, spoor, kies };
})();
