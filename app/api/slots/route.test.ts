import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { issueSession } from "../../../lib/session";
import { GET, PUT } from "./route";
import { slotHandlers } from "./handlers";

const query = vi.hoisted(() => vi.fn());
vi.mock("../../../lib/db", () => ({ getPool: () => ({ query }) }));
const slot = { id: 3, weekday: 2, time: "13:00", capacity: 10 };
const url = "http://localhost/api/slots";
function request(
  body?: unknown,
  search = "",
  type = "application/json; charset=utf-8",
) {
  return new NextRequest(url + search, {
    method: body === undefined ? "GET" : "PUT",
    headers: { cookie: "session=" + issueSession(7), "content-type": type },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "s".repeat(32));
  query.mockResolvedValueOnce({ rows: [{ id: 7 }] });
});
afterEach(() => {
  query.mockReset();
  vi.unstubAllEnvs();
});

test("lists the weekly grid in chronological order", async () => {
  query.mockResolvedValueOnce({ rows: [slot] });
  const result = await GET(request());
  expect(result.status).toBe(200);
  expect(await result.json()).toEqual({ slots: [slot] });
  expect(query.mock.calls[0][1]).toEqual([7]);
  expect(query.mock.calls[1]).toEqual([
    expect.stringContaining("FROM slots ORDER BY weekday, slots.time"),
    [],
  ]);
  expect(query.mock.calls[1][0]).toContain("to_char(time, 'HH24:MI')");
});
test.each([0, 17, 1000])(
  "changes only one capacity to %i",
  async (capacity) => {
    const updated = { ...slot, capacity };
    query.mockResolvedValueOnce({ rows: [updated] });
    const result = await PUT(request({ id: 3, capacity }));
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({ slot: updated });
    expect(query.mock.calls[1]).toEqual([
      expect.stringContaining(
        "UPDATE slots SET capacity = $2 WHERE id = $1 RETURNING",
      ),
      [3, capacity],
    ]);
    expect(query).toHaveBeenCalledTimes(2);
  },
);
test("rejects invalid input without accessing storage", async () => {
  const repo = { list: vi.fn(), setCapacity: vi.fn() };
  const handlers = slotHandlers(repo);
  expect((await handlers.GET(request(undefined, "?day=1"))).status).toBe(400);
  const valid = { id: 3, capacity: 10 };
  for (const req of [
    request(valid, "?x=1"),
    request(valid, "", "text/plain"),
    request("{"),
    request(null),
    request({ id: 3 }),
    request({ ...valid, weekday: 4 }),
    ...[0, -1, 1.5, 2147483648, "3"].map((id) => request({ ...valid, id })),
    ...[-1, 1001, 1.5, "2", null, true].map((capacity) =>
      request({ ...valid, capacity }),
    ),
  ]) {
    expect((await handlers.PUT(req)).status).toBe(400);
  }
  expect(query).not.toHaveBeenCalled();
  expect(repo.list).not.toHaveBeenCalled();
  expect(repo.setCapacity).not.toHaveBeenCalled();
});
test("reports a missing slot", async () => {
  query.mockResolvedValueOnce({ rows: [] });
  const response = await PUT(request({ id: 44, capacity: 2 }));
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Créneau introuvable." });
});
test("rejects writes after account deletion", async () => {
  query.mockReset().mockResolvedValueOnce({ rows: [] });
  expect((await PUT(request({ id: 3, capacity: 1 }))).status).toBe(401);
  expect(query).toHaveBeenCalledTimes(1);
});
test("hides repository errors", async () => {
  const repo = {
    list: vi.fn(),
    setCapacity: vi.fn().mockRejectedValue(new Error("private")),
  };
  const result = await slotHandlers(repo).PUT(request({ id: 3, capacity: 1 }));
  expect(repo.setCapacity).toHaveBeenCalledWith(3, 1);
  expect(result.status).toBe(500);
  expect(await result.json()).toEqual({ error: "Erreur interne du serveur." });
});
