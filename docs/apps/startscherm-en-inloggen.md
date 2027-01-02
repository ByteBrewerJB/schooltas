# Startscherm en inloggen

[← Documentatie](../README.md)

Het startscherm (`/`) is de voordeur van School. Elk kind heeft een eigen tegel en logt in met een
geheime **plaatjescode**. Daarna ziet het zijn eigen apps en alleen zijn eigen werk.

![Wie ben jij?](../img/start-wie-ben-jij.png)

## Inloggen met plaatjes

Het kind tikt op zijn tegel en daarna op zijn geheime plaatjes (standaard 3 voor een kind, 4 voor een
ouder). Er staan 12 plaatjes om uit te kiezen; de stipjes laten zien hoeveel er al getikt zijn.

![Plaatjescode](../img/start-plaatjescode.png)

- Te vaak fout (5 keer)? Dan moet je 30 tellen wachten.
- Kinderen blijven 30 dagen ingelogd, ouders 2 uur (instelbaar in de configuratie).
- 🔄 **Wisselen** logt uit, zodat een ander kind kan inloggen.
- Ouders gaan via **👪 Ouders** onder de tegels. De allereerste keer bedenkt een ouder daar een eigen
  code; daarna stelt die op het [ouderscherm](ouderscherm.md) de codes voor de kinderen in.

## De apps

Na het inloggen staan de apps als grote tegels op het scherm. Op een telefoon staan de prenten
naast de titels. Op een breed scherm staan ze erboven. Een app komt erbij met één regel in
`apps/apps.json` (zie [AGENTS.md](../../AGENTS.md), "Een nieuwe app toevoegen").

![Apps](../img/start-apps.png)

**Ga verder met je strip** opent direct de laatst bewerkte strip. De knop verschijnt alleen als
Stripmaker aanstaat en het actieve profiel een strip heeft. Een ouder die meekijkt ziet de
laatste strip van het kind. De gewone tegel opent altijd **Mijn strips**.

Met de megafoon bovenaan open je [Nieuws](wat-is-er-nieuw.md).

## Letters kiezen

School gebruikt standaard de **Leesletter** (Andika): een letter die gemaakt is voor kinderen die leren
lezen, met de a en de g zoals je ze op school leert schrijven, en een duidelijk verschil tussen l, I en 1.
Met 🔤 **Letters** kiest een kind zelf een andere letter; elke keuze staat in zijn eigen letter, met het
zinnetje "Sam zag een ufo in de tuin.". Ouders kunnen het per kind instellen op het
[ouderscherm](ouderscherm.md).

![Letters kiezen](../img/letters-kiezen.png)

| Keuze | Letter | Waarom |
|-------|--------|--------|
| Leesletter (standaard) | Andika | Gemaakt voor beginnende lezers |
| Stripletter | Comic Neue | Lijkt op een stripboek |
| Schrijfletter | Playpen Sans | Lijkt op handschrift |
| Rustige letter | Lexend | Veel ruimte tussen de letters |

De keuze wordt per persoon op de server bewaard (`data/instellingen.json`), dus hij werkt op elk apparaat.
De nieuwe navigatie en apptegels gebruiken Lexend voor de koppen. De profielkeuze gebruikt Comic Neue.
Alle letters staan op de eigen server (`start/fonts/`), dus
er gaat niets naar internet; ze hebben een vrije licentie (SIL Open Font License, zie `start/fonts/README.md`).

## School als app op het apparaat

School kan als app (PWA) op een tablet, telefoon of laptop staan: een eigen icoon met een gele schooltas, en
het hele scherm zonder adresbalk. Tik op het apparaat van het kind op **👪 Ouders**. Onder de ouders (en onderaan
het [ouderscherm](ouderscherm.md)) staat **📲 School als app**:

![School als app](../img/start-als-app.png)

| Apparaat | Hoe |
|----------|-----|
| Android, Windows, Chromebook (Chrome of Edge) | Tik op **Zet op dit apparaat** |
| iPad en iPhone (Safari) | **Delen** en dan **Zet op beginscherm** |
| Andere browsers | Via het menu van de browser, als die het kan |

- Het vak is weg als School al als app geopend is.
- De site moet via **https** draaien (of op `localhost`), anders laat de browser het niet toe. Een iPad kan het
  ook zonder https.
- Op een iPad moet het kind in de app één keer opnieuw inloggen.
- De app heeft de server nodig: zonder verbinding kun je niet werken. Je ziet dan een slapende schooltas met
  **Even geen verbinding**. Die pagina blijft zoeken en gaat vanzelf verder als de server er weer is.

![Even geen verbinding](../img/start-offline.png)

## Achter de schermen

- Codes worden alleen als plaatjesnummers verstuurd en als hash bewaard (`data/gebruikers.json`),
  sessies in `data/sessies.json`. Zie [ARCHITECTUUR.md](../ARCHITECTUUR.md) voor de API.
- Welke kinderen en ouders er zijn, staat in de eigen configuratie (`config/school.config.json`,
  niet in Git). Ouders kunnen ook kinderen toevoegen op het ouderscherm.
- Komt er een nieuwe versie online terwijl het startscherm openstaat, dan ververst het zichzelf.
