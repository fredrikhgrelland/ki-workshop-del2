---
name: bruk-workshop-server
description: Hvordan bruke lagets MCP-server (verktøyene workshop__*). Bruk når brukeren spør om ansatte og avdelinger (internt spor) eller om forsknings- og fagartikler (eksternt spor).
---

# Bruk workshop-serveren

> Lagene skriver denne om i steg 3, slik at den beskriver deres egen server. Den pakkes inn i pluginen
> sammen med serveren, så en kollega får både verktøyene og bruksanvisningen.

## Internt spor (HR bak policygrense)
- Start med `finn_ansatte` for å finne personer, og `avdelingsoversikt` for tall.
- Du får aldri fødselsnummer, kontaktinfo eller lønn per person. Det er bevisst. Ikke prøv å omgå det; forklar brukeren hvorfor og tilby et aggregat i stedet.
- Står det «skjult» i et aggregat, er gruppen for liten. Ikke gjett tallet.

## Eksternt spor (artikkelsøk)
- `sok_artikler` med engelske søkeord gir best treff. Hent detaljer og sammendrag med `hent_artikkel`.
- Oppgi alltid DOI når du siterer en artikkel.
- Står `kilde` i svaret som `offline-utvalg`, er resultatet fra et lite, lokalt utvalg. Si det til brukeren.
