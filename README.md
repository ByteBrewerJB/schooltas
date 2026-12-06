# School – schoolapps voor een kind

Een eigen startpunt voor school- en leerapps voor een kind: een startscherm met grote tegels,
en achter elke tegel een app. De eerste app is de **Stripmaker** (strips tekenen en vertellen).

- Draait als Docker-container op een eigen server, achter Traefik, alleen bereikbaar op het thuisnetwerk
- Geen npm-pakketten: alleen Node.js (18 of nieuwer)
- Alle eigen gegevens (server, domein, naam van het kind) staan in `config/school.config.json`,
  dat **niet** in Git staat. Begin met het voorbeeld:

```powershell
Copy-Item config\school.config.example.json config\school.config.json
```

## Het School-menu

Dubbelklik **School.vbs** (of de snelkoppeling "School" op het bureaublad). Je krijgt een venster met:

| Knop | Wat het doet |
|------|--------------|
| Lokaal starten / stoppen | De ontwikkelversie op deze computer (`node server.js`, log in `data/server.log`) |
| Lokaal openen | http://localhost:8800/ (poort uit de configuratie) |
| Server openen | De echte site (domein uit de configuratie) |
| Deploy proberen (dry-run) | Alles controleren zonder iets te veranderen |
| Deploy naar server | De gecommitte versie live zetten (vraagt eerst om bevestiging) |
| Publiek-check | Controleert of er geen privégegevens in Git staan |
| Configuratie openen | Opent `config/school.config.json` |

De knoppen komen uit `tools/menu.json`; een nieuwe knop is één regel erbij.

## Zo werken we

1. Iets aanpassen in de code.
2. Menu: **Lokaal starten** en **Lokaal openen**, en testen.
3. Committen in Git.
4. Menu: **Deploy proberen (dry-run)**, daarna **Deploy naar server**.

Details over de deploy: [docs/DEPLOY.md](docs/DEPLOY.md).

## Documentatie

| Document | Inhoud |
|----------|--------|
| [docs/ARCHITECTUUR.md](docs/ARCHITECTUUR.md) | Hoe het in elkaar zit: server, apps, API, opslag, configuratie |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Hoe een nieuwe versie op de server komt, terugdraaien, back-ups |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Wat er nog komt |
| [AGENTS.md](AGENTS.md) | Afspraken voor wie (of welke AI) aan de code werkt, en hoe je een app toevoegt |

## Waar staat alles?

```
server.js               webserver: startscherm op /, elke app onder /<id>/
lib/                    gedeelde hulpjes (http, configuratie)
start/                  het startscherm
apps/apps.json          het app-register (één regel per tegel)
apps/strip/             de Stripmaker: public/ (browser), api.js (server), mailer.js, webimages.js
config/                 school.config.example.json (uitleg); je eigen school.config.json (niet in Git)
data/                   NIET in Git: data per app, bijvoorbeeld data/strip/ (strips, plaatjes, prullenbak, mail.json)
deploy/                 deploy.py, docker-compose.yml (Portainer-stack)
tools/                  School-menu, menu.json, check-publiek.js, icoon
```

Zonder menu kan het ook: `node server.js` (andere poort: `$env:PORT=9000`).

## Mailen vanuit de Stripmaker

Met de knop 📧 Mailen kan het kind een strip als plaatje mailen, alleen naar de namen in
`data/strip/mail.json`. Kopieer `apps/strip/mail.voorbeeld.json` naar `data/strip/mail.json` en vul
de ontvangers in, plus een Gmail-adres met een app-wachtwoord. Maximaal 20 mails per dag;
verstuurde mails staan in `data/strip/mail.log`. Dit bestand bevat een wachtwoord en staat daarom niet in Git.
