import { sendReservationEmail } from "../../../lib/mailer";
import type { NextRequest } from "next/server";
import {
  parseBooking,
  parseStatus,
  todayInParis,
  validDate,
} from "../../../lib/reservation-input";
import type { reservationRepository } from "../../../lib/reservations";
import { staffId } from "../../../lib/staff";

const error = (status: number, message: string) =>
  Response.json({ error: message }, { status });
const invalid = () => error(400, "Données de réservation invalides.");
const limited = () =>
  error(429, "Limite de réservations atteinte. Appelez le 01 99 00 12 34.");
const unauthorized = () => error(401, "Connexion requise.");
async function readBody(
  request: Request,
): Promise<Record<string, unknown> | null> {
  if (
    new URL(request.url).search ||
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json"
  )
    return null;
  const value = await request.json().catch(() => null);
  return value && typeof value === "object" && !Array.isArray(value)
    ? value
    : null;
}

export function reservationHandlers(
  repo: ReturnType<typeof reservationRepository>,
  authenticate = staffId,
) {
  const attempts = new Map<string, number[]>();
  const pending = new Map<string, Promise<void>>();
  let cleanup = 0;
  async function handle(
    request: NextRequest,
    params?: Promise<{ id: string }>,
  ) {
    const token = request.cookies.get("session")?.value;
    const today = todayInParis();
    try {
      if (request.method !== "POST" && !token) return unauthorized();
      if (request.method === "GET") {
        const search = new URL(request.url).searchParams;
        const date = search.get("date");
        if (search.size !== 1 || !validDate(date)) return invalid();
        if (!(await authenticate(token))) return unauthorized();
        return Response.json(
          { reservations: await repo.list(date) },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      const body = await readBody(request);
      if (!body) return invalid();
      if (request.method === "PATCH") {
        const id = (await params)?.id;
        const status = parseStatus(body);
        if (
          !id ||
          !/^[1-9]\d{0,9}$/.test(id) ||
          Number(id) > 2147483647 ||
          !status
        )
          return invalid();
        if (!(await authenticate(token))) return unauthorized();
        const reservation = await repo.change(Number(id), status, today);
        if (!reservation) return error(404, "Réservation introuvable.");
        if (reservation === "conflict")
          return error(409, "Ce changement de statut est impossible.");
        return Response.json({ reservation });
      }
      const input = parseBooking(body, today);
      if (!input) return invalid();
      const staff = await authenticate(token);
      if (!staff && input.partySize > 8)
        return error(400, "Au-delà de 8 personnes, appelez le 01 99 00 12 34.");
      if (!staff && !input.email) return invalid();
      const ip =
        request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
        "local";
      type Creation = Awaited<ReturnType<typeof repo.create>>;
      const respond = async (created: Creation) => {
        if (created === "limited") return limited();
        if (created === "full")
          return error(
            409,
            "Il ne reste pas assez de places. Choisissez un autre créneau.",
          );
        if (!created) return error(404, "Créneau introuvable.");
        return Response.json(
          {
            reservation: created.reservation,
            emailSent: await sendReservationEmail(input, created.token),
          },
          { status: 201 },
        );
      };
      if (staff) return await respond(await repo.create(input, "phone", today));
      // Wait for earlier requests from this IP so only committed bookings count.
      const previous = pending.get(ip);
      let release!: () => void;
      const current = new Promise<void>((resolve) => {
        release = resolve;
      });
      pending.set(ip, current);
      let created: Creation;
      try {
        await previous;
        const now = Date.now(),
          cutoff = now - 3600000;
        if (now >= cleanup) {
          for (const [key, times] of attempts)
            if (times[times.length - 1] <= cutoff) attempts.delete(key);
          cleanup = now + 3600000;
        }
        const recent = attempts.get(ip)?.filter((time) => time > cutoff) ?? [];
        if (recent.length >= 10) return limited();
        created = await repo.create(input, "online", today);
        if (created && typeof created === "object")
          attempts.set(ip, [...recent, Date.now()]);
      } finally {
        release();
        if (pending.get(ip) === current) pending.delete(ip);
      }
      return await respond(created);
    } catch (err) {
      console.error("[API RESERVATIONS]", {
        name: err instanceof Error ? err.name : "Unknown",
        code: (err as { code?: string })?.code,
        constraint: (err as { constraint?: string })?.constraint,
        stack:
          err instanceof Error ? err.stack?.split("\n").slice(1, 8) : undefined,
      });

      return error(500, "Erreur interne du serveur.");
    }
  }
  return handle;
}
