import type { NextRequest } from "next/server";
import { getPool } from "../../../../lib/db";
import { reservationRepository } from "../../../../lib/reservations";
import { reservationHandlers } from "../handlers";
const handle = reservationHandlers(reservationRepository(getPool));
export function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return handle(request, context.params);
}
