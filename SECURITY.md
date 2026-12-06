# Beveiliging

Schooltas wordt gebruikt door kinderen. Een zwakke plek nemen we daarom serieus.

## Iets gevonden?

Meld het **privé** via [Report a vulnerability](https://github.com/ByteBrewerJB/schooltas/security/advisories/new)
(tabblad *Security* van deze repo). Zet het niet in een openbaar issue. Beschrijf wat je vond en hoe je het
kunt nagaan; een voorbeeld zonder echte gegevens is genoeg.

Dit is een hobbyproject van een ouder, dus er is geen vaste reactietijd. We streven ernaar binnen een
week te antwoorden en een oplossing zo snel mogelijk uit te brengen, met vermelding van de melder als die
dat wil.

## Welke versie?

Alleen de laatste versie op `main` (en de nieuwste release) krijgt beveiligingsfixes.

## Automatische meldingen (code scanning, Dependabot, secret scanning)

GitHub controleert de code zelf (CodeQL) en meldt wat het vindt op het tabblad *Security*. Zo gaan we
daarmee om:

| Soort melding | Wat we doen |
|---|---|
| **Kritiek of hoog**, en het klopt | Meteen oplossen, liefst dezelfde dag |
| **Middel**, en het klopt | Oplossen bij de volgende ronde werk aan die app |
| **Laag** of alleen een opmerking | Oplossen als het makkelijk kan, anders laten staan |
| **Klopt niet** (vals alarm) of zit alleen in een hulpscript voor ontwikkelaars | Sluiten met de reden erbij (*False positive* of *Used in tests*) |
| **Bewust zo** (bijvoorbeeld: een geplakte link ophalen is juist de bedoeling) | Eerst zo veilig mogelijk maken, dan sluiten als *Won't fix* met uitleg |

Een melding sluiten zonder reden doen we niet. Een gelekt geheim (secret scanning) is altijd
**kritiek**: het geheim meteen intrekken en vervangen, en pas daarna de code opschonen.

## Goed om te weten als je zelf host

- Schooltas is bedoeld voor je **eigen netwerk** of achter je eigen login (bijvoorbeeld een VPN of een
  reverse proxy met toegangscontrole). Zet het niet zonder meer open op internet.
- De plaatjescode is een kindvriendelijke login, geen sterk wachtwoord. Na 5 foute pogingen volgt een pauze.
- Eigen gegevens (namen, domein, mail-instellingen) staan in `config/school.config.json` en de datamap;
  die horen nooit in Git. `node tools/check-publiek.js` controleert dat.

---

*In English:* please report vulnerabilities privately via the repository's *Security* tab
("Report a vulnerability"), not in a public issue.
