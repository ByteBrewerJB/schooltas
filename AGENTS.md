# Afspraken voor wie aan deze repo werkt

- Doelgroep is een kind: eenvoudige, vrolijke, Nederlandstalige interface.
- **Geen npm-dependencies** zonder overleg; alleen ingebouwde Node-modules.
- **De repo is openbaar** (Schooltas op GitHub, AGPL-3.0). Geen namen, IP-adressen, domeinen, servernamen,
  lokale paden, e-mailadressen of wachtwoorden in Git, ook niet in een commitbericht. Zulke waarden horen in
  `config/school.config.json` (niet in Git; uitleg in `config/school.config.example.json`).
- `data/` is gebruikersdata en bevat geheimen: nooit committen, nooit overschrijven zonder back-up. Testen doe
  je met verzonnen gebruikers en een tijdelijke datamap: `node tools/screenshots.js --demo`.
- Verwijderen = naar de `prullenbak/` van de app, nooit echt weg, zodat een kind geen werk kwijtraakt.
- Meldingen van GitHub (code scanning, Dependabot, secret scanning): zie de tabel in `SECURITY.md`.
  Echte problemen oplossen; een melding sluiten alleen met reden en na akkoord van de eigenaar.
- Afspraken met andere bijdragers (eigen werk, geen namaak van bestaande apps, zelf hosten): `CONTRIBUTING.md`.
- Documentatie bijwerken bij elke wijziging aan API, opslag, configuratie of deploy (`docs/`).
- **Geen vaste tekst in de code.** Nieuwe tekst voor gebruikers is een sleutel in `locales/nl.json` (School)
  of `apps/<id>/locales/nl.json` (een app), gebruikt met `tr('...')`, `data-tr="..."` of `Fout(status, '...')`.
  Zie `docs/vertalen.md`.

## Controleren, committen en deployen

Eén keer, vlak vóór de commit (samen een paar tellen; GitHub draait ze ook, met ESLint en een Docker-build erbij):

```bash
node tools/check-publiek.js && node tools/check-i18n.js && node tools/rooktest.js
```

De rooktest draait ook de losse tests (`tools/test-*.js`). Werk je aan één onderdeel, dan is de test daarvan
tussendoor genoeg. ESLint lokaal draaien: zie "Lint" in `docs/DEPLOY.md`.

Op de computer van de eigenaar (daar staat `config/school.config.json`) gaat elke commit op `main` meteen live,
zodat `main` altijd is wat de kinderen gebruiken: `python deploy/deploy.py --ja` en daarna `git push`. De deploy
maakt zelf een back-up en draait terug als er iets misgaat. Mislukt hij, stop dan en meld het aan de eigenaar.
Maak er geen git-hook van. Op een andere branch, in een cloudsessie of als bijdrager deploy je niet: push je
branch, dan gaat het live na de merge. De inloggegevens voor de server staan in de private beheermap uit de
configuratie, nooit in deze repo.

## Wat is er nieuw?

Verandert er iets wat de kinderen zien of kunnen doen, zet dan in dezelfde commit een berichtje bovenaan
`apps/nieuws.json`. Ze krijgen het na het inloggen te zien, en het kan worden voorgelezen.

- Schrijf voor een kind van 6 tot 9 jaar: korte zinnen, concreet ("tik op een dier en dan op Aanpassen"),
  geen vaktaal. Eén emoji, een korte titel en 2 tot 4 zinnen.
- Gebruik geen echte namen; `{naam}` wordt de naam van het kind dat kijkt.
- Een `id` verandert nooit (dan zou iedereen het opnieuw zien). `voor` is optioneel (`["kind"]`, `["ouder"]`
  of gebruikers-id's).
- `deploy.py` waarschuwt als `start/` of een `apps/*/public/` veranderd is zonder nieuw berichtje.
  Gaat het om iets onzichtbaars (een bugfix achter de schermen), dan mag je de waarschuwing negeren.

## Spullen, achtergronden en geluiden toevoegen (Stripmaker)

Nieuwe dingen voor de Stripmaker komen in een **pakket**: één bestand per thema in
`apps/strip/public/pakketten/` (uitleg in `pakket.js`, voorbeeld `muziek.js`, stappen in
`docs/apps/stripmaker.md`, "Een pakket maken"). Id's van bestaande dingen veranderen nooit en bestaande
tekeningen blijven precies gelijk. Alles zelf tekenen (SVG) en geluiden zelf maken (Web Audio). Alleen
wat je echt niet goed kunt namaken (dieren, stemmen, natuur) mag een opname zijn: **alleen CC0** (geen andere licenties), kort,
mono mp3, in `apps/strip/public/geluiden/` met een regel in `geluiden/BRONNEN.md` (zie `docs/apps/stripmaker.md`).

Elke nieuwe tekening krijgt ook een regel in `ANIM.PAST` (`anim.js`): welke bewegingen erbij passen. Delen die
mogen bewegen (wielen, vlammen, lampjes) krijgen een naam met `D(...)` in de tekening; stil ziet het er precies
hetzelfde uit. `node tools/test-anim.js` (ook in de rooktest) faalt als er iets ontbreekt.

## Voorlezen

Alles wat wordt voorgelezen gaat via `start/spraak.js` (`Spraak.zeg`, `Spraak.stop`). Nooit zelf
`speechSynthesis` aanroepen: tablets hebben valkuilen waar dat bestand omheen werkt.

## Puzzels toevoegen (Raadsels)

Puzzels en antwoorden staan alleen op de server, in `apps/raadsels/puzzels/` (nooit in `public/` of in
`locales/`: alles daar gaat naar de browser). Zelf bedenken en schrijven, geen puzzels of raadsels overnemen.
Na elke wijziging `node tools/test-raadsels.js` draaien. Stappen en voorbeelden: `docs/apps/raadsels.md`.

## Een nieuwe app toevoegen

1. Maak een map `apps/<id>/` (`<id>` = kleine letters, bijvoorbeeld `rekenen`).
2. Zet de browserkant in `apps/<id>/public/` (met `index.html`; neem de regels voor het icoon en het manifest in de
   `<head>` over van een andere app). Gebruik **relatieve** paden
   (`api/...`, `style.css`), want de app draait onder `/<id>/`.
3. Zet de teksten in `apps/<id>/locales/nl.json` (zie `docs/vertalen.md`).
4. Server-kant nodig? Maak `apps/<id>/api.js` met `create({ dataDir, log })` die
   `{ handle(req, res, rel, ctx), healthy() }` teruggeeft; `rel` is het pad na `/<id>`. Geef `true` terug
   als de app het verzoek heeft afgehandeld. Apps zijn alleen bereikbaar na inloggen:
   `ctx.gebruiker` is voor wie je werkt (`id`, `naam`, `rol`), `ctx.meekijken` is `true` als een ouder
   bij een kind meekijkt. Bewaar werk **per gebruiker** in `dataDir/<ctx.gebruiker.id>/`; gedeelde
   instellingen mogen in `dataDir`. Gedeelde hulpjes staan in `lib/http.js`. Klein voorbeeld: `apps/tafels/api.js`.
5. Voeg één regel toe aan `apps/apps.json` (id, naam, icoon, kleur, uitleg): dan staat de tegel
   op het startscherm.
6. Laat de controles de app kennen: de pagina in `PAGINAS` (`eslint.config.js`), de adressen in `CONTROLES`
   (`tools/rooktest.js`) en een eigen `tools/test-<id>.js` als er iets te rekenen of na te kijken valt.
7. Schrijf `docs/apps/<id>.md` (met een regel in `docs/README.md`), voeg schermen toe aan `tools/screenshots.js`
   en zet een berichtje in `apps/nieuws.json`.
