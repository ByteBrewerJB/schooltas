# Afspraken voor wie aan deze repo werkt

- Doelgroep is een kind: eenvoudige, vrolijke, Nederlandstalige interface.
- **Geen npm-dependencies** zonder overleg; alleen ingebouwde Node-modules.
- **Doe alsof de repo openbaar is.** Geen namen, IP-adressen, domeinen, servernamen, lokale paden,
  e-mailadressen of wachtwoorden in Git. Zulke waarden horen in `config/school.config.json`
  (niet in Git; uitleg in `config/school.config.example.json`). Controleer met `node tools/check-publiek.js`;
  de deploy draait die check ook en stopt als er iets gevonden wordt.
- `data/` is gebruikersdata en bevat geheimen: nooit committen, nooit overschrijven zonder back-up.
- Verwijderen = naar de `prullenbak/` van de app, nooit echt weg.
- **Na elke commit op `main` direct deployen** met `python deploy/deploy.py --ja` (dat houdt ontwikkelen
  eenvoudig). De publiek-check, een back-up vooraf en automatisch terugdraaien zitten erin. Mislukt de
  deploy, stop dan en meld het aan de eigenaar. Geen git-hook hiervoor: de ontwikkelaar doet het zelf.
  Credentials staan in de private beheermap uit de configuratie, nooit in deze repo.
- Documentatie bijwerken bij elke wijziging aan API, opslag, configuratie of deploy (`docs/`).

## Een nieuwe app toevoegen

1. Maak een map `apps/<id>/` (`<id>` = kleine letters, bijvoorbeeld `rekenen`).
2. Zet de browserkant in `apps/<id>/public/` (met `index.html`). Gebruik **relatieve** paden
   (`api/...`, `style.css`), want de app draait onder `/<id>/`.
3. Server-kant nodig? Maak `apps/<id>/api.js` met `create({ dataDir, log })` die
   `{ handle(req, res, rel, ctx), healthy() }` teruggeeft; `rel` is het pad na `/<id>`. Geef `true` terug
   als de app het verzoek heeft afgehandeld. Apps zijn alleen bereikbaar na inloggen:
   `ctx.gebruiker` is voor wie je werkt (`id`, `naam`, `rol`), `ctx.meekijken` is `true` als een ouder
   bij een kind meekijkt. Bewaar werk **per gebruiker** in `dataDir/<ctx.gebruiker.id>/`; gedeelde
   instellingen mogen in `dataDir`. Gedeelde hulpjes staan in `lib/http.js`. Voorbeeld: `apps/strip/api.js`.
4. Voeg één regel toe aan `apps/apps.json` (id, naam, icoon, kleur, uitleg): dan staat de tegel
   op het startscherm.
5. Lokaal testen via het School-menu, committen, en deployen.
