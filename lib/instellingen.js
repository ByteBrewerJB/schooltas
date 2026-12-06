// Instellingen per gebruiker, in data/instellingen.json: { "<id>": { "letters": "andika", "taal": "nl" } }.
// Zonder taal geldt de standaardtaal uit de configuratie (zie lib/i18n.js en docs/vertalen.md).
'use strict';
const fs = require('fs');
const path = require('path');
const { writeAtomic } = require('./http');
const { Fout } = require('./i18n');

const LETTERS = ['andika', 'comic', 'schrijf', 'lexend']; // zie start/letters.js; de eerste is de standaard

function create({ dataDir, i18n }) {
  const BESTAND = path.join(dataDir, 'instellingen.json');
  const lees = () => { try { return JSON.parse(fs.readFileSync(BESTAND, 'utf8')) || {}; } catch { return {}; } };
  const zet = (id, waarden) => { const alles = lees(); alles[id] = Object.assign({}, alles[id], waarden); writeAtomic(BESTAND, JSON.stringify(alles, null, 1)); };
  return {
    LETTERS,
    letters: id => { const l = (lees()[id] || {}).letters; return LETTERS.includes(l) ? l : LETTERS[0]; },
    zetLetters(id, letters) {
      if (!LETTERS.includes(letters)) throw Fout(400, 'server.fout.onbekendeLetter');
      zet(id, { letters });
    },
    // De taal van iemand (eigen keuze, anders de standaard uit de configuratie, anders nl).
    taal: id => i18n.kies((lees()[id] || {}).taal),
    zetTaal(id, taal) {
      if (taal && !i18n.kiesbaar().some(t => t.code === taal)) throw Fout(400, 'server.fout.onbekendeTaal');
      const alles = lees(); const w = Object.assign({}, alles[id]);
      if (taal) w.taal = taal; else delete w.taal; // leeg = de standaardtaal
      alles[id] = w; writeAtomic(BESTAND, JSON.stringify(alles, null, 1));
    },
  };
}
module.exports = { create, LETTERS };
