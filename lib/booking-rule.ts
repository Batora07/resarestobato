import type { Booking, Status } from "./reservation-input";

export type Occupancy = Pick<Booking, "partySize"> & { status: Status };

export function canBook(
  capacity: number,
  reservations: readonly Occupancy[],
  partySize: number,
) {
  const occupied = reservations.reduce(
    (total, reservation) =>
      reservation.status === "cancelled"
        ? total
        : total + reservation.partySize,
    0,
  );
  return (
    Number.isInteger(partySize) &&
    partySize > 0 &&
    partySize <= capacity - occupied
  );
}
