// INTERNT SPOR: MCP-serveren som policygrense foran et system modellen ikke får se direkte.
// Startpunktet er to verktøy. Grill idéen deres og utvid. Forslag i README.
import { z } from "zod";
import type { Spor } from "../../core/types.ts";
import { hrDb } from "./db.ts";
import { masker, MIN_GRUPPE } from "./policy.ts";

// Kolonnene modellen KAN få se. Alt annet (fødselsnummer, lønn per person, adresse …) blir værende i systemet.
const TRYGGE_FELT = "id, fornavn || ' ' || etternavn AS navn, avdeling, stilling, leder_id";

export const interntSpor: Spor = {
  navn: "internt",
  instruksjoner:
    "Dette er et internt HR-system bak en policygrense. Du får aldri se personopplysninger som fødselsnummer, kontaktinfo eller lønn per person. Spør om aggregater i stedet.",
  filtrerUt: masker,
  verktoy: [
    {
      navn: "finn_ansatte",
      tittel: "Finn ansatte",
      beskrivelse:
        "Søk etter ansatte på navn og/eller avdeling. Returnerer id, navn, avdeling, stilling og leder_id, men aldri kontaktinfo, fødselsnummer eller lønn. Maks 20 treff.",
      input: {
        navn: z.string().optional().describe("Hele eller deler av for- eller etternavn"),
        avdeling: z.string().optional().describe("F.eks. Utvikling, Salg, Kundeservice, Økonomi, HR, Drift"),
      },
      annotasjoner: { readOnlyHint: true },
      kjor: async ({ navn, avdeling }: { navn?: string; avdeling?: string }) => {
        const rader = hrDb()
          .prepare(
            `SELECT ${TRYGGE_FELT} FROM ansatte
             WHERE (:navn IS NULL OR fornavn || ' ' || etternavn LIKE '%' || :navn || '%')
               AND (:avd IS NULL OR avdeling = :avd)
             ORDER BY id LIMIT 20`,
          )
          .all({ navn: navn ?? null, avd: avdeling ?? null });
        return rader.length ? rader : "Ingen treff.";
      },
    },
    {
      navn: "avdelingsoversikt",
      tittel: "Avdelingsoversikt",
      beskrivelse: `Aggregert oversikt over en avdeling: antall ansatte, stillinger, snittlønn og sykefravær. Snittlønn og sykefravær vises bare når avdelingen har minst ${MIN_GRUPPE} ansatte, så ingen enkeltperson kan identifiseres.`,
      input: { avdeling: z.string().describe("Avdelingsnavn, f.eks. Utvikling") },
      annotasjoner: { readOnlyHint: true },
      kjor: async ({ avdeling }: { avdeling: string }) => {
        const db = hrDb();
        const sum = db
          .prepare(`SELECT count(*) AS antall, round(avg(lonn)) AS snittlonn, sum(sykefravaer_dager) AS sykefravaer FROM ansatte WHERE avdeling = ?`)
          .get(avdeling) as { antall: number; snittlonn: number; sykefravaer: number };
        if (!sum.antall) return `Fant ingen avdeling som heter "${avdeling}".`;
        const stillinger = db
          .prepare(`SELECT stilling, count(*) AS antall FROM ansatte WHERE avdeling = ? GROUP BY stilling ORDER BY antall DESC`)
          .all(avdeling);
        const nokStor = sum.antall >= MIN_GRUPPE;
        return {
          avdeling,
          antall: sum.antall,
          stillinger,
          snittlonn: nokStor ? sum.snittlonn : `skjult (færre enn ${MIN_GRUPPE} ansatte)`,
          sykefravaer_dager_totalt: nokStor ? sum.sykefravaer : `skjult (færre enn ${MIN_GRUPPE} ansatte)`,
        };
      },
    },
    // TODO (lagene): flere verktøy. Ideer: organisasjonskart for en leder, ansiennitetsfordeling,
    // et verktøy som SKRIVER (f.eks. registrere fravær) med bekreftelse og ekstra logging.
  ],
};
