// Fornyer offline-utvalget (data/openalex-utvalg.json) med ekte data fra OpenAlex.
// Kjør før workshopen: node scripts/hent-utvalg.ts   (respekterer rate limit med retry)
import { writeFileSync } from "node:fs";
import { setDefaultResultOrder } from "node:dns";
setDefaultResultOrder("ipv4first");

const SPORRINGER = [
  "large language models code generation",
  "model context protocol agents",
  "retrieval augmented generation",
  "AI pair programming productivity",
  "privacy preserving machine learning",
  "differential privacy",
  "climate change adaptation",
  "renewable energy storage",
  "aquaculture salmon",
  "public health vaccination",
];
const FELT = "id,doi,title,publication_year,cited_by_count,authorships,primary_location,open_access,abstract_inverted_index";

async function hent(q: string): Promise<any[]> {
  for (let forsok = 0; forsok < 8; forsok++) {
    const u = new URL("https://api.openalex.org/works");
    u.searchParams.set("search", q);
    u.searchParams.set("per_page", "6");
    u.searchParams.set("select", FELT);
    if (process.env.OPENALEX_API_KEY) u.searchParams.set("api_key", process.env.OPENALEX_API_KEY);
    const svar = await fetch(u);
    if (svar.ok) return (await svar.json()).results;
    const vent = svar.status === 429 ? ((await svar.json().catch(() => ({}))).retryAfter ?? 30) : 5;
    console.error(`${svar.status} for "${q}", venter ${vent}s`);
    await new Promise((r) => setTimeout(r, vent * 1000 + 1000));
  }
  throw new Error(`Ga opp: ${q}`);
}

const alle = new Map<string, any>();
for (const q of SPORRINGER) {
  for (const a of await hent(q)) {
    // Trim sammendrag til de første 120 ordene for å holde fila liten.
    if (a.abstract_inverted_index) {
      a.abstract_inverted_index = Object.fromEntries(
        Object.entries(a.abstract_inverted_index as Record<string, number[]>)
          .map(([w, p]) => [w, p.filter((x) => x < 120)])
          .filter(([, p]) => (p as number[]).length),
      );
    }
    a.authorships = (a.authorships ?? []).slice(0, 3).map((x: any) => ({ author: { display_name: x.author?.display_name } }));
    alle.set(a.id, a);
  }
  console.error(`ok: ${q}`);
}
writeFileSync(new URL("../data/openalex-utvalg.json", import.meta.url), JSON.stringify([...alle.values()], null, 1));
console.log(`Skrev ${alle.size} arbeider til data/openalex-utvalg.json`);
