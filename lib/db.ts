import { Pool, types } from "pg";

types.setTypeParser(types.builtins.DATE, (value: string) => value);

const shared = globalThis as typeof globalThis & { resarestoPool?: Pool };

export function getPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL est obligatoire.");
  return (shared.resarestoPool ??= new Pool({
    connectionString,
    options: "-c timezone=Europe/Paris -c datestyle=ISO,YMD",
  }));
}
