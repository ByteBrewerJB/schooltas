# Vertalen

> **In English, in short:** all user-facing text lives in `locales/<lang>.json` (the suite) and
> `apps/<app>/locales/<lang>.json` (per app). Dutch (`nl`) is the source and the fallback: a key that is
> missing in another language shows the Dutch text. To add a language, copy the `nl.json` files to
> `<lang>.json`, translate the values (never the keys), set `_meta.kiesbaar` to `true` once it is complete,
> and run `node tools/check-i18n.js`. Item names (things, animals, poses, sounds) are translated per id under
> `"dingen"`. New UI text in the code is always a key in `nl.json`, never a hardcoded string.

Alle tekst die kinderen en ouders zien staat in taalbestanden, niet in de code. Een nieuwe taal is daardoor
een kwestie van vertalingen toevoegen.

## Waar staat wat

| Bestand | Inhoud |
|---------|--------|
| `locales/nl.json` | School zelf: startscherm, inloggen, ouderscherm, nieuws, letters, foutmeldingen van de server (`school.*`, `server.*`) |
| `apps/<app>/locales/nl.json` | Eén app, bijvoorbeeld de Stripmaker (`strip.*`, ook de mail en het losse filmpje) |
| `locales/<taal>.json` | Een andere taal; dezelfde sleutels, vertaalde waarden. Ook `apps.<id>.naam`/`uitleg` (tegels), `dingen` en `zoekwoorden` |

De server voegt alle bestanden van één taal samen (`lib/i18n.js`). Sleutels die met `_` beginnen zijn
uitleg en worden overgeslagen. `_meta` beschrijft de taal:

```json
"_meta": { "naam": "English", "bcp47": "en-GB", "kiesbaar": false }
```

`kiesbaar: true` zet de taal in de keuzelijst op het ouderscherm. Zolang een taal niet af is, blijft hij
`false`. `locales/en.json` is zo'n onaf testbestand: een paar sleutels om te laten zien dat het werkt.

## Welke taal iemand krijgt

1. De taal die voor die persoon gekozen is (ouderscherm, `data/instellingen.json`: `{ "<id>": { "taal": "en" } }`).
2. Anders de standaardtaal van de school: `site.taal` in de configuratie (of de omgevingsvariabele `SCHOOL_TAAL`).
3. Anders Nederlands.

Ontbreekt een sleutel in die taal, dan komt de Nederlandse tekst (de server vult elke taal aan met `nl`).
Ontbreekt hij ook in `nl.json`, dan verschijnt de sleutel zelf en staat er een waarschuwing in de console of
het logboek.

## In de code

**Browser** (startscherm en apps laden `../taal.js` en `../i18n.js` vóór hun eigen scripts):

```js
tr('school.knop.terug')                       // "⬅ Terug"
tr('school.code.tikKind', { aantal: 3 })      // {aantal} wordt ingevuld
tr('strip.vakken.aantal', { aantal: n })      // meervoud: { "one": "...", "other": "..." } in nl.json
I18N.datum(d), I18N.getal(n)                  // via Intl, in de taal van de gebruiker
I18N.ding('o', 'boom', 'Boom')                // naam van een spul (zie "Namen van dingen")
```

In HTML blijft de Nederlandse tekst staan (zichtbaar zonder script) en wijst een attribuut naar de sleutel:

```html
<input id="titleInput" data-tr-placeholder="strip.editor.titel" placeholder="Titel van je strip">
```

Ook `data-tr-title` en `data-tr-aria-label`. De vertaal-check controleert dat de tekst in de HTML gelijk is
aan `nl.json`.

**Server**: een fout met een sleutel gooien; de server vertaalt hem in de taal van wie het vroeg.

```js
const { Fout } = require('../../lib/i18n');
throw Fout(400, 'server.fout.ongeldig');
```

Een app krijgt in `ctx` ook `taal` en `tr(sleutel, vars)` (bijvoorbeeld voor de tekst van een mail).

**Logboek**: meldingen voor de beheerder (`console.*`, `log(...)`) zijn geen tekst voor kinderen en hoeven
niet vertaald te worden. Staat er op een regel bewust vaste tekst (een fontnaam, een productnaam), zet er dan
`// i18n-ok` achter.

## Namen van dingen

Spullen, dieren, personen, achtergronden, geluiden, houdingen en thema's hebben hun Nederlandse naam in de
tekeningen en pakketten (`art.js`, `sfx.js`, `music.js`, `pakketten/*.js`). Een andere taal vertaalt ze per
id, zodat nieuwe dingen niet op twee plekken hoeven:

```json
"dingen": {
  "o": { "drumstel": "Drum kit" },   // spullen
  "a": { "hond": "Dog" },            // dieren
  "p": { },                          // personen
  "s": { "bos": "Forest" },          // achtergronden
  "g": { "woef": "Woof" },           // geluiden
  "m": { },                          // muziek
  "t": { "muziek": "Music" },        // thema's
  "h": { "drummen": "Drumming" },    // houdingen van personen
  "dierhouding": { }, "gezicht": { }, "haar": { }, "extra": { }, "optie": { }
},
"zoekwoorden": { "o:drumstel": "drums drumset" }
```

`zoekwoorden` zijn extra woorden om op te zoeken in de bibliotheek, in die taal.

## Een taal toevoegen

1. Kopieer `locales/nl.json` naar `locales/<taal>.json` en elke `apps/<app>/locales/nl.json` naar
   `apps/<app>/locales/<taal>.json` (`<taal>` is bijvoorbeeld `en`, `de` of `fr`).
2. Pas `_meta` aan (`naam`, `bcp47` zoals `de-DE`, `kiesbaar: false`).
3. Vertaal de waarden, nooit de sleutels. Laat `{naam}`, `{aantal}` en andere `{...}` staan. Emoji mogen blijven.
4. Vertaal de namen onder `dingen` en de app-tegels onder `apps.<id>` (`naam`, `uitleg`). Berichtjes van
   "Wat is er nieuw?" kunnen een `vertaling` krijgen in `apps/nieuws.json`:
   `"vertaling": { "en": { "titel": "...", "tekst": "..." } }`.
5. Draai `node tools/check-i18n.js`: die meldt hoeveel sleutels nog niet vertaald zijn.
6. Is alles af? Zet `kiesbaar: true`. Dan kan een ouder de taal per persoon kiezen op het ouderscherm, of
   zet `site.taal` voor de hele school.

## De vertaal-check

```powershell
node tools/check-i18n.js
```

- **Fout** (de deploy en GitHub stoppen): een sleutel wordt gebruikt maar staat niet in `nl.json`, of tekst
  in de HTML met `data-tr` is anders dan `nl.json`.
- **Waarschuwing**: tekst die er Nederlands uitziet en nog vast in de code staat, sleutels die nergens
  gebruikt worden, en per taal hoeveel er nog niet vertaald is. Met `--streng` is vaste tekst ook een fout.

Nieuwe tekst voor gebruikers is dus altijd: een sleutel in `nl.json` en `tr('...')` in de code.
