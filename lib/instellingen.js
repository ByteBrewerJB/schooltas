// Instellingen per gebruiker (nu alleen het lettertype), in data/instellingen.json: { "<id>": { "letters": "andika" } }.
'use strict';
const fs = require('fs');
const path = require('path');
const { writeAtomic } = require('./http');

const LETTERS = ['andika', 'comic', 'schrijf', 'lexend']; // zie start/letters.js; de eerste is de standaard

function create({ dataDir }) {
  const BESTAND = path.join(dataDir, 'instellingen.json');
  const lees = () => { try { return JSON.parse(fs.readFileSync(BESTAND, 'utf8')) || {}; } catch { return {}; } };
  return {
    LETTERS,
    letters: id => { const l = (lees()[id] || {}).letters; return LETTERS.includes(l) ? l : LETTERS[0]; },
    zetLetters(id, letters) {
      if (!LETTERS.includes(letters)) throw Object.assign(new Error('Onbekend lettertype'), { status: 400 });
      const alles = lees(); alles[id] = Object.assign({}, alles[id], { letters });
      writeAtomic(BESTAND, JSON.stringify(alles, null, 1));
    },
  };
}
module.exports = { create, LETTERS };
