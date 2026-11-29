// Tynn klient mot OpenAlex (åpen database med ~250 mill. vitenskapelige arbeider).
// Dette er "det eksisterende søke-API-et" i det eksterne sporet. Jobben deres er produktlaget
// rundt det, ikke å bygge søk.
//
// Anonym bruk er rate-begrenset. Lag en gratis nøkkel på https://openalex.org/rest-api og sett
// OPENALEX_API_KEY. Uten nett, eller hvis API-et svarer 429, faller klienten tilbake til et
// lite offline-utvalg i data/openalex-utvalg.json (sett OPENALEX_OFFLINE=1 for å tvinge det).
import { readFileSync } from "node:fs";
import { setDefaultResultOrder } from "node:dns";
import { fileURLToPath } from "node:url";

// Noen nett (bl.a. hotell- og kurslokaler) har ødelagt IPv6. IPv4 først gjør fetch robust.
setDefaultResultOrder("ipv4first");

const BASE = "https://api.openalex.org";
const FELT = "id,doi,title,publication_year,cited_by_count,authorships,primary_location,open_access,abstract_inverted_index";

export type Arbeid = {
  id: string;
  doi?: string | null;
  tittel: string;
  aar?: number;
  sitert_av: number;
  forfattere: string[];
  kilde?: string | null;
  aapen_url?: string | null;
  sammendrag?: string | null;
};

type RaaArbeid = {
  id: string; doi?: string | null; title?: string | null; publication_year?: number; cited_by_count?: number;
  authorships?: { author?: { display_name?: string } }[];
  primary_location?: { source?: { display_name?: string } | null } | null;
  open_access?: { oa_url?: string | null } | null;
  abstract_inverted_index?: Record<string, number[]> | null;
};

export function forenkle(r: RaaArbeid, medSammendrag = false): Arbeid {
  return {
    id: r.id.replace("https://openalex.org/", ""),
    doi: r.doi?.replace("https://doi.org/", "") ?? null,
    tittel: r.title ?? "(uten tittel)",
    aar: r.publication_year,
    sitert_av: r.cited_by_count ?? 0,
    forfattere: (r.authorships ?? []).slice(0, 3).map((a) => a.author?.display_name ?? "?"),
    kilde: r.primary_location?.source?.display_name ?? null,
    aapen_url: r.open_access?.oa_url ?? null,
    ...(medSammendrag ? { sammendrag: gjenoppbyggSammendrag(r.abstract_inverted_index) } : {}),
  };
}

// OpenAlex lagrer sammendrag som invertert indeks (ord -> posisjoner) av lisenshensyn.
function gjenoppbyggSammendrag(idx?: Record<string, number[]> | null): string | null {
  if (!idx) return null;
  const ord: string[] = [];
  for (const [w, pos] of Object.entries(idx)) for (const p of pos) ord[p] = w;
  return ord.join(" ");
}

function url(sti: string, params: Record<string, string>): string {
  const u = new URL(sti, BASE);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (process.env.OPENALEX_API_KEY) u.searchParams.set("api_key", process.env.OPENALEX_API_KEY);
  return u.toString();
}

async function hentJson(u: string): Promise<any> {
  const svar = await fetch(u, { signal: AbortSignal.timeout(10_000) });
  if (!svar.ok) throw new Error(`OpenAlex svarte ${svar.status}`);
  return svar.json();
}

function utvalg(): RaaArbeid[] {
  const fil = fileURLToPath(new URL("../../../data/openalex-utvalg.json", import.meta.url));
  return JSON.parse(readFileSync(fil, "utf8"));
}

const offline = () => process.env.OPENALEX_OFFLINE === "1";

export async function sok(sporring: string, antall: number): Promise<{ kilde: string; treff: Arbeid[] }> {
  if (!offline()) {
    try {
      const data = await hentJson(url("/works", { search: sporring, per_page: String(antall), select: FELT }));
      return { kilde: "openalex", treff: data.results.map((r: RaaArbeid) => forenkle(r)) };
    } catch (feil) {
      console.error(`[workshop] OpenAlex utilgjengelig (${(feil as Error).message}), bruker offline-utvalg`);
    }
  }
  const ord = sporring.toLowerCase().split(/\s+/).filter(Boolean);
  const treff = utvalg()
    .map((r) => ({ r, score: ord.filter((o) => (r.title ?? "").toLowerCase().includes(o)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (b.r.cited_by_count ?? 0) - (a.r.cited_by_count ?? 0))
    .slice(0, antall)
    .map((x) => forenkle(x.r));
  return { kilde: "offline-utvalg", treff };
}

export async function hent(idEllerDoi: string): Promise<Arbeid | null> {
  const ren = idEllerDoi.replace("https://openalex.org/", "").replace("https://doi.org/", "");
  if (!offline()) {
    try {
      const sti = ren.startsWith("10.") ? `/works/doi:${ren}` : `/works/${ren}`;
      return forenkle(await hentJson(url(sti, { select: FELT })), true);
    } catch (feil) {
      console.error(`[workshop] OpenAlex utilgjengelig (${(feil as Error).message}), bruker offline-utvalg`);
    }
  }
  const r = utvalg().find((a) => a.id.endsWith(ren) || a.doi?.endsWith(ren));
  return r ? forenkle(r, true) : null;
}
