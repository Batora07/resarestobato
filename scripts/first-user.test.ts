import { expect, it, vi } from "vitest";
import { verify } from "argon2";
import { createFirstUser } from "./first-user";
const { query, release, connect } = vi.hoisted(() => {
  const query = vi.fn().mockResolvedValue({ rows: [] });
  const release = vi.fn();
  return { query, release, connect: vi.fn(async () => ({ query, release })) };
});
vi.mock("../lib/db", () => ({ getPool: () => ({ connect }) }));
const password = "example-pass-123";
it("validates before connecting", async () => {
  expect(await createFirstUser("a@example.org", "short", "short")).toBe(
    "invalid",
  );
  expect(await createFirstUser("a@example.org", password, "other")).toBe(
    "mismatch",
  );
  expect(connect).not.toHaveBeenCalled();
});
it("creates only the first account with a normalized email and an Argon2id hash", async () => {
  query.mockImplementation(async (sql: string) => ({
    rows: sql.startsWith("INSERT") ? [{ id: 1 }] : [],
  }));
  expect(await createFirstUser(" A@Example.org ", password, password)).toBe(
    "created",
  );
  const [, params] = query.mock.calls.find(([sql]) =>
    sql.startsWith("INSERT"),
  )!;
  expect(params[0]).toBe("a@example.org");
  expect(params[1]).toMatch(/^\$argon2id/);
  expect(await verify(params[1], password)).toBe(true);
  expect(query).toHaveBeenLastCalledWith("COMMIT");
  expect(release).toHaveBeenCalled();
});
it("refuses a second account", async () => {
  query.mockClear().mockResolvedValue({ rows: [{ id: 1 }] });
  expect(await createFirstUser("a@example.org", password, password)).toBe(
    "exists",
  );
  expect(query.mock.calls.some(([sql]) => sql.startsWith("INSERT"))).toBe(
    false,
  );
  expect(query).toHaveBeenLastCalledWith("ROLLBACK");
});
