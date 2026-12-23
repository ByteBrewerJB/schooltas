// Knikkerbaan – bewaren, ook als het internet even weg is. Tekent niets, dus het draait ook in Node (de test).
// Alles gaat door één wachtrij: per baan de laatste versie, per opdracht de meeste sterren. Lukt versturen niet, dan
// probeert de app het om de paar tellen opnieuw, ook als het kind alweer ergens anders is.
'use strict';
const Bewaren = (() => {
  // Opdracht 1 tot en met 50 gaan om de beurt open. Het Vulkaaneiland (51 en verder) gaat open bij 75 sterren in totaal, ook als
  // de ruimte nog niet uit is: dat heeft dus een eigen teller, openEiland (0 = nog dicht). api.js rekent precies zo.
  const LAATSTE = 50, BRUG = 75;
  const metBaan = (o, id, baan) => ({ ...o, banen: [{ ...baan, id }, ...o.banen.filter(b => b.id !== id)] });
  // Net als de server: de beste keer telt, en de volgende opdracht gaat open.
  function metSterren(o, id, n, aantal) {
    const sterren = { ...o.sterren, [id]: Math.max(n, o.sterren[id] || 0) }, totaal = Object.values(sterren).reduce((a, b) => a + b, 0), daar = id > LAATSTE;
    const open = daar ? o.open : Math.max(o.open, Math.min(aantal, LAATSTE, id + 1));
    const openEiland = totaal < BRUG ? 0 : Math.max(o.openEiland || 0, LAATSTE + 1, daar ? Math.min(aantal, id + 1) : 0);
    return { ...o, sterren, open, openEiland, totaal };
  }
  const metOntdekt = (o, nieuw) => ({ ...o, ontdekt: [...new Set([...(o.ontdekt || []), ...nieuw])] });

  // stuurBaan(id, baan), stuurSterren(id, n) en stuurOntdekt(lijst) versturen en geven een belofte terug. Een fout met een status onder de
  // 500 is een echt nee van de server (geweigerd); al het andere is een storing, en dan blijft het werk wachten.
  function maak({ stuurBaan, stuurSterren, stuurOntdekt, geweigerd, weg, terug, aantal, pauze = 5000 }) {
    const banen = new Map(), sterren = new Map(), ontdekt = new Set();
    let bezig = false, storing = false, timer = null;

    async function een(rij, id, stuur) {
      const wat = rij.get(id);
      try { await stuur(id, wat); } catch (e) {
        if (!e.status || e.status >= 500) throw e;
        geweigerd(e);
      }
      if (rij.get(id) === wat) rij.delete(id); // intussen veranderd? dan gaat de nieuwe versie straks ook nog
    }
    async function stuur() {
      if (bezig) return;
      bezig = true; clearTimeout(timer);
      try {
        while (sterren.size || ontdekt.size || banen.size) {
          // De laagste opdracht eerst: de server wil dat de vorige al gehaald is.
          if (sterren.size) await een(sterren, Math.min(...sterren.keys()), stuurSterren);
          else if (ontdekt.size) { const wat = [...ontdekt]; try { await stuurOntdekt(wat); } catch (e) { if (!e.status || e.status >= 500) throw e; } wat.forEach(k => ontdekt.delete(k)); }
          else await een(banen, banen.keys().next().value, stuurBaan);
        }
        if (storing) { storing = false; terug(); }
      } catch {
        if (!storing) { storing = true; weg(); }
        timer = setTimeout(stuur, pauze);
      }
      bezig = false;
    }

    return {
      stuur,
      baan(id, baan) { banen.set(id, baan); return stuur(); },
      sterren(id, n) { sterren.set(id, Math.max(n, sterren.get(id) || 0)); return stuur(); },
      ontdekt(k) { ontdekt.add(k); return stuur(); },
      vergeet(id) { const b = banen.get(id); banen.delete(id); return b; },
      wachtend: () => [...banen],
      // Een overzicht van de server, met wat nog wacht er bovenop.
      over(o) {
        for (const [id, b] of banen) o = metBaan(o, id, b);
        for (const [id, n] of sterren) o = metSterren(o, id, n, aantal);
        return ontdekt.size ? metOntdekt(o, ontdekt) : o;
      },
    };
  }
  return { maak, metBaan, metSterren, metOntdekt, LAATSTE, BRUG };
})();
if (typeof module !== 'undefined') module.exports = Bewaren;
