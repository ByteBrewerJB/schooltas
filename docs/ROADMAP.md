# Roadmap

Het idee: School wordt het vaste startpunt van de kinderen voor school en leren: een startscherm met
tegels, en achter elke tegel een app.

## Klaar
- [x] Stripmaker (strips maken, plaatjes, muziek, geluiden, mailen)
- [x] Docker-image en Portainer-stack, live op de eigen server
- [x] Startscherm op `/` met tegels uit `apps/apps.json`; Stripmaker onder `/strip/`
- [x] Elke app een eigen map (`apps/<id>/`) en eigen data (`data/<id>/`), met automatische migratie
- [x] Deploy-mechanisme (`deploy/deploy.py`): dry-run, back-up vooraf, controles, automatisch terugdraaien
- [x] School-menu op het bureaublad (starten, stoppen, openen, deployen), uitbreidbaar via `tools/menu.json`
- [x] Repo geschikt voor openbaar: eigen waarden in `config/school.config.json`, publiek-check
- [x] Meerdere kinderen, inloggen met een plaatjescode, werk per kind, ouderscherm (codes, meekijken)

- [x] Openbaar op GitHub als Schooltas (AGPL-3.0): CI, releases naar ghcr.io, Dependabot, sjablonen

## To-do
- [ ] Dagelijkse back-up van de datamap op de server instellen, met retentie
      (nu alleen een back-up vóór elke deploy)
- [ ] Oude images op de server opruimen (bijvoorbeeld de laatste 5 tags bewaren)
- [ ] Back-ups ook buiten de server bewaren

## Meer apps
Ideeën om samen met het kind te kiezen, bijvoorbeeld rekenen oefenen, spelling/woordjes, lezen of
een werkstukmaker. Elke app krijgt een eigen map, eigen data en een tegel op het startscherm
(zie "Een nieuwe app toevoegen" in [AGENTS.md](../AGENTS.md)).
