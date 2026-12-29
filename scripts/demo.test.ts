import { verify } from "argon2";
import { expect, test, vi } from "vitest";
import { checkTarget, demoBookings, resetDemo } from "./demo";

test("blocks direct demo initialization in production before any query", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const query = vi.fn();
  try {
    await expect(resetDemo({ host: "localhost", query })).rejects.toThrow(
      "interdite en production",
    );
    expect(query).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllEnvs();
  }
});

test.each([
  ["2026-12-26", "2026-12-26", "2026-12-29"],
  ["2026-12-27", "2026-12-29", "2026-12-30"],
  ["2026-12-28", "2026-12-29", "2026-12-30"],
  ["2026-12-31", "2026-12-31", "2027-01-01"],
])("creates the opening days from %s", (today, first, second) => {
  const bookings = demoBookings(today);
  expect(bookings).toHaveLength(10);
  expect([...new Set(bookings.map((b) => b.date))]).toEqual([first, second]);
  const seats = (time: string) =>
    bookings
      .filter(
        (b) => b.date === first && b.time === time && b.status !== "cancelled",
      )
      .reduce((n, b) => n + b.size, 0);
  expect(seats("12:30")).toBe(10);
  expect(seats("20:00")).toBe(6);
  const attendance = bookings.filter((b) =>
    ["arrived", "no_show"].includes(b.status),
  );
  expect(attendance.map((b) => b.date)).toEqual(
    first === today ? [today, today] : [],
  );
  expect(bookings.some((b) => b.status === "cancelled")).toBe(true);
});
test("rejects production and remote targets without relying on NODE_ENV", () => {
  for (const url of [
    undefined,
    "invalid",
    "postgres://db/demo",
    "postgres://localhost@remote/demo",
    "postgres://localhost/demo?%68ost=remote",
    "postgres://127.0.0.1/demo?hostaddr=remote",
  ]) {
    expect(() => checkTarget(url, undefined)).toThrow();
  }
  for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
    const url = "postgresql://user:pass@" + host + ":5432/demo";
    expect(() => checkTarget(url, "production")).toThrow();
    expect(() => checkTarget(url, undefined)).not.toThrow();
  }
});
test("checks the actual client before writing", async () => {
  const query = vi.fn();
  await expect(resetDemo({ host: "remote", query })).rejects.toThrow();
  expect(query).not.toHaveBeenCalled();
});
test("preserves an existing account and replaces reservations in one transaction", async () => {
  const query = vi.fn().mockImplementation(async (sql: string) => ({
    rowCount: sql.startsWith("UPDATE slots") ? 40 : 1,
  }));
  await resetDemo({ host: "localhost", query });
  const calls = query.mock.calls;
  expect(calls[0]).toEqual(["BEGIN"]);
  expect(calls[2][0]).toContain("ON CONFLICT (email) DO NOTHING");
  expect(calls[2][1][0]).toBe("demo@example.com");
  expect(await verify(calls[2][1][1], "demo1234")).toBe(true);
  expect(calls[3][0]).toBe("UPDATE slots SET capacity = 10");
  expect(calls[4][0]).toBe("DELETE FROM reservations");
  expect(calls.slice(5, -1)).toHaveLength(10);
  for (const [sql, params] of calls.slice(5, -1)) {
    expect(sql).toContain("INSERT INTO reservations");
    expect(params).toHaveLength(8);
  }
  expect(calls.at(-1)).toEqual(["COMMIT"]);
});
test("rolls back the deletion when a required slot is missing", async () => {
  const query = vi.fn().mockImplementation(async (sql: string) => ({
    rowCount: sql.startsWith("UPDATE slots") ? 40 : 0,
  }));
  await expect(resetDemo({ host: "localhost", query })).rejects.toThrow(
    "Créneau",
  );
  expect(query).toHaveBeenCalledWith("DELETE FROM reservations");
  expect(query).toHaveBeenLastCalledWith("ROLLBACK");
  expect(query).not.toHaveBeenCalledWith("COMMIT");
});
