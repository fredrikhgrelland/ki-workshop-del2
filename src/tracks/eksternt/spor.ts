// EKSTERNT SPOR: søk i forsknings- og fagartikler som et B2B-produkt over MCP.
// Søket finnes allerede (OpenAlex). Verdien dere selger ligger i verktøydesignet: svar som er
// nyttige for en kunde, gode beskrivelser, fornuftige grenser, og at hvert kall kan måles per kunde.
import { z } from "zod";
import type { Spor } from "../../core/types.ts";
import { sok, hent } from "./openalex.ts";

export const eksterntSpor: Spor = {
  navn: "eksternt",
  instruksjoner:
    "Søketjeneste for vitenskapelige artikler og fagartikler. Bruk sok_artikler for å finne kandidater og hent_artikkel for detaljer og sammendrag. Oppgi alltid DOI når du siterer.",
  verktoy: [
    {
      navn: "sok_artikler",
      tittel: "Søk i artikler",
      beskrivelse:
        "Fritekstsøk i ~250 mill. vitenskapelige arbeider. Returnerer tittel, år, de tre første forfatterne, kilde, antall siteringer, DOI og lenke til åpen fulltekst når den finnes.",
      input: {
        sporring: z.string().min(2).describe("Søkeord, helst på engelsk"),
        antall: z.number().int().min(1).max(25).default(5).describe("Antall treff (1–25)"),
      },
      annotasjoner: { readOnlyHint: true, openWorldHint: true },
      kjor: async ({ sporring, antall }: { sporring: string; antall: number }) => sok(sporring, antall ?? 5),
    },
    {
      navn: "hent_artikkel",
      tittel: "Hent artikkel",
      beskrivelse: "Hent én artikkel med sammendrag, enten med OpenAlex-ID (f.eks. W2741809807) eller DOI (f.eks. 10.1038/nature14539).",
      input: { id: z.string().describe("OpenAlex-ID eller DOI") },
      annotasjoner: { readOnlyHint: true, openWorldHint: true },
      kjor: async ({ id }: { id: string }) => (await hent(id)) ?? `Fant ingen artikkel med id "${id}".`,
    },
    // TODO (lagene): hva betaler en kunde for? Ideer: filtrering på år og fagfelt, "relaterte
    // artikler", sammenstilling av forskningsfronten i et tema, eksport som BibTeX, varsling
    // når et tema får nye artikler. Og: kvoter per kunde (se WORKSHOP_KUNDE og logs/audit.jsonl).
  ],
};
