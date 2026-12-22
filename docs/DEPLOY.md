# Bouwen en deployen

Zo komt een nieuwe versie van School op de server. Alle eigen waarden (server, Portainer, domein,
netwerk) staan in `config/school.config.json`; zie `config/school.config.example.json` voor uitleg.

## Het idee

```
code aanpassen ─► lokaal testen (School-menu) ─► commit ─► Deploy (School-menu of deploy.py)
```

- Alleen **gecommitte** code gaat naar de server (`git archive HEAD`). Met niet-gecommitte
  wijzigingen weigert de deploy.
- De image heet `<server.imageNaam>:<korte commit-hash>`, zo zie je altijd welke versie live is.
- De image wordt **op de server** gebouwd; er is geen registry nodig.
- Vóór het wisselen wordt altijd een back-up van de datamap gemaakt.
- Lukt de controle na het wisselen niet, dan gaat alles **automatisch terug**.

## GitHub

De code staat openbaar op GitHub (repo `schooltas`, remote `origin`). Na elke commit op `main`: deployen
en `git push` (ook via het School-menu: **Naar GitHub pushen**). Op GitHub draait dan:

- **CI** (`.github/workflows/ci.yml`, bij elke push en pull request): de publiek-check inclusief de hele
  geschiedenis, de vertaal-check (`tools/check-i18n.js`), `tools/rooktest.js` (syntax van alle JS, geldige JSON, de losse
  tests, geen npm-pakketten in de app, server starten met de voorbeeldconfiguratie), lint met ESLint (zie hieronder) en een Docker-build met gezondheidscontrole. Op GitHub is er geen
  `school.config.json`, dus daar controleert de publiek-check alleen de algemene patronen; de check met je
  eigen privéwoorden draait lokaal en in `deploy.py`.
- **Release** (`.github/workflows/release.yml`, bij een tag `v*`): bouwt de image en zet die op
  `ghcr.io/<eigenaar>/schooltas:<versie>` en `:latest`, plus een GitHub-release met notities. Zo kunnen
  anderen Schooltas zelf hosten. Een release maken:

```powershell
git tag v0.2.0
```

```powershell
git push origin v0.2.0
```

- **Dependabot** houdt de GitHub Actions en het Docker-basisimage bij (er zijn geen npm-pakketten).

GitHub kan de eigen server niet bereiken en deployt dus niets; dat blijft `deploy.py` op de laptop doen.

## Lint

ESLint controleert alle JavaScript met alleen de **aanbevolen regels** (geen opmaakregels, geen Prettier):
onbekende namen, ongebruikte variabelen en echte foutjes. De config staat in `eslint.config.js`. De
browserbestanden zijn gewone `<script>`s die samen één globale ruimte delen; de config leest daarom de
`index.html`-pagina's en geeft elk script de namen die de andere scripts op dezelfde pagina maken.

ESLint is alleen gereedschap voor CI: het staat niet in Git (geen `package.json`), niet in de Docker-image en
de app gebruikt het niet. Lokaal draaien (eenmalig installeren in `node_modules/`, dat in `.gitignore` staat):

```bash
npm install --no-save --no-package-lock eslint@10.16.0 @eslint/js@10.0.1 globals@17.15.0
npx eslint .
```

Een nieuwe browserpagina? Zet hem in `PAGINAS` in `eslint.config.js`.

## Deployen

Via het School-menu: eerst **Deploy proberen (dry-run)**, dan **Deploy naar server**. Of in een terminal:

```powershell
python deploy\deploy.py --dry-run
```

```powershell
python deploy\deploy.py
```

Wat `deploy.py` doet:

1. **Controles**: Git schoon, de publiek-check (`tools/check-publiek.js`) slaagt, de vertaal-check
   (`tools/check-i18n.js`) vindt geen ontbrekende sleutels (vaste tekst geeft alleen een waarschuwing), de stack bestaat in
   Portainer, de datamap bestaat en er is genoeg schijfruimte. Bij `--dry-run` stopt het hier en laat het
   zien wat het zou doen.
2. **Bouwen**: de code van de huidige commit gaat naar de server en wordt daar gebouwd als
   `<imageNaam>:<commit>` (en `:latest`).
3. **Back-up**: `server.dataRoot` wordt ingepakt naar `server.backupMap/school-<tijd>-voor-<commit>.tar.gz`.
   Alleen de laatste `server.backupsBewaren` (standaard 14) blijven bewaard.
   Wordt er tijdens het inpakken net een strip opgeslagen (tar: "file changed as we read it"), dan probeert
   de deploy het na 3 seconden opnieuw, tot 5 keer. Elke andere fout bij de back-up stopt de deploy meteen.
4. **Wisselen**: de Portainer-stack krijgt `deploy/docker-compose.yml` (zonder `build:`) en variabelen
   uit de configuratie, met `SCHOOL_IMAGE` op de nieuwe image.
5. **Controleren** (maximaal 2,5 minuut): de container is `healthy` op de nieuwe image,
   `/health`, `https://<web.domein>/`, `/api/site` en `/strip/app.js` geven 200, de app-API geeft zonder
   inloggen 401, en op de server staan minstens evenveel strips als vóór de deploy (geteld in de datamap,
   want de apps zitten achter een login).
6. **Terugdraaien** als stap 5 niet lukt: de stack gaat terug naar de vorige stackfile en variabelen,
   en de datamap wordt teruggezet uit de back-up van stap 3. De data van de mislukte poging blijft
   apart staan in `<dataRoot>-mislukt-<tijd>`.

Elke run schrijft een logboek in `deploy/runs/` (niet in Git), met daarnaast een kopie van de vorige
stackinstellingen.

## Toegang tot de server

`deploy/servertoegang.py` gebruikt een private beheermap (`server.beheerMap`) met `dashboard.py`
(SSH-commando, wachtwoord, bekende host key) en een `.env` met de Portainer-API-sleutel. Die map wordt
alleen ingelezen: er wordt niets gekopieerd of getoond, en wachtwoorden gaan nooit als argument mee.

## Eerste keer (nieuwe server)

1. **DNS**: zorg dat `web.domein` thuis naar de server wijst.
2. **Datamap** op de server, eigenaar uid 1000 (de `node`-gebruiker in de container):
   `sudo mkdir -p <dataRoot> <backupMap>` en `sudo chown -R 1000:1000 <dataRoot>`.
3. **Data** overzetten naar `<dataRoot>` (een map per app, of de oude indeling: die wordt bij de
   start vanzelf verhuisd).
4. **Image** bouwen op de server: `docker build -t school:<commit> .` in een kopie van de repo.
5. **Stack** aanmaken in Portainer met de naam uit `portainer.stack`, inhoud `deploy/docker-compose.yml`
   zonder het `build:`-blok, en de variabelen uit de tabel hieronder.
6. Daarna gaat elke update met `deploy.py`.

| Stackvariabele | Komt uit |
|----------------|----------|
| `SCHOOL_IMAGE` | `<server.imageNaam>:<commit>` |
| `HOST_PORT` | `web.hostPoort` |
| `DATA_ROOT` | `server.dataRoot` |
| `TRAEFIK_ENABLED` | `web.traefik` |
| `WEB_DOMAIN` | `web.domein` |
| `PROXY_CLIENT_CIDR` | `web.lanCidr` |
| `PROXY_HOST_GATEWAY` | `web.proxyGateway` (gateway van het Docker-netwerk van Traefik) |
| `SCHOOL_TITEL` | `site.titel` |
| `SCHOOL_SITE_B64` | de hele `site`-sectie (gebruikers, login, legacyEigenaar) als base64-JSON |

## Handmatig terugdraaien

Zet in Portainer `SCHOOL_IMAGE` op een eerdere tag (`docker image ls school` op de server) en update de
stack. Was er sindsdien een datamigratie, zet dan ook de datamap terug uit `<backupMap>`:
stack stoppen, `<dataRoot>` opzij zetten, het archief uitpakken in de bovenliggende map, stack starten.

## Back-ups

Er is nu alleen de back-up vóór elke deploy. Een dagelijkse back-up staat op de
[roadmap](ROADMAP.md). Handmatig:

```sh
sudo tar -czf <backupMap>/school-$(date +%F).tar.gz -C <bovenliggende map van dataRoot> data
```

## Geheimen

`data/strip/mail.json` (mail-app-wachtwoord) staat alleen in de datamap, nooit in Git of in de image.
`config/school.config.json` staat ook niet in Git.
