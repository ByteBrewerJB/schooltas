# Raadsels

[← Documentatie](../README.md)

Raadsels (`/raadsels/`) is een puzzel-app voor kinderen vanaf een jaar of 6: kijken, nadenken en proberen.
Alles is zelf bedacht en getekend, werkt zonder internet, en op een telefoon, tablet of laptop.

![De werelden](../img/raadsels-werelden.png)

## De werelden

Elke wereld heeft een eigen prent en 10 levels die steeds een beetje moeilijker worden.
De paarse streepjes tellen hoeveel levels al klaar zijn. Het sterretje laat zien hoeveel van de
30 sterren je daar hebt verdiend. Een level gaat open als het level ervoor gelukt is.
In de wereld zie je welke levels klaar zijn, waar je verder kunt en welke nog op slot zitten.

| Wereld | Wat je doet |
|--------|-------------|
| 🔥 **Lucifers** | Een som van lucifers klopt niet (6 + 4 = 4). Leg één lucifer ergens anders neer, zodat hij klopt |
| 🪙 **Muntjes** | Schuif muntjes (of kruisjes) naar de vorm van het voorbeeld, in zo min mogelijk zetten. Bijvoorbeeld: draai een driehoek om met 2 muntjes, of maak X XX XXX XXXX andersom met maar één kruisje |
| 🔷 **Rijtjes** | Wat komt er op het vraagteken? Kleuren, vormen, draaiende pijlen, stippen en getallen |
| 🔍 **Wie hoort er niet bij?** | Vier plaatjes, één is anders. Eerst zie je het, later moet je nadenken. Daarna legt de uil uit waarom |
| 🦉 **Raadsels** | De uil leest een raadsel voor; je tikt op het goede plaatje (typen hoeft niet) |
| 🏰 **Meesterberg** | Gaat open bij 60 sterren: moeilijke puzzels uit alle werelden door elkaar (twee lucifers, meer muntjes) |

| | |
|---|---|
| ![Levels](../img/raadsels-levels.png) | ![Lucifers](../img/raadsels-lucifers.png) |
| ![Muntjes](../img/raadsels-muntjes.png) | ![Rijtjes](../img/raadsels-rijtjes.png) |
| ![De uil](../img/raadsels-uil.png) | ![Op een telefoon](../img/raadsels-telefoon.png) |

## Spelen

- **Slepen of tikken.** Sleep een lucifer of muntje naar een lege plek, of tik er eerst op en daarna op de
  plek. Met ↩️ **Opnieuw** ligt alles weer zoals het begon. Ben je klaar, dan tik je op ✅ **Klaar!**
- **🔊 Voorlezen.** De opdracht (en bij de uil het raadsel en de plaatjes) wordt voorgelezen door de browser.
- **⭐ Sterren.** Een level levert 3 sterren op. Elke foute poging kost een ster (je houdt er altijd 1 over).
  Een level opnieuw doen mag: de beste score telt.
- **💡 Lampjes.** Je begint met 3 lampjes en krijgt er één bij voor elk level dat je voor het eerst haalt
  **zonder hint** ("🧠 Helemaal zelf bedacht!"). Een hint kost een lampje, en kan pas na eerst zelf proberen:
  na een foute poging of na 45 tellen nadenken (de knop telt af; de server houdt de tijd bij, dus opnieuw
  laden helpt niet). Voor een tweede hint geldt hetzelfde. Een hint verklapt het antwoord niet, maar geeft een duwtje ("Pak een lucifer bij
  het eerste getal", "Kijk welke plaatjes steeds samen terugkomen").

## Niet valsspelen

Het antwoord is nergens in de browser te vinden:

- De puzzels en de antwoorden staan alleen op de server (`apps/raadsels/puzzels/`, niet in `public/`).
  De browser krijgt de opdracht zonder oplossing; antwoordknoppen hebben willekeurige id's.
- De server controleert het antwoord en deelt de sterren uit. Bij lucifers en muntjes kijkt hij naar de
  eindstand: elke goede oplossing telt, ook een die niemand vooraf bedacht had.
- Raden loont niet: een foute poging kost een ster, en na 2 keer fout komt er een **nieuwe variant** van de
  puzzel. Opnieuw beginnen of de pagina verversen geeft dezelfde puzzel terug, met dezelfde fouten.
- Wie heel snel achter elkaar antwoordt of 3 keer op rij fout zit, moet even wachten (10 tellen, daarna
  steeds langer, hoogstens 60).
- Een ouder die **meekijkt** (ouderscherm) ziet de voortgang en de puzzels, maar kan niet antwoorden en geen
  hints kopen. Zo blijven de sterren van het kind zelf.

## Voor wie eraan werkt

De techniek (API, opslag) staat in [ARCHITECTUUR.md](../ARCHITECTUUR.md#raadsels-appsraadsels).

| Bestand | Inhoud |
|---------|--------|
| `apps/raadsels/api.js` | Voortgang per kind, puzzel starten, antwoord controleren, hints, wachttijd |
| `apps/raadsels/puzzels/index.js` | De werelden en welke puzzelsoort bij welk level hoort (ook de Meesterberg) |
| `apps/raadsels/puzzels/lucifers.js` | Lucifersommen: maakt alle puzzels zelf uit goede sommen en controleert de eindstand |
| `apps/raadsels/puzzels/muntjes.js` | Vormen als tekeningetjes (`X` = muntje); het kleinste aantal zetten rekent de server uit |
| `apps/raadsels/puzzels/rijtjes.js` | Soorten rijtjes per level, gemaakt met toeval |
| `apps/raadsels/puzzels/vreemd.js` | Groepen voor "Wie hoort er niet bij?" met de uitleg |
| `apps/raadsels/puzzels/uil.js` | De raadsels van de uil: tekst, goed antwoord, drie foute, een hint |
| `apps/raadsels/public/` | Browserkant: `app.js` (schermen, slepen), `teken.js` (tekeningen), `style.css` |

**Een raadsel van de uil toevoegen:** zet het in `uil.js` bij het level waar het past:

```js
{ tekst: 'Ik heb een hals, maar geen hoofd. Wat ben ik?', goed: ['🍾', 'fles'],
  fout: [['🦒', 'giraf'], ['🐍', 'slang'], ['🍌', 'banaan']], hint: 'Er zit vaak drinken in mij.' },
```

Schrijf het zelf (geen raadsels overnemen uit een boek of app), kies foute antwoorden die echt fout zijn,
en gebruik emoji die elk apparaat kent. **Een muntjespuzzel toevoegen:** teken de begin- en eindvorm in
`muntjes.js`; het aantal zetten volgt vanzelf. **Een groep voor "Wie hoort er niet bij?":** zet de leden en
de "anderen" in `vreemd.js`, zo dat er maar één antwoord goed kan zijn.

Draai daarna `node tools/test-raadsels.js` (zit ook in de rooktest). Die maakt van elk level 60 puzzels en
controleert dat ze op te lossen zijn, dat foute antwoorden worden afgekeurd en dat het antwoord niet naar de
browser gaat.

De teksten van de knoppen en opdrachten staan in `apps/raadsels/locales/nl.json`. De raadsels zelf en de
groepen staan bewust in de code op de server en niet in de taalbestanden: alles in de taalbestanden gaat
naar de browser, en dan zou het antwoord of de hint te lezen zijn.
