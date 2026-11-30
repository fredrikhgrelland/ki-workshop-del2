# AGENTS.md

Felles instruksjoner for alle kodeagenter (Claude Code, Codex, Cursor …). `CLAUDE.md` peker hit.
Én fil for alle leverandører: det er en del av poenget.

## Hva dette er
Startrepo for KI-workshop del 2: en MCP-server i TypeScript med to spor.
- `src/core/` er den transportagnostiske kjernen: registrering av verktøy, revisjonslogg og kundekontekst.
- `src/transports/` inneholder tynne innganger: `stdio.ts` for dagen, `http.ts` som strekkmål.
- `src/tracks/internt/` er policygrensen foran et mock-HR-system (SQLite med falske personopplysninger).
- `src/tracks/eksternt/` gjør artikkelsøk (OpenAlex) til et B2B-produkt.
- `evals/` inneholder oppgaver i naturlig språk og en kjører som tester dem i Claude Code og Codex.

Sporet velges med `WORKSHOP_SPOR=internt|eksternt`.

## Kommandoer
```bash
npm install
npm run check                      # typesjekk
node scripts/smoketest.ts internt  # kall verktøyene uten modell
npm run eval -- --spor internt     # evalen i klientene som er installert (bruker ekte modeller)
npm run raa                        # rå JSON-RPC mot serveren, uten klient
npm run inspect                    # MCP Inspector i nettleseren
npm run plugin                     # bygg plugin/ (server + skill)
```
Node ≥ 24 kjører `.ts` direkte. Det er ingen byggesteg for utvikling. Importer med `.ts`-endelse.

## Regler
- **stdout er protokollkanalen.** Aldri `console.log` i serverkode. Bruk `console.error`.
- **Verktøybeskrivelser skrives for modellen.** Si hva verktøyet gir, hva det ikke gir, og grensene.
- **Internt spor:** hent aldri sensitive kolonner (fødselsnummer, kontaktinfo, adresse, lønn per person). Maskeringen i `policy.ts` er et sikkerhetsnett, ikke førstelinjen. Aggregater krever minst `MIN_GRUPPE` personer.
- **Eksternt spor:** hvert kall skal kunne knyttes til en kunde (`hentKunde()`). Ikke bygg søk selv; bygg produktlaget.
- **Eval først.** Ny funksjonalitet starter med en oppgave i `evals/oppgaver.json` som feiler.
- **Ferdig** betyr at `npm run eval` er grønn i klienten laget bruker. Bonus: grønn i en klient fra en annen leverandør også.
- Domeneord står i `CONTEXT.md`. Bruk dem i kode og beskrivelser, og oppdater fila når et nytt begrep dukker opp.
- Norsk i verktøynavn, beskrivelser og kommentarer.
