// Inngang for dagen: stdio. Klienten (Claude Code, Codex …) starter denne prosessen selv.
// NB: aldri console.log her — stdout er protokollkanalen. Bruk console.error for feilsøking.
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { lagServer } from "../core/server.ts";

const server = lagServer();
await server.connect(new StdioServerTransport());
console.error(`[workshop] MCP-server kjører over stdio (spor: ${process.env.WORKSHOP_SPOR ?? "internt"})`);
