import { afterEach, expect, test, vi } from "vitest";
import { GET, DELETE } from "./route";
import { hashToken } from "../../../../../lib/reservation-token";
const { query, mail } = vi.hoisted(() => ({ query: vi.fn(), mail: vi.fn() }));
vi.mock("../../../../../lib/db", () => ({ getPool: () => ({ query }) }));
vi.mock("../../../../../lib/mailer", () => ({ sendReservationEmail: mail }));
const token = "a".repeat(43);
const data = {
  date: "2026-03-31",
  time: "20:00",
  partySize: 2,
  status: "confirmed",
};
function call(method = "GET", value = token) {
  return (method === "GET" ? GET : DELETE)(
    new Request("https://example.com", { method }),
    { params: Promise.resolve({ token: value }) },
  );
}
afterEach(() => {
  vi.resetAllMocks();
  vi.useRealTimers();
});
test("opening the link only reads public details, including on the day itself", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-03-30T22:30Z"));
  query.mockResolvedValue({
    rows: [{ ...data, note: "private", email: "private" }],
  });
  expect(await (await call()).json()).toEqual({
    reservation: data,
    cancellable: true,
  });
  expect(query).toHaveBeenCalledWith(expect.stringMatching(/^SELECT/), [
    hashToken(token),
  ]);
  expect(mail).not.toHaveBeenCalled();
  vi.setSystemTime(new Date("2026-03-31T22:30Z"));
  expect((await (await call()).json()).cancellable).toBe(false);
});
test("only a successful conditional update sends mail", async () => {
  const cancelled = { ...data, status: "cancelled" };
  query
    .mockResolvedValueOnce({ rows: [{ ...cancelled, email: "a@example.com" }] })
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [cancelled] });
  mail.mockResolvedValue(false);
  expect(await (await call("DELETE")).json()).toEqual({
    reservation: cancelled,
    cancellable: false,
    emailSent: false,
  });
  expect(query.mock.calls[0][0]).toContain(
    "r.status='confirmed' AND r.date >= $2::date",
  );
  expect((await call("DELETE")).status).toBe(409);
  expect(mail).toHaveBeenCalledTimes(1);
});
test("rejects malformed or unknown links", async () => {
  expect((await call("GET", "bad")).status).toBe(404);
  expect(query).not.toHaveBeenCalled();
  query.mockResolvedValue({ rows: [] });
  expect((await call()).status).toBe(404);
});
