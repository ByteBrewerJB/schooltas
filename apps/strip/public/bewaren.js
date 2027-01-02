// Stripmaker – bewaren zonder werk kwijt te raken. Tekent niets, dus het draait ook in Node (tools/test-strip.js).
// - Er loopt nooit meer dan één opslag tegelijk; wat er intussen verandert, gaat er meteen achteraan.
// - Is de server even weg, dan blijft de strip "vuil" en probeert dit het om de paar tellen opnieuw.
// - Bij elke opslag gaat mee op welke versie we verder werken (basis). Staat er op de server een andere, van een
//   ander apparaat, dan zegt de server 409 en wordt deze strip een kopie: zo blijven ze allebei bestaan.
'use strict';
const StripBewaren = (() => {
  const WACHT = 2500, PAUZE = 5000, GEDULD = 10000, MAX_BOTSING = 3;
  // Een echt nee van de server; opnieuw proberen helpt dan niet. Al het andere is een storing, ook een 403 (buiten
  // het thuisnetwerk) of een 502 (de server start net opnieuw) van de proxy ervoor.
  const echtNee = status => [400, 401, 404, 413].includes(status);

  // stuur(strip, basis): een belofte; een fout heeft `status`, en bij een 409 ook `updated` (wat er op de server staat).
  // voorbereiden(strip, metPlaatje): maakt zo nodig de miniatuur. toon(stand, fout, nee): 'niet', 'bezig', 'klaar' of
  // 'mislukt' (fout alleen de eerste keer van een storing; nee = opnieuw proberen heeft geen zin). botsing(strip): geef de strip een nieuwe id en titel.
  function maak({ stuur, voorbereiden = () => { }, toon = () => { }, botsing, wacht = WACHT, pauze = PAUZE, geduld = GEDULD }) {
    let strip = null, vuil = false, basis = 0, bezig = null, timer = null, storing = false;
    const verstuurd = new Set(); // de tijdstippen die wij zelf opstuurden
    const straks = ms => { clearTimeout(timer); timer = setTimeout(() => nu(), ms); };

    async function verstuur(metPlaatje) {
      const s = strip;
      clearTimeout(timer); toon('bezig');
      try { await voorbereiden(s, metPlaatje); } catch { /* dan zonder nieuwe miniatuur */ }
      for (let keer = 1; ; keer++) {
        s.updated = Date.now(); verstuurd.add(s.updated);
        const deze = s.updated;
        vuil = false; // wat er vanaf hier verandert, moet straks nog mee
        try {
          await stuur(s, basis);
          basis = deze; storing = false;
          toon(vuil ? 'niet' : 'klaar');
          return true;
        } catch (e) {
          vuil = true;
          if (e.status === 409 && keer < MAX_BOTSING) {
            // Kwam alleen het antwoord op een vorige opslag niet aan? Dan staat er gewoon ons eigen werk.
            if (verstuurd.has(e.updated)) basis = e.updated;
            else { basis = 0; verstuurd.clear(); botsing(s); }
            continue;
          }
          const nee = echtNee(e.status);
          toon('mislukt', storing ? null : e, nee);
          if (!nee) { storing = true; straks(pauze); }
          return false;
        }
      }
    }

    // Bewaart wat er nog niet op de server staat. Geeft true als het gelukt is (of als er niets te doen was).
    async function nu(metPlaatje) {
      while (bezig) await bezig;
      if (!strip || (!vuil && !metPlaatje)) return true;
      bezig = verstuur(metPlaatje);
      try { return await bezig; } finally { bezig = null; }
    }

    // Voor de strip dichtgaat: alles bewaren. Geeft false als dat (nog) niet lukt; laat de strip dan open.
    async function alles() {
      const klaar = (async () => { while (vuil || bezig) if (!await nu(vuil)) return false; return true; })();
      let klok;
      const gelukt = await Promise.race([klaar, new Promise(r => { klok = setTimeout(() => r(false), geduld); })]);
      clearTimeout(klok);
      return gelukt;
    }

    return {
      // Een andere strip open. Een nieuwe strip staat nog niet op de server.
      open(s, nieuw) { clearTimeout(timer); strip = s; vuil = false; storing = false; basis = nieuw ? 0 : Number(s.updated) || 0; verstuurd.clear(); },
      dicht() { clearTimeout(timer); strip = null; vuil = false; },
      veranderd() { if (!strip) return; vuil = true; toon('niet'); straks(wacht); },
      nu, alles,
      vuil: () => vuil,
      bezig: () => !!bezig,
      // Is dit tijdstip van ons, of komt het van een ander apparaat?
      kent: updated => !basis || updated === basis || verstuurd.has(updated), // een heel oude strip heeft geen tijdstip
    };
  }
  return { maak };
})();
if (typeof module !== 'undefined') module.exports = StripBewaren;
