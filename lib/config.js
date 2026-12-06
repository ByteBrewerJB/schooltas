// Leest config/school.config.json (niet in Git). Omgevingsvariabelen gaan voor; zo krijgt de
// Docker-container zijn waarden van de Portainer-stack. Zonder bestand gelden veilige standaarden.
'use strict';
const fs = require('fs');
const path = require('path');

const FILE = process.env.SCHOOL_CONFIG || path.join(__dirname, '..', 'config', 'school.config.json');

function load() {
  let c = {};
  if (fs.existsSync(FILE)) {
    try { c = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
    catch (e) { throw new Error(`Configuratie ${FILE} is geen geldige JSON: ${e.message}`); }
  }
  const site = c.site || {}, lokaal = c.lokaal || {};
  const root = path.join(__dirname, '..');
  return {
    bestand: fs.existsSync(FILE) ? FILE : null,
    titel: process.env.SCHOOL_TITEL || site.titel || 'School',
    kindNaam: process.env.SCHOOL_KIND ?? site.kindNaam ?? '',
    poort: Number(process.env.PORT) || Number(lokaal.poort) || 8800,
    dataMap: path.resolve(root, process.env.DATA_DIR || lokaal.dataMap || 'data'),
  };
}

module.exports = { load, FILE };
