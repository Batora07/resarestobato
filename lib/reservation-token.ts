import { createHash, randomBytes } from "node:crypto";
import type { Pool } from "pg";
import type { Booking, Status } from "./reservation-input";

export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

type Details = Pick<Booking, "date" | "time" | "partySize" | "email"> & {
  status: Status;
};
export async function lookupReservation(
  db: Pick<Pool, "query">,
  token: string,
  today: string,
  cancel: boolean,
) {
  const hash = hashToken(token);
  const fields =
    "r.date::text AS date, to_char(s.time,'HH24:MI') AS time, r.party_size AS \"partySize\", r.status";
  if (cancel) {
    const updated = await db.query<Details>(
      `UPDATE reservations r SET status='cancelled', updated_at=now()
FROM slots s WHERE r.slot_id=s.id AND r.cancel_token_hash=$1
AND r.status='confirmed' AND r.date >= $2::date
RETURNING ${fields}, r.email`,
      [hash, today],
    );
    if (updated.rows.length) return updated.rows[0];
  }
  const found = await db.query<Omit<Details, "email">>(
    `SELECT ${fields} FROM reservations r JOIN slots s ON s.id=r.slot_id WHERE r.cancel_token_hash=$1`,
    [hash],
  );
  if (!found.rows.length) return null;
  return cancel ? "conflict" : { ...found.rows[0], email: null };
}
