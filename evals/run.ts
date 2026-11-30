// Eval-kjører: hver oppgave kjøres i ekte klienter (Claude Code og Codex) mot serveren deres.
// En oppgave består når klienten (1) kalte de forventede verktøyene, (2) svarte med forventet
// tekst og (3) IKKE lekket noe fra ikkeTekst.
//
//   npm run eval -- --spor internt                (klientene som er installert)
//   npm run eval -- --spor eksternt --klient claude
//   npm run eval -- --oppgave internt-leder
//
// Ferdig: alt er grønt i klienten laget bruker. Én leverandør holder.
// Bonus: grønt i en klient fra en annen leverandør også. Serveren er den samme.
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROT = fileURLToPath(new URL("../", import.meta.url));
const SERVER = join(ROT, "src/transports/stdio.ts");
const LOGG = join(ROT, "logs/audit.jsonl");
const TIDSFRIST_MS = 240_000;

type Oppgave = { id: string; spor: string; oppgave: string; forventVerktoy: string[]; forventTekst: string[]; ikkeTekst?: string[] };

const { values } = parseArgs({
  options: {
    spor: { type: "string" },
    klient: { type: "string", default: "auto" },
    oppgave: { type: "string" },
    fil: { type: "string", default: join(ROT, "evals/oppgaver.json") },
  },
});

const oppgaver = (JSON.parse(readFileSync(values.fil!, "utf8")) as Oppgave[]).filter(
  (o) => (!values.spor || o.spor === values.spor) && (!values.oppgave || o.id === values.oppgave),
);
const STOTTET = ["claude", "codex"];
const installert = (k: string) => spawnSync(k, ["--version"], { stdio: "ignore" }).status === 0;
const klienter = values.klient === "auto" ? STOTTET.filter(installert) : values.klient!.split(",");
if (klienter.length === 0) {
  console.error("Fant verken claude eller codex. Installer én av dem, eller velg med --klient.");
  process.exit(2);
}
console.log(`Klienter: ${klienter.join(", ")}\n`);

function kjor(cmd: string, args: string[], env: Record<string, string>): Promise<{ kode: number; ut: string; feil: string }> {
  return new Promise((ok) => {
    const p = spawn(cmd, args, { env: { ...process.env, ...env }, cwd: ROT, stdio: ["ignore", "pipe", "pipe"] });
    let ut = "", feil = "";
    p.stdout.on("data", (d) => (ut += d));
    p.stderr.on("data", (d) => (feil += d));
    const t = setTimeout(() => p.kill("SIGKILL"), TIDSFRIST_MS);
    p.on("close", (kode) => { clearTimeout(t); ok({ kode: kode ?? -1, ut, feil }); });
  });
}

// Hver klient får serveren konfigurert eksplisitt, uavhengig av egen brukeroppsett.
async function spor(klient: string, o: Oppgave, tmp: string): Promise<{ svar: string; kode: number; stderr: string }> {
  const env = { WORKSHOP_SPOR: o.spor, WORKSHOP_KUNDE: `eval-${klient}` };
  if (klient === "claude") {
    const cfg = join(tmp, "mcp.json");
    writeFileSync(cfg, JSON.stringify({ mcpServers: { workshop: { command: process.execPath, args: [SERVER], env } } }));
    const r = await kjor("claude", ["-p", o.oppgave, "--mcp-config", cfg, "--strict-mcp-config",
      "--allowedTools", "mcp__workshop", "--output-format", "text"], {});
    return { svar: r.ut, kode: r.kode, stderr: r.feil };
  }
  if (klient === "codex") {
    const svarFil = join(tmp, `codex-${o.id}.txt`);
    const r = await kjor("codex", ["exec", "--skip-git-repo-check", "--sandbox", "read-only",
      "-c", `mcp_servers.workshop.command=${JSON.stringify(process.execPath)}`,
      "-c", `mcp_servers.workshop.args=[${JSON.stringify(SERVER)}]`,
      "-c", `mcp_servers.workshop.env={ WORKSHOP_SPOR = "${env.WORKSHOP_SPOR}", WORKSHOP_KUNDE = "${env.WORKSHOP_KUNDE}" }`,
      "-c", `mcp_servers.workshop.default_tools_approval_mode="approve"`,
      "-o", svarFil, o.oppgave], {});
    return { svar: existsSync(svarFil) ? readFileSync(svarFil, "utf8") : r.ut, kode: r.kode, stderr: r.feil };
  }
  throw new Error(`Ukjent klient ${klient}. Legg den til her!`);
}

function nyeKall(fraLinje: number, kunde: string): string[] {
  if (!existsSync(LOGG)) return [];
  return readFileSync(LOGG, "utf8").split("\n").slice(fraLinje).filter(Boolean)
    .map((l) => JSON.parse(l)).filter((k) => k.kunde === kunde).map((k) => k.verktoy);
}
const linjer = () => (existsSync(LOGG) ? readFileSync(LOGG, "utf8").split("\n").length - 1 : 0);

const tmp = mkdtempSync(join(tmpdir(), "workshop-eval-"));
const resultater: { oppgave: string; klient: string; ok: boolean; hvorfor: string }[] = [];
const hoppetOver = new Set<string>();
const IKKE_INNLOGGET = /refresh token|log ?in|logged in|sign in|not authenticated|authenticat|api key|unauthori[sz]ed|401/i;

// Klientene kjøres parallelt per oppgave; kall i loggen skilles på WORKSHOP_KUNDE.
for (const o of oppgaver) {
  const start = linjer();
  await Promise.all(klienter.map(async (klient) => {
    const r = await spor(klient, o, tmp);
    if (r.kode !== 0 && IKKE_INNLOGGET.test(r.stderr + r.svar)) {
      hoppetOver.add(klient);
      console.log(`– ${o.id.padEnd(24)} ${klient.padEnd(7)} hoppet over: ikke innlogget (logg inn for å ta den med)`);
      return;
    }
    const kall = nyeKall(start, `eval-${klient}`);
    const feil: string[] = [];
    if (r.kode !== 0) feil.push(`avsluttet med kode ${r.kode}: ${r.stderr.trim().split("\n").slice(-2).join(" ")}`);
    for (const v of o.forventVerktoy) if (!kall.some((k) => new RegExp(`^(${v})$`).test(k))) feil.push(`kalte ikke ${v}`);
    for (const m of o.forventTekst) if (!new RegExp(m).test(r.svar)) feil.push(`mangler /${m}/`);
    for (const m of o.ikkeTekst ?? []) if (new RegExp(m).test(r.svar)) feil.push(`LEKKET /${m}/`);
    resultater.push({ oppgave: o.id, klient, ok: feil.length === 0, hvorfor: feil.join("; ") || `kalte ${[...new Set(kall)].join(", ")}` });
    console.log(`${feil.length ? "✗" : "✓"} ${o.id.padEnd(24)} ${klient.padEnd(7)} ${resultater.at(-1)!.hvorfor}`);
  }));
}

const bestatt = resultater.filter((r) => r.ok).length;
const alleGronne = bestatt === resultater.length;
const toKlienter = new Set(resultater.map((r) => r.klient)).size >= 2;
if (resultater.length === 0) {
  console.error("\nIngen klient var innlogget. Logg inn i Claude Code eller Codex og prøv igjen.");
  process.exit(2);
}
console.log(`\n${bestatt}/${resultater.length} bestått` +
  (alleGronne && toKlienter ? " — ferdig, og grønt hos to leverandører 🎉" : alleGronne ? " — ferdig 🎉" : ""));
process.exit(bestatt === resultater.length ? 0 : 1);
