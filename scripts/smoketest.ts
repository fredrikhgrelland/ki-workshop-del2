// Smoketest uten modell: start serveren over stdio, list verktøy og kall hvert av dem.
//   node scripts/smoketest.ts internt
//   node scripts/smoketest.ts eksternt
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";

const spor = process.argv[2] ?? "internt";
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [fileURLToPath(new URL("../src/transports/stdio.ts", import.meta.url))],
  env: { ...process.env, WORKSHOP_SPOR: spor, WORKSHOP_KUNDE: "smoketest" } as Record<string, string>,
});
const klient = new Client({ name: "smoketest", version: "0" });
await klient.connect(transport);

const { tools } = await klient.listTools();
console.log(`Verktøy (${spor}):`, tools.map((t) => t.name).join(", "));

const kall: [string, Record<string, unknown>][] =
  spor === "internt"
    ? [["finn_ansatte", { avdeling: "Salg" }], ["avdelingsoversikt", { avdeling: "Utvikling" }], ["avdelingsoversikt", { avdeling: "Finnes ikke" }]]
    : [["sok_artikler", { sporring: "retrieval augmented generation", antall: 2 }], ["hent_artikkel", { id: "<første treff>" }]];

let forsteId = "";
for (const [navn, args] of kall) {
  if (args.id === "<første treff>") args.id = forsteId;
  const r = await klient.callTool({ name: navn, arguments: args });
  const tekst = (r.content as { text: string }[])[0].text;
  if (navn === "sok_artikler") { try { forsteId = JSON.parse(tekst).treff[0].id; } catch {} }
  console.log(`\n▶ ${navn}(${JSON.stringify(args)})${r.isError ? " [FEIL]" : ""}\n${tekst.slice(0, 700)}`);
}
await klient.close();
