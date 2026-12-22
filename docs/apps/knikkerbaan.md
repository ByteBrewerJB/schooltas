# Knikkerbaan

[← Documentatie](../README.md)

In de Knikkerbaan (`/knikker/`) bouwt een kind een knikkerbaan in het bos. Je legt planken, bochten en andere
onderdelen neer, tikt op **Los!** en kijkt of de knikker in de emmer rolt. De bever helpt. De app is voor kinderen
van ongeveer 6 tot 9 jaar: weinig tekst, alles wordt op verzoek voorgelezen, en fouten maken mag.

![De opdrachten en Zelf bouwen](../img/knikker-kaart.png)

## Bouwen

| | |
|---|---|
| ![Een bocht draaien](../img/knikker-bouwen.png) | ![Door de looping](../img/knikker-looping.png) |

- **Pakken:** sleep een onderdeel uit de doos naar het bos, of tik erop.
- **Draaien:** tik op een onderdeel en sleep aan het gele rondje. Een plank heeft twee rondjes: zo zet je hem
  schuin of maak je hem langer.
- **Vastklikken:** komt het eind van een plank dicht bij een ander onderdeel, dan klikt het vast.
- **Weg ermee:** het rode kruisje, of terugslepen naar de doos. De pijl terug zet alles weer zoals het was.
- **Toetsenbord:** pijltjes schuiven (met Shift kleine stapjes), R draait, Delete gooit weg, spatie of Enter is Los!

| Onderdeel | Wat het doet |
|-----------|--------------|
| Plank | De knikker rolt eraf |
| Bocht | Maakt van vallen rollen, met veel vaart |
| Trampoline | Geeft altijd dezelfde sprong, dus je kunt leren mikken |
| Looping | Lukt alleen met genoeg vaart |
| Molen | Draait mee als de knikker ertegenaan komt |
| Ventilator | Blaast de knikker weg, of laat hem zweven |
| Belletje | Rinkelt. Tik op de bel voor een andere toon |

## Opdrachten

Vijftien opdrachten, van één plank tot bocht, looping en molen samen. Ze liggen in drie werelden: overdag, 's avonds
en 's nachts. Je krijgt per opdracht alleen de onderdelen die je nodig hebt; grijze stukken zitten vast.

- **In de emmer** is gehaald, en dan gaat de volgende opdracht open. Dat telt ook zonder sterren.
- **Sterren** pak je door erlangs te rollen, hoogstens drie. De beste keer telt; sterren raak je nooit kwijt.
- **Mis?** Dan laten stipjes zien hoe de knikker rolde. Er komt een lampje bij: dat tekent een stippellijn waar een
  onderdeel kan liggen, elke keer één meer. Er zijn altijd meer goede manieren.

## Zelf bouwen

![Zelf bouwen](../img/knikker-zelf.png)

Alle onderdelen, zoveel als je wilt (tot 60). Het startbuisje en de emmer kun je ook verslepen. Met **Nog een!** laat
je meer knikkers los (tot acht), en je mag bouwen terwijl ze rollen. Een baan wordt vanzelf bewaard, per kind, en
staat bij **Mijn banen**. Weggooien vraagt eerst of je het zeker weet, en gaat naar de prullenbak van de app.

Valt het **internet** weg, dan kan het kind gewoon doorspelen: banen en sterren wachten in de pagina en gaan vanzelf
alsnog naar de server. Alleen wie de pagina sluit voordat het internet terug is, raakt dat laatste stukje kwijt.

Een **ouder die meekijkt** kan alles proberen, maar er wordt dan niets bewaard.

![Op een telefoon](../img/knikker-telefoon.png)

## Hoe het werkt

| Bestand | Wat |
|---------|-----|
| `apps/knikker/public/natuur.js` | De natuurkunde: vallen, rollen, stuiteren, loopings. Tekent niets |
| `apps/knikker/public/teken.js` | De onderdelen, de knikker, de emmer en de bever (SVG, zelf getekend) |
| `apps/knikker/public/bos.js` | Het bos eromheen, in drie werelden |
| `apps/knikker/public/levels.js` | De opdrachten, met bij elke opdracht een oplossing |
| `apps/knikker/public/geluid.js` | Alle geluiden, gemaakt met Web Audio |
| `apps/knikker/public/bewaren.js` | De wachtrij voor banen en sterren: probeert het opnieuw als het internet weg is |
| `apps/knikker/public/app.js` | De schermen: kaart, bouwbord, slepen, de rit |
| `apps/knikker/api.js` | De server: sterren en eigen banen |

**De natuurkunde** rekent met vaste stapjes van 1/480 tel, dus dezelfde baan geeft altijd dezelfde rit. De knikker rolt
echt (een massieve bol versnelt met 5/7 van glijden) en haalt een looping alleen met genoeg hoogte. Een paar dingen
zijn met opzet speelser dan in het echt: een trampoline geeft altijd minstens dezelfde sprong en een bocht kost geen
snelheid. Een baan die op het scherm lukt, lukt dus niet vanzelf met een echte knikker.

**Knoppen op het bord** gaan via `opTik` in `app.js`, niet via `onclick`. Na het slepen maakt een aanraakscherm van een
tik soms geen klik, en soms komt de klik terecht op een knop die net onder de vinger verschenen is.

**Diepte:** elk onderdeel heeft twee lagen, `achter` en `voor`. De knikker wordt ertussen getekend, zodat hij in de
baan lijkt te liggen en echt door de looping gaat.

De API en de opslag staan in [ARCHITECTUUR.md](../ARCHITECTUUR.md#knikkerbaan-appsknikker).

## Een opdracht toevoegen

1. Zet een regel onderaan `levels.js`: start, emmer, drie sterren, vaste stukken, de doos en een oplossing. Een `id`
   verandert nooit, want de sterren van de kinderen horen erbij.
2. Zet de naam en de tip in `apps/knikker/locales/nl.json` (`knikker.opdracht.<id>`) en verhoog `AANTAL` in `api.js`.
   De kaart heeft plek voor vijftien opdrachten; voor meer is er een rij bij nodig in `app.js` (`RIJEN`).
3. Draai `node tools/test-knikker.js` (zit ook in de rooktest). Die speelt elke opdracht na: de oplossing haalt de
   emmer met drie sterren, zonder onderdelen lukt het niet, en het lukt ook als alles een beetje scheef ligt.
