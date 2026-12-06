// Vertalingen. Alle tekst voor gebruikers staat in locales/<taal>.json (School zelf) en
// apps/<app>/locales/<taal>.json (per app); Nederlands (nl) is de standaard en de basis.
// Ontbreekt een sleutel in een taal, dan wordt de Nederlandse tekst gebruikt.
// Zie docs/vertalen.md ("Een taal toevoegen").
'use strict';
const fs = require('fs');
const path = require('path');

const REPO = path.join(__dirname, '..');
const BASIS = 'nl';

function samenvoegen(doel, bron) {
  for (const [k, v] of Object.entries(bron || {})) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue; // geen prototype-vervuiling
    if (v && typeof v === 'object' && !Array.isArray(v)) doel[k] = samenvoegen(doel[k] && typeof doel[k] === 'object' ? doel[k] : {}, v);
    else doel[k] = v;
  }
  return doel;
}

// Leest alle taalbestanden: { nl: {...}, en: {...} }
function laadAlles() {
  const mappen = [path.join(REPO, 'locales')];
  const apps = path.join(REPO, 'apps');
  if (fs.existsSync(apps)) for (const a of fs.readdirSync(apps)) { const d = path.join(apps, a, 'locales'); if (fs.existsSync(d)) mappen.push(d); }
  const talen = {};
  for (const d of mappen) {
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      const m = f.match(/^([a-z]{2}(?:-[A-Z]{2})?)\.json$/); if (!m) continue;
      try { talen[m[1]] = samenvoegen(talen[m[1]] || {}, JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'))); }
      catch (e) { console.error(`Taalbestand ${path.relative(REPO, path.join(d, f))} is geen geldige JSON: ${e.message}`); } // i18n-ok
    }
  }
  if (!talen[BASIS]) talen[BASIS] = {};
  return talen;
}

function create({ standaard } = {}) {
  const talen = laadAlles();
  const bundels = {};
  // Alle teksten van een taal, aangevuld met Nederlands waar iets ontbreekt.
  const bundel = taal => bundels[taal] || (bundels[taal] = samenvoegen(samenvoegen({}, talen[BASIS]), taal === BASIS ? {} : talen[taal]));
  const meta = taal => Object.assign({ naam: taal, bcp47: taal, kiesbaar: false }, (talen[taal] || {})._meta);
  // Welke talen een ouder kan kiezen (een taal zet "kiesbaar": true in _meta zodra hij af is).
  const kiesbaar = () => Object.keys(talen).filter(t => t === BASIS || meta(t).kiesbaar).map(t => ({ code: t, naam: meta(t).naam }));
  const bestaat = t => !!t && Object.prototype.hasOwnProperty.call(talen, t);
  // Gebruikersinstelling > standaard uit de configuratie > nl.
  const kies = (voorkeur) => bestaat(voorkeur) ? voorkeur : bestaat(standaard) ? standaard : BASIS;
  const zoek = (taal, sleutel) => sleutel.split('.').reduce((o, k) => (o == null ? undefined : o[k]), bundel(bestaat(taal) ? taal : BASIS));
  const vul = (s, vars) => vars ? s.replace(/\{(\w+)\}/g, (m, n) => (vars[n] != null ? String(vars[n]) : m)) : s;
  const gemeld = new Set();
  function tr(taal, sleutel, vars) {
    const s = zoek(taal, sleutel);
    if (typeof s !== 'string') { if (!gemeld.has(sleutel)) { gemeld.add(sleutel); console.warn(`[i18n] sleutel ontbreekt: ${sleutel}`); } return sleutel; } // i18n-ok
    return vul(s, vars);
  }
  // Vertaling als die er is, anders de gegeven tekst (voor namen die als brontekst in de data staan).
  const trOf = (taal, sleutel, anders, vars) => { const s = zoek(taal, sleutel); return typeof s === 'string' ? vul(s, vars) : anders; };
  return { tr, trOf, bundel, meta, kies, kiesbaar, bestaat, BASIS, talen: () => Object.keys(talen) };
}

// Een fout met een vertaalsleutel; server.js zet hem om in de taal van wie het vroeg.
const Fout = (status, sleutel, vars, extra) => Object.assign(new Error(sleutel), { status, sleutel, vars, extra });
// Tekst van een fout in een taal: een Fout wordt vertaald, een gewone fout houdt zijn bericht.
const foutTekst = (i18n, taal, e) => (e && e.sleutel ? i18n.tr(taal, e.sleutel, e.vars) : String((e && e.message) || e));

module.exports = { create, Fout, foutTekst, samenvoegen };
