import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { reservationHandlers } from "./handlers";
import { reservationRepository } from "../../../lib/reservations";
import { allowedFrom } from "../../../lib/reservation-input";
import { sendReservationEmail } from "../../../lib/mailer";

vi.mock("../../../lib/mailer", () => ({
  sendReservationEmail: vi.fn(async () => false),
}));
const today = "2026-03-31";
const booking = {
  date: today,
  time: "12:00",
  partySize: 2,
  name: "Lina",
  email: "lina@example.com",
  phone: "0199001234",
  note: null,
};
const saved = { ...booking, id: 1, status: "confirmed", source: "online" };
const repo = { list: vi.fn(), create: vi.fn(), change: vi.fn() };
const auth = vi.fn();
let handle: ReturnType<typeof reservationHandlers>;
function request(
  method: string,
  body?: unknown,
  query = "",
  type = "application/json",
) {
  return new NextRequest("http://localhost/api/reservations" + query, {
    method,
    headers: {
      "content-type": type,
      cookie: "session=test",
      "x-forwarded-for": "client, proxy",
    },
    body: JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-03-30T22:15:00Z"));
  auth.mockResolvedValue(null);
  repo.create.mockResolvedValue({ reservation: saved, token: "test" });
  handle = reservationHandlers(repo, auth);
});
afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

test("creates online from Paris midnight and normalizes contact details", async () => {
  const response = await handle(
    request("POST", {
      ...booking,
      email: " Lina@EXAMPLE.com ",
      name: " Lina ",
    }),
  );
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({
    reservation: saved,
    emailSent: false,
  });
  expect(repo.create).toHaveBeenCalledWith(booking, "online", today);
});
test("allows day 60 and staff phone bookings without email", async () => {
  auth.mockResolvedValue(7);
  const input = { ...booking, partySize: 12, email: null, date: "2026-05-30" };
  expect((await handle(request("POST", input))).status).toBe(201);
  expect(repo.create).toHaveBeenCalledWith(input, "phone", today);
});
test.each([
  { date: "2026-03-28" },
  { date: "2026-04-05" },
  { date: "2026-04-06" },
  { date: "2026-06-02" },
  { date: "2026-04-31" },
  { time: "19:00" },
  { partySize: 0 },
  { partySize: 1.5 },
  { name: " " },
  { phone: "abcdef" },
  { email: "bad" },
  { note: "x".repeat(501) },
  { source: "phone" },
  { status: "arrived" },
])("rejects invalid input %j before storage", async (patch) => {
  expect((await handle(request("POST", { ...booking, ...patch }))).status).toBe(
    400,
  );
  expect(auth).not.toHaveBeenCalled();
  expect(repo.create).not.toHaveBeenCalled();
});
test("rejects non-JSON and public requests missing email or over eight people", async () => {
  expect(
    (await handle(request("POST", booking, "", "text/plain"))).status,
  ).toBe(400);
  for (const patch of [{ email: null }, { partySize: 9 }]) {
    expect(
      (await handle(request("POST", { ...booking, ...patch }))).status,
    ).toBe(400);
  }
  expect(repo.create).not.toHaveBeenCalled();
});
test("limits successful online bookings for an hour", async () => {
  const send = async () => (await handle(request("POST", booking))).status;
  repo.create.mockResolvedValueOnce("limited").mockResolvedValueOnce(null);
  expect(await send()).toBe(429);
  expect(await send()).toBe(404);
  for (let i = 0; i < 10; i++) expect(await send()).toBe(201);
  expect(await send()).toBe(429);
  vi.advanceTimersByTime(3600000);
  expect(await send()).toBe(201);
});
test("counts committed bookings immediately even when SMTP is slow", async () => {
  const send = () => handle(request("POST", booking));
  for (let i = 0; i < 9; i++) expect((await send()).status).toBe(201);
  let finish!: (sent: boolean) => void;
  const mail = new Promise<boolean>((resolve) => {
    finish = resolve;
  });
  vi.mocked(sendReservationEmail).mockReturnValueOnce(mail);
  const tenth = send();
  try {
    expect((await send()).status).toBe(429);
    expect(repo.create).toHaveBeenCalledTimes(10);
    const other = request("POST", booking);
    other.headers.set("x-forwarded-for", "client, 192.0.2.2");
    expect((await handle(other)).status).toBe(201);
    auth.mockResolvedValue(7);
    expect((await send()).status).toBe(201);
  } finally {
    finish(false);
    await tenth;
  }
});
test("checks access and accepts a historical date for staff", async () => {
  const req = () => request("GET", undefined, "?date=2026-03-20");
  expect((await handle(req())).status).toBe(401);
  expect(repo.list).not.toHaveBeenCalled();
  auth.mockResolvedValue(1);
  repo.list.mockResolvedValue([saved]);
  const response = await handle(req());
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ reservations: [saved] });
  expect(repo.list).toHaveBeenCalledWith("2026-03-20");
});
test("rejects invalid dates, IDs and statuses", async () => {
  expect((await handle(request("GET", undefined, "?date=bad"))).status).toBe(
    400,
  );
  for (const [id, status] of [
    ["0", "arrived"],
    ["1", "other"],
  ]) {
    expect(
      (await handle(request("PATCH", { status }), Promise.resolve({ id })))
        .status,
    ).toBe(400);
  }
  expect(auth).not.toHaveBeenCalled();
});
test("handles forbidden, missing and successful transitions", async () => {
  const change = () =>
    handle(
      request("PATCH", { status: "arrived" }),
      Promise.resolve({ id: "1" }),
    );
  expect((await change()).status).toBe(401);
  auth.mockResolvedValue(1);
  const reservation = { id: 1, status: "arrived" };
  repo.change
    .mockResolvedValueOnce("conflict")
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(reservation);
  expect((await change()).status).toBe(409);
  expect((await change()).status).toBe(404);
  const result = await change();
  expect(result.status).toBe(200);
  expect(await result.json()).toEqual({ reservation });
  expect(repo.change).toHaveBeenCalledWith(1, "arrived", today);
  expect(allowedFrom("confirmed")).toEqual(["arrived", "no_show"]);
  for (const status of ["arrived", "no_show", "cancelled"] as const)
    expect(allowedFrom(status)).toEqual(["confirmed"]);
});
test("redacts database errors", async () => {
  repo.create.mockRejectedValue(new Error("private"));
  const response = await handle(request("POST", booking));
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({
    error: "Erreur interne du serveur.",
  });
});

function fakeDatabase() {
  const query = vi.fn().mockResolvedValue({ rows: [] }),
    release = vi.fn();
  const pool = {
    query,
    connect: vi.fn().mockResolvedValue({ query, release }),
  };
  return { query, release, db: reservationRepository(() => pool) };
}
test("checks the email limit, locks the slot and books the last seats", async () => {
  const { db, query, release } = fakeDatabase();
  const slot = { id: 17, capacity: 10 };
  const reservations = [{ partySize: 8, status: "confirmed" }];
  query
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({ rows: [{ total: 2 }] })
    .mockResolvedValueOnce({ rows: [slot] })
    .mockResolvedValueOnce({ rows: [{ reservations }] })
    .mockResolvedValueOnce({ rows: [saved] });
  expect(await db.create(booking, "online", today)).toEqual({
    reservation: saved,
    token: expect.stringMatching(/^[\w-]{43}$/),
  });
  expect(query.mock.calls[2][1]).toEqual([booking.email, today]);
  expect(query.mock.calls[3]).toEqual([
    expect.stringContaining("FOR UPDATE"),
    [today, booking.time],
  ]);
  expect(query.mock.calls[4][1]).toEqual([today, slot.id]);
  expect(query.mock.calls[5]).toEqual([
    expect.stringContaining("INSERT INTO reservations"),
    [
      today,
      slot.id,
      2,
      "Lina",
      booking.email,
      booking.phone,
      null,
      "online",
      expect.stringMatching(/^[a-f0-9]{64}$/),
    ],
  ]);
  expect(query).toHaveBeenLastCalledWith("COMMIT");
  expect(release).toHaveBeenCalled();
});
test("rolls back a phone booking one seat over capacity without inserting", async () => {
  const { db, query, release } = fakeDatabase();
  const reservations = [{ partySize: 9, status: "confirmed" }];
  query
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({ rows: [{ id: 17, capacity: 10 }] })
    .mockResolvedValueOnce({ rows: [{ reservations }] });
  const input = { ...booking, email: null };
  expect(await db.create(input, "phone", today)).toBe("full");
  expect(query).not.toHaveBeenCalledWith(
    expect.stringContaining("INSERT INTO reservations"),
    expect.anything(),
  );
  expect(query).toHaveBeenLastCalledWith("ROLLBACK");
  expect(release).toHaveBeenCalled();
});
test("rolls back at three future confirmations", async () => {
  const { db, query, release } = fakeDatabase();
  query
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({ rows: [{ total: 3 }] });
  expect(await db.create(booking, "online", today)).toBe("limited");
  expect(query.mock.calls[2]).toEqual([
    expect.stringContaining("email=$1 AND date >= $2 AND status='confirmed'"),
    [booking.email, today],
  ]);
  expect(query).toHaveBeenLastCalledWith("ROLLBACK");
  expect(release).toHaveBeenCalled();
});
test("binds date and guards the update by current status and date", async () => {
  const { db, query } = fakeDatabase();
  query
    .mockResolvedValueOnce({ rows: [saved] })
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{ id: 1 }] });
  expect(await db.list(today)).toEqual([saved]);
  expect(query.mock.calls[0][1]).toEqual([today]);
  expect(await db.change(1, "no_show", today)).toBe("conflict");
  expect(query.mock.calls[1]).toEqual([
    expect.stringContaining("date <= $4::date"),
    [1, "no_show", ["confirmed"], today],
  ]);
});
test("concurrent failures do not consume the last IP allowance", async () => {
  const send = () => handle(request("POST", booking));
  for (let i = 0; i < 9; i++) await send();
  repo.create.mockRejectedValueOnce(new Error("offline"));
  const responses = await Promise.all([send(), send(), send()]);
  expect(responses.map((r) => r.status)).toEqual([500, 201, 429]);
});
