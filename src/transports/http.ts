// STREKKMÅL: samme kjerne over Streamable HTTP, med API-nøkkel per kunde.
// Dette er første steg på veien til produkt. Det som mangler før noen kan betale:
//   - nøkler lagret hashet (ikke i en miljøvariabel)
//   - rate limiting og kvoter per kunde
//   - bruksmåling som aggregeres fra logs/audit.jsonl (feltet "kunde")
//   - TLS, hosting og OAuth hvis kundene skal koble til fra claude.ai/ChatGPT
//
// Kjør:  WORKSHOP_API_KEYS="acme:hemmelig1,globex:hemmelig2" npm run start:http
// Test:  npx @modelcontextprotocol/inspector  (velg Streamable HTTP, URL http://localhost:3333/mcp,
//        header Authorization: Bearer hemmelig1)
import { createServer } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { lagServer } from "../core/server.ts";
import { medKunde } from "../core/kontekst.ts";

const PORT = Number(process.env.PORT ?? 3333);
const nokler = new Map(
  (process.env.WORKSHOP_API_KEYS ?? "")
    .split(",")
    .filter(Boolean)
    .map((par) => {
      const [kunde, nokkel] = par.split(":");
      return [nokkel, kunde] as const;
    }),
);
if (nokler.size === 0) console.error("[workshop] Advarsel: WORKSHOP_API_KEYS er tom — alle forespørsler avvises.");

createServer(async (req, res) => {
  if (req.url !== "/mcp") {
    res.writeHead(404).end();
    return;
  }
  const nokkel = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  const kunde = nokkel ? nokler.get(nokkel) : undefined;
  if (!kunde) {
    res.writeHead(401, { "content-type": "application/json" }).end(JSON.stringify({ error: "Ugyldig eller manglende API-nøkkel" }));
    return;
  }
  // Tilstandsløst: ny server + transport per forespørsel. Enkelt å skalere horisontalt.
  const server = lagServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => {
    transport.close();
    server.close();
  });
  await server.connect(transport);
  await medKunde(kunde, () => transport.handleRequest(req, res));
}).listen(PORT, () => console.error(`[workshop] MCP over HTTP på http://localhost:${PORT}/mcp`));
