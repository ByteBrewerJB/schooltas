/* Stripmaker – pakketten: de bibliotheek van spullen, achtergronden, houdingen en geluiden, per thema.
   Elk thema is één bestand in deze map dat Pakket({...}) aanroept (zie muziek.js voor een compleet voorbeeld
   en docs/apps/stripmaker.md, "Een pakket maken"). Een pakket kan:
     thema:          { id, n: 'Naam', e: '🥁' }               -> een knop in de kiezer
                     seizoen: { van: '12-06', tot: '01-06' }   -> (optioneel) de knop staat er alleen in die weken,
                                                                  vooraan; ieder jaar opnieuw, ook over nieuwjaar heen.
                     seizoen: { pasen: [-14, 1] }              -> of: dagen voor en na eerste paasdag
                                                                  De spullen blijven het hele jaar te vinden met zoeken.
     bestaand:       ['o:boom', 'a:hond', 'p:sam', 's:park'] -> wat er al is (spul, dier, persoon, achtergrond)
     spullen:        [{ id, n, vb, k, c, opts, svg }]          -> nieuwe spullen (zelfde vorm als ART.OBJECTS)
                     met tekst: { k, n, max } typt het kind zelf iets (zoals de naam op de verjaardagstaart)
     achtergronden:  [{ id, n, svg }]                          -> nieuwe achtergronden (400 x 300)
     houdingen:      { id: { n, aL, aR, lL, lR, vast } }       -> nieuwe houdingen voor personen
     geluiden:       { id: { n, e, d, f } }                    -> nieuwe geluiden (met SFX.bouw)
     themaGeluiden:  ['woef', ...]                             -> bestaande geluiden die bij dit thema horen
     klank:          { 'o:spul' | 'houding:x': id | (opt) => id } -> welk geluid de app voorstelt
                     { 's:achtergrond': id }                   -> achtergrondgeluid bij een achtergrond (amb)
     woorden:        { 'o:boom': 'bomen tak' }                 -> extra Nederlandse zoekwoorden (ook in andere pakketten);
                                                                  andere talen: "zoekwoorden" in locales/<taal>.json
   Id's van bestaande dingen veranderen nooit: oude strips moeten er altijd hetzelfde uitzien.
   Dit bestand werkt ook zonder ART (in het losse filmpje): dan tellen alleen de geluiden. */
(function () {
'use strict';
const THEMAS = [];
const WOORDEN = new Map(); // sleutel -> Set van woorden
const voegWoordenToe = (k, w) => { if (!WOORDEN.has(k)) WOORDEN.set(k, new Set()); for (const x of String(w).split(/[\s,]+/)) if (x) WOORDEN.get(k).add(norm(x)); };

function Pakket(def) {
  if (window.ART) ART.voegToe({ spullen: def.spullen, achtergronden: def.achtergronden, houdingen: def.houdingen });
  if (window.SFX) {
    for (const [id, g] of Object.entries(def.geluiden || {})) SFX.voegToe(id, g);
    for (const [k, v] of Object.entries(def.klank || {})) SFX.klankBij(k, v);
  }
  for (const [k, w] of Object.entries(def.woorden || {})) voegWoordenToe(k, w);
  if (def.thema) {
    const inhoud = [...(def.bestaand || []), ...(def.spullen || []).map(o => 'o:' + o.id), ...(def.achtergronden || []).map(s => 's:' + s.id)];
    const geluiden = [...(def.themaGeluiden || []), ...Object.keys(def.geluiden || {})];
    const t = THEMAS.find(x => x.id === def.thema.id);
    if (t) { t.inhoud.push(...inhoud); t.geluiden.push(...geluiden); }
    else THEMAS.push({ ...def.thema, inhoud, geluiden });
  }
}

// ---------- seizoenen ----------
// Eerste paasdag (Gregoriaanse kalender, "anonieme" rekenregel).
function pasen(j) {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const maand = Math.floor((h + l - 7 * m + 114) / 31), dag = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(j, maand - 1, dag);
}
const mmdd = d => String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// Is het seizoen van een thema nu (of op datum d)? Een thema zonder seizoen is er altijd.
function inSeizoen(t, d = new Date()) {
  const z = t.seizoen; if (!z) return true;
  if (z.pasen) {
    const dag = new Date(d.getFullYear(), d.getMonth(), d.getDate()), p = pasen(d.getFullYear());
    const verschil = Math.round((dag - p) / 864e5);
    return verschil >= z.pasen[0] && verschil <= z.pasen[1];
  }
  const nu = mmdd(d);
  return z.van <= z.tot ? nu >= z.van && nu <= z.tot : nu >= z.van || nu <= z.tot; // over nieuwjaar heen
}
// De thema's voor de kiezer: eerst wat nu in het seizoen is, dan de gewone; seizoenen buiten hun tijd niet.
const zichtbaar = (d = new Date()) => [...THEMAS.filter(t => t.seizoen && inSeizoen(t, d)), ...THEMAS.filter(t => !t.seizoen)];

// ---------- zoeken ----------
// Kleine letters, zonder accenten en leestekens: "Pinguïn!" -> "pinguin".
function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
// Hoeveel letters verschillen er (toevoegen, weghalen, veranderen, twee omgewisseld)?
function afstand(a, b) {
  const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[m][n];
}
// Hoe goed past één zoekwoord bij één woord? 0 = niet.
function past(q, w) {
  if (w === q) return 10;
  if (w.startsWith(q)) return q.length >= 2 ? 8 : 0;
  if (q.length >= 3 && w.includes(q)) return 6;
  if (q.length >= 4 && w.length >= 4) { // tikfoutjes: "drumsel", "gitar", "pingwin"
    const max = q.length >= 7 ? 2 : 1;
    if (afstand(q, w) <= max) return 5;
    if (q.length < w.length && afstand(q, w.slice(0, q.length)) <= max) return 4; // begin van een woord
  }
  return 0;
}
// items: [{ sleutel, naam }]. Geeft de items terug die passen, beste eerst.
function zoek(vraag, items) {
  const qs = norm(vraag).split(' ').filter(Boolean); if (!qs.length) return [];
  const uit = [];
  for (const it of items) {
    // it.naam is al in de taal van de gebruiker (I18N.ding); een taal kan extra zoekwoorden geven (I18N.zoekwoorden).
    const extra = window.I18N ? I18N.zoekwoorden(it.sleutel).split(/[\s,]+/).filter(Boolean).map(norm) : [];
    const woorden = [...norm(it.naam).split(' '), norm(it.naam).replace(/ /g, ''), ...(WOORDEN.get(it.sleutel) || []), ...extra];
    let score = 0, alle = true;
    for (const q of qs) { const b = Math.max(0, ...woorden.map(w => past(q, w))); if (!b) { alle = false; break; } score += b; }
    if (alle) uit.push({ it, score });
  }
  return uit.sort((a, b) => b.score - a.score || a.it.naam.localeCompare(b.it.naam)).map(x => x.it);
}

window.Pakket = Pakket;
window.Pakketten = { THEMAS, zichtbaar, inSeizoen, pasen, zoek, norm, afstand };
})();
