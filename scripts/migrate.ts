import { readdir, readFile } from "node:fs/promises";
import { getPool } from "../lib/db";

async function migrate() {
  const files = (await readdir("migrations"))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  if (!files.length) {
    console.log("Aucune migration disponible.");
    return;
  }
  const pool = getPool();
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(72841)");
      await client.query(
        "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)",
      );
      for (const file of files) {
        const applied = await client.query(
          "SELECT 1 FROM schema_migrations WHERE name=$1",
          [file],
        );
        if (applied.rowCount) continue;
        const sql = await readFile("migrations/" + file, "utf8");
        const up = sql.match(/^-- up\s*$([\s\S]*?)^-- down\s*$/m)?.[1].trim();
        if (!up) throw new Error("Migration invalide : " + file);
        await client.query(up);
        await client.query("INSERT INTO schema_migrations(name) VALUES ($1)", [
          file,
        ]);
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}
migrate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
