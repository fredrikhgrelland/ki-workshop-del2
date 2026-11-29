// npm run seed — lager data/hr.db på nytt fra frøet (nyttig hvis dere har endret den).
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { dataMappe } from "../../core/stier.ts";
import { seed } from "./db.ts";

mkdirSync(join(dataMappe(), "data"), { recursive: true });
const fil = join(dataMappe(), "data", "hr.db");
const db = new DatabaseSync(fil);
seed(db);
const { n } = db.prepare("SELECT count(*) AS n FROM ansatte").get() as { n: number };
console.log(`Lagde ${fil} med ${n} falske ansatte.`);
