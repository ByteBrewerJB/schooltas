// Vertalingen in de browser – gedeeld door het startscherm en de apps (<script src="../taal.js"> en daarna
// <script src="../i18n.js">, allebei vóór de andere scripts). /taal.js komt van de server en zet
// window.I18N_DATA = { taal, bcp47, teksten, talen } in de taal van wie er kijkt (Nederlands is de basis:
// wat in een taal ontbreekt, is al aangevuld met de Nederlandse tekst).
//   tr('school.knop.terug')                 -> "⬅ Terug"
//   tr('school.code.tikKind', { aantal: 3 }) -> "Tik je 3 geheime plaatjes"
//   Een sleutel met { one, other } kiest het meervoud met Intl.PluralRules (vars.aantal).
//   <button data-tr="sleutel">Tekst</button>  (ook data-tr-title, data-tr-placeholder, data-tr-aria-label)
//   I18N.datum(d, opties), I18N.getal(n)      -> via Intl, in de taal van de gebruiker
//   I18N.ding('o', 'boom', 'Boom')           -> naam van een spul/dier/persoon/achtergrond/geluid/houding
// Zie docs/vertalen.md.
'use strict';
(function () {
  const D = window.I18N_DATA || { taal: 'nl', bcp47: 'nl-NL', basis: 'nl', teksten: {}, talen: [] };
  const zoek = k => String(k).split('.').reduce((o, x) => (o == null ? undefined : o[x]), D.teksten);
  const vul = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, n) => (vars[n] != null ? String(vars[n]) : m)) : s);
  const gemeld = new Set();
  const meld = k => { if (!gemeld.has(k)) { gemeld.add(k); console.warn('[i18n] sleutel ontbreekt: ' + k); } }; // i18n-ok
  let meervoud = null;
  try { meervoud = new Intl.PluralRules(D.bcp47); } catch { }

  function tr(sleutel, vars) {
    let s = zoek(sleutel);
    if (s && typeof s === 'object' && vars && vars.aantal != null) s = s[meervoud ? meervoud.select(Number(vars.aantal)) : 'other'] ?? s.other;
    if (typeof s !== 'string') { meld(sleutel); return sleutel; }
    return vul(s, vars);
  }
  // Vertaling als die er is, anders de gegeven tekst (geen waarschuwing).
  const trOf = (sleutel, anders, vars) => { const s = zoek(sleutel); return typeof s === 'string' ? vul(s, vars) : anders; };

  // data-tr="sleutel" -> tekst; data-tr-title / data-tr-placeholder / data-tr-aria-label -> dat attribuut.
  const ATTR = ['title', 'placeholder', 'aria-label'];
  function vertaal(root = document) {
    root.querySelectorAll('[data-tr]').forEach(el => { el.textContent = tr(el.dataset.tr); });
    for (const a of ATTR) root.querySelectorAll(`[data-tr-${a}]`).forEach(el => el.setAttribute(a, tr(el.getAttribute('data-tr-' + a))));
  }

  const datumOpmaak = new Map();
  function datum(d, opties = { day: 'numeric', month: 'short' }) {
    const k = JSON.stringify(opties);
    if (!datumOpmaak.has(k)) datumOpmaak.set(k, new Intl.DateTimeFormat(D.bcp47, opties));
    return datumOpmaak.get(k).format(d instanceof Date ? d : new Date(d));
  }
  const getal = (n, opties) => new Intl.NumberFormat(D.bcp47, opties).format(n);

  // Namen van dingen staan als Nederlandse brontekst in de tekeningen en pakketten; een andere taal
  // vertaalt ze per id onder "dingen": { o: { boom: "Tree" }, a: {...}, p: {...}, s: {...}, g: {...}, h: {...}, t: {...} }.
  // o = spul, a = dier, p = persoon, s = achtergrond, g = geluid, h = houding, t = thema.
  const ding = (soort, id, nl) => (D.taal === D.basis ? nl : trOf(`dingen.${soort}.${id}`, nl));
  // Extra zoekwoorden in deze taal: "zoekwoorden": { "o:boom": "tree trees" }.
  const zoekwoorden = sleutel => { const z = D.teksten.zoekwoorden; return (z && typeof z[sleutel] === 'string') ? z[sleutel] : ''; };

  document.documentElement.lang = D.taal;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => vertaal());
  else vertaal();

  window.tr = tr;
  window.I18N = {
    taal: D.taal, bcp47: D.bcp47, basis: D.basis, talen: D.talen || [], teksten: D.teksten,
    tr, trOf, vertaal, datum, getal, ding, zoekwoorden,
    // Alles wat het losse filmpje (een bewaard HTML-bestand zonder server) nodig heeft.
    alsScript: () => 'window.I18N_DATA = ' + JSON.stringify({ taal: D.taal, bcp47: D.bcp47, basis: D.basis, teksten: D.teksten, talen: [] }).replace(/</g, '\\u003c') + ';',
  };
})();
