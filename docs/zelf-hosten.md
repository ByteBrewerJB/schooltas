# Zelf hosten met Docker Compose

[← Terug naar de documentatie](README.md)

Liever `docker compose` dan `docker run`? Zet deze twee bestanden samen in een lege map.

1. **`school.config.json`**: je eigen configuratie met je kinderen en ouders. Haal het voorbeeld op en pas het
   aan (de uitleg staat in het bestand zelf):

   ```bash
   curl -o school.config.json https://raw.githubusercontent.com/ByteBrewerJB/schooltas/main/config/school.config.example.json
   ```

2. **`compose.yaml`**:

   ```yaml
   services:
     schooltas:
       # Een vaste versie (zie de releases op GitHub) of :latest voor de nieuwste
       image: ghcr.io/bytebrewerjb/schooltas:0.8.0
       restart: unless-stopped
       ports:
         - "8800:8800"
       environment:
         TZ: Europe/Amsterdam
       volumes:
         # Alle strips, voortgang en instellingen van de kinderen: dit volume nooit weggooien
         - schooltas-data:/app/data
         # Je configuratie, alleen-lezen
         - ./school.config.json:/app/config/school.config.json:ro

   volumes:
     schooltas-data:
   ```

Starten:

```bash
docker compose up -d
```

Open daarna http://localhost:8800/ (of het adres van je server, bijvoorbeeld `http://school.example.com:8800/`)
en volg [Eerste keer inloggen](../README.md#eerste-keer-inloggen).

Zet Schooltas op je eigen netwerk of achter je eigen login (een reverse proxy met HTTPS, bijvoorbeeld op
`school.example.com`), niet zomaar open op internet. Zie [SECURITY.md](../SECURITY.md).

Met HTTPS kun je School ook als app op een tablet of laptop zetten, met een eigen icoon (zie
[School als app](apps/startscherm-en-inloggen.md#school-als-app-op-het-apparaat)). Via een gewoon `http://`-adres laat
Chrome dat niet toe; alleen `localhost` mag wel.

## Bijwerken naar een nieuwe versie

1. Kijk bij de [releases](https://github.com/ByteBrewerJB/schooltas/releases) wat er nieuw is.
2. Maak eerst een back-up van de data (zie hieronder).
3. Zet het nieuwe versienummer in `compose.yaml` (bijvoorbeeld van `:0.7.0` naar `:0.8.0`). Gebruik je `:latest`, dan hoeft
   dat niet.
4. Haal de nieuwe image op en start opnieuw:

   ```bash
   docker compose pull
   docker compose up -d
   ```

De data in het volume blijft gewoon staan. Ging er iets mis, zet dan het oude versienummer terug en doe
stap 4 nog een keer.

## Back-up van de data

```bash
docker run --rm -v schooltas_schooltas-data:/data:ro -v "$PWD:/backup" alpine \
  tar -czf /backup/schooltas-data.tar.gz -C /data .
```

Compose zet de mapnaam voor het volume (in een map `schooltas` heet het `schooltas_schooltas-data`); kijk met
`docker volume ls` hoe het bij jou heet.
