# Wat is er nieuw?

[← Documentatie](../README.md)

Als er iets verandert wat de kinderen zien of kunnen doen, krijgen ze een berichtje in kindertaal.
Met 🔊 **Voorlezen** leest de browser het voor (met een Nederlandse stem als die er is).

![Wat is er nieuw?](../img/wat-is-er-nieuw.png)

## Hoe het werkt

- De berichtjes staan in `apps/nieuws.json` (in Git, zonder echte namen; `{naam}` wordt de naam van
  het kind dat kijkt). Nieuwste bovenaan.
- Een kind krijgt berichtjes die het nog niet gezien heeft vanzelf te zien: bij het laden van het
  startscherm (ook na F5), en in de Stripmaker op "Mijn strips". Midden in het tekenen komt er alleen een
  rood stipje op de knop terug.
- Er komt hooguit **één kaart per pagina**, met de 3 nieuwste berichtjes. Zodra de kaart verschijnt, telt
  alles wat ongezien was als gezien (ook wat er niet meer op paste). Zo komt er niet na elke keer sluiten
  weer een nieuwe kaart. Oudere berichtjes staan nog onder 📣.
- Een kind dat nog nooit iets gezien heeft (nieuw toegevoegd), krijgt niet de hele geschiedenis: alleen de
  3 nieuwste tellen als nieuw.
- Wat gezien is, wordt per kind op de server bewaard (`data/nieuws-gezien.json`), dus het werkt op elk
  apparaat.
- Een open pagina kijkt elke 3 minuten (en als het tabblad weer in beeld komt) of er nieuws of een
  nieuwe versie is. Bij een nieuwe versie ververst de pagina zichzelf stilletjes, na eerst op te slaan.
- Ouders zien alleen een rood stipje bij de megafoon (**Nieuws**) en kunnen de lijst daar openen.

## Een berichtje schrijven

Zie [AGENTS.md](../../AGENTS.md), "Wat is er nieuw?": voor een kind van 6 tot 9 jaar, één emoji, een korte
titel en 2 tot 4 korte zinnen. Een `id` verandert nooit. De deploy waarschuwt als er iets zichtbaars
veranderd is zonder nieuw berichtje.
