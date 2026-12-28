import type { NextRequest } from "next/server";
import { getPool } from "../../../lib/db";
import { reservationRepository } from "../../../lib/reservations";
import { reservationHandlers } from "./handlers";

const handle = reservationHandlers(reservationRepository(getPool));
function collection(request: NextRequest) {
  return handle(request);
}
export { collection as GET, collection as POST };
