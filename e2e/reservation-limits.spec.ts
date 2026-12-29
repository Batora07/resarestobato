import { randomBytes } from "node:crypto";
import { expect, futureDate, test } from "./reservation-fixture";

test("deux demandes concurrentes ne dépassent pas la capacité", async ({
  booking,
  request,
}) => {
  const date = futureDate(49);
  const { time, remaining } = await booking.findSlot(date, 1, 15);
  const partySize = Math.floor(remaining / 2) + 1;
  const responses = await Promise.allSettled(
    [1, 2].map((client) =>
      request.post("/api/reservations", {
        // Deux clients indépendants pour ne pas sérialiser les demandes par IP.
        headers: { "X-Forwarded-For": `192.0.2.${client}` },
        data: {
          date,
          time,
          partySize,
          name: booking.name,
          phone: "0102030405",
          email: `${client}-${booking.email}`,
        },
      }),
    ),
  );
  const statuses = responses.map((response) => {
    if (response.status === "rejected") throw response.reason;
    return response.value.status();
  });
  expect(statuses.sort()).toEqual([201, 409]);
  const created = (await booking.list(date)).filter(
    (row) => row.name === booking.name && row.status === "confirmed",
  );
  expect(created).toMatchObject([{ time, partySize }]);
});

test("le formulaire public refuse les jours et les groupes invalides", async ({
  booking,
  request,
}) => {
  const date = futureDate(49);
  const day = new Date(date);
  const shift = (days: number) =>
    new Date(day.getTime() + days * 86400000).toISOString().slice(0, 10);
  const sunday = 7 - day.getUTCDay();
  for (const [target, partySize] of [
    [shift(sunday), 2],
    [shift(sunday + 1), 2],
    [shift(-56), 2],
    [date, 0],
    [date, 50],
  ] as const) {
    booking.watch(target);
    const response = await request.post("/api/reservations", {
      data: {
        date: target,
        time: "12:00",
        partySize,
        name: booking.name,
        email: booking.email,
        phone: "0102030405",
      },
    });
    expect(response.status(), `${target}, ${partySize} personnes`).toBe(400);
    if (partySize === 50) {
      expect((await response.json()).error).toContain("01 99 00 12 34");
    }
  }
});

test("un faux lien ne permet ni lecture ni annulation", async ({ request }) => {
  const url = `/api/reservations/token/${randomBytes(32).toString("base64url")}`;
  expect((await request.get(url)).status()).toBe(404);
  expect((await request.delete(url)).status()).toBe(404);
});
