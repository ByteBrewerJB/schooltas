// Leest config/school.config.json (niet in Git). Omgevingsvariabelen gaan voor; zo krijgt de
// Docker-container zijn waarden van de Portainer-stack. Zonder bestand gelden veilige standaarden.
//   SCHOOL_SITE_B64  base64 van JSON { titel, gebruikers, login, legacyEigenaar } (zet deploy.py)
//   SCHOOL_TITEL, SCHOOL_TAAL, PORT, DATA_DIR
'use strict';
const fs = require('fs');
const path = require('path');

const FILE = process.env.SCHOOL_CONFIG || path.join(__dirname, '..', 'config', 'school.config.json');

function load() {
  let c = {};
  if (fs.existsSync(FILE)) {
    try { c = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
    catch (e) { throw new Error(`Configuratie ${FILE} is geen geldige JSON: ${e.message}`, { cause: e }); } // i18n-ok: voor de beheerder
  }
  let site = c.site || {};
  if (process.env.SCHOOL_SITE_B64) {
    try { site = JSON.parse(Buffer.from(process.env.SCHOOL_SITE_B64, 'base64').toString('utf8')); }
    catch (e) { throw new Error('SCHOOL_SITE_B64 is ongeldig: ' + e.message, { cause: e }); } // i18n-ok: voor de beheerder
  }
  const lokaal = c.lokaal || {};
  const login = site.login || {};
  const root = path.join(__dirname, '..');
  return {
    bestand: fs.existsSync(FILE) ? FILE : null,
    titel: process.env.SCHOOL_TITEL || site.titel || '', // leeg = de naam uit de taal (school.titel)
    taal: process.env.SCHOOL_TAAL || site.taal || 'nl', // standaardtaal; ieder kan een eigen taal kiezen (docs/vertalen.md)
    gebruikers: Array.isArray(site.gebruikers) ? site.gebruikers : [],
    legacyEigenaar: site.legacyEigenaar || '',
    login: {
      codeLengte: clampInt(login.codeLengte, 3, 2, 6),
      ouderCodeLengte: clampInt(login.ouderCodeLengte, 4, 3, 8),
      kindSessieDagen: clampInt(login.kindSessieDagen, 30, 1, 365),
      ouderSessieUren: clampInt(login.ouderSessieUren, 2, 1, 24 * 7),
    },
    poort: Number(process.env.PORT) || Number(lokaal.poort) || 8800,
    dataMap: path.resolve(root, process.env.DATA_DIR || lokaal.dataMap || 'data'),
  };
}

function clampInt(v, std, min, max) {
  const n = Number.isInteger(v) ? v : std;
  return Math.min(max, Math.max(min, n));
}

module.exports = { load, FILE };
