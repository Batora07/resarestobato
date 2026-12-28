import { Pool, types } from "pg";
import { expect, test, vi } from "vitest";
import { getPool } from "./db";

vi.mock("pg", async (importOriginal) => ({
  Pool: vi.fn(class {}),
  types: (await importOriginal<typeof import("pg")>()).types,
}));

test("keeps SQL dates as text", () => {
  const parse = types.getTypeParser(types.builtins.DATE, "text");
  expect(parse("2026-03-29")).toBe("2026-03-29");
});
test("shares a single pool", () => {
  vi.stubEnv("DATABASE_URL", "postgres://localhost/test");
  try {
    expect(getPool()).toBe(getPool());
    expect(Pool).toHaveBeenCalledTimes(1);
    expect(Pool).toHaveBeenCalledWith(
      expect.objectContaining({
        connectionString: "postgres://localhost/test",
      }),
    );
  } finally {
    vi.unstubAllEnvs();
  }
});
