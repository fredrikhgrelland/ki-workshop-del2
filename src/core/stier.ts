import { fileURLToPath } from "node:url";

// Rotmappa for data/ og logs/. Settes med WORKSHOP_DATA_DIR; ellers repo-rota.
// (Pluginbygget setter WORKSHOP_DATA_DIR i plugin/.mcp.json.)
export function dataMappe(): string {
  return process.env.WORKSHOP_DATA_DIR ?? fileURLToPath(new URL("../../", import.meta.url));
}
