# School – schoolapps voor kinderen

Een eigen startpunt voor school- en leerapps voor kinderen. Elk kind tikt op zijn eigen tegel, logt in
met een geheime **plaatjescode** en krijgt zijn eigen apps en zijn eigen werk. De eerste app is de
**Stripmaker**: strips tekenen en vertellen, met muziek en geluidjes.

![Het startscherm](docs/img/start-apps.png)

| | |
|---|---|
| ![Stripmaker](docs/img/stripmaker-editor.png) | ![Bekijken](docs/img/stripmaker-bekijken.png) |
| **[Stripmaker](docs/apps/stripmaker.md)**: personen, dieren met houdingen, 60 spullen met opties, achtergronden, wolkjes, muziek en geluid | **Bekijken** op het hele scherm, en mailen als plaatje of als filmpje |

## Wat zit erin?

- **[Startscherm en inloggen](docs/apps/startscherm-en-inloggen.md)**: een tegel per kind, inloggen met plaatjes, eigen werk per kind, zelf je letters kiezen (standaard een leesletter voor beginnende lezers)
- **[Stripmaker](docs/apps/stripmaker.md)**: de strip-editor, bekijken, printen, mailen
- **[Ouderscherm](docs/apps/ouderscherm.md)**: codes instellen, meekijken bij een kind, kinderen toevoegen
- **[Wat is er nieuw?](docs/apps/wat-is-er-nieuw.md)**: berichtjes over nieuwe dingen, met voorlezen

Alle documentatie: [docs/README.md](docs/README.md).

## Techniek in het kort

- Node.js (18 of nieuwer), **geen npm-pakketten**; alle tekeningen zijn eigen SVG, muziek en geluid
  worden live gemaakt (Web Audio)
- Draait als Docker-container op een eigen server, achter Traefik, alleen bereikbaar op het thuisnetwerk
- Alle eigen gegevens (server, domein, namen van kinderen en ouders) staan in `config/school.config.json`,
  dat **niet** in Git staat. Begin met het voorbeeld:

```powershell
Copy-Item config\school.config.example.json config\school.config.json
```

## Eerste keer inloggen

1. Zet de kinderen en ouders in `config/school.config.json` (`site.gebruikers`).
2. Open de site en tik op **👪 Ouders**. Zolang er nog geen oudercode is, tik je op jezelf en bedenk je
   een code van 4 plaatjes (twee keer invullen).
3. Op het **ouderscherm**: bij elk kind en de andere ouder op **Code instellen** en een code kiezen.
4. Leg het kind zijn plaatjes uit. Na 5 foute pogingen moet het 30 tellen wachten.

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
| Screenshots maken (demo) | Maakt de plaatjes in `docs/img/` opnieuw, met verzonnen namen |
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
| [docs/apps/](docs/README.md) | Een pagina per app, met screenshots (gemaakt met `node tools/screenshots.js`, alleen demo-gegevens) |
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
tools/                  School-menu, menu.json, check-publiek.js, screenshots.js, icoon
```

Zonder menu kan het ook: `node server.js` (andere poort: `$env:PORT=9000`).

## Mailen vanuit de Stripmaker

Met de knop 📧 Mailen kan het kind een strip mailen, alleen naar de namen in
`data/strip/mail.json`. Kopieer `apps/strip/mail.voorbeeld.json` naar `data/strip/mail.json` en vul
de ontvangers in, plus een Gmail-adres met een app-wachtwoord. Maximaal 20 mails per dag;
verstuurde mails staan in `data/strip/mail.log`. Dit bestand bevat een wachtwoord en staat daarom niet in Git.

Bij het mailen kiest het kind wat er meegaat: 🖼️ een **plaatje** (`.png`, de hele strip) of 🎬 een **filmpje**
(een bekijk-bestand, `.html`); de laatste keuze wordt per kind onthouden. Wie het filmpje opent in een browser, ziet de strip vakje voor vakje op het hele scherm, met muziek en geluidjes,
net als ▶️ Bekijken in de app. Er is geen internet of inloggen voor nodig.
