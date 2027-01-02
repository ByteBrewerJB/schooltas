# 🎒 Schooltas

[![CI](https://github.com/ByteBrewerJB/schooltas/actions/workflows/ci.yml/badge.svg)](https://github.com/ByteBrewerJB/schooltas/actions/workflows/ci.yml)
[![Licentie: AGPL-3.0](https://img.shields.io/badge/licentie-AGPL--3.0-blue.svg)](LICENSE)

**Schooltas is een groeiende verzameling eigen school- en creatieve apps voor kinderen, die je zelf host.**
Het doel: kinderen hun creativiteit laten ontdekken, door zelf te maken, te verzinnen en te vertellen.

Elk kind tikt op zijn eigen tegel, logt in met een geheime **plaatjescode** en krijgt zijn eigen apps en
zijn eigen werk. De eerste app is de **Stripmaker**: strips tekenen en vertellen, met muziek en geluidjes.
De tweede is **Raadsels**: puzzels om over na te denken, in levels die steeds moeilijker worden.
Er komen steeds meer apps bij, en jij kunt helpen (zie [Meedoen](#meedoen)).

- **Zelf hosten, geen online dienst.** Je draait Schooltas thuis of op school, op je eigen computer of
  server. Geen accounts bij anderen, geen reclame, geen tracking: het werk van de kinderen blijft bij jou.
- **Eigen apps.** Alles is zelf bedacht en getekend; we maken geen bestaande apps of spellen na.
- **Gemaakt met hulp van AI.** Schooltas is gebouwd door een ouder samen met AI (Claude). De ideeën komen
  van de kinderen en de ouder; de AI hielp met het programmeren. We zijn daar open over, en ook bijdragen
  met hulp van AI zijn welkom.

> **In English:** Schooltas ("school bag") is a growing, self-hosted collection of original school and
> creativity apps for children, starting with a comic maker. The interface is in Dutch. It was built with
> AI assistance (Claude). Licensed under AGPL-3.0. Contributions welcome, see [CONTRIBUTING.md](CONTRIBUTING.md).

![Het startscherm](docs/img/start-apps.png)

| | |
|---|---|
| ![Stripmaker](docs/img/stripmaker-editor.png) | ![Bekijken](docs/img/stripmaker-bekijken.png) |
| **[Stripmaker](docs/apps/stripmaker.md)**: personen, dieren met houdingen, bijna 90 spullen met opties, 30 achtergronden, wolkjes, muziek en geluid | **Bekijken** op het hele scherm, **afspelen** met voorlezen, plaatjes die **bewegen**, en mailen als plaatje of als filmpje |

## Wat zit erin?

- **[Startscherm en inloggen](docs/apps/startscherm-en-inloggen.md)**: een tegel per kind, inloggen met plaatjes, eigen werk per kind, zelf je letters kiezen (standaard een leesletter voor beginnende lezers), en als app op tablet, telefoon of laptop te zetten
- **[Stripmaker](docs/apps/stripmaker.md)**: de strip-editor, bekijken en afspelen (wolkjes één voor één, voorgelezen), plaatjes die bewegen (zelf aan te zetten), printen, mailen
- **[Raadsels](docs/apps/raadsels.md)**: puzzels in levels (lucifers, muntjes, rijtjes, raadsels die worden voorgelezen); eerst zelf denken, dan pas een hint; de antwoorden staan alleen op de server
- **[Tafel×Turbo](docs/apps/tafels.md)**: tafels oefenen zoals op school (eerst 1, 2, 4, 5 en 10; eerst op volgorde, dan door elkaar), met een verhaal bij elke som (auto's met 4 wielen, handen met 5 vingers) en het antwoord zelf typen
- **[Knikkerbaan](docs/apps/knikkerbaan.md)**: een knikkerbaan bouwen in het bos met planken, bochten, trampolines, loopings en een ventilator, en daarna machines in de Werkplaats met wippen, dominostenen, kanonnen en een raket, en dan de ruimte in met lasers, spiegels, sterrenpoorten en een koe, en tot slot naar het Vulkaaneiland met water, lava, stoom en een draak van 25 delen; 75 opdrachten van makkelijk naar moeilijk, en zelf banen en machines bouwen en bewaren
- **[Ouderscherm](docs/apps/ouderscherm.md)**: codes instellen, meekijken bij een kind, kinderen toevoegen
- **[Wat is er nieuw?](docs/apps/wat-is-er-nieuw.md)**: berichtjes over nieuwe dingen, met voorlezen

Alle documentatie: [docs/README.md](docs/README.md).

## Techniek in het kort

- Node.js (18 of nieuwer), **geen npm-pakketten**; alle tekeningen zijn eigen SVG, muziek en de meeste
  geluiden worden live gemaakt (Web Audio); een paar geluiden zijn vrije opnames (CC0)
- Draait als Docker-container op een eigen server, achter Traefik, alleen bereikbaar op het thuisnetwerk
- Alle eigen gegevens (server, domein, namen van kinderen en ouders) staan in `config/school.config.json`,
  dat **niet** in Git staat. Begin met het voorbeeld:

```powershell
Copy-Item config\school.config.example.json config\school.config.json
```

## Zelf hosten

Snel proberen met Docker (de image komt bij elke release op ghcr.io):

```bash
# 1. Maak een eigen configuratie met je kinderen en ouders (uitleg staat in het bestand zelf)
curl -o school.config.json https://raw.githubusercontent.com/ByteBrewerJB/schooltas/main/config/school.config.example.json
# 2. Starten
docker run -d --name schooltas -p 8800:8800 \
  -v "$PWD/school.config.json:/app/config/school.config.json:ro" \
  -v schooltas-data:/app/data \
  ghcr.io/bytebrewerjb/schooltas:latest
```

Open daarna http://localhost:8800/ en volg [Eerste keer inloggen](#eerste-keer-inloggen). Zonder Docker kan
het ook: Node.js 18 of nieuwer en `node server.js`.

Liever `docker compose`? Zie [Zelf hosten met Docker Compose](docs/zelf-hosten.md), met een voorbeeld en
hoe je bijwerkt naar een nieuwe versie.

Zet Schooltas op je eigen netwerk of achter je eigen login, niet zomaar open op internet
(zie [SECURITY.md](SECURITY.md)).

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
5. Pushen naar GitHub (`git push`); daar draaien de publiek-check, de rooktest en de Docker-build nog een keer.

Details over de deploy: [docs/DEPLOY.md](docs/DEPLOY.md). Het School-menu en `deploy/deploy.py` zijn voor
de eigen server van de maker; voor zelf hosten heb je ze niet nodig.

## Meedoen

Ideeën, bugs, tekeningen, teksten en code zijn welkom. Begin bij [CONTRIBUTING.md](CONTRIBUTING.md) en kijk
naar de issues met **good first issue**. Lees ook de [gedragscode](CODE_OF_CONDUCT.md). Een
beveiligingsprobleem meld je privé (zie [SECURITY.md](SECURITY.md)).

## Licentie

[AGPL-3.0](LICENSE). Je mag Schooltas gebruiken, aanpassen en delen. Aanpassingen moeten ook weer openbaar
zijn onder dezelfde licentie, ook als je Schooltas als website voor anderen laat draaien. Lettertypes in
`start/fonts/` hebben hun eigen vrije licentie (SIL OFL, zie de bestanden daar).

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
apps/raadsels/          Raadsels: public/ (browser), api.js (server), puzzels/ (puzzels en antwoorden, alleen op de server)
apps/tafels/            Tafel×Turbo: public/ (browser, met de tekeningen), api.js (server: voortgang en sterren)
apps/knikker/           Knikkerbaan: public/ (browser: natuurkunde, tekeningen, opdrachten), api.js (server: sterren en eigen banen)
config/                 school.config.example.json (uitleg); je eigen school.config.json (niet in Git)
data/                   NIET in Git: data per app, bijvoorbeeld data/strip/ (strips, plaatjes, prullenbak, mail.json)
deploy/                 deploy.py, docker-compose.yml (Portainer-stack)
tools/                  School-menu, menu.json, check-publiek.js, rooktest.js, screenshots.js, icoon
.github/                CI (publiek-check, rooktest, Docker-build), release naar ghcr.io, sjablonen, Dependabot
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
