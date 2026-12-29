import { argon2id, hash } from "argon2";
import type { PoolClient } from "pg";
import { todayInParis, type Status } from "../lib/reservation-input";

const localHosts = ["localhost", "127.0.0.1", "::1"];
export function checkTarget(
  connectionString: string | undefined,
  environment: string | undefined,
) {
  if (environment === "production")
    throw new Error("Réinitialisation interdite en production.");
  const url = URL.parse(connectionString ?? "");
  if (
    !url ||
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !localHosts.includes(url.hostname.replace(/^\[|\]$/g, "")) ||
    [...url.searchParams.keys()].some((key) =>
      ["host", "hostaddr", "service"].includes(key.toLowerCase()),
    )
  ) {
    throw new Error("La commande seed exige une base PostgreSQL locale.");
  }
}

export function demoBookings(today: string) {
  const days: string[] = [];
  // Calendar arithmetic only. The starting date is already in Paris.
  const day = new Date(today);
  while (days.length < 2) {
    if (day.getUTCDay() >= 2) days.push(day.toISOString().slice(0, 10));
    day.setUTCDate(day.getUTCDate() + 1);
  }
  const [first, second] = days;
  const booking = (
    date: string,
    time: string,
    size: number,
    name: string,
    status: Status = "confirmed",
    email: string | null = null,
  ) => ({ date, time, size, name, status, email });
  return [
    booking(
      first,
      "12:00",
      2,
      "Lou Martin",
      first === today ? "arrived" : "confirmed",
    ),
    booking(first, "12:30", 4, "Jade Petit", "confirmed", "jade@example.com"),
    booking(first, "12:30", 6, "Noé Morel"),
    booking(
      first,
      "13:00",
      3,
      "Emma Blanc",
      first === today ? "no_show" : "confirmed",
    ),
    booking(first, "19:30", 2, "Léo Simon", "cancelled"),
    booking(
      first,
      "20:00",
      6,
      "Sarah Durand",
      "confirmed",
      "sarah@example.com",
    ),
    booking(second, "12:00", 3, "Malo Robert"),
    booking(
      second,
      "13:30",
      2,
      "Nina Bernard",
      "confirmed",
      "nina@example.com",
    ),
    booking(second, "20:30", 5, "Adam Leroy"),
    booking(second, "21:00", 4, "Inès Roux", "confirmed", "ines@example.com"),
  ];
}

export async function resetDemo(client: Pick<PoolClient, "query" | "host">) {
  if (process.env.NODE_ENV === "production")
    throw new Error("Réinitialisation interdite en production.");
  if (!localHosts.includes(client.host))
    throw new Error("Connexion PostgreSQL non locale.");
  const passwordHash = await hash("demo1234", { type: argon2id });
  await client.query("BEGIN");
  try {
    await client.query("LOCK TABLE reservations IN SHARE ROW EXCLUSIVE MODE");
    const bookings = demoBookings(todayInParis());
    await client.query(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING",
      ["demo@example.com", passwordHash],
    );
    const slots = await client.query("UPDATE slots SET capacity = 10");
    if (slots.rowCount !== 40)
      throw new Error("Les 40 créneaux attendus sont absents ou incomplets.");
    await client.query("DELETE FROM reservations");
    for (const [index, b] of bookings.entries()) {
      const result = await client.query(
        `INSERT INTO reservations (slot_id, date, party_size, name, email, phone, status, source)
 SELECT id, $1::date, $3, $4, $5, $6, $7, $8 FROM slots
 WHERE weekday = EXTRACT(ISODOW FROM $1::date) AND time = $2::time`,
        [
          b.date,
          b.time,
          b.size,
          b.name,
          b.email,
          "019900120" + index,
          b.status,
          b.email ? "online" : "phone",
        ],
      );
      if (result.rowCount !== 1)
        throw new Error("Créneau de démonstration introuvable.");
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
