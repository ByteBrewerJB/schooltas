# Documentatie

[← Terug naar de README](../README.md)

## Voor wie School gebruikt

| Pagina | Over |
|--------|------|
| [Startscherm en inloggen](apps/startscherm-en-inloggen.md) | Tegels per kind, plaatjescode, de apps |
| [Stripmaker](apps/stripmaker.md) | Strips maken: editor, personen, dieren, spullen met opties, bekijken en afspelen, bewegen, mailen |
| [Raadsels](apps/raadsels.md) | Puzzels: lucifers, muntjes, rijtjes, wie hoort er niet bij, raadsels van de uil; slimme hints, niet valsspelen |
| [Tafel×Turbo](apps/tafels.md) | Tafels oefenen: eerst 1, 2, 4, 5 en 10, op volgorde en door elkaar, met een verhaal bij elke som; antwoord typen |
| [Knikkerbaan](apps/knikkerbaan.md) | Een knikkerbaan bouwen: 75 opdrachten in het bos, de Werkplaats, de ruimte en op het Vulkaaneiland, zelf bouwen en bewaren; hoe de natuurkunde werkt en hoe je een opdracht toevoegt |
| [Ouderscherm](apps/ouderscherm.md) | Codes instellen, meekijken, kinderen toevoegen |
| [Wat is er nieuw?](apps/wat-is-er-nieuw.md) | Berichtjes voor de kinderen (één kaart per keer), met voorlezen |

## Voor wie aan School werkt

| Pagina | Over |
|--------|------|
| [ARCHITECTUUR.md](ARCHITECTUUR.md) | Server, apps, API, opslag, configuratie, gegevensmodel |
| [vertalen.md](vertalen.md) | Teksten in taalbestanden, een taal toevoegen, de vertaal-check |
| [zelf-hosten.md](zelf-hosten.md) | Zelf hosten met Docker Compose: voorbeeld, bijwerken, back-up |
| [DEPLOY.md](DEPLOY.md) | Een nieuwe versie op de server zetten, terugdraaien, back-ups |
| [ROADMAP.md](ROADMAP.md) | Wat er nog komt |
| [AGENTS.md](../AGENTS.md) | Afspraken, berichtjes schrijven, een nieuwe app toevoegen |

## Screenshots

De plaatjes in `docs/img/` worden gemaakt met:

```powershell
node tools/screenshots.js
```

Dat start een losse server op deze computer met een tijdelijke datamap en **verzonnen** gebruikers
(Sam, Noor, Papa, Mama), maakt een demo-strip van de ingebouwde tekeningen en fotografeert de schermen
met Chrome of Edge zonder venster. Is poort 8899 al bezet, kies dan een andere met de omgevingsvariabele
`DEMO_POORT`. Met `--demo` erachter start alleen die server, om zelf rond te kijken; de
codes staan dan in het venster. De echte configuratie en data worden nooit gebruikt. De publiek-check
(`node tools/check-publiek.js`) keurt afbeeldingen in `docs/` af die niet door dit script gemaakt zijn.
