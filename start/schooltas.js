// Eigen lijntekeningen voor de navigatie. De knop of link geeft het icoon zijn naam.
'use strict';
window.Schooltas = (() => {
  const lijnen = {
    tas: 'M8 6V5a4 3 0 0 1 8 0v1 M4 11Q4 6 9 6h6q5 0 5 5v8q0 3-3 3H7q-3 0-3-3Z M8 21v-6q0-2 2-2h4q2 0 2 2v6 M9 16h6 M11 9h2',
    news: 'M3 9h5l11-5v15L8 14H3Z M8 9v5l2 6H6l-2-6 M22 10v3',
    type: 'M3 7V4h12v3 M9 4v16 M6 20h6 M14 13a4 4 0 1 1 7 3v4 M21 16q-7-2-7 2t7 0',
    switch: 'M3 7h17l-5-5 M21 17H4l5 5',
    right: 'M4 12h16 M13 5l7 7-7 7',
    next: 'M9 5l7 7-7 7',
    home: 'M3 10l9-8 9 8v10q0 1-1 1h-5v-8H9v8H4q-1 0-1-1Z',
    star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
    bulb: 'M9 17h6c0-4 4-4 4-9a7 7 0 0 0-14 0c0 5 4 5 4 9Z M10 21h4 M12 17v-6l2-2 M12 11l-2-2',
    lock: 'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Z M7 10V7a5 5 0 0 1 10 0v3 M12 15v2',
    user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0',
    users: 'M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 21a7 7 0 0 1 14 0 M17 4q6 3 0 7 M19 15q3 1 3 6',
    volume: 'M2 9h4l6-5v16l-6-5H2Z M16 9q3 3 0 6 M19 5q6 7 0 14',
    mute: 'M2 9h4l6-5v16l-6-5H2Z M16 9l6 6 M16 15l6-6',
    back: 'M20 12H4 M11 5l-7 7 7 7',
    trophy: 'M6 3h12v5q0 7-6 7T6 8Z M6 5H2q0 7 5 7 M18 5h4q0 7-5 7 M12 15v5 M7 21h10',
    play: 'M6 3l14 9-14 9Z',
    shuffle: 'M3 6h2c6 0 8 12 13 12h3l-3 3 M18 15l3 3 M3 18h2q2 0 4-3 M14 9q2-3 4-3h3l-3-3 M18 9l3-3',
    check: 'M3 12l6 6L21 5',
    zap: 'M14 2 4 14h7l-1 8 10-13h-7Z',
    undo: 'M9 4 3 10l6 6 M3 10h12a5 5 0 0 1 0 10h-3',
    redo: 'M15 4l6 6-6 6 M21 10H9a5 5 0 0 0 0 10h3',
    more: 'M4 12h.2 M12 12h.2 M20 12h.2',
    map: 'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3Z M9 3v15 M15 6v15',
    paw: 'M6 16q6-12 12 0c3 7-3 5-6 4s-9 4-6-4Z M5 10a1.5 2 0 1 1-3 0 1.5 2 0 1 1 3 0 M10 5a1.5 2 0 1 1-3 0 1.5 2 0 1 1 3 0 M17 5a1.5 2 0 1 1-3 0 1.5 2 0 1 1 3 0 M22 10a1.5 2 0 1 1-3 0 1.5 2 0 1 1 3 0',
    box: 'M12 2l9 5v10l-9 5-9-5V7Z M3 7l9 5 9-5 M12 12v10 M8 5l9 5',
    speech: 'M4 16a10 9 0 1 1 5 4l-6 2Z M8 12h.1 M12 12h.1 M16 12h.1',
    pencil: 'M3 21l1-6L17 2l5 5L9 20Z M14 5l5 5 M4 15l5 5',
    read: 'M5 21v-5q-7-11 4-13 6 0 6 6l2 4h-3v4h-4v4 M20 6q4 5 0 10',
    grid: 'M3 3h18v18H3Z M12 3v18 M3 12h18',
    plus: 'M3 12h18 M12 3v18',
    share: 'M12 15V2l-5 5 M12 2l5 5 M4 12v8h16v-8',
    sparkles: 'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9Z M19 2v6 M16 5h6',
    cloud: 'M6 18a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8 M9 16l3 3 5-6',
  };
  function icoon(naam) {
    const breedte = naam === 'more' ? 4 : 2.2;
    return `<svg class="school-icoon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${breedte}" stroke-linecap="round" stroke-linejoin="round"><path d="${lijnen[naam]}"/></svg>`;
  }
  return { icoon };
})();
