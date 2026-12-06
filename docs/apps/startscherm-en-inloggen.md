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

Na het inloggen staan de apps als grote tegels op het scherm. Een app komt erbij met één regel in
`apps/apps.json` (zie [AGENTS.md](../../AGENTS.md), "Een nieuwe app toevoegen").

![Apps](../img/start-apps.png)

Bovenaan staat 📣 **Wat is er nieuw?**: zie [Wat is er nieuw?](wat-is-er-nieuw.md).

## Achter de schermen

- Codes worden alleen als plaatjesnummers verstuurd en als hash bewaard (`data/gebruikers.json`),
  sessies in `data/sessies.json`. Zie [ARCHITECTUUR.md](../ARCHITECTUUR.md) voor de API.
- Welke kinderen en ouders er zijn, staat in de eigen configuratie (`config/school.config.json`,
  niet in Git). Ouders kunnen ook kinderen toevoegen op het ouderscherm.
- Komt er een nieuwe versie online terwijl het startscherm openstaat, dan ververst het zichzelf.
