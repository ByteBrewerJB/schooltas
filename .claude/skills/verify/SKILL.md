---
name: verify
description: Een wijziging aan Schooltas in het echt bekijken, met een demo-server en verzonnen kinderen. Gebruik dit vóór de commit als er iets verandert wat een kind of ouder ziet of kan doen, of aan de server of de opslag.
---

# Een wijziging in het echt controleren

De rooktest kijkt of de server start en of de regels kloppen, niet of een scherm goed werkt. Daarvoor is er een
demo-server met een tijdelijke datamap. Gebruik nooit de eigen `data/` of de server waar de kinderen op werken.

## Starten

```bash
node tools/screenshots.js --demo
```

Laat dit op de achtergrond draaien. School staat dan op `http://127.0.0.1:8899/` (de Stripmaker op `/strip/`,
Raadsels op `/raadsels/`, Tafel×Turbo op `/tafels/`, de Knikkerbaan op `/knikker/`). Is poort 8899 al bezet door een
andere demo, zet dan de omgevingsvariabele `DEMO_POORT` op een ander getal. Wijzigingen in `public/` en `start/` zie je
na herladen; na een wijziging in `server.js`, `lib/`, een `api.js` of een taalbestand start je de demo opnieuw. Elke
start begint met een lege datamap, dus een strip maak je eerst zelf.

Inloggen kan met de plaatjes, of sneller vanuit de pagina:

```js
await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'sam', code: [1, 2, 3] }) })
```

Sam en Noor zijn kinderen (`[1, 2, 3]`), Papa en Mama ouders (`[0, 1, 2, 3]`).

## Kijken

- Doe wat het kind zou doen: tik op de knop, sleep het ding, herlaad de pagina en kijk of het bewaard is.
- Probeer ook iets wat fout hoort te gaan, zoals een lege invoer of een verkeerde code.
- Bekijk het scherm op laptopbreedte en op een telefoon (412 × 915); de kinderen gebruiken ook tablets.
- Kijk of er fouten in de console staan.
- Verandert er iets aan `art.js` of een pakket, vergelijk dan de SVG van de bestaande tekeningen vóór en na de
  wijziging: die hoort byte-gelijk te blijven, anders veranderen oude strips.

Stop daarna de demo-server en laat in je antwoord zien wat je bekeken hebt, met een screenshot als het om een
scherm gaat.

## Screenshots voor de documentatie

`node tools/screenshots.js` (zonder `--demo`) loopt zelf door alle schermen en overschrijft `docs/img/`. Doe dat
alleen als een scherm in de documentatie veranderd is, en commit alleen de plaatjes van dat scherm: de puzzels zijn
elke keer anders, dus er veranderen altijd meer bestanden.
