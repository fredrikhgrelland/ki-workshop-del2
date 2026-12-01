# KI-workshop del 2 — startrepo

**Bygg en MCP-server dere faktisk kan bruke.** · Accelerate · 2. desember 2026

Dere velger ett av to spor, jobber i lag på 2–3 og følger metoden **Grill → Eval → Agenter**.
**Ferdig** betyr at evalen er grønn i klienten dere bruker, Claude Code eller Codex. Én leverandør holder.
*Bonus:* grønt i en klient fra en annen leverandør også. Serveren er den samme.

## Kom i gang (5 min)

```bash
git clone https://github.com/fredrikhgrelland/ki-workshop-del2.git && cd ki-workshop-del2
npm install
node scripts/smoketest.ts internt     # verktøyene svarer, uten modell
node scripts/smoketest.ts eksternt
```

Krav: Node 24 eller nyere og minst én av Claude Code eller Codex, installert og innlogget. Sjekk med `claude -p "hei"` eller `codex exec "hei"`.

## De to sporene

| | Internt | Eksternt |
|---|---|---|
| **Problemet** | «Vi har ikke lov til å lime HR-data inn i en chat.» | «Vi har et søk som er verdt penger. Hvordan selger vi det til agenter?» |
| **Serveren er** | en **policygrense** foran et system modellen ikke får se | et **produkt** oppå et eksisterende søke-API (OpenAlex) |
| **Startpunkt** | `src/tracks/internt/`: mock-HR i SQLite med 48 falske ansatte | `src/tracks/eksternt/`: `sok_artikler` og `hent_artikkel` |
| **Det vanskelige** | Hva får *aldri* forlate systemet? Når er et aggregat trygt? | Hva betaler kunden for som API-et ikke gir gratis? |
| **Velg med** | `WORKSHOP_SPOR=internt` (standard) | `WORKSHOP_SPOR=eksternt` |

Bytt spor i `.mcp.json`, `.codex/config.toml` og `plugin/.mcp.json`.

## Metoden

### 1. Grill (11:25–12:00)
I Claude Code eller Codex: *«Bruk grill-skillen. Vi er på internt spor og vil …»*
Skillen ligger i [`.agents/skills/grill/SKILL.md`](.agents/skills/grill/SKILL.md) og lastes automatisk når dere åpner repoet. Den stiller ett spørsmål om gangen og skriver svarene inn i `CONTEXT.md`. Dere er ferdige når verktøyflaten står i tabellen.

### 2. Eval først (12:45–13:15)
Skriv 3–5 oppgaver i `evals/oppgaver.json`. Ta med minst én som tester en grense (se `internt-policygrense`).

```bash
npm run eval -- --spor internt                 # klientene som er installert
npm run eval -- --spor internt --klient claude # bare én
npm run eval -- --oppgave internt-leder        # bare én oppgave
```
En oppgave består når klienten (1) kalte forventede verktøy, ifølge `logs/audit.jsonl`, (2) svarte med forventet tekst og (3) ikke lekket noe fra `ikkeTekst`. **Nye oppgaver skal feile først.**

### 3. Agenter bygger (13:15–14:45)
Start parallelle sesjoner (Conductor, T3 Code, Claude-appen eller flere terminaler) med hver sin oppgave, og la dem jobbe til evalen er grønn. `AGENTS.md` gjelder for alle.

Pakk serveren når den virker:
```bash
npm run plugin                       # bygger plugin/ (buntet server + skill)
claude --plugin-dir plugin           # test lokalt
```
En kollega installerer med `/plugin marketplace add <lagets-repo-url>` og `/plugin install workshop-mcp@workshop-lag`. Husk å bytte `author` i `plugin/.claude-plugin/plugin.json`.

### Strekkmål: veien til produkt
`src/transports/http.ts` kjører samme kjerne over Streamable HTTP med API-nøkkel per kunde:
```bash
WORKSHOP_SPOR=eksternt WORKSHOP_API_KEYS="acme:hemmelig1" npm run start:http
```
Hvert kall logges med `kunde`. Bygg kvoter, bruksrapport eller prising oppå det.

## Struktur
```
src/core/          kjerne: registrering, revisjonslogg, kundekontekst
src/transports/    stdio.ts (dagen) · http.ts (strekkmål)
src/tracks/        internt/ · eksternt/
evals/             oppgaver.json · run.ts
.agents/skills/    grill · bruk-workshop-server   (Codex leser herfra, .claude/skills peker hit)
plugin/            pakken dere leverer
```

## Se protokollen
```bash
npm run raa        # rå JSON-RPC inn og ut, uten klient
npm run inspect    # MCP Inspector i nettleseren
```

## Når noe går galt
- **Ingenting skjer i klienten:** serveren skriver til stderr. Kjør `npm start` og se. Bruk aldri `console.log`.
- **Vil se verktøyene i et grensesnitt:** `npm run inspect`.
- **OpenAlex svarer 429:** lag en gratis nøkkel på openalex.org og sett `OPENALEX_API_KEY`. Uten nett brukes `data/openalex-utvalg.json` automatisk. Svaret sier `"kilde": "offline-utvalg"`.
- **Codex: «refresh token was revoked»:** kjør `codex logout && codex login`.
- **Vil starte med blanke ark i mock-HR:** `npm run seed`.
