import { hash } from "argon2";
import { NextRequest } from "next/server";
import { test, expect, vi, beforeEach, afterEach } from "vitest";
import { POST, DELETE } from "./route";
import { GET } from "../users/route";
const query = vi.hoisted(() => vi.fn());
vi.mock("../../../lib/db", () => ({ getPool: () => ({ query }) }));
const email = " Demo@Example.com ";
const password = "demo1234";
const url = "http://localhost/api/auth";
function login(
  type = "application/json",
  body = JSON.stringify({ email, password }),
) {
  return POST(
    new Request(url, {
      method: "POST",
      headers: { "content-type": type },
      body,
    }),
  );
}
beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "s".repeat(32));
});
afterEach(() => {
  query.mockReset();
  vi.unstubAllEnvs();
});
test("issues a signed cookie, checks membership and clears it on logout", async () => {
  query.mockResolvedValueOnce({
    rows: [{ id: 7, password_hash: await hash(password) }],
  });
  const response = await login();
  expect(response.status).toBe(204);
  expect(query.mock.calls[0][1]).toEqual(["demo@example.com"]);
  const header = response.headers.get("set-cookie")!;
  for (const value of [
    "HttpOnly",
    "Secure",
    "SameSite=lax",
    "Path=/",
    "Max-Age=2592000",
  ])
    expect(header).toContain(value);
  const headers = { cookie: header.split(";")[0] };
  query.mockResolvedValue({ rows: [{ id: 7 }] });
  expect(
    (await GET(new NextRequest("http://localhost/api/users", { headers })))
      .status,
  ).toBe(200);
  expect(query.mock.calls[1][1]).toEqual([7]);
  const logout = await DELETE(
    new NextRequest(url, { headers, method: "DELETE" }),
  );
  expect(logout.status).toBe(204);
  expect(logout.headers.get("set-cookie")).toContain("Max-Age=0");
  query.mockResolvedValue({ rows: [] });
  expect(
    (await DELETE(new NextRequest(url, { headers, method: "DELETE" }))).status,
  ).toBe(401);
});
test("returns identical failures for an unknown account and wrong password", async () => {
  query
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({
      rows: [{ id: 7, password_hash: await hash("different") }],
    });
  const first = await login(),
    second = await login();
  for (const response of [first, second]) {
    expect(response.status).toBe(401);
    expect(response.headers.has("set-cookie")).toBe(false);
  }
  expect(await first.json()).toEqual(await second.json());
});
test("rejects malformed or non-JSON input before querying", async () => {
  expect((await login("text/plain")).status).toBe(400);
  expect((await login("application/json", "{")).status).toBe(400);
  expect(query).not.toHaveBeenCalled();
});
test("fails closed with an invalid signing key", async () => {
  vi.stubEnv("SESSION_SECRET", "short");
  query.mockResolvedValueOnce({
    rows: [{ id: 7, password_hash: await hash(password) }],
  });
  const response = await login();
  expect(response.status).toBe(500);
  expect(response.headers.has("set-cookie")).toBe(false);
});
