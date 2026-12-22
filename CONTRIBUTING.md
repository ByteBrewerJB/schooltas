# Meedoen aan Schooltas

Leuk dat je wilt helpen! Schooltas is een groeiende verzameling eigen school- en creatieve apps voor
kinderen, die je zelf host. Ideeën, bugmeldingen, tekeningen, teksten en code zijn allemaal welkom.

## Waar begin je?

- Kijk bij de issues met het label **good first issue**: kleine klusjes om de code te leren kennen.
- Een idee voor een nieuwe app? Open eerst een issue met het sjabloon *Idee voor een app*, dan kunnen we
  het samen uitdenken voordat je veel werk maakt.
- Snel aan de slag op je eigen computer:

```bash
git clone https://github.com/ByteBrewerJB/schooltas.git
cd schooltas
cp config/school.config.example.json config/school.config.json   # en vul je eigen (test)gegevens in
node server.js                                                    # http://localhost:8800/
```

Meer over hoe het in elkaar zit: [docs/ARCHITECTUUR.md](docs/ARCHITECTUUR.md). Een nieuwe app toevoegen
staat stap voor stap in [AGENTS.md](AGENTS.md).

## De afspraken

1. **Voor kinderen.** Eenvoudige, vrolijke interface in het Nederlands. Grote knoppen, weinig tekst,
   niets engs of ongepasts.
2. **Eigen werk.** Geen namaak van bestaande apps of spellen (naam, figuren, plaatjes, muziek, levels of
   uiterlijk). Een *soort* spel (rekenen oefenen, een geheugenspel) mag natuurlijk, maar bedenk het zelf.
   Gebruik alleen plaatjes, geluiden en lettertypes die je zelf maakt of die een vrije licentie hebben, en
   zet die licentie erbij.
3. **Geen npm-pakketten.** Alleen ingebouwde Node.js-modules; tekeningen zijn SVG, geluid is Web Audio
   (plus een paar CC0-opnames, zie `apps/strip/public/geluiden/BRONNEN.md`).
   Zo blijft het klein, veilig en makkelijk zelf te hosten.
4. **Doe alsof alles openbaar is** (dat is het ook). Geen echte namen, IP-adressen, domeinen, e-mailadressen
   of wachtwoorden in Git. Eigen waarden horen in `config/school.config.json`, dat niet in Git staat.
5. **Verwijderen is naar de prullenbak** van de app, nooit echt weg.
6. **Zelf hosten, geen online dienst.** Schooltas is bedoeld om thuis of op school zelf te draaien. Er
   komen geen accounts, tracking of verbindingen met diensten van derden bij.

## Voordat je een pull request maakt

```bash
node tools/check-publiek.js   # geen privégegevens
node tools/check-i18n.js      # alle teksten in de taalbestanden
node tools/rooktest.js        # alles te parsen, tests, server start
```

Dezelfde controles draaien automatisch op GitHub (met ESLint en een Docker-build erbij). De publiek-check kijkt
ook naar de e-mailadressen in je commits: gebruik je GitHub-noreply-adres
(`<id>+<naam>@users.noreply.github.com`, te vinden bij *Settings → Emails*).

- Verandert er iets wat kinderen zien? Zet dan een berichtje bovenaan `apps/nieuws.json`
  (korte zinnen voor 6 tot 9 jaar, één emoji, geen echte namen; zie [AGENTS.md](AGENTS.md)).
- Verandert de API, opslag, configuratie of deploy? Werk dan `docs/` bij.
- Screenshots in `docs/img/` maak je met `node tools/screenshots.js`, dat verzonnen namen gebruikt.

## Gemaakt met hulp van AI

Schooltas is gebouwd met hulp van AI (Claude). Dat mag jij ook doen. Wel graag:

- vermeld het in je pull request;
- lees en test zelf wat je instuurt: jij bent verantwoordelijk voor je bijdrage;
- let extra op dat er geen namaak van bestaand werk of privégegevens in sluipen.

## Licentie

Door bij te dragen ga je ermee akkoord dat je bijdrage onder de [AGPL-3.0](LICENSE) valt, net als de rest
van Schooltas. Aanpassingen blijven daardoor altijd openbaar, ook als iemand Schooltas als website laat draaien.

Lees ook de [gedragscode](CODE_OF_CONDUCT.md).

---

*In English:* contributions are welcome! The app is Dutch and aimed at children aged roughly 6 to 9. Rules:
original work only (no clones of existing apps or games), no npm dependencies, never commit personal data,
self-hosted (no SaaS, no tracking). Run `node tools/check-publiek.js`, `node tools/check-i18n.js` and
`node tools/rooktest.js` before opening a pull request. AI-assisted contributions are fine if you say so and review them yourself.
Contributions are licensed under AGPL-3.0.
