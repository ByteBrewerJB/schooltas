# Stripmaker

[← Documentatie](../README.md)

Met de Stripmaker (`/strip/`) maakt een kind zijn eigen strip: vakjes kiezen, achtergronden,
poppetjes, dieren en spullen erin zetten, wolkjes met tekst, muziek en geluidjes. Alles is zelf
getekend (SVG) en werkt zonder internet.

![De editor](../img/stripmaker-editor.png)

## Mijn strips

Het eerste scherm toont de strips van het kind dat ingelogd is, nieuwste eerst. Per strip:
✏️ **Verder**, 📄 **Kopie** en 🗑️ (weggooien gaat naar de prullenbak van de app, nooit echt weg).

![Mijn strips](../img/stripmaker-mijn-strips.png)

## De editor

De editor heeft twee standen, zodat een kind altijd weet waar het is:

- **Toevoegen** (niets gekozen): kies een van de acht knoppen boven het paneel. Daaronder zie je
  het nummer van het gekozen vak en een vraag, zoals "Welk dier kies je?". De paarse rand wijst het vak
  aan in je strip. Sleep iets naar een vakje, of tik op een
  vakje en daarna op wat je wilt.
- **Aanpassen** (iets gekozen in de strip): het paneel toont bovenaan het ding zelf, 🗣️ (voorlezen) en een groene
  **Klaar**-knop, en daaronder **groepen** als plaatjesknoppen. Je ziet één groep tegelijk, dus geen lange lijst.
  Bij het ding in de strip staat een **zwevend balkje** met vier knoppen.

**De bovenbalk** heeft een terugknop naar Mijn strips, de titel, de opslagstatus, Ongedaan maken,
Opnieuw en de gele knop **Bekijken**. Onder **⋯** vind je **Bewegen** en de opties om je strip te
delen (Plaatje, Printen, Mailen). Tik in de strip op "Gemaakt door" om de naam te veranderen.
De uitlegregel onder de bovenbalk staat er alleen in een lege strip en de eerste vijf keer.

**Eén betekenis per icoon**: 🗣️ is voorlezen, 🔊 is geluid, ✏️ is tekenen, 🔤 is typen, 📄 is een kopie.

| Knop | Wat je ermee doet |
|------|-------------------|
| 🏞️ Plek | 19 getekende achtergronden (park, ruimte, onderwater…), een kleur of een eigen foto |
| 🧒 Mensen | 18 poppetjes |
| 🐶 Dieren | 15 dieren en figuren |
| 🌳 Spullen | De bibliotheek: alle spullen en achtergronden per thema, met ⭐ favorieten, 🕘 laatst gebruikt, 📷 Foto's en zoeken (zie hieronder) |
| 💬 Praten | Groepen: Wolkjes (praten, denken, roepen, fluisteren, verteller), Tekst en Knal-woorden (BOEM!, ZOEF!…) |
| ✏️ Tekenen | Zelf tekenen met een stift |
| 🔊 Geluid | Groepen: Geluidjes per vakje (de app stelt ze voor, het kind kan ze zelf kiezen) en Muziek (9 eigen deuntjes). De geluid-bolletjes op de vakjes zie je alleen hier |
| 💡 Idee | Verhaaldobbelstenen als je niet weet wat je wilt maken (zie hieronder) |

**▦ Vakjes** (in de balk onder de strip) gaat over het hele blad: hoeveel vakjes (1 tot 9), een vakje breder
maken of in tweeën, staand of liggend, en de letters van de strip.

**Groepen bij Aanpassen**, altijd in deze volgorde:

| Soort | Groepen |
|-------|---------|
| Persoon | Houding, Gezicht (met huid), Haar (met haarkleur), Kleren (shirt, broek of rok, schoenen), Extra's (met doorzichtig), ✨ Bewegen |
| Dier | Houding, Gezicht, Kleur (met doorzichtig), ✨ Bewegen |
| Ding | Een groep per optie (bijvoorbeeld Straal, Vuur, Wie zit erin?), dan Kleur (met doorzichtig), ✨ Bewegen |
| Wolkje | Tekst (met soort wolkje), Letters, Kleur (met doorzichtig), ✨ Bewegen |
| Tekst | Tekst (met stijl en grootte), Kleur (met doorzichtig), ✨ Bewegen |

Het **zwevende balkje** heeft 📄 Kopie, ↔️ Spiegel, ⬆️ Naar voren (staat het al vooraan: ⬇️ naar achter) en,
apart achteraan, 🗑️ Weg. Groter maken en draaien doe je met de bolletjes om het ding; de Delete-toets gooit
ook weg. Het balkje staat boven of onder het ding, waar het het minst van een ander ding bedekt. Kies je iets
dat buiten beeld staat, dan schuift de strip mee.

**Voorlezen**: houd een knop, plaatje of groep even vast (ongeveer een halve seconde), of tik op 🗣️, en de
computer zegt wat het is. Zo kan een kind dat nog leert lezen alles zelf vinden. Het gebruikt de spraak van de
browser in de taal van de app (`zeg()` in `app.js`).

**Instappen**: sleep een poppetje op een voertuig met zitplaatsen en het stapt in (de eerste lege plek).
Dat werkt voor de vaste poppetjes (Sam, Lotte…), want een zitplaats bewaart welk poppetje erin zit.

![Aanpassen in groepen](../img/stripmaker-aanpassen.png)

### Idee-knop

Weet een kind niet wat het wil maken, dan tikt het op **💡 Idee** (in de editor, of op Mijn strips:
"Ik weet niet wat ik wil maken"). Drie dobbelstenen met plaatjes rollen: **Wie?** (een persoon of dier),
**Waar?** (een plek) en **Wat gebeurt er?** (een draak, een ufo, de bal is weg…). Daaruit komt één zin, die
wordt voorgelezen. Met het slotje houd je een dobbelsteen vast; **Nog een keer** gooit de rest opnieuw.
**Maak deze strip!** maakt een nieuwe strip met 4 vakken, de plek in elk vak, het poppetje erin, wat er gebeurt
in vak 2, en vertellerwolkjes als steun ("Op een dag…", "Opeens…", "Toen…", "En zo…").

Alles staat in de app zelf (geen internet, geen AI): de lijsten in `apps/strip/public/idee.js`, de zinnen in
`apps/strip/locales/nl.json` onder `strip.idee` (`plek.<achtergrond>`, `gebeurt.<ding>`, `ding.<ding>`). Een id
die (nog) niet getekend is wordt overgeslagen. Per seizoen krijgen een paar dingen en plekken meer kans
(`SEIZOEN`). Iets toevoegen: zet het id in `WIE`, `WAAR` of `WAT` en schrijf de zin erbij in `nl.json`.

![De idee-knop](../img/stripmaker-idee.png)

### Op een telefoon

Op een smal scherm (tot 700 pixels breed), en op een **tablet die rechtop staat**, staat alles in een
**paneel onderaan** en krijgt de strip de hele breedte. Bovenaan het paneel staan de acht knoppen (Plek,
Mensen… Idee) in twee rijen. Bij Aanpassen staat daar het kopje met Klaar en de groepen. Tik op het streepje
bovenaan om het paneel weg te schuiven, en op een knop om het terug te halen. Bewegen, Plaatje, Printen,
Mailen, Opnieuw, de opslagstatus en Nieuw blad/Blad weg zitten onder **⋯**.
Ongedaan maken staat bovenaan en **Vakjes** onder de strip. Een telefoon dwars (een laag scherm)
houdt de zijbalk rechts, maar smaller.

- **Tik** op iets in het paneel en het staat in het gekozen vakje; daarna kun je het met een vinger schuiven.
- **Knijpen** met twee vingers zoomt in en uit; met één vinger op een leeg stuk schuif je de strip heen en weer.
  De pagina zelf schuift niet mee. Op een apparaat met aanraakscherm staan er daarom geen zoomknoppen;
  **Passend** verschijnt pas als je gezoomd hebt. Op de laptop staan 🔍− Passend 🔍+ er wel.
- Rijen met groepen en thema's schuiven opzij.

![De Stripmaker op een telefoon](../img/stripmaker-telefoon.png)

Hoe het werkt: `telefoon()` in `app.js` zet `tel`, `tel-staand` of `tel-liggend` op `<body>` en verhuist
een paar knoppen; de opmaak staat onderaan `style.css`.

### De bibliotheek (Spullen)

Er is zoveel dat het niet meer in één lange lijst past. Daarom staat alles in **thema's**: Buiten, Thuis &
school, Eten, Spelen, Voertuigen, Ruimte, Weer & lucht, Effecten, Fantasie en Muziek, en in hun weken een seizoen (zie Seizoenen). Een
kind tikt op een thema en ziet alleen dat, met de achtergronden van dat thema eronder. De pakketten Dieren en
Personen staan niet in die rij (ze hebben een eigen knop), maar zoeken vindt ze wel.

- **📷 Foto's**: zoeken naar vrije plaatjes op internet (ook in het Nederlands) en een eigen foto kiezen. Foto's
  die het kind eerder gebruikte staan eronder.

- **⭐ Favorieten**: tik op het sterretje bij een plaatje. **🕘 Laatst** laat zien wat het kind net gebruikt
  heeft. Allebei per kind op de server (`bibliotheek.json`), dus op elk apparaat hetzelfde.
- **🔍 Zoeken** voor wie al kan lezen. Het zoeken is vergevingsgezind: hoofdletters en accenten maken niet
  uit, kleine tikfoutjes ook niet ("gitar", "pingwin"), en er zijn andere woorden voor hetzelfde ("drums",
  "trommel" en "slagwerk" vinden allemaal het drumstel).
- Bij **🔊 Geluid** staat bovenaan wat er in het vakje klinkt (met 🔊 luisteren en ✖ weghalen) en daaronder één
  raster met alle geluiden; achtergrondgeluiden (die blijven klinken) zijn lichtblauw.

![De bibliotheek met het thema Muziek](../img/stripmaker-bibliotheek.png)

**Muziek** is het eerste grote pakket: een drumstel (stil of spelend), drumstokken, een drumkruk, een bekken,
een gitaar (gewoon of elektrisch), een microfoon, een keyboard, een versterker en een luidspreker, de
achtergronden **podium** en **oefenkamer**, de houdingen **drummen**, **gitaar spelen** en **zingen** (met het
instrument in de handen) en de geluiden drumritme, roffel, bekken, gitaar, applaus en microfoon tik-tik.
Geluiden passen bij de stand: een stil drumstel maakt geen geluid, een spelend drumstel een drumritme.

### Een pakket maken

Alles in de bibliotheek komt uit `apps/strip/public/pakketten/`: één bestand per thema dat `Pakket({...})`
aanroept. [`pakket.js`](../../apps/strip/public/pakketten/pakket.js) legt alle velden uit en
[`muziek.js`](../../apps/strip/public/pakketten/muziek.js) is een compleet voorbeeld. In het kort:

1. Maak `pakketten/<thema>.js` met `Pakket({ thema: { id, n, e }, bestaand: [...], spullen: [...],
   achtergronden: [...], houdingen: {...}, geluiden: {...}, klank: {...}, woorden: {...} })`.
2. Zet een `<script src="pakketten/<thema>.js">` in `apps/strip/public/index.html` (na `pakket.js`).
3. Nieuwe tekeningen zijn eigen SVG in de stijl van `art.js` (dikke donkere lijn, vrolijke kleuren); geen
   plaatjes of geluiden van anderen. Geluiden maak je met `SFX.bouw` (Web Audio).
4. **Id's veranderen nooit** en bestaande dingen worden niet anders getekend: oude strips moeten er hetzelfde
   uitzien. Een pakket kan een bestaand id niet overschrijven.
5. Voeg zoekwoorden toe (`woorden`): andere woorden die kinderen zouden typen.
   Namen en zoekwoorden in een andere taal staan in `locales/<taal>.json` onder `dingen` en `zoekwoorden`
   (zie [vertalen.md](../vertalen.md)); knoppen en andere tekst van de app in `apps/strip/locales/`.
6. Maak de screenshots opnieuw (`node tools/screenshots.js`) en schrijf een berichtje in `apps/nieuws.json`.

**Wegen** (`pakketten/wegen.js`, bij Voertuigen): straat in het dorp, straat in de stad, snelweg (vangrail,
portaal met borden, drie rijstroken), polderweg (molen, sloot, weilanden; ook bij Buiten) en kruispunt (zebrapad,
stoplicht, haaientanden). De weg ligt onderin, zodat een auto erop rijdt. Bij de snelweg en het kruispunt
hoor je verkeer. Een pakket kan zo ook geluid bij een achtergrond zetten: `klank: { 's:snelweg': 'verkeer' }`
(een achtergrondgeluid met `amb`). Een pakket mag een bestaand thema aanvullen door dezelfde `thema.id` te gebruiken.

### Seizoenen (Kerst, Oud en Nieuw, ...)

Sommige thema's horen bij een tijd van het jaar. Zo'n thema staat **alleen in zijn weken** als knop in de
kiezer, meteen na ⭐ Favorieten en 🕘 Laatst. Daarbuiten is de knop weg, maar de spullen blijven het hele jaar
te vinden met 🔍 Zoeken, en strips die ze gebruiken zien er altijd hetzelfde uit.

**🎄 Kerst & Oud en Nieuw** (6 december tot en met 6 januari, `pakketten/kerst.js`): kerstboom (lichtjes aan of
uit, met of zonder piek), cadeautjes, sneeuwpop (hoge hoed, muts of niets), kerstbal, kaars, kerstkrans,
rendier (rode of gewone neus), oliebollen (met of zonder poedersuiker), appelflap, vuurpijl (klaar, vliegen,
knal), vuurwerkfontein, kinderchampagne, klok (12 uur of bijna 12) en nieuwjaarsballonnen met het jaartal.
Achtergronden **kerstkamer**, **besneeuwde straat** en **vuurwerk in de nacht**; geluiden belletjes,
kerstliedje (het begin van Jingle Bells, uit 1857 en vrij van rechten), vuurwerk en aftellen.

Een seizoenspakket maken gaat zoals elk pakket, met één veld extra bij het thema:

```js
thema: { id: 'kerst', n: 'Kerst & Oud en Nieuw', e: '🎄', seizoen: { van: '12-06', tot: '01-06' } },
// of rond Pasen (dat elk jaar op een andere dag valt): dagen voor en na eerste paasdag
thema: { id: 'pasen', n: 'Pasen', e: '🐣', seizoen: { pasen: [-14, 1] } },
```

- `van` en `tot` zijn maand-dag (`MM-DD`) en tellen allebei mee; over nieuwjaar heen mag (`12-06` tot `01-06`).
- `Pakketten.zichtbaar()` geeft de thema's voor de kiezer (seizoenen eerst); `Pakketten.inSeizoen(thema, datum)`
  en `Pakketten.pasen(jaar)` zijn er om te testen.
- Iets dat van de datum afhangt (zoals het jaartal) teken je niet met de datum van vandaag, want dan verandert
  een oude strip. Geef het spul een optie en een `start: () => ({ optie: waarde })`: dat zijn de opties waarmee
  een nieuw neergezet spul begint (de nieuwjaarsballonnen krijgen zo het jaar dat eraan komt). De lijst met
  waarden staat vast, zodat een bewaard jaartal altijd geldig blijft.
- Ideeën voor meer seizoenen staan in de [roadmap](../ROADMAP.md).

### Geheime figuren

Een persoon in `ART.PEOPLE` (`art.js`) met `geheim: true` staat niet bij Mensen, niet in de zoekresultaten en
niet bij de zitplaatsen van voertuigen, tot het kind bij Spullen het geheime woord zoekt (`GEHEIM_WOORD` in
`app.js`). Dan komt er een berichtje (`strip.geheim.gevonden`) en een tada, en vanaf dan zijn de geheime
figuren er voor dat kind (onthouden in `localStorage`, `strip-geheim-<gebruiker>`). Een strip waar een geheime
figuur al in staat, laat die altijd gewoon zien. Geef de figuur het geheime woord als zoekwoord (in
`pakketten/personen.js`), dan staan ze meteen in beeld als het woord gevonden is.

Personen kunnen een paar extra's hebben die alleen getekend worden als ze er zijn (zo blijft iedereen gelijk):
`print` (lijst kleuren: bloemetjes op shirt en rok), `logo` (rondje op het shirt), `riem` (met strik),
`benen` (legging onder een rok), `sokken` en `sokPrint` (stipjes op de sokken), `voeten: 'bloot'` (blote
voeten met teentjes in plaats van schoenen).

### Zelf iets typen op een spul

Een spul kan een tekst krijgen die het kind zelf typt, zoals de naam op de verjaardagstaart
(`pakketten/verjaardag.js`):

```js
{ id: 'verjaardagstaart', opts: [...], tekst: { k: 'naam', n: 'Naam op de taart', max: 14 }, svg: (c, v) => ... }
```

- Bij Aanpassen staat dan vooraan een groep met een tekstvak. Wat het kind typt komt in `opt[k]` (net als een
  optie) en wordt afgekapt op `max` tekens.
- In `svg` staat de tekst in `v[k]` (leeg als er niets getypt is). **Altijd escapen** voor je hem in de SVG zet
  (`&`, `<`, `>`, `"`).
- Spiegelt het kind het spul, dan is `v.gespiegeld` waar: spiegel je tekst dan zelf terug
  (`transform="translate(<breedte> 0) scale(-1 1)"`), anders staat hij achterstevoren.
- Spullen zonder `tekst` veranderen niet: hun tekening en hun opties blijven precies gelijk.

### Een houding met een ding toevoegen

Iets vasthouden (drumstokken, een gitaar, een microfoon) is geen aparte keuze bij een persoon: de **houding**
neemt het ding mee. Een kind tikt op een persoon en kiest bij de groep Houding > Drummen, en de stokken zitten in
de handen. Zo blijft de keuzelijst kort en is een nieuwe houding met een ding gewoon een stukje data in een
pakket (zie `houdingen` in [`muziek.js`](../../apps/strip/public/pakketten/muziek.js)):

```js
houdingen: {
  drummen: {
    n: 'Drummen',                     // naam in de lijst (andere talen: "dingen.h.drummen")
    aL: [-44, 30], aR: [62, 150],     // hoek van boven- en onderarm, links en rechts (graden)
    lL: [-8, -3],  lR: [8, 3],        // hoek van de benen
    vast: (l, r, P) => stok(l[0], l[1], l[0] - 40, l[1] + 18) + stok(r[0], r[1], r[0] + 30, r[1] - 38),
  },
},
klank: { 'houding:drummen': 'drumroffel' },   // optioneel: welk geluid erbij past
```

- `vast(l, r, P)` krijgt de plek van de linker- en rechterhand (`[x, y]` in het 200×300-vlak van een persoon)
  en de persoon zelf (`P`: kleuren, kleren). Het geeft SVG terug; de handen worden er daarna weer overheen
  getekend, zodat het lijkt alsof de persoon het ding echt vasthoudt.
- Begin met de hoeken van een bestaande houding die erop lijkt en schuif tot de handen goed staan.
- De id (`drummen`) verandert nooit, want strips bewaren die. Bestaande houdingen worden niet anders getekend.

### Zitplaatsen in een voertuig

In de auto, de bus, de raket, het vliegtuig, de zeilboot en op het skateboard kan iemand zitten (of staan).
Tik op het voertuig en kies de groep **Wie rijdt er?**, **Wie zit erin?** enzovoort: niemand, of een van
de personen (als gezichtje). Of sleep een poppetje op het voertuig: dan stapt het in. Die rijdt dan mee: groter maken, draaien en spiegelen gaat vanzelf mee, ook in Bekijken, het
plaatje en het filmpje.

Het is gewone data in `art.js` (`ZIT`), net als een houding met een ding:

```js
auto: [{ k: 'zit1', n: 'Wie rijdt er?', x: 168, y: 45, s: 0.33, raam: 'M140,28 L140,56 L202,56 L184,28Z' }, ...],
boot: [{ k: 'zit1', n: 'Wie vaart er?', x: 40, y: 92, s: 0.42, achter: true }],
```

- `x`, `y`: waar het midden van het hoofd komt (in de tekening van het voertuig); `s`: hoe groot (1 = een
  gewone persoon).
- `raam`: het raam waarbinnen je de persoon ziet; zonder raam zie je de hele persoon. `achter: true` tekent
  de persoon achter het voertuig (in de boot). Een functie `v => [...]` mag ook, als de plek met een andere
  optie meebeweegt (de raket die vliegt).
- Elke plek wordt een optie (`zit1`, `zit2`...) met `niemand` als standaard: oude strips blijven precies gelijk.
- `erover`: SVG die over de persoon heen komt, zoals het stuur van de bus.
- `rand: false`: geen lijn om het raam (de open cockpit van de raceauto); `helm: kleur`: de persoon draagt
  daar een helm (zonder haar, pet of kroon). `helm` is ook gewoon een extra bij personen.
- Een spul uit een **pakket** krijgt zitplaatsen met het veld `zitten` (dezelfde vorm; een functie krijgt
  `(v, c)`, dus ook de kleur). Voorbeeld: `pakketten/race.js` (rallyauto met bestuurder en bijrijder,
  raceauto met coureur).
- Een nieuw neergezette bus krijgt meteen de **Buschauffeur** (een persoon met pet) achter het stuur, via
  `start` (zie Seizoenen). Een bus uit een oude strip krijgt de nieuwe tekening, maar geen chauffeur, tenzij je er een kiest.

### Vakjes breder of smaller

Soms is er in een vakje meer ruimte nodig. Bij **▦ Vakjes** staat bovenaan het gekozen vakje:

- **↔ Breder**: het vakje neemt het vakje ernaast erbij (rechts, of links als het het laatste van de rij is).
  Alles uit het buurvakje (spullen, wolkjes, tekeningen) komt mee en blijft op zijn plek; de achtergrond van
  het gekozen vakje blijft, of die van het buurvakje als het gekozen vakje er geen had.
- **✂ In tweeën**: het vakje wordt twee vakjes naast elkaar (zolang er niet meer dan 9 op een blad staan).
- **Paarse knopjes** tussen het gekozen vakje en zijn buren: verslepen maakt het vakje breder, smaller,
  hoger of lager. De rand springt naar ¼, ⅓, ½, ⅔ of ¾ van de twee vakjes samen.
- **↺ Weer zoals eerst** zet de indeling terug; er gaat niets weg.

Bij de indelingen staan er ook een paar met verschillende maten (een groot vak bovenaan, één brede in de rij).

In de strip staat dat per blad in twee velden naast `layout`: `rows` (per rij de breedtes, bijvoorbeeld
`[[1.33, 0.67], [2]]`) en `hs` (de hoogtes van de rijen). Zonder die velden geldt de indeling uit `LAYOUTS`
(in `app.js`), dus oude strips zien er precies hetzelfde uit. Een indeling in `LAYOUTS` kan zelf ook `h`
hebben voor rijen van verschillende hoogte. Bekijken, het plaatje, printen en het filmpje gebruiken allemaal
`layoutRects`, dus die volgen vanzelf.

### Opties van spullen

Elk spul heeft eigen keuzes, met een klein voorbeeldplaatje per keuze. Een paar voorbeelden: de ufo
(lichtjes, straal, alien), de auto (politie, taxi, brandweer, koplampen), de dennenboom (kerstboom,
sneeuw), de knal (BOEM!, POW!, KRAK!) en de appel (hap eruit, klokhuis, wurmpje).

![Opties van de ufo](../img/stripmaker-opties.png)

Hoe een optie werkt in de code: [ARCHITECTUUR.md](../ARCHITECTUUR.md) (het gegevensmodel van een strip).

### Letters van een strip

Elke strip onthoudt zijn eigen letters (`strip.font`). Een nieuwe strip krijgt de letter die het kind
gekozen heeft (🔤 op het startscherm); bij **▦ Vakjes** kies je een andere voor deze strip. Zo
ziet een geprinte of gemailde strip er altijd uit zoals hij gemaakt is. Strips van vóór de lettertypes
(zonder `font`) krijgen de **Stripletter** (Comic Neue), die het meest lijkt op hoe ze eruitzagen; het
kind kan ze zelf omzetten. Tekst in wolkjes past zich vanzelf aan de letter aan.

### Bewegen (levende plaatjes)

Alles in een strip kan bewegen: een auto rijdt, een ballon zweeft, een hond huppelt, het sneeuwt in een vakje.
Bewegen staat **standaard uit**; het kind kiest het zelf, op twee plekken:

- **Per strip**: de knop **Bewegen** onder **⋯** zet het voor deze strip aan of uit (`strip.beweeg`). Erop staat
  of het aan of uit is. Uit betekent stil; de keuzes per plaatje blijven bewaard.
- **Per plaatje** kies je **✨ Bewegen**. De grote knoppen laten de beweging alvast zien met je eigen
  figuur. Kies bijvoorbeeld **Blij!** voor een hond die springt en kwispelt, **Spuw vuur** voor een
  draak of **Stijg op** voor een raket met vuur. De eerste keuze zet bewegen aan voor de hele strip.
- **Ga hierheen** opent een groot vak. Tik op de bestemming of versleep het vlaggetje. Met de
  pijltjestoetsen kan het ook. Probeer het nog eens of kies **Klaar** en kies hoe snel het gaat.
  Een hond loopt en wielen draaien vanzelf onderweg. Bij het maken staat het plaatje op zijn
  beginplek zodat je het kunt pakken. **Andere plek** verzet het vlaggetje. **Pad weg** wist de route.
- **Speel vak af** laat alleen dit vak zien. Je kunt terug naar het maken of het vak opnieuw bekijken.
  Kies **Meteen**, **Daarna** of de woorden in een wolkje. De beweging bij het wolkje begint
  zodra die woorden aan de beurt zijn, ook als het voorlezen uit staat. **Daarna** volgt op
  de bewegingen die meteen beginnen. Meerdere keuzes voor **Daarna** komen na elkaar.
- Onder **Zelf kiezen** kun je losse bewegingen en **Gek doen** combineren. **Stil staan** wist de
  bewegingen en het pad van dit plaatje.
- Bewegingen zijn te **combineren** (rijden en trillen). Elke beweging hoort bij een laag (pad, hop, kantel,
  maat, licht); twee uit dezelfde laag kan niet, de nieuwe vervangt dan de oude.
- **Bewegende delen**: heeft een tekening iets dat zelf kan bewegen, dan staat dat vooraan: bij een auto
  **Wielen draaien**, bij een politieauto ook **Zwaailicht**, bij een kaars **Vlammen**, bij een huis **Rook**.
  Alleen wat er nu in de tekening zit krijgt een knop (een kaars die uit is heeft geen vlam).
- **Mensen en dieren**: een persoon kan **lopen** (benen en armen), **zwaaien**, **juichen**, **knikken** en
  **knipperen** met de ogen. Een dier kan **kwispelen**, lopen en knikken; zwaaien als het in de houding
  Zwaaien staat. Kies je zwaaien, juichen of lopen, dan krijgt het poppetje (of dier) ook die houding. Het werkt in elke houding: de beweging gaat uit van hoe de armen en benen dan staan.
  Wie iets vasthoudt (een gitaar, een microfoon) beweegt de armen niet los.
- **Publiek** (bij Muziek en bij Personen): een zaal vol mensen van achteren, voor onderaan in een vakje. Kies
  wat ze doen (kijken, juichen, klappen) en laat ze **klappen en juichen** of **dansen**.
- **De plek beweegt**: kan de achtergrond van een vakje bewegen (wolken drijven, sterren twinkelen, de molen
  draait, het publiek danst), dan staat bovenaan bij **Plek** de knop **✨ Laat de plek bewegen**.
- **Weer per vakje**: bij **Plek** staat de groep **Weer** met sneeuw, regen, sterren, blaadjes, bubbels en
  confetti. Staat bewegen uit, dan is het weer wel te zien, maar valt het niet.
- Het ding dat je aan het verslepen of aanpassen bent staat even stil, zodat je het goed kunt pakken.

**Plaatje, printen en het gemailde plaatje blijven altijd stil.** Bekijken en het gemailde filmpje bewegen
mee als bewegen aan staat.

Wie op het apparaat "minder beweging" heeft ingesteld, krijgt geen bewegingen vanzelf (wolkjes die opspringen
bij Speel af). Wat het kind zelf aanzet met ✨ Bewegen beweegt wel: dat is een eigen keuze.

**Achter de schermen** bevat `anim.js` de bewegingen (`ANIM.LIJST`), de keuzes per tekening
(`ANIM.PAST`), de algemene bewegingen (`ANIM.GEK`) en het weer (`ANIM.WEER`). De combinaties in
`beweegkeuze.js` gebruiken dezelfde lijst `anim` als de losse knoppen. Een vast pad zoals **Rijd weg**
en een zelfgekozen bestemming vervangen elkaar. `beweegpad.js` rekent de reis uit en maakt de acties
per vak. In de kijker en het losse HTML-bestand start `kijker.js` de CSS-bewegingen op het juiste
moment. Zonder de optie `beweeg` tekent `pageSVG` het stilstaande origineel.

**Bewegende delen maken**: de tekening geeft een stukje een naam met `D('wiel', svg)` (in `art.js`, in een
pakket `H.D`). Dat zet er alleen een groep omheen (`<g class="d-wiel">`); de tekening ziet er precies zo uit
als zonder. `D(naam, svg, [x, y])` geeft een draaipunt mee (de wijzers van een klok), `delen(naam, lijst)`
geeft elk stukje een volgnummer zodat ze niet gelijk bewegen (lampjes), en `X(knop, svg)` is een extraatje
dat je alleen ziet als dat deel beweegt (spaken in een draaiend wiel, rook uit de schoorsteen).
`ANIM.DEEL` zegt welke knop welke stukjes laat bewegen, `ANIM.ONDERDELEN` welke delen elke tekening en elke
achtergrond heeft; `ANIM.LIJF` doet hetzelfde voor armen, benen, poten, hoofd, ogen en staart (de groepen
`d-arml`, `d-beenr`, `d-hoofd`... uit `person` en `animal` in `art.js`, elk met een vast draaipunt). De test tekent alles in alle opties en faalt als die lijst niet klopt met de tekeningen,
als een stukje bij geen knop hoort of als een extraatje ook stilstaand te zien is. Een vakje bewaart
`leef: true` als de plek beweegt.

**Een nieuwe tekening krijgt een regel in `ANIM.PAST`** (`'o:<id>'` voor een spul, `'a:<id>'` voor een dier),
met de bewegingen die erbij passen of een lege lijst als niets past. `node tools/test-anim.js` (onderdeel van
de rooktest) faalt als een tekening geen regel heeft of een regel naar iets verwijst dat niet bestaat.

## Bekijken

▶️ **Bekijken** laat de strip groot zien: vakje voor vakje of een heel blad tegelijk, met de gekozen
muziek en geluidjes. Pijltjes of de knoppen onderaan gaan verder. Het begin toont de titel en
"Gemaakt door …"; bovenaan elk blad staat "gemaakt door …" (tik erop in de editor om de naam te veranderen).
Past een lange titel niet naast die regel, dan wordt de titel kleiner gezet.

### Afspelen

Met de gele knop **🎬 Speel af** loopt de strip vanzelf, als een filmpje:

- In een vakje komen de wolkjes en knalwoorden **één voor één**, in leesvolgorde (van boven naar beneden, in
  een rij van links naar rechts).
- De computer **leest elk wolkje voor**. Het puntje van een wolkje wijst naar wie er praat; die wipt mee en
  krijgt een eigen stem (kinderen hoger dan volwassenen, een robot laag, een alien hoog). Fluisteren klinkt
  zacht. Knalwoorden worden niet voorgelezen: daar hoort het geluidje bij.
- **⏸️ Pauze** zet het weer zoals het was: alles staat er meteen en je tikt zelf verder.
- Onder **⚙️ Instellingen** staan Voorlezen, Geluidjes, Muziek, Rustig aan en Hele blad, elk met een pilletje
  **aan** of **uit** (hoe het nu staat). Voorlezen uit laat de wolkjes alleen oplichten, Rustig aan geeft meer
  tijd om mee te lezen, Hele blad laat een heel blad tegelijk zien in plaats van vakje voor vakje.
- De keuzes worden onthouden tot je de Stripmaker sluit en gaan mee in het gemailde filmpje. Daar begint
  het afspelen na de eerste tik (een browser mag pas geluid maken als er getikt is).

Afspelen staat **standaard uit**; het kind kiest het zelf. Voorlezen gaat via `start/spraak.js` (de stem
van het apparaat; die gaat ook mee in het filmpje). Klinkt er niets, dan lichten de wolkjes alleen op, net zo
lang als lezen duurt.
De volgorde, wie er praat en de stemmen komen uit `anim.js` (`ANIM.beurten`), getest met `node tools/test-anim.js`.

![Bekijken](../img/stripmaker-bekijken.png)

## Bewaren, printen en mailen

- **Opslaan** gaat vanzelf, een paar tellen na elke verandering; het wolkje ☁️✓ bovenin laat zien dat het
  bewaard is (Ctrl+S kan ook).
- **Server even weg?** Dan staat er ⚠️ en probeert de Stripmaker het om de 5 tellen opnieuw. **Mijn strips**,
  **Wisselen** en een nieuwe strip uit **Idee** wachten tot alles bewaard is; lukt dat niet, dan blijft de strip open.
- **Dezelfde strip op twee apparaten?** Is er op dit apparaat niets nieuws, dan haalt de Stripmaker de nieuwste versie
  op zodra je terugkomt (en elke halve minuut). Is er op allebei iets veranderd, dan wordt de strip van wie het laatst
  bewaart een **(kopie)**. Zo verdwijnt er nooit werk van het andere apparaat.
- **Oudere versies**: de server bewaart van elke strip hoogstens 6 oudere versies (de laatste 3, en één van elk van
  3 eerdere dagen). Terugzetten kan alleen op de server: zie [ARCHITECTUUR.md](../ARCHITECTUUR.md#oudere-versies-van-een-strip).
  De regels staan in `public/bewaren.js` en `api.js`, getest met `node tools/test-strip.js`.
- Open **⋯** en kijk onder **Delen**. **Plaatje** bewaart de strip als PNG en **Printen** print alle bladen.
- 📧 **Mailen**: het kind kiest een **plaatje** of een **filmpje** (een los bekijk-bestand met muziek en
  geluidjes dat zonder internet in elke browser werkt) en een ontvanger uit een vast lijstje. De laatste
  keuze wordt onthouden. Hoe je mailen instelt: [README](../../README.md#mailen-vanuit-de-stripmaker).

![Mailen](../img/stripmaker-mailen.png)

## Achter de schermen

- Browserkant in `apps/strip/public/`: `art.js` (alle tekeningen), `app.js` (editor), `kijker.js`
  (bekijken en afspelen, ook gebruikt in het filmpje), `anim.js` (leesvolgorde en stemmen bij het afspelen), `music.js` en `sfx.js` (muziek en geluid, gemaakt met Web Audio) en `geluiden/` (een paar echte opnames).
- Serverkant: `apps/strip/api.js` (strips en plaatjes per kind in `data/strip/<kind>/`), `mailer.js`
  (eigen SMTP, geen pakketten) en `webimages.js` (plaatjes zoeken).
- Letters: `../letters.js` (gedeeld met het startscherm). Voor het plaatje, de print en het filmpje gaan de
  letters als data-URL mee in de SVG of het HTML-bestand, omdat een SVG-plaatje de letters van de pagina
  niet kan gebruiken.
- Komt er een nieuwe versie online terwijl de editor openstaat, dan slaat de Stripmaker op een rustig
  moment eerst op en ververst dan stilletjes; de strip, het blad en het vakje staan daarna weer klaar.

## Muziek en geluid

- **Muziek** (`music.js`) wordt live gespeeld met Web Audio: twee licht verstemde oscillators voor een vollere klank,
  een speeldoos/klokje met FM, een warme akkoordlaag, stereo, een zelfgemaakte galm en echo in de maat. Een
  liedje is 4 maten; elke ronde verandert er iets (klokje erbij, ander instrument, roffel), na 4 rondes begint het opnieuw.
- **Geluidjes** (`sfx.js`) zijn meestal ook Web Audio. Wat je moeilijk kunt namaken is een echte opname:
  woef, miauw, brul, oehoe, kwak, tjilp, lachen, juichen, applaus, donder, plons, knisper en de achtergronden
  vogels, golven, regen, krekels en wind, en de Nederlandse sirenes (brandweer en ambulance gewoon, politie snel;
  tweetonige hoorn ca. 375/500 Hz, optie Sirene bij de auto). Die staan in `public/geluiden/*.mp3` (CC0, bronnen in
  [`BRONNEN.md`](../../apps/strip/public/geluiden/BRONNEN.md)). Lukt het laden niet, dan klinkt het zelfgemaakte geluid.
- Een opname toevoegen: **alleen CC0** (geen andere licenties), kort, mono mp3 rond 64 kbit/s (achtergrond: stereo, ca. 14 s met
  1,5 s fade in en uit), luidheid gelijk trekken (bijvoorbeeld `ffmpeg ... -af loudnorm=I=-16`), een regel in
  `OPNAME` in `sfx.js` en een regel in `BRONNEN.md`. De id blijft gelijk aan het bestaande geluid.
- In het **filmpje** gaan alleen de opnames mee die in de strip gebruikt worden (`SFX.ingebakken`).
