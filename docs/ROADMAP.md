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

- [x] Raadsels: tweede app, puzzels in levels, antwoorden alleen op de server
- [x] Openbaar op GitHub als Schooltas (AGPL-3.0): CI, releases naar ghcr.io, Dependabot, sjablonen
- [x] Zelf hosten met Docker Compose (`docs/zelf-hosten.md`)
- [x] Lint (ESLint, aanbevolen regels) in CI
- [x] Voorlezen op één plek (`start/spraak.js`), werkt ook op Android-tablets en iPads
- [x] Raadsels: slimme hints (eerst zelf denken)
- [x] Stripmaker: afspelen met voorlezen, plaatjes die bewegen, bewegende delen, mensen en dieren die
      bewegen (alles zelf aan te zetten, standaard uit)
- [x] Knikkerbaan: vierde app, bouwen met planken, bochten en loopings; vijftien opdrachten en eigen banen
- [x] Knikkerbaan fase 2: de Werkplaats, vijftien moeilijke opdrachten met kettingreacties en eigen machines
- [x] Knikkerbaan fase 3: de ruimte, twintig opdrachten in vier werelden, weetjes, een maanbasis en "Verras me!"
- [x] Knikkerbaan fase 4: het Vulkaaneiland (vanaf 75 sterren), 25 heel moeilijke opdrachten met water, vuur, stoom en stroom, een uitvindersboek en een machinedraak
- [x] Back-up vóór een deploy probeert het opnieuw als er net iemand opslaat
- [x] School als app op tablet, telefoon en laptop (PWA): eigen icoon, heel scherm, pagina voor als er geen verbinding is

## To-do
- [ ] Dagelijkse back-up van de datamap op de server instellen, met retentie
      (nu alleen een back-up vóór elke deploy)
- [ ] Oude images op de server opruimen (bijvoorbeeld de laatste 5 tags bewaren)
- [ ] Back-ups ook buiten de server bewaren
- [ ] Branch protection: pull requests en geslaagde checks verplicht op `main` zodra er andere bijdragers
      zijn; dan het deployen verplaatsen naar ná de merge (nu pusht alleen de eigenaar)

## Later
- [ ] **Windows-versie voor wie geen server heeft** (Docker blijft de hoofdroute):
  - één losse exe via Node SEA (single executable application): server en bestanden zitten erin, hij start
    een lokale server en opent de browser;
  - een installer per gebruiker met Inno Setup, zonder adminrechten;
  - gebouwd door GitHub Actions en als bestand bij de release gezet;
  - eerst zonder handtekening, later gratis code signing voor open source aanvragen bij de SignPath Foundation.

## Seizoenen in de Stripmaker
Seizoenspakketten (zie "Seizoenen" in [stripmaker.md](apps/stripmaker.md)). Klaar: Kerst & Oud en Nieuw.
- [ ] Pasen (paaseieren, paashaas, kuikens, lente; `seizoen: { pasen: [-14, 1] }`)
- [ ] Koningsdag (vlaggetjes, oranje, vrijmarkt, kroon; eind april)
- [ ] Zomer (strandspullen, zwembad, ijsjes, zonnebril; juli en augustus)
- [ ] Halloween (pompoen, spookjes, vleermuis, verkleden; eind oktober)
- [ ] Sinterklaas (stoomboot, schoen, pepernoten, mijter; half november tot 5 december)

## Meer apps
Ideeën om samen met het kind te kiezen, bijvoorbeeld rekenen oefenen, spelling/woordjes, lezen of
een werkstukmaker. Elke app krijgt een eigen map, eigen data en een tegel op het startscherm
(zie "Een nieuwe app toevoegen" in [AGENTS.md](../AGENTS.md)).
