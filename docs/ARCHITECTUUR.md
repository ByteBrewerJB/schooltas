# Architectuur

## Overzicht

```
Browser  ──HTTP──►  server.js (Node, poort 8800)
                      ├─ /                startscherm (start/), tegels uit /apps.json
                      ├─ /site.json       titel en naam van het kind (uit de configuratie)
                      ├─ /apps.json       het app-register (apps/apps.json)
                      ├─ /health          voor de Docker-healthcheck
                      └─ /<id>/...        een app uit apps/<id>/
                            ├─ public/    browserkant (statische bestanden)
                            └─ api.js     serverkant (bijvoorbeeld /strip/api/...)
                      data/<id>/          bestanden per app (volume in Docker)
```

Bewuste keuzes:

- **Geen dependencies.** Alleen ingebouwde Node-modules. Niets te updaten via npm, kleine image.
- **Elke app een eigen map** met relatieve paden, eigen API onder `/<id>/` en eigen data in `data/<id>/`.
  Een nieuwe app = nieuwe map + één regel in `apps/apps.json` (zie AGENTS.md).
- **Bestanden in plaats van een database.** Makkelijk te back-uppen en te herstellen.
- **Niets echt weggooien.** Verwijderen verplaatst naar `data/<id>/prullenbak/`.
- **Atomisch opslaan.** Eerst naar `.tmp`, dan hernoemen.
- **Geen privégegevens in de code.** Alles wat eigen is komt uit de configuratie.

## Configuratie

`config/school.config.json` (niet in Git) met uitleg per sleutel in `config/school.config.example.json`.

- De server leest `site.titel`, `site.kindNaam`, `lokaal.poort` en `lokaal.dataMap`
  (`lib/config.js`). Omgevingsvariabelen gaan voor: `SCHOOL_TITEL`, `SCHOOL_KIND`, `PORT`, `DATA_DIR`.
  In Docker zet de Portainer-stack die variabelen; zonder configuratie gelden veilige standaarden.
- `deploy/deploy.py` leest de server-, Portainer- en webwaarden en maakt daar de stackvariabelen van.
- Het School-menu leest de poort, het domein en de titel.
- `node tools/check-publiek.js` gebruikt alle ingevulde waarden als lijst van woorden die niet in Git mogen.

## Stripmaker (`apps/strip/`)

| Methode | Pad | Doel |
|---------|-----|------|
| GET | `/strip/api/strips` | Lijst van strips (uit de `.meta.json`-bestanden), nieuwste eerst |
| GET | `/strip/api/strips/:id` | Eén strip ophalen |
| PUT | `/strip/api/strips/:id` | Strip opslaan (body: strip-JSON, max 80 MB) |
| DELETE | `/strip/api/strips/:id` | Strip naar de prullenbak |
| GET | `/strip/api/images` | Lijst van geüploade plaatjes (relatieve url's `plaatjes/<naam>`) |
| POST | `/strip/api/images` | Plaatje uploaden als data-URL (max 30 MB) |
| DELETE | `/strip/api/images/:naam` | Plaatje naar de prullenbak |
| GET | `/strip/plaatjes/:naam` | Een geüpload plaatje |
| GET | `/strip/api/websearch?q=&soort=&page=` | Plaatjes zoeken op internet |
| POST | `/strip/api/webimage` | Plaatje van internet ophalen en als data-URL teruggeven |
| GET | `/strip/api/mail` | Is mail ingesteld, en welke ontvangers (alleen namen) |
| POST | `/strip/api/mail` | Strip als PNG mailen naar een ontvanger uit `mail.json` |

ID's en bestandsnamen worden met een strikte regex gecontroleerd; paden buiten `public/` worden geweigerd.

### Opslag (`data/strip/`)

| Pad | Inhoud |
|-----|--------|
| `strips/<id>.json` | Volledige strip (plaatjes zitten er als data-URL in) |
| `strips/<id>.meta.json` | Titel, auteur, datums, aantal pagina's, thumbnail |
| `plaatjes/` | Geüploade plaatjes (de eigen verzameling) |
| `prullenbak/` | Verwijderde strips en plaatjes, met tijdstempel |
| `mail.json` | SMTP-gegevens en ontvangers (**geheim**, niet in Git) |
| `mail.log` | Verzonden mails |

**Migratie:** vóór de app-suite stond dit direct in `data/`. Bij het starten verhuist de Stripmaker
oude `data/strips`, `plaatjes`, `prullenbak`, `mail.json`, `mail.log` vanzelf naar `data/strip/`.
Er wordt nooit iets overschreven; wat al bestaat blijft staan en komt in de log. Een tweede start doet niets.

In Docker is `data/` een volume (`/app/data` in de container, `server.dataRoot` op de server).

## Veiligheid

- Alleen bedoeld voor het thuisnetwerk. Er is geen login; Traefik laat alleen `web.lanCidr` toe.
- Het kind kan alleen mailen naar vaste namen; adressen intypen kan niet. Maximaal 20 mails per dag.
- Internetplaatjes worden via de server opgehaald (`webimages.js`), met controles op adres en type.
- De container draait read-only, zonder extra rechten, als gebruiker `node` (uid 1000).
