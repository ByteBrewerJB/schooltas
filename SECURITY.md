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

## Goed om te weten als je zelf host

- Schooltas is bedoeld voor je **eigen netwerk** of achter je eigen login (bijvoorbeeld een VPN of een
  reverse proxy met toegangscontrole). Zet het niet zonder meer open op internet.
- De plaatjescode is een kindvriendelijke login, geen sterk wachtwoord. Na 5 foute pogingen volgt een pauze.
- Eigen gegevens (namen, domein, mail-instellingen) staan in `config/school.config.json` en de datamap;
  die horen nooit in Git. `node tools/check-publiek.js` controleert dat.

---

*In English:* please report vulnerabilities privately via the repository's *Security* tab
("Report a vulnerability"), not in a public issue.
