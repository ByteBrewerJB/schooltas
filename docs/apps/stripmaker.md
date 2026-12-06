# Stripmaker

[← Documentatie](../README.md)

Met de Stripmaker (`/strip/`) maakt een kind zijn eigen strip: vakjes kiezen, achtergronden,
poppetjes, dieren en spullen erin zetten, wolkjes met tekst, muziek en geluidjes. Alles is zelf
getekend (SVG) en werkt zonder internet.

![De editor](../img/stripmaker-editor.png)

## Mijn strips

Het eerste scherm toont de strips van het kind dat ingelogd is, nieuwste eerst. Per strip:
✏️ **Verder**, 📄 **Kopie** en 🗑️ (weggooien gaat naar de prullenbak van de app, nooit echt weg).

![Mijn strips](../img/stripmaker-mijn-strips.png)

## De editor

Rechts staan de tabbladen; sleep iets naar een vakje of tik op een vakje en daarna op wat je wilt.

| Tabblad | Wat je ermee doet |
|---------|-------------------|
| Vakken | Indeling van het blad (1 tot 9 vakjes), staand of liggend, extra bladen, de letters van de strip |
| Achtergrond | 19 getekende plekken (park, ruimte, onderwater…), een kleur of een eigen foto |
| Personen | 18 poppetjes; houding, gezicht, haar, kleding en spullen aan te passen |
| Dieren | 15 dieren en figuren, elk met een gezicht en een houding (lopen, rennen, springen, zitten, zwaaien, slapen) |
| Spullen | 60 spullen, elk met opties (zie hieronder) |
| Wolkjes | Praten, denken, roepen, fluisteren en verteller |
| Tekst | Knalwoorden (BOEM!, ZOEF!…) en gewone tekst, de letters van de strip |
| Tekenen | Zelf tekenen met een stift |
| Plaatjes | Eigen plaatjes uploaden, of zoeken naar vrije plaatjes op internet (ook in het Nederlands) |
| Muziek | 9 eigen deuntjes voor bij het bekijken |
| Geluiden | Geluidjes per vakje: de app stelt ze voor, het kind kan ze zelf kiezen |
| Aanpassen | Alles van het gekozen ding: kleur, houding, opties, doorzichtig, groter/kleiner, draaien, spiegelen |

### Opties van spullen

Elk spul heeft eigen keuzes, met een klein voorbeeldplaatje per keuze. Een paar voorbeelden: de ufo
(lichtjes, straal, alien), de auto (politie, taxi, brandweer, koplampen), de dennenboom (kerstboom,
sneeuw), de knal (BOEM!, POW!, KRAK!) en de appel (hap eruit, klokhuis, wurmpje).

![Opties van de ufo](../img/stripmaker-opties.png)

Hoe een optie werkt in de code: [ARCHITECTUUR.md](../ARCHITECTUUR.md) (het gegevensmodel van een strip).

### Letters van een strip

Elke strip onthoudt zijn eigen letters (`strip.font`). Een nieuwe strip krijgt de letter die het kind
gekozen heeft (🔤 op het startscherm); bij **Vakken** of **Tekst** kies je een andere voor deze strip. Zo
ziet een geprinte of gemailde strip er altijd uit zoals hij gemaakt is. Strips van vóór de lettertypes
(zonder `font`) krijgen de **Stripletter** (Comic Neue), die het meest lijkt op hoe ze eruitzagen; het
kind kan ze zelf omzetten. Tekst in wolkjes past zich vanzelf aan de letter aan.

## Bekijken

▶️ **Bekijken** laat de strip groot zien: vakje voor vakje of een heel blad tegelijk, met de gekozen
muziek en geluidjes. Pijltjes of de knoppen onderaan gaan verder.

![Bekijken](../img/stripmaker-bekijken.png)

## Bewaren, printen en mailen

- 💾 **Opslaan** gebeurt ook vanzelf, een paar tellen na elke verandering.
- 🖼️ **Plaatje** bewaart de strip als PNG, 🖨️ **Printen** print alle bladen.
- 📧 **Mailen**: het kind kiest een **plaatje** of een **filmpje** (een los bekijk-bestand met muziek en
  geluidjes dat zonder internet in elke browser werkt) en een ontvanger uit een vast lijstje. De laatste
  keuze wordt onthouden. Hoe je mailen instelt: [README](../../README.md#mailen-vanuit-de-stripmaker).

![Mailen](../img/stripmaker-mailen.png)

## Achter de schermen

- Browserkant in `apps/strip/public/`: `art.js` (alle tekeningen), `app.js` (editor), `kijker.js`
  (bekijken, ook gebruikt in het filmpje), `music.js` en `sfx.js` (muziek en geluid, gemaakt met Web Audio).
- Serverkant: `apps/strip/api.js` (strips en plaatjes per kind in `data/strip/<kind>/`), `mailer.js`
  (eigen SMTP, geen pakketten) en `webimages.js` (plaatjes zoeken).
- Letters: `../letters.js` (gedeeld met het startscherm). Voor het plaatje, de print en het filmpje gaan de
  letters als data-URL mee in de SVG of het HTML-bestand, omdat een SVG-plaatje de letters van de pagina
  niet kan gebruiken.
- Komt er een nieuwe versie online terwijl de editor openstaat, dan slaat de Stripmaker op een rustig
  moment eerst op en ververst dan stilletjes; de strip, het blad en het vakje staan daarna weer klaar.
