import type { Slot } from "../../lib/slots";
import type { Booking, Status } from "../../lib/reservation-input";
export type Reservation = Booking & { id: number; status: Status };
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    signal: AbortSignal.timeout(method === "GET" ? 7500 : 15000),
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: JSON.stringify(body),
  });
  if (response.status === 401) {
    window.location.replace("/login");
    throw Error("Connexion requise.");
  }
  const result = await response.json();
  if (!response.ok)
    throw Error(result.error || "Opération impossible. Veuillez réessayer.");
  return result;
}
export function message(e: unknown) {
  return e instanceof Error && e.constructor === Error
    ? e.message
    : "Connexion interrompue. Vérifiez les données avant de réessayer.";
}
export function shift(day: string, n: number) {
  return new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
}
export function weekday(day: string) {
  return new Date(day).getUTCDay();
}
export async function loadDay(date: string) {
  const [{ slots }, { reservations }] = await Promise.all([
    api<{ slots: Slot[] }>("slots"),
    api<{ reservations: Reservation[] }>("reservations?date=" + date),
  ]);
  return { date, slots, reservations };
}
export function remaining(slot: Slot, rows: Reservation[]) {
  return Math.max(
    0,
    slot.capacity -
      rows.reduce(
        (total, row) =>
          row.time === slot.time && row.status !== "cancelled"
            ? total + row.partySize
            : total,
        0,
      ),
  );
}
