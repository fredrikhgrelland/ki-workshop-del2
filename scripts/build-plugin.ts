// Bygger plugin/: serveren buntes til én fil, og skillen kopieres inn.
// Installer lokalt:  claude --plugin-dir plugin     (eller via en marketplace, se README)
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const rot = fileURLToPath(new URL("../", import.meta.url));
rmSync(`${rot}plugin/server`, { recursive: true, force: true });
rmSync(`${rot}plugin/skills`, { recursive: true, force: true });
mkdirSync(`${rot}plugin/server/data`, { recursive: true });

await build({
  entryPoints: [`${rot}src/transports/stdio.ts`],
  outfile: `${rot}plugin/server/index.mjs`,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node24",
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
// Offline-utvalget for det eksterne sporet følger med.
cpSync(`${rot}data/openalex-utvalg.json`, `${rot}plugin/server/data/openalex-utvalg.json`);
cpSync(`${rot}.agents/skills/bruk-workshop-server`, `${rot}plugin/skills/bruk-workshop-server`, { recursive: true });
console.log("Bygde plugin/ — test med: claude --plugin-dir plugin");
