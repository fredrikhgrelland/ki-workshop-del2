// Transportagnostisk kjerne: her registreres verktøyene. Transportene
// (stdio.ts, http.ts) er tynne innganger som bare kobler denne serveren til en kanal.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Spor } from "./types.ts";
import { logKall } from "./audit.ts";
import { hentKunde } from "./kontekst.ts";
import { interntSpor } from "../tracks/internt/spor.ts";
import { eksterntSpor } from "../tracks/eksternt/spor.ts";

const ALLE_SPOR: Record<string, Spor> = {
  internt: interntSpor,
  eksternt: eksterntSpor,
};

export function valgtSpor(): Spor {
  const navn = process.env.WORKSHOP_SPOR ?? "internt";
  const spor = ALLE_SPOR[navn];
  if (!spor) throw new Error(`Ukjent spor "${navn}". Bruk internt eller eksternt.`);
  return spor;
}

export function lagServer(spor: Spor = valgtSpor()): McpServer {
  const server = new McpServer(
    { name: `workshop-${spor.navn}`, version: "0.1.0" },
    { instructions: spor.instruksjoner },
  );

  for (const verktoy of spor.verktoy) {
    server.registerTool(
      verktoy.navn,
      {
        title: verktoy.tittel,
        description: verktoy.beskrivelse,
        inputSchema: verktoy.input,
        annotations: verktoy.annotasjoner,
      },
      async (args: Record<string, unknown>) => {
        const start = Date.now();
        const klient = server.server.getClientVersion()?.name ?? "ukjent";
        try {
          const resultat = await verktoy.kjor(args);
          let tekst = typeof resultat === "string" ? resultat : JSON.stringify(resultat, null, 2);
          // Policygrensen: alt som forlater serveren går gjennom sporets filter.
          if (spor.filtrerUt) tekst = spor.filtrerUt(tekst);
          logKall({ spor: spor.navn, verktoy: verktoy.navn, args, klient, kunde: hentKunde(), ok: true, bytes: tekst.length, ms: Date.now() - start });
          return { content: [{ type: "text" as const, text: tekst }] };
        } catch (feil) {
          const melding = feil instanceof Error ? feil.message : String(feil);
          logKall({ spor: spor.navn, verktoy: verktoy.navn, args, klient, kunde: hentKunde(), ok: false, feil: melding, ms: Date.now() - start });
          return { isError: true, content: [{ type: "text" as const, text: `Feil: ${melding}` }] };
        }
      },
    );
  }
  return server;
}
