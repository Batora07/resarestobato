import { getPool } from "../../../lib/db";
import { isBookableDate, todayInParis } from "../../../lib/reservation-input";
import { availability } from "../../../lib/reservations";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const date = params.get("date");
  const size = params.get("partySize");
  if (
    params.size !== 2 ||
    !isBookableDate(date, todayInParis()) ||
    !size ||
    !/^[1-8]$/.test(size)
  )
    return Response.json(
      { error: "Date ou nombre de personnes invalide." },
      { status: 400 },
    );

  try {
    const slots = await availability(getPool(), date, Number(size));
    return Response.json(
      { slots },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Erreur interne du serveur." },
      { status: 500 },
    );
  }
}
