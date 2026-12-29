import { afterEach, expect, test, vi } from "vitest";
import { createLoginLimiter } from "./login-limit";
afterEach(() => {
  vi.useRealTimers();
});

test("account backoff across IPs, hard limit and sliding expiry", () => {
  vi.useFakeTimers({ now: 0 });
  const begin = createLoginLimiter();
  for (const delay of [0, 0, 1, 2, 4, 8, 16, 32, 60]) {
    const finish = begin("ip", "user");
    if (typeof finish === "number") throw Error("Unexpected limit");
    finish("failure");
    if (delay) expect(begin("other", "user")).toBe(delay);
    vi.advanceTimersByTime(delay * 1000);
  }
  const last = begin("other", "user");
  if (typeof last === "number") throw Error("Unexpected limit");
  last("failure");
  expect(begin("ip", "user")).toBe(900 - Date.now() / 1000);
  vi.setSystemTime(900000);
  expect(begin("ip", "user")).toBeTypeOf("function");
});

test("pending checks reserve quota and technical errors release it", () => {
  const begin = createLoginLimiter();
  const checks = Array.from({ length: 10 }, () => begin("ip", "user"));
  expect(begin("other", "user")).toBe(1);
  for (const finish of checks) {
    if (typeof finish === "number") throw Error("Unexpected limit");
    finish("error");
  }
  expect(begin("ip", "user")).toBeTypeOf("function");
});

test("success clears account failures but preserves IP failures", () => {
  vi.useFakeTimers({ now: 0 });
  const begin = createLoginLimiter();
  for (let i = 0; i < 31; i++) {
    const finish = begin("ip", i < 4 ? "user" : String(i));
    if (typeof finish === "number") throw Error("Unexpected limit");
    finish(i === 2 ? "success" : "failure");
  }
  expect(begin("ip", "new")).toBe(900);
  expect(begin("other", "user")).toBeTypeOf("function");
});
