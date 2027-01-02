# Architectuur

## Overzicht

```
Browser  ──HTTP──►  server.js (Node, poort 8800)
                      ├─ /                startscherm (start/): wie ben jij?, plaatjescode, apps, ouderscherm
                      ├─ /api/...         School zelf: site-info, inloggen, ouderscherm (lib/auth.js)
                      ├─ /manifest.webmanifest, /sw.js, /offline.html   School als app (PWA)
                      ├─ /health          voor de Docker-healthcheck (met `versie`)
                      └─ /<id>/...        een app uit apps/<id>/ (alleen na inloggen)
                            ├─ public/    browserkant (statische bestanden)
                            └─ api.js     serverkant (bijvoorbeeld /strip/api/...)
                      data/               gebruikers.json, sessies.json, en data/<app>/<gebruiker>/
```

Bewuste keuzes:

- **Geen dependencies.** Alleen ingebouwde Node-modules. Niets te updaten via npm, kleine image.
- **Elke app een eigen map** met relatieve paden, eigen API onder `/<id>/` en eigen data in `data/<id>/`.
  Een nieuwe app = nieuwe map + één regel in `apps/apps.json` (zie AGENTS.md).
- **Bestanden in plaats van een database.** Makkelijk te back-uppen en te herstellen.
- **Niets echt weggooien.** Verwijderen verplaatst naar `data/<id>/prullenbak/`.
- **Atomisch opslaan.** Eerst naar `.tmp`, dan hernoemen.
- **Geen privégegevens in de code.** Alles wat eigen is komt uit de configuratie.

## Gebruikers en inloggen (`lib/auth.js`)

- **Wie er is** staat in de configuratie (`site.gebruikers`: id, naam, rol `kind`/`ouder`, avatar, kleur).
  Ouders kunnen op het ouderscherm kinderen toevoegen of uit de lijst halen; dat komt in
  `data/gebruikers.json` (de configuratie blijft de basis). Uit de lijst halen wist geen werk.
- **Plaatjescode**: een rij van 3 (kind) of 4 (ouder) uit 12 plaatjes, in volgorde. De server bewaart
  alleen een scrypt-hash met zout in `data/gebruikers.json` (mode 600). Na 5 foute pogingen 30 tellen wachten.
- **Eerste keer**: zolang geen enkele ouder een code heeft, mag een ouder via "Ouders" zelf een code kiezen
  (`POST /api/setup`). Daarna kan alleen een ingelogde ouder codes instellen.
- **Sessies**: willekeurig token in cookie `school_sessie` (HttpOnly, SameSite=Strict, Secure achter https),
  bewaard in `data/sessies.json`. Kinderen blijven 30 dagen ingelogd, ouders 2 uur (instelbaar).
  "Wisselen" logt uit. Een nieuwe code maakt oude sessies van die persoon ongeldig.
- **Meekijken**: een ouder kan bij een kind meekijken; de apps werken dan in de data van dat kind.
- **Wat is er nieuw?**: berichtjes in `apps/nieuws.json` (in Git, zonder namen; `{naam}` wordt ingevuld).
  De browserkant is `start/nieuws.js`, gedeeld door het startscherm en de apps (`<script src="../nieuws.js">`,
  `Nieuws.koppel({ knoppen, magTonen, opNieuweVersie })`). Bij elk laden (ook F5), elke 3 minuten en als het
  tabblad weer in beeld komt wordt `/api/nieuws` opgehaald. Een kind (geen meekijkende ouder) krijgt wat
  het nog niet gezien heeft vanzelf te zien (één kaart per pagina, met de 3 nieuwste; alles wat ongezien was
  telt dan meteen als gezien), met een knop 🔊 Voorlezen (de spraak van de browser, Nederlandse
  stem als die er is); in de Stripmaker alleen op "Mijn strips", in de editor komt er een rood stipje op de
  terugknop. Ouders krijgen alleen het stipje en zien de lijst via de knop 📣. Wat gezien is staat per
  gebruiker in `data/nieuws-gezien.json`, dus het werkt op elk apparaat.
- **Voorlezen**: alle voorleesknoppen (startscherm, Wat is er nieuw?, Stripmaker, Raadsels) gaan via
  `start/spraak.js` (`<script src="../spraak.js">` na `i18n.js`): `Spraak.zeg(tekst, { rate, pitch, klaar })`,
  `Spraak.stop()`, `Spraak.bezig()`, `Spraak.heeftStem()`. Het werkt om bekende tabletproblemen heen: stemmen
  die later binnenkomen (`voiceschanged`), `nl_NL`-taalcodes, geen Nederlandse stem (dan de standaardstem),
  Chrome op Android die een zin direct na `cancel()` laat vallen, lange teksten (per zin), een `onend` die
  niet komt en een pagina die naar de achtergrond gaat. Ziet het ouderscherm geen Nederlandse stem, dan staat
  daar uitleg hoe je er een installeert (Android en iPad).
- **Letters**: `start/letters.js` (gedeeld, `<script src="../letters.js">`) zet `@font-face` voor de letters in
  `start/fonts/` (woff2, eigen server, lang gecachet) en de CSS-variabelen `--lees` (gekozen leesletter) en
  `--kop` (koppen, Comic Neue). De keuze per gebruiker staat in `data/instellingen.json`
  (`{ "<id>": { "letters": "andika" } }`, `lib/instellingen.js`); keuzes: `andika` (standaard), `comic`,
  `schrijf`, `lexend`. De browser onthoudt de laatste keuze in `localStorage` om zonder flits te starten.
  `Letters.ingebakken(ids)` geeft `@font-face` met data-URL's, voor SVG-plaatjes en losse HTML-bestanden.
  Het startscherm gebruikt `data-via-site` omdat `/api/site` de leesletter al meegeeft.
- **Navigatie** gebruikt eigen lijniconen uit `start/schooltas.js` en Lexend uit
  `start/schooltas.css` (SchooltasKop). De prenten in `start/schooltas/` zijn lokale SVG's.
  De startpagina toont bij een app zonder prent het icoon en de kleur uit het appregister.
- **Talen**: alle tekst voor gebruikers staat in `locales/<taal>.json` en `apps/<id>/locales/<taal>.json`
  (`lib/i18n.js` voegt ze samen; Nederlands is de basis en vult ontbrekende sleutels aan). De taal van
  iemand staat in `data/instellingen.json` (`{ "<id>": { "taal": "en" } }`), anders `site.taal`, anders `nl`.
  De browser krijgt de teksten via `/taal.js` en gebruikt `start/i18n.js` (`tr`, `data-tr`, `I18N.datum`);
  fouten van de server zijn `Fout(status, sleutel)` en worden vertaald in de taal van wie het vroeg. Een app
  krijgt `ctx.taal` en `ctx.tr`. Zie [vertalen.md](vertalen.md).
- **Nieuwe versie live**: de server rekent bij het starten een `versie` uit (hash van `start/`, `apps/` en `locales/`) en
  geeft die mee in `/health` en `/api/nieuws`. Ziet een open pagina een andere versie, dan ververst hij
  stilletjes: het startscherm meteen (als er geen venster open is), de Stripmaker op een rustig moment (niet
  slepen, tekenen of typen, geen venster open, een paar tellen niets gedaan of tabblad weg) en pas nadat
  de strip via de gewone weg is opgeslagen; mislukt dat, dan later opnieuw. Na het verversen staan strip,
  blad, vakje, tabblad en scrollplek weer goed (`sessionStorage`) en verschijnt het nieuws.
- **School als app (PWA)**: `server.js` maakt `/manifest.webmanifest` (naam uit de configuratie, iconen uit
  `start/icoon/`). Elke pagina verwijst ernaar met `crossorigin="use-credentials"`, zodat het ook werkt achter een
  eigen login. `start/pwa.js` meldt de service worker aan en toont de installeerknop of uitleg in `#appTip`.
  De service worker (`start/sw.js`) bewaart **alleen** `/offline.html` en bemoeit zich alleen met het openen van een
  pagina: lukt dat niet, duurt het langer dan 10 tellen, of geeft de proxy 403, 502, 503 of 504, dan komt die
  pagina. Scripts, plaatjes en de API gaan nooit via een cache, zodat niemand in een oude versie blijft hangen. De
  `versie` staat in `sw.js`, dus na een deploy haalt de browser de offline-pagina opnieuw op. De iconen komen uit
  `start/icoon/schooltas.svg` met `node tools/iconen.js`; `node tools/test-pwa.js` (ook in de rooktest) kijkt alles na.

| Methode | Pad | Doel |
|---------|-----|------|
| GET | `/api/site` | Titel, gebruikers (zonder codes), wie ingelogd is, en de apps (alleen als je ingelogd bent) |
| POST | `/api/login` | `{ id, code: [n, n, n] }` → cookie |
| POST | `/api/logout` | Uitloggen |
| POST | `/api/setup` | Eerste oudercode kiezen (alleen zolang er geen is) |
| POST | `/api/ouders/code` | (ouder) code instellen voor iemand: `{ id, code }` |
| POST | `/api/ouders/kind` | (ouder) kind toevoegen: `{ naam, avatar, kleur }` |
| DELETE | `/api/ouders/kind/:id` | (ouder) kind uit de lijst halen (werk blijft bewaard) |
| POST | `/api/ouders/als` | (ouder) meekijken bij `{ id }`, of stoppen met `{}` |
| GET | `/api/instellingen` | `{ letters, keuzes, taal, talen }` van wie er werkt (bij meekijken: het kind) |
| POST | `/api/instellingen` | `{ letters }` en/of `{ taal }` bewaren (letters voor wie er werkt, taal voor wie er achter het scherm zit) |
| POST | `/api/ouders/letters` | (ouder) letters instellen voor iemand: `{ id, letters }` |
| POST | `/api/ouders/taal` | (ouder) taal instellen voor iemand: `{ id, taal }` (leeg = standaard van de school) |
| GET | `/taal.js` | `window.I18N_DATA`: alle teksten in de taal van wie er kijkt (aangevuld met Nederlands) |
| GET | `/manifest.webmanifest` | Naam, kleuren en iconen om School als app te installeren |
| GET | `/sw.js` | De service worker, met de versie die live staat erin |
| GET | `/offline.html` | De pagina voor als er geen verbinding is, met de teksten er al in |
| GET | `/api/nieuws` | `{ berichten, versie, rol, meekijken }`: berichtjes "Wat is er nieuw?" voor wie er ingelogd is (met `gezien` per berichtje) en de versie die live staat |
| POST | `/api/nieuws/gezien` | `{ ids }` als gezien bewaren (per gebruiker, in `data/nieuws-gezien.json`) |

Zonder sessie geven de API's van apps `401` en gaat de app-pagina terug naar het startscherm.

## Configuratie

`config/school.config.json` (niet in Git) met uitleg per sleutel in `config/school.config.example.json`.

- De server leest de sectie `site` (titel, gebruikers, login, legacyEigenaar), `lokaal.poort` en
  `lokaal.dataMap` (`lib/config.js`). Omgevingsvariabelen gaan voor: `SCHOOL_SITE_B64` (de hele
  `site`-sectie als base64-JSON), `SCHOOL_TITEL`, `SCHOOL_TAAL` (standaardtaal, anders `site.taal`, anders `nl`), `PORT`, `DATA_DIR`. In Docker zet de Portainer-stack die
  variabelen; zonder configuratie zijn er geen gebruikers en kan niemand inloggen.
- `deploy/deploy.py` leest de server-, Portainer- en webwaarden en maakt daar de stackvariabelen van.
- Het School-menu leest de poort, het domein en de titel.
- `node tools/check-publiek.js` gebruikt alle ingevulde waarden als lijst van woorden die niet in Git mogen.

## Stripmaker (`apps/strip/`)

| Methode | Pad | Doel |
|---------|-----|------|
| GET | `/strip/api/ik` | Voor wie de app nu werkt (en of een ouder meekijkt) |
| GET | `/strip/api/strips` | Lijst van strips (uit de `.meta.json`-bestanden), nieuwste eerst |
| GET | `/strip/api/laatste-strip` | Voor de startpagina. Geeft `{ gebruiker, strip }` met de id van het actieve profiel en `{ id, title, thumb }` van de laatst bewerkte strip, of `strip: null` bij een lege lijst. Bij meekijken geldt het profiel van het kind. |
| GET | `/strip/api/strips/:id` | Eén strip ophalen |
| GET | `/strip/api/strips/:id/versie` | `{ updated }`: van wanneer de strip op de server is |
| PUT | `/strip/api/strips/:id?basis=` | Strip opslaan (body: strip-JSON, max 80 MB). `basis` is de `updated` van de versie waar de browser op verder werkt. Staat er intussen iets anders, dan komt er `409` met `updated` en verandert er niets; de browser bewaart zijn strip dan als kopie. Zonder `basis` is er geen controle |
| DELETE | `/strip/api/strips/:id` | Strip naar de prullenbak, met zijn oudere versies |
| GET | `/strip/api/images` | Lijst van geüploade plaatjes (relatieve url's `plaatjes/<naam>`) |
| POST | `/strip/api/images` | Plaatje uploaden als data-URL (max 30 MB) |
| DELETE | `/strip/api/images/:naam` | Plaatje naar de prullenbak |
| GET | `/strip/plaatjes/:naam` | Een geüpload plaatje |
| GET | `/strip/api/websearch?q=&soort=&page=` | Plaatjes zoeken op internet |
| POST | `/strip/api/webimage` | Plaatje van internet ophalen en als data-URL teruggeven |
| GET | `/strip/api/bibliotheek` | `{ favorieten, recent }` van de spullen-kiezer (sleutels als `o:drumstel`, `a:hond`, `p:sam`, `s:podium`) |
| PUT | `/strip/api/bibliotheek` | Favorieten en laatst gebruikt bewaren (max. 200 en 24) |
| GET | `/strip/api/mail` | Is mail ingesteld, en welke ontvangers (alleen namen) |
| POST | `/strip/api/mail` | Strip mailen naar een ontvanger uit `mail.json`: `{ naar, titel, auteur, bericht, soort, png, html }`. `soort: 'plaatje'` stuurt alleen `png` (data-URL) mee, `soort: 'filmpje'` alleen `html` (de losse bekijk-pagina, max. 15 MB; te groot of leeg = foutmelding "stuur het plaatje"). Zonder `soort` gaan ze allebei mee (oude app; html valt weg boven 15 MB of samen 18 MB) |

Alles werkt in de map van de ingelogde gebruiker (of het kind waarbij een ouder meekijkt).
ID's en bestandsnamen worden met een strikte regex gecontroleerd; paden buiten `public/` worden geweigerd.

### Opslag (`data/strip/`)

Per gebruiker een map `data/strip/<gebruiker>/` met:

| Pad | Inhoud |
|-----|--------|
| `strips/<id>.json` | Volledige strip (plaatjes zitten er als data-URL in) |
| `strips/<id>.meta.json` | Titel, auteur, datums, aantal pagina's, thumbnail |
| `plaatjes/` | Geüploade plaatjes (de eigen verzameling) |
| `bibliotheek.json` | ⭐ Favorieten en 🕘 laatst gebruikt in de spullen-kiezer |
| `versies/<id>/<tijd>.json` | Oudere versies van een strip (zie hieronder); `<tijd>` is wanneer die versie bewaard werd, in milliseconden |
| `prullenbak/` | Verwijderde strips (met hun oudere versies in `<id>-<tijd>.versies/`) en plaatjes, met tijdstempel |

Gedeeld in `data/strip/`:

| Pad | Inhoud |
|-----|--------|
| `mail.json` | SMTP-gegevens en ontvangers (**geheim**, niet in Git) |
| `mail.log` | Verzonden mails (met de naam van het kind) |

#### Oudere versies van een strip

Vlak voor een strip overschreven wordt, zet de server de oude apart: als het kind na een pauze van 10 minuten verder gaat,
en tijdens het werken hoogstens één keer per 10 minuten. De laatste 3 blijven staan, en van 3 eerdere dagen de laatste van
die dag. Terugzetten: sluit de strip op alle apparaten en kopieer `versies/<id>/<tijd>.json` over `strips/<id>.json`.
De miniatuur en de titel in de lijst kloppen weer na de eerste verandering in de strip.

**Wat er in een strip staat:** `pages[].panels[].items[]`. Elk ding heeft een `type`; de tekening komt uit
`apps/strip/public/art.js`.

| Type | Velden voor de tekening |
|------|-------------------------|
| `person` | `p`: huid, haar, kleren, `pose` (houding), `expr` (gezicht), `acc` (extra's) |
| `animal` | `kind`, `expr` (gezicht), `color`, `pose` (houding, zie `ART.ANIMAL_POSES`; leeg = staan) |
| `object` | `kind`, `color`, `opt` (opties zoals `{ deur: 'open' }`; welke er zijn staat bij het spul in `ART.OBJECTS[].opts`) |

Een strip heeft ook `font` (de letters van de strip, zie hierboven; ontbreekt het, dan `comic`).

Bewegen: een strip heeft `beweeg` (aan of uit, standaard uit), elk ding mag `anim` hebben (lijst met
bewegingen uit `ANIM.LIJST`) en elk vakje `weer` (lijst uit `ANIM.WEER`) en `leef` (de achtergrond beweegt).
Een ding kan ook een `route` hebben. De velden `x` en `y` geven het eindpunt als fractie van de
vakbreedte en -hoogte. `tempo` is 0, 1 of 2 voor langzaam, gewoon of snel. Het beginpunt blijft de
gewone positie van het ding. `wanneer` is optioneel en bevat `na` of het id van een tekst in hetzelfde
vak. Zonder waarde of bij een verdwenen tekst start de beweging meteen. De extra bewegingen
onderweg en het tijdschema in `kijkData()` worden berekend bij het tonen. Oude strips werken zonder omzetting.
Bewegende delen (wielen, vlammen, wolken) zijn groepen met `class="d-..."` in de tekening, zie `D` in `art.js`.
De tabel met wat bij welke tekening past staat in `apps/strip/public/anim.js` (`ANIM.PAST`).

Ontbreekt `pose` of `opt`, dan wordt het getekend zoals altijd; oude strips veranderen dus niet. Een spul
krijgt een nieuwe optie door in `OBJECTS` `opts: [[sleutel, naam, [[waarde, naam], ...]]]` toe te voegen
(de eerste waarde is de standaard) en in `svg: (kleur, opties) => ...` de tekening aan te passen. Het
paneel 🎨 Aanpassen in de editor toont de opties dan vanzelf.
Alle spullen hebben opties. Een deel staat direct in `OBJECTS`; de rest staat in `EXTRA_OPTS` (direct onder
`OBJECTS` in `art.js`): `[id, opts, (oud, kleur, opties) => svg]`. Staan alle opties uit zo'n regel op hun
standaardwaarde, dan tekent `oud` het spul precies als vroeger; zo blijven bestaande strips byte-gelijk.
Alleen opties met de sleutels `vuur`, `lamp`, `kaarsjes` of `scherm` op `uit` zetten het geluid van een spul uit.

**Pakketten** (`apps/strip/public/pakketten/`): de bibliotheek per thema. `pakket.js` maakt `Pakket(def)` en
`Pakketten.THEMAS`/`Pakketten.zoek()`; elk thema-bestand voegt via `ART.voegToe()` spullen, achtergronden en
houdingen toe (bestaande id's worden nooit overschreven), via `SFX.voegToe()` geluiden en via `SFX.klankBij()`
welk geluid bij een spul of houding hoort, afhankelijk van de opties (`'o:drumstel'`, `'houding:drummen'`).
Een houding kan met `vast(linkerhand, rechterhand)` iets in de handen tekenen. Het losse filmpje neemt de
pakketten mee voor de geluiden. Controle bij veranderingen: alle bestaande tekeningen moeten byte-gelijk blijven.

**Migratie:** eerst stond alles in `data/`, daarna in `data/strip/`. Bij het starten verhuist de Stripmaker
strips, plaatjes en prullenbak vanzelf naar `data/strip/<legacyEigenaar>/` en de mailbestanden naar
`data/strip/`. Er wordt nooit iets overschreven; wat al bestaat blijft staan en komt in de log.
Een tweede start doet niets.

In Docker is `data/` een volume (`/app/data` in de container, `server.dataRoot` op de server).

## Veiligheid

- Alleen bedoeld voor het thuisnetwerk: Traefik laat alleen `web.lanCidr` toe. De plaatjescode is er om
  kinderen elkaars werk niet te laten veranderen, niet als bescherming tegen het internet.
- Het kind kan alleen mailen naar vaste namen; adressen intypen kan niet. Maximaal 20 mails per dag.
- **De kijker** (`apps/strip/public/kijker.js`) laat een strip groot zien, vakje voor vakje of per blad, met
  muziek (`music.js`) en geluidjes (`sfx.js`). Hij gebruikt niets uit `app.js`: de app geeft hem per blad
  een kant-en-klare svg met `asset:<id>` waar een plaatje hoort, plus de vakjes en geluiden (`kijkData()`).
  Met **Speel af** loopt de strip vanzelf: wolkjes op volgorde en voorgelezen met de stem van het apparaat
  (`speechSynthesis`); de volgorde en de stemmen berekent `anim.js` (`ANIM.beurten`) en gaan mee in `kijkData()`.
- **Bekijk-bijlage bij de mail**: `stripHtml()` in `app.js` maakt één los HTML-bestand met de kijker, de muziek,
  de geluidjes en alle plaatjes als data-URL erin. Het werkt zonder internet, server of login (dubbelklikken),
  zodat opa en oma de strip buiten het thuisnetwerk kunnen bekijken. Zit de mail niet ingesteld, dan worden
  het plaatje en dit bestand gedownload.
- Internetplaatjes worden via de server opgehaald (`webimages.js`), met controles op adres en type.
- De container draait read-only, zonder extra rechten, als gebruiker `node` (uid 1000).

## Raadsels (`apps/raadsels/`)

De puzzels worden op de server gemaakt (`puzzels/`, met toeval) en daar ook nagekeken. De browser krijgt alleen
`publiek` (de opdracht); `geheim` (het antwoord, de hints) blijft in `voortgang.json` op de server.

| Methode | Pad | Doel |
|---------|-----|------|
| GET | `/raadsels/api/overzicht` | `{ naam, avatar, meekijken, lampjes, sterren, werelden: [{ id, icoon, kleur, nodig, open, levels: [{ level, sterren, open, bezig }] }] }` |
| POST | `/raadsels/api/start` | `{ wereld, level }` -> de puzzel van dat level: `{ soort, puzzel, fout, sterrenNu, hints, maxHints, lampjes, best }`. Was je er al mee bezig, dan krijg je dezelfde puzzel terug |
| POST | `/raadsels/api/antwoord` | `{ wereld, level, antwoord }` -> `{ goed: true, sterren, best, lampjes, lampjeErbij, uitleg, volgende, totaal }` of `{ goed: false, fout, sterrenNu, nieuw, wacht }` (`nieuw` = een nieuwe variant na 2 keer fout). `429` met `wacht` (tellen) als je moet wachten |
| POST | `/raadsels/api/hint` | `{ wereld, level }` -> `{ hint: { tekst, markeer?, muntje?, plek?, weg? }, lampjes, hints, hintOver }`; kost een lampje. Te vroeg (nog niet zelf geprobeerd): `400` met `hintOver` (tellen) |

`antwoord` is bij lucifers de lijst plekken met een lucifer (`"0:a"` = teken 0, plek a), bij muntjes de lijst
plekken `[x, y]`, en bij de keuzepuzzels de id van de knop. Bij meekijken geven `antwoord` en `hint` een `403`.

### Opslag (`data/raadsels/`)

Per gebruiker `data/raadsels/<gebruiker>/voortgang.json`:

| Veld | Inhoud |
|------|--------|
| `sterren` | Beste score per level: `{ "lucifers": { "1": 3 } }` |
| `lampjes` | Hoeveel hints het kind nog kan kopen (begin 3, hoogstens 20) |
| `bezig` | Puzzels waar het kind mee bezig is, per `wereld/level`: `publiek`, `geheim`, `fout`, `hints`, `variant`, en voor de hints `klok`, `geprobeerd`, `geholpen` |
| `reeks`, `laatste`, `wachtTot` | Voor de wachttijd: fouten op een rij, tijd van het laatste antwoord, wachten tot |

## Tafel×Turbo (`apps/tafels/`)

De sommen worden in de browser gemaakt en nagekeken (het is oefenen; de antwoorden zijn geen geheim). Na een
rondje van tien sommen stuurt de browser op hoe het ging; de server controleert het rondje, deelt de sterren
uit en bewaart de voortgang.

| Methode | Pad | Doel |
|---------|-----|------|
| GET | `/tafels/api/overzicht` | `{ naam, avatar, meekijken, sterren, basis: [1, 2, 4, 5, 10], extra: [3, 6, 7, 8, 9], tafels: { "4": { volgorde, mix, turbo, kampioen } }, lastig: [[a, n], ...] }` (`turbo` = het record in ms, 0 = nog niet gedaan) |
| POST | `/tafels/api/ronde` | `{ tafel, stap, sommen: [{ a, n, fout }], ms }` -> `{ erbij, inEenKeer, kampioen, record, vorig, ms }` plus het nieuwe overzicht. `stap` is `volgorde`, `mix`, `turbo` of `alles`; `fout` = hoe vaak de som fout ging; `ms` alleen bij turbo |

Regels van de server: precies tien verschillende sommen (`a` 1 tot en met 10), bij een tafel allemaal van die
tafel; `mix` kan pas na `volgorde` en `turbo` pas na `mix` (anders `403`); bij `alles` alleen tafels die al op
volgorde gedaan zijn; een turbo-tijd onder de 5 tellen wordt geweigerd. Een ster voor elke som met `fout: 0`.
Kampioen = `volgorde` en `mix` gedaan (turbo telt niet mee). Bij meekijken geeft `ronde` een `403`.

### Opslag (`data/tafels/`)

Per gebruiker `data/tafels/<gebruiker>/voortgang.json`:

| Veld | Inhoud |
|------|--------|
| `sterren` | Totaal aantal sterren |
| `tafels` | Per tafel hoe vaak elke stap gedaan is en het turbo-record: `{ "4": { "volgorde": 2, "mix": 1, "turbo": 41200, "turboKeer": 3 } }` |
| `lastig` | Sommen die fout gingen, met een teller (hoogstens 3): `{ "7x4": 2 }`. Gaat de som goed, dan gaat de teller omlaag |
| `rondes`, `laatst` | Aantal rondjes en het tijdstip van het laatste |

## Knikkerbaan (`apps/knikker/`)

De browser rekent de rit van de knikker uit (`natuur.js`, voor de Werkplaats `werk.js`, met `ruimte.js` erbij voor de ruimte en `eiland.js` voor het Vulkaaneiland) en meldt hoeveel sterren er gepakt zijn. De server kijkt
of de opdracht open is, en bewaart de beste score en de zelfgebouwde banen.

| Methode | Pad | Doel |
|---------|-----|------|
| GET | `/knikker/api/overzicht` | `{ naam, avatar, meekijken, sterren: { "1": 3 }, open, openEiland, ontdekt, totaal, banen: [{ id, naam, start, emmer, stukken, gemaakt, gewijzigd }] }` (`open` = de hoogste opdracht tot en met 50 die mag; `openEiland` = hetzelfde voor 51 en verder, en `0` zolang er nog geen 75 sterren zijn; `ontdekt` = wat het kind over de materialen gezien heeft, zoals `hout.drijft`; `banen` met de laatst veranderde eerst) |
| POST | `/knikker/api/opdracht` | `{ id, sterren }` (0 tot en met 3) -> het nieuwe overzicht. Een opdracht die nog dicht is geeft `403`; een lagere score verandert niets |
| POST | `/knikker/api/ontdekt` | `{ ontdekt: ['hout.drijft', ...] }` -> `{ ontdekt }`. Komt bij wat er al stond; iets onbekends geeft `400` |
| PUT | `/knikker/api/banen/<id>` | Een eigen baan bewaren: `{ naam, start: { x, y }, emmer: { x, y }, stukken: [...] }` -> `{ baan }`. Alleen bekende stukken en velden blijven over (hoogstens 60 stukken, 40 banen per kind). Een machine uit de Werkplaats heeft `werk: true` en geen `start` en `emmer`: `{ naam, werk: true, stukken }`, met hoogstens 12 ballen op een veld van 1600 bij 1000. Een ruimtemachine heeft ook `wereld` (`maan`, `ijs`, `blub` of `heelal`); alleen dan mogen er ruimtespullen in. Een bal in een ijsblok telt mee. Een eilandmachine heeft `eiland`: `1` (1600 bij 1000) of `2` (2400 bij 1500), met de onderdelen en materialen uit `eiland.js` |
| DELETE | `/knikker/api/banen/<id>` | Een eigen baan naar de prullenbak -> het nieuwe overzicht |

Bij meekijken geven `opdracht`, `ontdekt` en `banen` een `403`. Hoe een stuk eruitziet (`plank`, `bocht`, `veer`, `lus`, `molen`,
`wind`, `bel`) staat bovenaan `apps/knikker/public/natuur.js`; de onderdelen, ballen en doelen van de Werkplaats staan
bovenaan `apps/knikker/public/werk.js`, die van de ruimte bovenaan `apps/knikker/public/ruimte.js` en die van het eiland bovenaan `apps/knikker/public/eiland.js`. Er zijn 75
opdrachten: 1 tot en met 15 in het bos, 16 tot en met 30 in de Werkplaats, 31 tot en met 50 in de ruimte en 51 tot en met 75 op het
Vulkaaneiland. Wie er op de maanbasis woont, welke spullen er staan en welke delen de draak heeft, volgt uit de sterren; daar is geen
eigen opslag voor.

### Opslag (`data/knikker/`)

| Bestand | Inhoud |
|---------|--------|
| `<gebruiker>/voortgang.json` | `{ sterren: { "1": 3, "2": 0 }, ontdekt: ['hout.drijft'], laatst }`: beste score per gehaalde opdracht (0 = gehaald zonder sterren), en wat er in het uitvindersboek staat |
| `<gebruiker>/banen/<id>.json` | Eén eigen baan of machine (`werk: true`) |
| `<gebruiker>/prullenbak/` | Weggegooide banen, met het tijdstip voor de naam |
