/* Stripmaker – beweging en afspelen.
   Dit bestand weet wat er in een strip kan bewegen en in welke volgorde een vakje wordt afgespeeld.
   Het gebruikt niets van app.js, zodat het ook in Node te testen is (tools/test-anim.js).

   ANIM.beurten(vakje) -> de wolkjes en knalwoorden van een vakje in leesvolgorde, met wie er praat en
                          met welke stem: [{ id, soort: 'wolk' | 'tekst', tekst, wie, stem: { hoog, snel, zacht } }] */
(function () {
'use strict';

// ---------- leesvolgorde ----------
// Een strip lees je van boven naar beneden en in een rij van links naar rechts. Wolkjes die ongeveer
// even hoog staan horen bij dezelfde rij.
function leesvolgorde(items) {
  const lijst = items.slice().sort((a, b) => (a.y - b.y) || (a.x - b.x)), rijen = [];
  for (const it of lijst) {
    const rij = rijen[rijen.length - 1];
    if (rij && Math.abs(it.y - rij.y) < Math.min(it.h, rij.h) * 0.45) rij.items.push(it);
    else rijen.push({ y: it.y, h: it.h, items: [it] });
  }
  return rijen.flatMap(r => r.items.sort((a, b) => a.x - b.x));
}

// ---------- wie praat er ----------
// Het puntje van een wolkje wijst naar wie er praat: de persoon of het dier dat het dichtst bij het puntje staat.
function puntje(w) {
  if (!w.tail || w.kind === 'verteller') return null;
  const rx = w.w / 2 - 3, ry = w.h / 2 - 3;
  if (Math.hypot(w.tail.x / rx, w.tail.y / ry) <= 1.08) return null; // het puntje zit nog in het wolkje
  const a = (w.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [w.x + w.tail.x * c - w.tail.y * s, w.y + w.tail.x * s + w.tail.y * c];
}
function afstand(p, it) { // van een punt tot de rand van een ding (0 = erin)
  const dx = Math.max(Math.abs(p[0] - it.x) - it.w / 2, 0), dy = Math.max(Math.abs(p[1] - it.y) - it.h / 2, 0);
  return Math.hypot(dx, dy);
}
function spreker(w, items) {
  const p = puntje(w); if (!p) return null;
  let beste = null, bd = Infinity;
  for (const it of items) {
    if (it.type !== 'person' && it.type !== 'animal') continue;
    const d = afstand(p, it); if (d < bd && d <= Math.max(it.w, it.h) * 0.45) { bd = d; beste = it; }
  }
  return beste;
}

// ---------- stemmen ----------
// De computer heeft maar één stem per taal. Door hoger of lager te praten klinkt toch iedereen anders.
const DIERSTEM = { robot: 0.5, monster: 0.55, draak: 0.6, beer: 0.7, leeuw: 0.7, dino: 0.7, hond: 1.2, kat: 1.6, konijn: 1.7, pinguin: 1.5, uil: 1.1, vogel: 1.9, vis: 1.8, spook: 1.6, alien: 1.9 };
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function stemVan(wie) {
  if (!wie) return 1.15;
  if (wie.type === 'animal') return DIERSTEM[wie.kind] || 1.5;
  const voor = window.ART && wie.preset ? ART.PEOPLE.find(p => p.id === wie.preset) : null;
  const kind = voor ? voor.k < 1 : true, n = (hash(wie.preset || JSON.stringify(wie.p || {})) % 7) / 20; // 0 tot 0,3
  return kind ? 1.3 + n : 0.75 + n;
}
function stem(w, wie) {
  if (w.kind === 'verteller') return { hoog: 1, snel: 0.9, zacht: 1 };
  const hoog = stemVan(wie);
  if (w.kind === 'fluister') return { hoog, snel: 0.9, zacht: 0.45 };
  if (w.kind === 'roep') return { hoog, snel: 1.05, zacht: 1 };
  if (w.kind === 'denk') return { hoog, snel: 0.85, zacht: 0.8 };
  return { hoog, snel: 1, zacht: 1 };
}

function beurten(vakje) {
  const items = (vakje && vakje.items) || [];
  const praat = items.filter(it => (it.type === 'bubble' || it.type === 'text') && String(it.text || '').trim());
  return leesvolgorde(praat).map(it => {
    if (it.type === 'text') return { id: it.id, soort: 'tekst', tekst: it.text };
    const wie = spreker(it, items);
    return { id: it.id, soort: 'wolk', tekst: it.text, wie: wie ? wie.id : null, stem: stem(it, wie) };
  });
}

window.ANIM = { beurten, leesvolgorde, spreker };
})();
