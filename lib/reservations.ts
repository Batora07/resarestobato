import { hashToken, newToken } from "./reservation-token";
import { canBook, type Occupancy } from "./booking-rule";
import type { Pool } from "pg";
import { allowedFrom, type Booking, type Status } from "./reservation-input";

const occupancy = `COALESCE((
  SELECT json_agg(json_build_object('partySize', r.party_size, 'status', r.status))
  FROM reservations r WHERE r.slot_id=s.id AND r.date=$1::date
), '[]'::json) AS reservations`;

type SlotUsage = { time: string; capacity: number; reservations: Occupancy[] };

export async function availability(
  pool: Pick<Pool, "query">,
  date: string,
  partySize: number,
) {
  const { rows } = await pool.query<SlotUsage>(
    `SELECT to_char(s.time,'HH24:MI') AS time, s.capacity, ${occupancy}
     FROM slots s WHERE s.weekday=extract(isodow FROM $1::date)
     ORDER BY s.time`,
    [date],
  );
  return rows.map(({ time, capacity, reservations }) => ({
    time,
    available: canBook(capacity, reservations, partySize),
  }));
}

const fields = `r.id, r.date::text AS date, to_char(s.time,'HH24:MI') AS time,
 r.party_size AS "partySize", r.name, r.phone, r.email, r.note, r.status, r.source`;
export function reservationRepository(
  pool: () => Pick<Pool, "query" | "connect">,
) {
  return {
    async list(date: string) {
      const result = await pool().query(
        `SELECT ${fields} FROM reservations r JOIN slots s ON s.id=r.slot_id
 WHERE r.date=$1 ORDER BY s.time,r.id`,
        [date],
      );
      return result.rows;
    },
    async create(input: Booking, source: "online" | "phone", today: string) {
      const client = await pool().connect();
      try {
        await client.query("BEGIN");
        if (input.email) {
          // Serialize concurrent bookings for the same normalized address.
          await client.query("SELECT pg_advisory_xact_lock(42, hashtext($1))", [
            input.email,
          ]);
          if (source === "online") {
            const count = await client.query(
              "SELECT count(*)::int AS total FROM reservations WHERE email=$1 AND date >= $2 AND status='confirmed'",
              [input.email, today],
            );
            if (count.rows[0].total >= 3) {
              await client.query("ROLLBACK");
              return "limited" as const;
            }
          }
        }
        const { date, time, partySize, name, email, phone, note } = input;
        const {
          rows: [slot],
        } = await client.query<{ id: number; capacity: number }>(
          `SELECT id, capacity FROM slots
           WHERE weekday=extract(isodow FROM $1::date) AND time=$2::time
           FOR UPDATE`,
          [date, time],
        );
        if (!slot) {
          await client.query("ROLLBACK");
          return null;
        }
        // A separate statement sees bookings committed while waiting for the lock.
        const {
          rows: [usage],
        } = await client.query<{ reservations: Occupancy[] }>(
          `SELECT ${occupancy} FROM slots s WHERE s.id=$2`,
          [date, slot.id],
        );
        if (!canBook(slot.capacity, usage.reservations, partySize)) {
          await client.query("ROLLBACK");
          return "full" as const;
        }
        const token = email ? newToken() : undefined;
        const result = await client.query(
          `WITH inserted AS (
 INSERT INTO reservations (slot_id,date,party_size,name,email,phone,note,source,cancel_token_hash)
 VALUES ($2,$1::date,$3,$4,$5,$6,$7,$8,$9)
 RETURNING *)
 SELECT ${fields} FROM inserted r JOIN slots s ON s.id=r.slot_id`,
          [
            date,
            slot.id,
            partySize,
            name,
            email,
            phone,
            note,
            source,
            token ? hashToken(token) : null,
          ],
        );
        await client.query("COMMIT");
        return result.rows[0] ? { reservation: result.rows[0], token } : null;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
    async change(id: number, status: Status, today: string) {
      const result = await pool().query(
        `UPDATE reservations SET status=$2, updated_at=now()
 WHERE id=$1 AND status=ANY($3::text[])
 AND ($2::text NOT IN ('arrived','no_show') OR date <= $4::date)
 RETURNING id,status`,
        [id, status, allowedFrom(status), today],
      );
      if (result.rows.length) return result.rows[0];
      const found = await pool().query(
        "SELECT id FROM reservations WHERE id=$1",
        [id],
      );
      return found.rows.length ? "conflict" : null;
    },
  };
}
