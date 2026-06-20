import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pool, closeDb } from "./db.js";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

export async function migrate() {
  const sql = await readFile(join(root, "migrations", "001_init.sql"), "utf8");
  await pool.query(sql);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  migrate()
    .then(() => console.log("migrations ok"))
    .finally(closeDb)
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    });
}
