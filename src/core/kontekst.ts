// Hvem er kunden for dette kallet? Over stdio: WORKSHOP_KUNDE (én kunde per prosess).
// Over HTTP: API-nøkkelen bestemmer kunden for hver forespørsel (se transports/http.ts).
import { AsyncLocalStorage } from "node:async_hooks";

const lager = new AsyncLocalStorage<{ kunde: string }>();

export function medKunde<T>(kunde: string, fn: () => T): T {
  return lager.run({ kunde }, fn);
}

export function hentKunde(): string | undefined {
  return lager.getStore()?.kunde ?? process.env.WORKSHOP_KUNDE;
}
