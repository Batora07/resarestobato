import { afterEach, expect, it, vi } from "vitest";
import { GET } from "./route";

const query = vi.hoisted(() => vi.fn());
vi.mock("../../../lib/db", () => ({ getPool: () => ({ query }) }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  query.mockReset();
});

it("répond 200 lorsque PostgreSQL répond", async () => {
  query.mockResolvedValueOnce({});
  const response = await GET();
  expect(query).toHaveBeenCalledWith("SELECT 1");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

it("journalise la panne sans exposer son détail", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  query.mockRejectedValueOnce(new Error("erreur interne"));
  const response = await GET();
  expect(log).toHaveBeenCalled();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "error" });
});

it("répond 503 après trois secondes sans réponse", async () => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  query.mockReturnValueOnce(new Promise(() => {}));
  const pending = GET();
  await vi.advanceTimersByTimeAsync(3000);
  const response = await pending;
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "error" });
});
