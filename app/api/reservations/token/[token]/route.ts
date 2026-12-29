import { getPool } from "../../../../../lib/db";
import { todayInParis } from "../../../../../lib/reservation-input";
import { lookupReservation } from "../../../../../lib/reservation-token";
import { sendReservationEmail } from "../../../../../lib/mailer";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
async function handle(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const missing = () => json({ error: "Réservation introuvable." }, 404);
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return missing();
  const today = todayInParis();
  const cancel = request.method === "DELETE";
  try {
    const result = await lookupReservation(getPool(), token, today, cancel);
    if (!result) return missing();
    if (result === "conflict")
      return json(
        { error: "Cette réservation ne peut plus être annulée." },
        409,
      );
    const { date, time, partySize, status } = result;
    const reservation = { date, time, partySize, status };
    const cancellable = status === "confirmed" && date >= today;
    if (!cancel) return json({ reservation, cancellable });
    return json({
      reservation,
      cancellable,
      emailSent: await sendReservationEmail(result),
    });
  } catch {
    return json({ error: "Impossible d’accéder à la réservation." }, 500);
  }
}
export { handle as GET, handle as DELETE };
