import { getPool } from "../lib/db";
import { checkTarget, resetDemo } from "./demo";

async function seed() {
  checkTarget(process.env.DATABASE_URL, process.env.NODE_ENV);
  const pool = getPool();
  try {
    const client = await pool.connect();
    try {
      await resetDemo(client);
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
  console.log(
    "Démonstration réinitialisée : 40 créneaux à 10 couverts et 10 réservations.",
  );
}
seed().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Échec de la réinitialisation.",
  );
  process.exitCode = 1;
});
