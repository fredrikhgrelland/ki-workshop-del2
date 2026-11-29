import type { ZodRawShape } from "zod";

export type Verktoy = {
  navn: string;
  tittel: string;
  /** Beskrivelsen er det modellen leser for å velge verktøy. Skriv den for modellen, ikke for kollegaer. */
  beskrivelse: string;
  input: ZodRawShape;
  annotasjoner?: { readOnlyHint?: boolean; destructiveHint?: boolean; openWorldHint?: boolean };
  kjor: (args: any) => Promise<unknown>;
};

export type Spor = {
  navn: "internt" | "eksternt";
  instruksjoner: string;
  verktoy: Verktoy[];
  /** Kjøres på all tekst som forlater serveren. Internt spor: maskering av personopplysninger. */
  filtrerUt?: (tekst: string) => string;
};
