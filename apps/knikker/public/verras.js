// Knikkerbaan – "Verras me!": grappige machines voor wie in de ruimte even niets weet te bouwen. De knop met de dobbelsteen
// legt er een neer; het kind mag er alles aan veranderen. De meeste houden nooit op, dus kijken is ook leuk.
// tools/test-knikker.js speelt ze na: er moet steeds iets blijven gebeuren, en de server moet ze willen bewaren.
'use strict';
const Verras = (() => {
  const plank = (x1, y1, x2, y2) => ({ s: 'plank', x1, y1, x2, y2 }), bal = (b, x, y, meer) => ({ s: 'bal', b, x, y, ...meer });
  const ding = (s, x, y, h, meer) => ({ s, x, y, ...(h === undefined ? {} : { h }), ...meer });
  const rij = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
  return [
    { naam: 'koeienregen', wereld: 'maan', stukken: [ // koeien stuiteren over een rij scheetkussens, de egel kan het slapen vergeten
      ...rij(7, i => ding('kussen', 150 + i * 200, 885, [25, 12, 6, 0, -6, -12, -25][i])), ...rij(6, i => bal('koe', 200 + i * 210, 80 + (i % 2) * 90)),
      ding('egel', 1500, 960), ...rij(3, i => ding('bel', 410 + i * 420, 300, undefined, { k: 1 + i * 2 }))] },
    { naam: 'optocht', wereld: 'maan', stukken: [ // robotjes lopen van plank naar plank naar beneden, en onderaan is het feest
      ...rij(5, i => plank([20, 280, 540, 800, 1060][i], 240, [280, 540, 800, 1060, 1320][i], 240)), ...rij(5, i => plank([1580, 1320, 1060, 800, 540][i], 480, [1320, 1060, 800, 540, 280][i], 480)), ...rij(5, i => plank([20, 280, 540, 800, 1060][i], 720, [280, 540, 800, 1060, 1320][i], 720)),
      ...rij(5, i => bal('robot', 640 + i * 150, 210, { f: 1 })), ding('bel', 900, 420, undefined, { k: 2 }), ding('bel', 700, 660, undefined, { k: 4 }),
      ding('knop', 1584, 910, -90, { k: 1 }), ...rij(3, i => ding('vuurwerk', 260 + i * 320, 880, undefined, { k: 1 })), ding('lamp', 1500, 200, undefined, { k: 1 })] },
    { naam: 'dooi', wereld: 'ijs', stukken: [ // het licht gaat de hoek om en smelt één voor één wat er vastzit
      ding('laser', 90, 160, 0), ding('ijs', 420, 160, undefined, { b: 'koe' }), ding('ijs', 760, 160, undefined, { b: 'kogel' }), ding('spiegel', 1100, 160, 45), ding('ijs', 1100, 400, undefined, { b: 'robot' }),
      ding('spiegel', 1100, 660, -45), ding('vriend', 180, 684, undefined, { n: 6, b: 'ijs' }), ding('kussen', 420, 900, 12), ding('kussen', 760, 900, -12), ding('egel', 1380, 960), ding('veer', 1220, 890, -20), ding('bel', 420, 420, undefined, { k: 1 }), ding('bel', 760, 420, undefined, { k: 4 })] },
    { naam: 'pingpong', wereld: 'ijs', stukken: [ // ringen spelen pingpong op het gladde ijs, dwars door de belletjes
      ding('turbo', 90, 915, 0), ding('turbo', 1510, 915, 180), ding('turbo', 90, 455, 0), ding('turbo', 1510, 455, 180), ...rij(6, i => plank(20 + i * 260, 500, 280 + i * 260, 500)),
      bal('knikker', 100, 925), bal('stuiter', 1500, 925), bal('kogel', 100, 465), bal('koe', 1500, 455),
      ...rij(5, i => ding('bel', 400 + i * 200, 885, undefined, { k: i })), ...rij(5, i => ding('bel', 400 + i * 200, 425, undefined, { k: 5 - i }))] },
    { naam: 'bellenbad', wereld: 'blub', stukken: [ // iedereen gaat in bad, zweeft omhoog en valt er weer in
      ...rij(5, i => [bal(['koe', 'kogel', 'robot', 'knikker', 'stuiter'][i], 240 + i * 280, 420 + (i % 2) * 120), ding('bubbel', 240 + i * 280, 880), ding('cactus', 240 + i * 280, 110 + (i % 2) * 60)])] },
    { naam: 'valkuil', wereld: 'blub', stukken: [ // onderin de poort in, bovenin er weer uit: zo val je eindeloos
      ...rij(4, i => { const x = 260 + i * 360; return [ding('poort', x, 900, 0, { k: i }), ding('poort', x, 90, 180, { k: i }), bal(['knikker', 'koe', 'stuiter', 'kogel'][i], x, 300), ding('bel', x, 420 + (i % 2) * 120, undefined, { k: i }), ding('bel', x, 620 + (i % 2) * 100, undefined, { k: i + 2 })]; })] },
    { naam: 'rondjes', wereld: 'heelal', stukken: [ // alles draait om één planeet
      ding('planeet', 800, 500), ding('turbo', 800, 270, 0), ding('turbo', 800, 730, 180), bal('knikker', 800, 270), bal('koe', 800, 730),
      ding('turbo', 300, 200, 20), bal('stuiter', 300, 200), ding('turbo', 1300, 800, 200), bal('robot', 1300, 800), ding('vriend', 250, 700, undefined, { n: 16 }), ding('vriend', 1350, 330, undefined, { n: 17 })] },
    { naam: 'flipperkast', wereld: 'heelal', stukken: [ // niets valt, alles kaatst
      ding('turbo', 200, 850, -50), bal('stuiter', 200, 850), ding('turbo', 1400, 850, -130), bal('stuiter', 1400, 850), ding('turbo', 800, 850, -80), bal('knikker', 800, 850),
      ding('veer', 500, 300, 160), ding('veer', 1100, 300, 200), ding('kussen', 800, 180, 180), ding('kussen', 350, 600, 60), ding('kussen', 1250, 600, -60), ding('veer', 800, 660, 0),
      ...rij(6, i => ding('bel', 800 + 230 * Math.cos(i * Math.PI / 3), 430 + 150 * Math.sin(i * Math.PI / 3), undefined, { k: i })).map(b => ({ ...b, x: Math.round(b.x), y: Math.round(b.y) }))] },
  ];
})();
if (typeof module !== 'undefined') module.exports = Verras;
