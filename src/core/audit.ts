// Revisjonslogg: én JSON-linje per verktøykall. Evalen leser denne for å se hvilke
// verktøy klienten faktisk kalte. Det eksterne sporet kan bruke den som grunnlag for fakturering.
import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { dataMappe } from "./stier.ts";

export type Kall = {
  spor: string;
  verktoy: string;
  args: unknown;
  klient: string;
  kunde?: string;
  ok: boolean;
  feil?: string;
  bytes?: number;
  ms: number;
};

export function loggFil(): string {
  return join(dataMappe(), "logs", "audit.jsonl");
}

export function logKall(kall: Kall): void {
  const fil = loggFil();
  mkdirSync(join(dataMappe(), "logs"), { recursive: true });
  appendFileSync(fil, JSON.stringify({ ts: new Date().toISOString(), ...kall }) + "\n");
}
