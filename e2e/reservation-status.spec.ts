import { expect, futureDate, test } from "./reservation-fixture";

for (const status of ["arrived", "no_show"]) {
  test(`une réservation à une date future refuse le statut ${status}`, async ({
    booking,
  }) => {
    const date = futureDate(28);
    const { time } = await booking.findSlot(date);
    const created = await booking.staff.post("/api/reservations", {
      data: {
        date,
        time,
        partySize: 1,
        name: booking.name,
        phone: "0102030405",
        email: null,
      },
    });
    expect(created.status()).toBe(201);
    const { reservation } = await created.json();
    expect(reservation.status).toBe("confirmed");

    const response = await booking.staff.patch(
      `/api/reservations/${reservation.id}`,
      { data: { status } },
    );
    expect(response.status()).toBe(409);
    expect(await booking.list(date)).toContainEqual(
      expect.objectContaining({ id: reservation.id, status: "confirmed" }),
    );
  });
}
