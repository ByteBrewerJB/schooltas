// "Wat is er nieuw?": korte berichtjes voor de kinderen na een update.
// De berichtjes staan in apps/nieuws.json (in Git, zonder namen: {naam} wordt hier ingevuld).
// Een andere taal: "vertaling": { "en": { "titel": ..., "tekst": ... } } in het bericht (anders de Nederlandse tekst).
// Wat iemand al gezien heeft, staat per gebruiker in data/nieuws-gezien.json (werkt op elk apparaat).
'use strict';
const fs = require('fs');
const path = require('path');
const { writeAtomic } = require('./http');

function create({ bestand, dataDir, log = () => { } }) {
  const GEZIEN = path.join(dataDir, 'nieuws-gezien.json');
  let lijst = [];
  try {
    const j = JSON.parse(fs.readFileSync(bestand, 'utf8'));
    lijst = (Array.isArray(j) ? j : j.berichten || []).filter(b => b && b.id && b.tekst);
  } catch (e) { log('nieuws.json niet gelezen: ' + e.message); }
  // nieuwste eerst (op datum; bij dezelfde datum de volgorde uit het bestand)
  lijst = lijst.map((b, i) => ({ b, i })).sort((x, y) => String(y.b.datum || '').localeCompare(String(x.b.datum || '')) || x.i - y.i).map(x => x.b);

  const leesGezien = () => { try { return JSON.parse(fs.readFileSync(GEZIEN, 'utf8')); } catch { return {}; } };
  const voorWie = (b, u) => !b.voor || !b.voor.length || b.voor.includes(u.id) || b.voor.includes(u.rol);
  const vul = (t, u) => String(t || '').replace(/\{naam\}/g, u.naam);

  // Alles wat voor deze gebruiker bedoeld is (in zijn taal), met gezien ja/nee.
  // Iemand die nog nooit iets zag (nieuw kind, of van voor deze lijst), krijgt niet de hele geschiedenis:
  // alles telt als gezien behalve de 3 nieuwste.
  const NIEUW_TONEN = 3;
  function voor(u, taal) {
    const alle = leesGezien();
    if (!Array.isArray(alle[u.id])) {
      alle[u.id] = lijst.filter(b => voorWie(b, u)).slice(NIEUW_TONEN).map(b => b.id);
      try { writeAtomic(GEZIEN, JSON.stringify(alle, null, 1)); } catch (e) { log('nieuws-gezien niet bewaard: ' + e.message); }
    }
    const gezien = new Set(alle[u.id]);
    return lijst.filter(b => voorWie(b, u)).map(b => {
      const v = (taal && b.vertaling && b.vertaling[taal]) || {};
      return {
        id: b.id, datum: b.datum || '', app: b.app || null, emoji: b.emoji || '✨',
        titel: vul(v.titel || b.titel, u), tekst: vul(v.tekst || b.tekst, u), gezien: gezien.has(b.id),
      };
    });
  }
  function markeer(u, ids) {
    const alle = leesGezien(), bekend = new Set(lijst.map(b => b.id));
    const set = new Set(alle[u.id] || []);
    for (const id of ids || []) if (bekend.has(id)) set.add(id);
    alle[u.id] = [...set];
    writeAtomic(GEZIEN, JSON.stringify(alle, null, 1));
  }
  return { voor, markeer, aantal: () => lijst.length };
}

module.exports = { create };
