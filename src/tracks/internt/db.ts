// Mock-system: et lite HR-system i SQLite med FALSKE personopplysninger.
// Late som om dette er et system dere ikke har lov til å lime inn i en chat.
// Databasen lages og fylles automatisk første gang den åpnes.
import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { dataMappe } from "../../core/stier.ts";
import { lagAnsatte } from "./seed-data.ts";

let db: DatabaseSync | undefined;

export function hrDb(): DatabaseSync {
  if (db) return db;
  const mappe = join(dataMappe(), "data");
  mkdirSync(mappe, { recursive: true });
  const fil = join(mappe, "hr.db");
  const ny = !existsSync(fil);
  db = new DatabaseSync(fil);
  if (ny) seed(db);
  return db;
}

export function seed(d: DatabaseSync): void {
  d.exec(`
    DROP TABLE IF EXISTS ansatte;
    CREATE TABLE ansatte (
      id INTEGER PRIMARY KEY,
      fornavn TEXT, etternavn TEXT,
      fodselsnummer TEXT, epost TEXT, telefon TEXT, adresse TEXT,
      avdeling TEXT, stilling TEXT, leder_id INTEGER,
      lonn INTEGER, sykefravaer_dager INTEGER, ansatt_dato TEXT
    );`);
  const sett = d.prepare(
    `INSERT INTO ansatte VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  );
  for (const a of lagAnsatte()) {
    sett.run(a.id, a.fornavn, a.etternavn, a.fodselsnummer, a.epost, a.telefon, a.adresse,
      a.avdeling, a.stilling, a.leder_id, a.lonn, a.sykefravaer_dager, a.ansatt_dato);
  }
}
