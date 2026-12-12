# Tafel×Turbo

[← Documentatie](../README.md)

Tafel×Turbo (`/tafels/`) is een app om de tafels te leren, voor kinderen vanaf groep 4. Het kind typt het
antwoord zelf: op een laptop met het toetsenbord en Enter, op een tablet of telefoon met grote cijferknoppen.
Alles is zelf bedacht en getekend en werkt zonder internet.

![Welke tafel ga je trainen?](../img/tafels-kaart.png)

## Zoals op school

De app volgt de volgorde die veel scholen gebruiken:

- **Eerst de tafels van 1, 2, 4, 5 en 10.** Die staan als route bovenaan. De kaart opent met de
  eerstvolgende tafel. Tik op een getal om een andere tafel te kiezen. De gekozen tafel is geel.
  Ook de tafels onder "Ook proberen?" (3, 6, 7, 8 en 9) mag je meteen kiezen.
- **Starten** kan direct naast of onder de tekening. Je ziet de stappen die je al mag doen.
  Een vinkje betekent dat je die stap al hebt gehaald. Je mag hem opnieuw spelen.
- **Eerst op volgorde, later door elkaar.** Elke tafel heeft drie stappen:

| Stap | Wat je doet |
|------|-------------|
| 🔢 **Op volgorde** (1-2-3) | Van 1× tot 10×, met het verhaal erbij en getallen om mee te tellen (4, 8, 12, …) |
| 🎲 **Door elkaar** (Mix) | Dezelfde tien sommen door elkaar. Gaat open na op volgorde. Het plaatje staat er nog, het meetellen niet meer |
| 🏎️ **Turbo** (extra) | Tien sommen op tijd: een race tegen je eigen record. Gaat open na door elkaar |

- **Bij elke som hoort een verhaal.** Elke tafel heeft een ding waar je het getal op kunt tellen:

| Tafel | Verhaal | Tafel | Verhaal |
|-------|---------|-------|---------|
| 1 | ijsjes met 1 bol | 6 | kevers met 6 pootjes |
| 2 | monsters met 2 ogen | 7 | regenbogen met 7 kleuren |
| 3 | klavertjes met 3 blaadjes | 8 | inktvissen met 8 armen |
| 4 | auto's met 4 wielen | 9 | bloemen met 9 blaadjes |
| 5 | handen met 5 vingers | 10 | eierdozen met 10 eieren |

Wie een tafel op volgorde én door elkaar heeft gedaan, is **kampioen** van die tafel. Turbo is extra: leuk voor
wie het durft, maar je hoeft het nooit te doen om verder te komen.

| | |
|---|---|
| ![Op volgorde](../img/tafels-volgorde.png) | ![Bijna!](../img/tafels-bijna.png) |
| ![Turbo](../img/tafels-turbo.png) | ![Op een telefoon](../img/tafels-telefoon.png) |

## Oefenen

- **Antwoord typen** en op Enter (of ✓) drukken. 🔊 Lees voor leest het verhaaltje voor.
- **Goed in één keer** = een ster. De sterren staan bovenaan.
- **Fout is niet erg.** Het plaatje laat zien hoe je kunt tellen ("Tel maar mee"). Bij de tweede fout staat het
  antwoord erbij; het kind typt het dan zelf in, zodat het blijft hangen. Een som die fout ging, komt aan het
  eind van het rondje nog één keer terug.
- **Lastige sommen worden onthouden.** Na een rondje staat erbij welke sommen nog oefening nodig hebben.
  Bij **🎲 Alles door elkaar** (tien sommen uit alle tafels die al op volgorde gedaan zijn) komen die extra vaak langs.
- **Turbo**: de klok loopt pas na "Start!". Elk goed antwoord brengt de auto dichter bij de finish; het
  doorzichtige autootje is je eigen record. Een fout kost alleen tijd.
- **Geluid** zet je aan of uit met 🔊 bovenaan.
- Een **ouder die meekijkt** kan alles bekijken en proberen, maar er wordt dan niets bewaard.

## Hoe het werkt

| Bestand | Wat |
|---------|-----|
| `apps/tafels/public/app.js` | De schermen: kaart, een rondje sommen, turbo, de uitslag. Maakt de sommen en kijkt ze na |
| `apps/tafels/public/plaatjes.js` | De tekeningen bij de verhaaltjes (SVG, zelf getekend), één per tafel |
| `apps/tafels/public/style.css` | De vormgeving (neon-nacht, dikke cijfers), voor telefoon, tablet en laptop |
| `apps/tafels/api.js` | De server: voortgang, sterren, lastige sommen; controleert of een rondje klopt |
| `apps/tafels/locales/nl.json` | Alle teksten, ook de verhaaltjes (`tafels.verhaal.<tafel>` met `one` en `other`; woorden tussen `[haakjes]` worden geel) |

De sommen zijn geen geheim, dus (anders dan bij Raadsels) kijkt de browser het antwoord na. Na een rondje
stuurt de browser op hoe het ging; de server controleert of het de goede tien sommen zijn en of de stap al
open is, en deelt dan de sterren uit. De API en de opslag staan in
[ARCHITECTUUR.md](../ARCHITECTUUR.md#tafelturbo-appstafels).

**Een ander verhaal bij een tafel:** teken het ding in `plaatjes.js` (het getal moet te tellen zijn: 4 wielen,
5 vingers) en pas `tafels.ding.<tafel>` en `tafels.verhaal.<tafel>` aan in `nl.json`. Draai daarna
`node tools/test-tafels.js` (zit ook in de rooktest): die kijkt of elke tafel een tekening en een verhaaltje
heeft en of de regels van de server kloppen.
