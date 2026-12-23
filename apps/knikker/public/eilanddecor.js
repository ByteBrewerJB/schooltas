// Knikkerbaan – het decor van het Vulkaaneiland (fase 4): de kaart in de vulkaan, de sterrenbrug, de machinedraak met zijn
// 25 delen, de vijf kamers waar een bord in hangt, en de lucht achter de andere schermen. Alles zelf getekend (SVG).
// De onderdelen en ballen komen uit eilandteken.js. Klassen beginnen met e-; de beweging staat in eiland.css.
'use strict';
const EilandDecor = (() => {
  const T = typeof Teken !== 'undefined' ? Teken : require('./teken.js');
  const ET = typeof EilandTeken !== 'undefined' ? EilandTeken : require('./eilandteken.js');
  const WT = typeof WerkTeken !== 'undefined' ? WerkTeken : require('./werkteken.js');
  const { INK, f, lijn, vlak, rond, ei, ster5 } = T, { op, wolk, tandwiel, klinken, vlam, lava, KOPER, ROTS, BLIKSEM } = ET;
  const los = (s, extra) => (q => q.achter + q.voor)(ET.deel({ s, x: 0, y: 0, f: 1, ...ET.VOORBEELD[s], ...extra })); // een onderdeel als versiering
  const om = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const dobbel = z => () => (z = z * 16807 % 2147483647) / 2147483647;

  // ---------- de machinedraak: 900 x 640, kijkt naar links ----------
  const KO = '#e08a4a', KD = '#b4602c', KL = '#ffc793', GR = '#3ec9b0', GD = '#23917f', GO = '#ffcf3d';
  const poot = (x, y, c, d) => `${vlak(`M${x - 34} ${y - 100}Q${x - 40} ${y - 30} ${x - 30} ${y - 6}H${x + 34}Q${x + 46} ${y - 50} ${x + 40} ${y - 100}Z`, c)}${vlak(`M${x - 58} ${y + 14}Q${x - 60} ${y - 20} ${x - 22} ${y - 20}H${x + 30}Q${x + 46} ${y - 18} ${x + 44} ${y + 14}Z`, d)}${[-46, -24, -2].map(q => vlak(`M${x + q - 9} ${y + 14}q-5 -15 9 -16q14 1 9 16Z`, '#fff3dc', 2.6)).join('')}`;
  const ring = (x, y, rx, ry, h, c) => op(x, y, ei(0, 0, rx, ry, c, 3.6) + `<path d="M${-rx + 9} ${-ry * .35}Q${-rx * .5} ${-ry + 8} ${rx * .1} ${-ry + 7}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>` + klinken([[-rx + 12, ry * .35], [rx - 13, ry * .1], [0, ry - 11]]), 1, h);
  const punten = [[436, 268, -24], [496, 250, -8], [560, 252, 8], [620, 276, 26], [668, 324, 46]];
  // [laag, tekening]. De laag bepaalt wat voor wat staat: hoe lager, hoe verder weg.
  const DELEN = [
    [12, poot(392, 606, KO, GR)], [2, poot(330, 590, KD, GD)], [12, ei(622, 488, 82, 78, KO, 3.6) + lijn('M566 462Q588 428 628 426', 6, KL) + klinken([[570, 500], [676, 492], [622, 548]]) + poot(616, 606, KO, GR)], [2, poot(530, 592, KD, GD)], [5, vlak('M326 330Q376 246 520 256Q690 268 706 430Q706 566 520 572Q340 576 304 470Q292 390 326 330Z', KO, 3.8) + lijn('M352 330Q400 282 500 280', 9, KL) + klinken([[330, 372], [420, 292], [600, 300], [660, 360], [440, 540], [560, 544]])],
    [8, vlak('M304 466Q332 578 520 572Q604 570 656 528Q560 540 470 520Q370 506 304 466Z', GR, 3.6) + lijn('M392 508L382 548M462 522L456 566M532 530V570', 3.2, GD)], [6, rond(500, 404, 86, '#3a2440', 3.6) + `<circle cx="500" cy="404" r="86" fill="none" stroke="${INK}" stroke-width="17"/><circle cx="500" cy="404" r="86" fill="none" stroke="${GO}" stroke-width="10"/>`], [7, op(482, 422, tandwiel(46, 12, '#ffb52e', '#c98410'))], [7, op(540, 366, `<g class="e-terug">${tandwiel(27, 8, '#7fcdf2', '#2f86b4')}</g>`)], [4, vlak('M588 270V206H626V282Z', KD) + vlak('M578 196H636V212H578Z', GO) + `<g class="e-rook">${wolk(608, 172, 17, 0)}${wolk(626, 138, 13, 1)}</g>`],
    [4, ring(706, 470, 64, 58, 14, KO)], [3, ring(778, 492, 48, 44, -10, GR)], [2, ring(832, 458, 36, 34, -40, KO)], [1, vlak('M838 430Q846 396 828 372Q858 372 868 340Q884 372 906 380Q880 394 874 432Q860 446 838 430Z', GO, 3.6)], [4, punten.map(([x, y, h]) => op(x, y, vlak('M-26 14Q-16 -30 0 -50Q16 -30 26 14Z', GR, 3.4) + lijn('M-8 0Q-6 -18 0 -30', 4, '#b8f5e6'), 1, h)).join('')],
    [9, ring(330, 332, 66, 56, 40, KO)], [10, ring(290, 270, 57, 47, 42, GR)], [11, ring(258, 214, 50, 41, 40, KO)], [14, vlak('M292 128Q294 66 226 58Q170 54 142 98Q66 100 46 134Q34 168 84 180L250 194Q292 184 292 128Z', KO, 3.8) + lijn('M160 96Q184 72 222 72', 8, KL) + ei(74, 130, 7, 9, INK, 0) + ei(100, 122, 6, 8, INK, 0) + '<ellipse cx="222" cy="164" rx="16" ry="9" fill="#ff7a5c" opacity=".7"/>' + klinken([[262, 92], [274, 150]])], [13, `<g class="e-kaak">${vlak('M70 172Q76 218 140 222L232 216Q264 208 262 180Z', KD, 3.6)}${[100, 128, 156].map(x => vlak(`M${x - 9} 184L${x} 164L${x + 9} 184Z`, '#fff', 2.6)).join('')}</g>`],
    [13, vlak('M226 66Q232 14 280 -4Q284 38 264 78Z', GO, 3.6) + vlak('M258 82Q278 40 324 34Q318 76 286 104Z', GO, 3.6)], [15, `<g class="e-oogopen">${rond(196, 112, 25, '#fff', 3.4)}<circle cx="190" cy="114" r="12" fill="${INK}"/><circle cx="186" cy="109" r="4" fill="#fff"/></g><g class="e-oogdicht">${ei(196, 112, 25, 25, KD, 3.4)}${lijn('M174 116Q196 130 218 116', 4)}</g>`], [13, `<g class="e-vleugel">${vlak('M492 330L540 62Q640 18 770 36Q740 92 812 152Q756 176 778 256Q704 240 616 336Z', '#ff7a5c', 3.8)}${lijn('M540 62Q650 60 812 152M540 62Q640 120 778 256M540 62Q560 180 616 336', 4, '#c94a3d')}${lijn('M492 330L540 62L770 36', 17)}${lijn('M492 330L540 62L770 36', 9, GO)}${vlak('M650 150l42 6l-8 40l-40 -8Z', '#ffd79b', 3)}${lijn('M656 160l26 24M680 164l-28 14', 2.4, '#a8662c')}${rond(540, 62, 14, '#dfe4f7', 3.2)}${rond(492, 330, 17, '#dfe4f7', 3.2)}</g>`], [0, `<g class="e-vleugel e-ver">${vlak('M462 330L424 70Q500 0 600 -20Q590 40 650 84Q610 110 640 180Q560 200 540 330Z', '#cf5247', 3.8)}${lijn('M462 330L424 70L600 -20', 16)}${lijn('M462 330L424 70L600 -20', 8, '#d9a522')}${rond(424, 70, 12, '#c6cdec', 3)}</g>`], [10, rond(372, 420, 45, '#3a2440', 3.6) + `<circle cx="372" cy="420" r="45" fill="none" stroke="${INK}" stroke-width="15"/><circle cx="372" cy="420" r="45" fill="none" stroke="${GO}" stroke-width="8"/><g class="e-hartje">${op(372, 422, ET.BOL.hart, .98)}</g>`],
  ];
  const KOPGROEP = new Set([16, 17, 18, 19, 20, 21]); // nek 2 en 3, kop, kaak, hoorns, oog: die bewegen samen
  // heb = hoeveel delen je hebt; stand 'e-op' of 'e-dut'; leeg = laat het hart weg (dat komt nog)
  function draak(heb = 25, { stand = 'e-op', zonderHart = false, mist = true } = {}) {
    const orde = DELEN.map((d, i) => [i, d]).sort((a, b) => a[1][0] - b[1][0]);
    const deel = ([i, d]) => (i >= heb && !mist ? '' : `<g class="e-deel${i >= heb ? ' e-mist' : ''}" data-deel="${i}">${zonderHart && i === 24 ? d[1].replace(/<g class="e-hartje">[\s\S]*$/, '') : d[1]}</g>`); // i18n-ok
    const laag = (van, tot) => orde.filter(([i, d]) => d[0] >= van && d[0] <= tot && !KOPGROEP.has(i)).map(deel).join(''), kop = orde.filter(([i]) => KOPGROEP.has(i)).map(deel).join('');
    return `<g class="e-draak ${stand}">${laag(0, 9)}<g class="e-kopgroep">${kop}<g class="e-brul"><path d="M52 178Q-60 120 -190 150Q-120 176 -230 210Q-130 220 -170 262Q-40 262 66 200Z" fill="#ff7a2b" ${om}/><path d="M54 184Q-30 150 -110 176Q-60 192 -110 218Q-30 226 62 198Z" fill="#ffe14d"/></g></g>${laag(10, 15)}</g>`;
  }
  const VAK = [[320, 498, 130], [258, 482, 130], [509, 402, 226], [458, 484, 130], [293, 203, 421], [296, 335, 368], [406, 310, 188], [420, 359, 131], [499, 324, 89], [522, 116, 174], [622, 386, 168], [715, 429, 126], [775, 401, 115], [810, 332, 115], [384, 102, 346], [235, 237, 189], [208, 188, 164], [185, 141, 145], [36, -6, 264], [62, 89, 208], [213, -12, 124], [163, 79, 66], [467, 12, 353], [348, -28, 366], [319, 367, 106]]; // waar elk deel zit, voor het losse plaatje: links, boven, breedte
  const deelIcoon = i => { const [x, y, b] = VAK[i]; return `<svg class="ding" viewBox="${x} ${y} ${b} ${b}" aria-hidden="true"><g class="e-draak e-op">${DELEN[i][1]}</g></svg>`; };
  // In opdracht 75 slaapt hij op het bord. Het gat voor zijn hart zit precies op (x, y).
  const opBord = s => `<g transform="translate(${f(s.x - 372 * .72)} ${f(s.y - 420 * .72)}) scale(.72)">${draak(25, { stand: 'e-dut', zonderHart: true })}</g>`;

  // ---------- groen, palmen, lucht en zee ----------
  const palm = (h, c = '#2fa36b') => `<path d="M-9 0Q-16 ${-h * .5} 6 ${-h}L18 ${-h + 4}Q2 ${-h * .5} 13 0Z" fill="#b5713d" ${om}/>${[[-150, 1], [-190, .9], [-30, 1], [10, .9], [-90, .8]].map(([a, s]) => `<path transform="translate(12 ${-h}) rotate(${a}) scale(${s})" d="M0 0Q40 -34 96 6Q60 -4 52 12Q36 -2 28 14Q14 2 0 0Z" fill="${c}" ${om}/>`).join('')}${rond(6, -h + 8, 8, '#8a4f24', 3)}${rond(20, -h + 10, 8, '#a8662c', 3)}`;
  const struik = (x, y, s, c, d) => op(x, y, `<path d="M-90 0Q-100 -44 -62 -48Q-50 -84 -10 -74Q26 -96 48 -62Q92 -58 88 0Z" fill="${c}" ${om}/><path d="M-60 -20q18 -14 34 0M6 -34q18 -14 36 2" fill="none" stroke="${d}" stroke-width="7" stroke-linecap="round"/>`, s);
  const wolkje = (x, y, s, c = '#ffc7a8') => op(x, y, `<path d="M-110 20Q-116 -14 -72 -16Q-60 -54 -12 -44Q26 -70 56 -36Q110 -40 110 0Q112 20 90 20Z" fill="${c}" opacity=".85"/>`, s);
  const zee = (y, x1, x2, onder) => { let s = `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="${onder - y}" fill="#1f8fa8"/>`; const r = dobbel(71); for (let i = 0; i < 46; i++) { const q = y + 14 + r() * (onder - y - 20) ** .96, g = 24 + r() * 60; s += `<path class="e-deining" style="animation-delay:${f(-r() * 6)}s" d="M${f(x1 + r() * (x2 - x1))} ${f(q)}q${f(g / 4)} -9 ${f(g / 2)} 0t${f(g / 2)} 0" fill="none" stroke="${i % 3 ? '#4cc3e8' : '#ffc08a'}" stroke-width="5" stroke-linecap="round" opacity=".7"/>`; } return s; };
  const zon = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 1.7}" fill="#ffd98a" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r * 1.3}" fill="#ffd98a" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff0b0"/>`;

  // ---------- de vulkaan van binnen: de kaart (1000 x 640) ----------
  const GROT = {
    water: { x1: 74, x2: 482, y1: 452, y2: 604, c: ['#7fdcec', '#2f9fc0'] }, smelt: { x1: 518, x2: 926, y1: 452, y2: 604, c: ['#ffb27a', '#d9573f'] },
    stoom: { x1: 516, x2: 852, y1: 270, y2: 422, c: ['#ffe0b0', '#d99a5a'] }, bliksem: { x1: 148, x2: 484, y1: 270, y2: 422, c: ['#8f7be0', '#4a3a96'] }, nest: { x1: 336, x2: 664, y1: 92, y2: 242, c: ['#ffe39a', '#ef9a4a'] },
  };
  const grot = (g, i) => { const { x1, x2, y1, y2 } = g, r = 38; return `<path d="M${x1 + r} ${y1 + 4}Q${(x1 + x2) / 2} ${y1 - 12} ${x2 - r} ${y1 + 5}Q${x2} ${y1 + 8} ${x2 - 2} ${y1 + r + 12}Q${x2 + 7} ${(y1 + y2) / 2 + 14} ${x2} ${y2 - r}Q${x2 - 2} ${y2} ${x2 - r} ${y2}H${x1 + r}Q${x1 + 2} ${y2} ${x1} ${y2 - r}Q${x1 - 7} ${(y1 + y2) / 2} ${x1 + 3} ${y1 + r}Q${x1 + 4} ${y1 + 6} ${x1 + r} ${y1 + 4}Z" ${i}/>`; };
  // heb = hoeveel delen de draak al heeft: dat zie je in zijn nest
  function kaart(heb = 0) {
    const berg = 'M4 622Q56 566 84 474Q112 384 146 338Q176 268 262 238Q300 190 316 118Q330 78 372 76H628Q670 78 684 118Q700 190 738 238Q824 268 854 338Q888 384 916 474Q944 566 996 622Z';
    const stenen = (() => { const r = dobbel(9); let s = ''; for (let i = 0; i < 40; i++) { const y = 110 + r() * 480, b = 170 + (y - 90) * .62, x = 500 + (r() * 2 - 1) * b; s += `<path d="M${f(x)} ${f(y)}q14 -10 26 0" fill="none" stroke="#8d5a74" stroke-width="5" stroke-linecap="round"/>`; } return s; })();
    const lavas = `<path d="M322 128Q290 190 268 216T216 268M690 150Q724 212 760 236T806 262M112 408Q96 452 84 486M892 410Q910 470 926 498" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round"/><path d="M322 128Q290 190 268 216T216 268M690 150Q724 212 760 236T806 262M112 408Q96 452 84 486M892 410Q910 470 926 498" fill="none" stroke="#ff7a2b" stroke-width="13" stroke-linecap="round"/><path class="e-lavaloop" d="M322 128Q290 190 268 216T216 268M690 150Q724 212 760 236T806 262M112 408Q96 452 84 486M892 410Q910 470 926 498" fill="none" stroke="#ffe14d" stroke-width="5" stroke-linecap="round" stroke-dasharray="14 30"/>`;
    // de weg van 51 naar 75: een glazen buis van grot naar grot
    const weg = 'M110 562H440Q500 562 556 562H872Q962 552 938 470Q916 390 812 380H556Q500 380 444 380H190Q100 372 128 296Q160 214 372 200H628';
    const gd = Object.entries(GROT).map(([n, g]) => `<linearGradient id="vk-${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g.c[0]}"/><stop offset="1" stop-color="${g.c[1]}"/></linearGradient>`).join('');
    const spul = {
      water: op(98, 470, los('kraan'), .42) + ET.straal(105, 482, 592) + op(422, 520, los('rad'), .42) + op(300, 516, los('bak'), .5),
      smelt: op(592, 520, los('gietoven', { m: 'goud' }), .46) + op(868, 524, los('niesdraakje'), .5) + `<g transform="translate(700 588) scale(.6)">${lava(-90, 150, -4, 30, 40)}</g>`,
      stoom: op(582, 336, los('ketel'), .5) + op(784, 326, los('fluit'), .46) + op(690, 322, los('mandje'), .38),
      bliksem: op(214, 332, los('dynamo'), .5) + op(420, 330, los('samenslot'), .44) + `<g class="e-flits">${vlak(BLIKSEM, '#ffe14d', 3, 'transform="translate(296 316) scale(.8)"')}${vlak(BLIKSEM, '#ffe14d', 3, 'transform="translate(346 306) rotate(16) scale(.6)"')}</g>`,
      nest: op(424, 80, draak(heb), .2) + op(618, 170, los('tandwielen'), .5),
    };
    return `<svg viewBox="0 0 1000 640" aria-hidden="true"><defs>${gd}<linearGradient id="vkBerg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4f63"/><stop offset="1" stop-color="#4a2c4b"/></linearGradient></defs>
      <g class="e-krater">${wolk(440, 44, 30, 0)}${wolk(520, 22, 40, 1)}${wolk(600, 50, 26, 2)}</g>${op(80, 612, palm(120), .8)}${op(942, 610, palm(140, '#25895a'), .8)}
      <path d="${berg}" fill="url(#vkBerg)" ${om}/><path d="M372 76H628Q660 78 674 104Q500 128 326 104Q340 78 372 76Z" fill="#ff7a2b" ${om}/><path d="M352 92Q500 112 648 92" fill="none" stroke="#ffe14d" stroke-width="6" stroke-linecap="round"/>${stenen}${lavas}
      <path d="M500 236V612" stroke="${INK}" stroke-width="28"/><path d="M500 236V612" stroke="#ff7a2b" stroke-width="20"/><path class="e-lavaloop" d="M500 612V236" stroke="#ffe14d" stroke-width="7" stroke-dasharray="18 26" stroke-linecap="round"/>
      ${Object.entries(GROT).map(([n, g]) => grot(g, `fill="url(#vk-${n})" ${om}`) + `<g class="e-grotspul">${spul[n]}</g>`).join('')}
      <path d="${weg}" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><path d="${weg}" fill="none" stroke="#ffe7c7" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="${weg}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" transform="translate(0 -3)" opacity=".9"/>
      ${struik(36, 634, .5, '#2fa36b', '#8fe0a6')}${struik(964, 636, .55, '#25895a', '#7fd29a')}${struik(500, 640, .46, '#2fa36b', '#8fe0a6')}</svg>`;
  }
  // Waar de knikkers liggen, in procenten van de kaart. De weg slingert: heen, omhoog, terug, omhoog, heen.
  function plek(i) {
    const rij = Math.floor(i / 5), j = i % 5;
    if (rij === 0) return [118 + j * 80, 558]; if (rij === 1) return [562 + j * 80, 558];
    if (rij === 2) return [816 - j * 65, 376]; if (rij === 3) return [448 - j * 65, 376];
    return [370 + j * 65, 196];
  }

  // Buitenkant van de vulkaan, voor bij de brug
  const buiten = `<path d="M-60 0Q40 -60 90 -190Q150 -330 260 -430Q300 -470 310 -520H470Q486 -470 530 -424Q640 -320 700 -180Q750 -60 860 0Z" fill="#7a4760" ${om}/><path d="M470 -520Q486 -470 530 -424Q640 -320 700 -180Q750 -60 860 0H560Q600 -240 430 -400Q440 -470 420 -520Z" fill="#542f50" opacity=".75"/><path d="M302 -522Q390 -494 478 -522Q474 -546 390 -546T302 -522Z" fill="#ff7a2b" ${om}/><path d="M340 -510Q350 -430 300 -370T260 -230M430 -508Q440 -420 470 -360" fill="none" stroke="${INK}" stroke-width="32" stroke-linecap="round"/><path d="M340 -510Q350 -430 300 -370T260 -230M430 -508Q440 -420 470 -360" fill="none" stroke="#ff7a2b" stroke-width="23" stroke-linecap="round"/><path class="e-lavaloop" d="M340 -510Q350 -430 300 -370T260 -230M430 -508Q440 -420 470 -360" fill="none" stroke="#ffe14d" stroke-width="8" stroke-linecap="round" stroke-dasharray="20 36"/>
    ${[[420, -230], [560, -150], [330, -110], [640, -60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="25" fill="#ffe08a" ${om}/><path d="M${x - 25} ${y}h50M${x} ${y - 25}v50" stroke="${INK}" stroke-width="4"/>`).join('')}${op(500, -330, lijn('M0 0H70Q90 0 90 -20V-70', 32) + lijn('M0 0H70Q90 0 90 -20V-70', 22, KOPER.voor) + vlak('M72 -92H108V-74H72Z', KOPER.boven) + wolk(92, -112, 22, 1))}${wolk(360, -600, 44, 0)}${wolk(440, -650, 58, 1)}${wolk(400, -720, 40, 2)}
    <path d="M60 0V-92Q60 -132 110 -132T160 -92V0Z" fill="#2c1a33" ${om}/><g class="e-poortdeur"><path d="M66 0V-90Q66 -126 110 -126T154 -90V0Z" fill="#c98a50" ${om}/><path d="M88 -122V0M110 -126V0M132 -122V0" stroke="#8a5426" stroke-width="5"/>${op(110, -58, los('samenslot', { ks: [2, 2] }), .5)}</g>`;

  // De brug heeft 75 planken: elke ster is er een. n = hoeveel er al liggen; de bever staat op de laatste.
  const PLANKEN = 75, BRUG = { x1: 300, x2: 1095 }, hangt = t => 610 + 74 * Math.sin(Math.PI * t), brugX = t => BRUG.x1 + (BRUG.x2 - BRUG.x1) * t;
  const brugPlek = n => { const t = Math.min(.985, Math.max(0, (n - 1.5) / PLANKEN)); return [brugX(t), hangt(t) + 2]; };
  function brug(n) {
    const x = brugX, y = hangt, ligt = i => (i < n ? ' e-ligt' : '');
    const touw = d => { let p = ''; for (let i = 0; i <= 40; i++) p += `${i ? 'L' : 'M'}${f(x(i / 40))} ${f(y(i / 40) + d)}`; return p; };
    const planken = Array.from({ length: PLANKEN }, (_, i) => { const t = (i + .5) / PLANKEN; return `<path class="e-plank${i % 5 === 4 ? ' e-vijfde' : ''}${ligt(i)}" d="M${f(x(t) - 4)} ${f(y(t) - 13)}h8.500l-5 30h-8.500Z"/>`; }).join('');
    const lampen = Array.from({ length: 15 }, (_, i) => { const t = (i * 5 + 4.5) / PLANKEN; return `<g transform="translate(${f(x(t))} ${f(y(t) - 74)})"><path d="M0 0V60" stroke="${INK}" stroke-width="5"/><path class="e-lantaarn${ligt(i * 5 + 4)}" data-plank="${i * 5 + 4}" d="${ster5(0, -8, 17, 8)}"/></g>`; }).join('');
    const [bx, by] = brugPlek(n);
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="brLucht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a8a"/><stop offset=".45" stop-color="#d9607a"/><stop offset=".8" stop-color="#ffb27a"/></linearGradient></defs>
      <rect x="-800" y="-600" width="3200" height="2100" fill="url(#brLucht)"/>${zon(760, 560, 92)}${wolkje(420, 240, 1.3, '#e98a8f')}${wolkje(880, 150, 1, '#b7648f')}${wolkje(150, 120, .8, '#a4588f')}${zee(640, -800, 2400, 1500)}<path d="M700 652h120M680 676h160M710 700h100" stroke="#fff0b0" stroke-width="9" stroke-linecap="round" opacity=".7"/>
      <g class="${n >= PLANKEN ? 'e-brugopen' : ''}">${op(1010, 690, buiten, .92)}</g><path d="M980 900Q960 740 1040 690Q1260 660 1700 690V1500H980Z" fill="#e9b872" ${om}/>${op(1470, 720, palm(210), 1.1)}${op(1190, 760, palm(130, '#25895a'), .9)}${struik(1330, 860, 1.2, '#2fa36b', '#8fe0a6')}${struik(1560, 890, 1.5, '#25895a', '#7fd29a')}
      <path d="M-800 1500V640Q-60 560 120 590Q260 590 330 625Q380 690 330 780Q300 880 340 1500Z" fill="#6fbf5f" ${om}/><path d="M334 640Q376 700 330 780Q300 880 340 1500H120Q170 800 334 640Z" fill="#a8764a" ${om}/>${op(70, 610, `<path d="M-14 0V-50H14V0Z" fill="#8a5426" ${om}/><path d="M-110 -40L0 -190L110 -40Z" fill="#2f8a5c" ${om}/><path d="M-90 -110L0 -260L90 -110Z" fill="#38a06b" ${om}/><path d="M-64 -190L0 -310L64 -190Z" fill="#43b57a" ${om}/>`, .95)}${op(-60, 660, `<path d="M-14 0V-50H14V0Z" fill="#8a5426" ${om}/><path d="M-110 -40L0 -190L110 -40Z" fill="#23764c" ${om}/><path d="M-90 -110L0 -260L90 -110Z" fill="#2a8757" ${om}/>`, 1.1)}
      <path d="${touw(26)}" fill="none" stroke="${INK}" stroke-width="7"/><path d="${touw(26)}" fill="none" stroke="#e9b872" stroke-width="3"/>${planken}${lampen}<path d="${touw(-42)}" fill="none" stroke="${INK}" stroke-width="6"/><path d="${touw(-42)}" fill="none" stroke="#e9b872" stroke-width="2.600"/>${vlak('M286 540H304V650H286Z', '#a8662c')}${vlak('M1088 540H1106V650H1088Z', '#a8662c')}
      <g class="e-loper2" style="transform:translate(${f(bx)}px,${f(by)}px)"><g transform="scale(.74)">${WT.bever(n >= PLANKEN ? 'blij' : 'kijk')}</g></g></svg>`;
  }

  // ---------- het bord: een muur van zandsteen met rotstekeningen, in een koperen lijst, midden in een kamer van de vulkaan ----------
  // zand: de muur, val: wat er langs de zijkant naar beneden stroomt, rots: de grot erachter, brok: de rotsen en hun lichtje
  const KAMER = {
    water: { zand: ['#edf8ef', '#d2ecdf', '#abd6cb'], voeg: '#6fb3a6', teken: '#2f8a86', val: ['#3fb7dc', '#d3f6ff'], rots: ['#122a3a', '#1f4c5a', '#2f8088'], brok: ['#2d5f6a', '#6fb0b5'], ver: ['#234d59', '#4f8f97'], vloer: '#1b3d49', gloed: '#7fe6ff' },
    smelt: { zand: ['#ffe9c9', '#fbcf9d', '#f2b27d'], voeg: '#d99a5e', teken: '#c4692f', val: ['#ff7a2b', '#ffe14d'], rots: ['#2c1a33', '#4f2d4a', '#a8483f'], brok: ['#5d3a58', '#8d5a7c'], ver: ['#4a2c4b', '#7a4a6c'], vloer: '#3d2340', gloed: '#ffb52e' },
    stoom: { zand: ['#fff5df', '#f8dfb6', '#e6be8c'], voeg: '#cf9a62', teken: '#a8602c', val: null, rots: ['#33222b', '#5a3a3a', '#9a6246'], brok: ['#6b4a48', '#a47a6c'], ver: ['#553a3c', '#86605a'], vloer: '#452c30', gloed: '#ffcf7a' },
    bliksem: { zand: ['#f1ecff', '#d9cef6', '#b9a8e4'], voeg: '#9a86cf', teken: '#6a4fb8', val: null, rots: ['#150f38', '#2c2163', '#573d9a'], brok: ['#3f3180', '#7f6bd0'], ver: ['#30256a', '#5f4db0'], vloer: '#231a52', gloed: '#d9b8ff' },
    nest: { zand: ['#fff3cf', '#fbdfa4', '#f0c07c'], voeg: '#d9a45a', teken: '#b8762a', val: ['#ffb52e', '#fff3a8'], rots: ['#2f1c2c', '#5c3440', '#b8623a'], brok: ['#65404f', '#9d6a70'], ver: ['#4f3040', '#80545c'], vloer: '#40262f', gloed: '#ffd23f' },
  };
  const rotstekening = {
    bever: '<path d="M-60 40Q-64 -10 -30 -14Q-36 -56 2 -58T40 -14Q62 0 50 40M50 26Q90 40 100 12Q80 -2 52 12M-14 -34v1M18 -34v1M-10 -16q12 10 24 0M2 -12v12M-60 40H50"/><path d="M-34 -50Q0 -86 38 -50"/>',
    draak: '<path d="M-120 20Q-90 -30 -40 -20Q0 -80 60 -60Q40 -30 60 -10Q110 0 130 40Q90 20 60 36Q0 60 -50 30Q-80 50 -120 20M-100 6v1M-10 -30L10 -110L70 -120L60 -60M-150 10l-34 -12M-150 24l-38 6M-20 40v40M40 40v40"/>',
    wiel: '<circle r="44"/><circle r="12"/><path d="M0 -44v-18M31 -31l13 -13M44 0h18M31 31l13 13M0 44v18M-31 31l-13 13M-44 0h-18M-31 -31l-13 -13"/>',
    zon: '<path d="M0 0a10 10 0 0 1 20 0a22 22 0 0 1 -44 0a36 36 0 0 1 72 0a50 50 0 0 1 -100 0"/><path d="M-70 -20l-22 -8M-50 -58l-14 -20M0 -72v-24M50 -58l16 -18M70 -18l24 -6"/>',
    knikkers: '<circle cx="-70" cy="0" r="15"/><circle cx="-20" cy="14" r="15"/><circle cx="36" cy="32" r="15"/><path d="M-110 10L90 70"/>',
    golf: '<path d="M-110 0q28 -34 55 0t55 0t55 0t55 0M-110 34q28 -34 55 0t55 0t55 0t55 0"/><path d="M-20 -70q30 -26 62 0q-32 28 -62 0l-26 -18v36ZM22 -74v1"/>',
    vlam: '<path d="M0 60Q-62 40 -44 -16Q-34 10 -20 6Q-34 -50 10 -92Q4 -44 30 -34Q62 8 44 36Q30 56 0 60Q-22 40 0 8Q24 40 0 60"/>',
    flits: '<path d="M20 -84L-34 12H0L-18 84L40 -18H4ZM-86 -20l-30 -10M-80 24l-34 12M84 -30l30 -12M82 20l34 10"/>',
  };
  const TEKENS = { water: ['golf', 'bever', 'golf'], smelt: ['draak', 'vlam', 'bever'], stoom: ['wiel', 'bever', 'vlam'], bliksem: ['flits', 'wiel', 'draak'], nest: ['draak', 'zon', 'bever'] };
  const kristal = (x, y, s, h, c, d) => op(x, y, `<path d="M-50 0L-62 -150L-10 -260L44 -160L54 0Z" fill="${c}" ${om}/><path d="M-62 -150L-16 -130L44 -160M-16 -130L-10 0" fill="none" stroke="${d}" stroke-width="7" stroke-linecap="round"/>`, s, h);
  const munten = (x, y, s) => op(x, y, `<path d="M-190 60Q-150 -40 -70 -50Q0 -110 80 -50Q160 -30 190 60Z" fill="#ffc928" ${om}/>${[[-90, 0], [-20, -44], [50, -10], [110, 24], [-40, 26], [-140, 36], [20, 36]].map(([a, b], i) => `<ellipse cx="${a}" cy="${b}" rx="27" ry="20" transform="rotate(${i * 23 % 40 - 20} ${a} ${b})" fill="${i % 2 ? '#ffe37a' : '#ffd23f'}" ${om}/>`).join('')}`, s);
  function bord(eiland, kamer) {
    const [B, H] = eiland === 2 ? [2400, 1500] : [1600, 1000], C = KAMER[kamer] || KAMER.nest, r = dobbel(B + 31), GR2 = H - 40, U = 4200, id = kamer + eiland;
    let blokken = ''; for (let y = 0, i = 0; y < H; y += 125, i++) { blokken += `M0 ${y}H${B}`; for (let x = (i % 2) * 110 + 60; x < B; x += 220) blokken += `M${f(x + r() * 30)} ${y}v125`; }
    const [t1, t2, t3] = TEKENS[kamer] || TEKENS.nest;
    const teken = eiland === 2 ? [['bever', 260, 980, 1.3], ['draak', 1180, 760, 1.5], ['wiel', 1720, 200, 1.4], ['zon', 2230, 180, 1.2], ['knikkers', 780, 1330, 1.3], ['wiel', 90, 560, 1], ['bever', 1560, 1330, 1]] : [[t1, 1330, 190, 1.2], ['zon', 760, 170, 1.1], [t3, 1420, 830, 1.2], [t2, 100, 610, 1], ['knikkers', 700, 640, 1.1]];
    const val = (x, b) => `<path d="M${x} -1600Q${x + 40} -600 ${x - 10} 200T${x + 20} ${H + 300}H${x + b}Q${x + b - 30} 700 ${x + b + 14} 200T${x + b} -1600Z" fill="${C.val[0]}" ${om}/><path class="e-lavaloop" d="M${f(x + b * .35)} -1500Q${f(x + b * .5)} -600 ${f(x + b * .3)} 200T${f(x + b * .4)} ${H + 200}M${f(x + b * .7)} -1300Q${f(x + b * .8)} -500 ${f(x + b * .66)} 260T${f(x + b * .7)} ${H + 200}" fill="none" stroke="${C.val[1]}" stroke-width="13" stroke-linecap="round" stroke-dasharray="70 120"/>`;
    const pijp = (x, b, y) => `<path d="M${x} -1600V${H + 300}" stroke="${INK}" stroke-width="${b + 9}"/><path d="M${x} -1600V${H + 300}" stroke="${KOPER.voor}" stroke-width="${b}"/><path d="M${x - b * .24} -1600V${H + 300}" stroke="${KOPER.licht}" stroke-width="${f(b * .12)}" opacity=".8"/>${[-300, 120, 540, 960].map(q => vlak(`M${x - b * .68} ${q + y}h${f(b * 1.36)}v34h${f(-b * 1.36)}Z`, KOPER.boven, 4)).join('')}`;
    const zij = C.val ? val(-330, 110) + val(B + 190, 130) + val(B + 780, 150) + val(-1000, 140) + (kamer === 'nest' ? munten(-190, H + 50, 1.3) + munten(B + 210, H + 60, 1.5) : '')
      : kamer === 'stoom' ? pijp(-150, 74, 0) + pijp(-290, 110, 90) + pijp(B + 150, 96, 60) + pijp(B + 330, 62, 0) + pijp(-820, 130, 40) + pijp(B + 900, 130, 90) + wolk(-150, 60, 52, 0) + wolk(-330, 420, 62, 1) + wolk(B + 170, 210, 58, 2) + wolk(B + 320, 620, 50, 3)
        : kristal(-190, H + 60, 1.6, -9, '#9a7bff', '#dccbff') + kristal(-330, H + 80, 2.3, 7, '#6a4fd0', '#b9a4ff') + kristal(B + 170, H + 60, 1.9, 10, '#a98cff', '#e6daff') + kristal(B + 350, H + 80, 2.6, -6, '#6a4fd0', '#b9a4ff') + kristal(-220, -40, 1.5, 184, '#7f63e6', '#cdbcff') + kristal(B + 260, -40, 1.9, 172, '#7f63e6', '#cdbcff') + `<g class="e-flits">${[[-150, 330, 2.6, 8], [B + 170, 260, 3, -10], [B + 380, 560, 2.2, 14], [-360, 620, 2.4, -8]].map(([x, y, s, h]) => op(x, y, vlak(BLIKSEM, '#ffe14d', 2), s, h)).join('')}</g>`; // i18n-ok
    const rots = (x, y, s, [k, d]) => op(x, y, `<path d="M-160 90Q-180 -20 -90 -60Q-40 -130 50 -90Q160 -80 160 90Z" fill="${k}" ${om}/><path d="M-110 10Q-100 -30 -60 -40M0 -60Q40 -74 74 -50" fill="none" stroke="${d}" stroke-width="10" stroke-linecap="round"/>`, s);
    const liaan = (x, l) => `<path d="M${x} -900Q${x + 20} ${-900 + l * .5} ${x - 6} ${l - 200}" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M${x} -900Q${x + 20} ${-900 + l * .5} ${x - 6} ${l - 200}" fill="none" stroke="#2fa36b" stroke-width="8" stroke-linecap="round"/>${[.2, .4, .6, .8, 1].map((t, i) => `<path transform="translate(${x + 4} ${f(-900 + (l + 700) * t)}) rotate(${i % 2 ? 24 : 156})" d="M0 0Q22 -24 54 0Q22 22 0 0Z" fill="#43b57a" ${om}/>`).join('')}`;
    const groen = kamer === 'bliksem' || kamer === 'stoom' ? '' : liaan(-90, 820) + liaan(B + 70, 1100) + liaan(B + 130, 640);
    const lampje = kamer === 'water' ? `<circle r="12" fill="#c9f6ff" stroke="${INK}" stroke-width="3"/><circle cx="-4" cy="-4" r="4" fill="#fff"/>` : kamer === 'bliksem' ? vlak(BLIKSEM, '#ffe14d', 4, 'transform="scale(.7)"') : `<g transform="translate(0 13)">${vlam(.5)}</g>`;
    return `<defs><linearGradient id="bdZand${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.zand[0]}"/><stop offset=".6" stop-color="${C.zand[1]}"/><stop offset="1" stop-color="${C.zand[2]}"/></linearGradient><linearGradient id="bdRots${id}" x1="0" y1="-900" x2="0" y2="${H + 700}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.rots[0]}"/><stop offset=".6" stop-color="${C.rots[1]}"/><stop offset="1" stop-color="${C.rots[2]}"/></linearGradient></defs>
      <rect x="${-U}" y="${-U}" width="${B + 2 * U}" height="${H + 2 * U}" fill="url(#bdRots${id})"/><path d="${Array.from({ length: 60 }, () => `M${f(-1500 + r() * (B + 3000))} ${f(-900 + r() * (H + 1800))}q30 -22 60 0`).join('')}" fill="none" stroke="${C.brok[0]}" stroke-width="10" stroke-linecap="round" opacity=".7"/>${zij}
      ${rots(-130, H + 20, 1.1, C.brok)}${rots(-420, H + 60, 1.7, C.ver)}${rots(B + 120, H + 30, 1.2, C.brok)}${rots(B + 470, H + 80, 1.9, C.ver)}<path d="M${-U} ${H + 130}H${B + U}V${H + U}H${-U}Z" fill="${C.vloer}"/>${groen}
      <rect x="-34" y="-34" width="${B + 68}" height="${H + 60}" rx="26" fill="#1c1024" opacity=".35" transform="translate(12 20)"/><rect x="-34" y="-34" width="${B + 68}" height="${H + 60}" rx="26" fill="${KOPER.donker}" ${om}/><rect x="-24" y="-24" width="${B + 48}" height="${H + 40}" rx="18" fill="${KOPER.voor}"/><path d="M-18 -18H${B + 18}" stroke="${KOPER.licht}" stroke-width="7" stroke-linecap="round" opacity=".8"/>
      <rect width="${B}" height="${H}" rx="6" fill="url(#bdZand${id})" ${om}/><path d="${blokken}" stroke="${C.voeg}" stroke-width="4" opacity=".28" fill="none"/><g fill="none" stroke="${C.teken}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".17">${teken.map(([n, x, y, s]) => op(x, y, rotstekening[n], s)).join('')}</g>
      <path d="M2 ${GR2}H${B - 2}V${H - 2}H2Z" fill="${ROTS.voor}"/><path d="M0 ${GR2}H${B}" stroke="${INK}" stroke-width="4"/><path d="M8 ${GR2 + 8}H${B - 8}" stroke="${ROTS.boven}" stroke-width="8"/>
      ${[[-8, -8], [B + 8, -8], [-8, H - 6], [B + 8, H - 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="54" fill="${C.gloed}" opacity=".28"/>${rond(x, y, 23, '#7a3f1c', 4)}${op(x, y, lampje)}`).join('')}`;
  }
  // De achtergrond achter de kaart, de draak en het boek
  const lucht = `<defs><linearGradient id="lcht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2f7c"/><stop offset=".45" stop-color="#cf5a78"/><stop offset=".74" stop-color="#ffb27a"/></linearGradient></defs><rect x="-1600" y="-400" width="4800" height="1400" fill="url(#lcht)"/>${zon(1260, 690, 120)}${wolkje(300, 210, 1.5, '#a4588f')}${wolkje(1120, 130, 1.2, '#b7648f')}${wolkje(760, 330, 1, '#e98a8f')}${zee(760, -1600, 3200, 1600)}<path d="M60 772Q160 700 260 730Q330 690 420 772Z" fill="#8d4a70"/><path d="M1380 770Q1450 720 1590 770Z" fill="#8d4a70"/>`;
  return { DELEN, KAMER, GROT, los, draak, opBord, deelIcoon, kaart, plek, brug, brugPlek, PLANKEN, bord, lucht };
})();
if (typeof module !== 'undefined') module.exports = EilandDecor;
