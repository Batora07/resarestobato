import { getPool } from "../../../lib/db";

export async function GET() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const headers = { "Cache-Control": "no-store" };
  try {
    await Promise.race([
      getPool().query("SELECT 1"),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("PostgreSQL ne répond pas après 3 secondes.")),
          3000,
        );
      }),
    ]);
    return Response.json({ status: "ok" }, { headers });
  } catch (error) {
    console.error("Échec du contrôle PostgreSQL", error);
    return Response.json({ status: "error" }, { status: 503, headers });
  } finally {
    clearTimeout(timer);
  }
}
