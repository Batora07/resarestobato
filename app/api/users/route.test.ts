import { createHmac } from "node:crypto";
import { verify } from "argon2";
import { NextRequest } from "next/server";
import { expect, vi, test, afterEach } from "vitest";
import { GET, POST } from "./route";
import { usersHandler } from "./handlers";

const query = vi.hoisted(() => vi.fn());
vi.mock("../../../lib/db", () => ({ getPool: () => ({ query }) }));
const user = { id: 2, email: "member@example.com" };
const input = { email: " Member@Example.com ", password: "123456789012" };
const secret = "x".repeat(32);
function request(body?: unknown, age = 0) {
  vi.stubEnv("SESSION_SECRET", secret);
  const payload = "1." + (Math.floor(Date.now() / 1000) - age);
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return new NextRequest("http://localhost/api/users", {
    method: body ? "POST" : "GET",
    headers: {
      cookie: "session=" + payload + "." + signature,
      "content-type": "application/json; charset=utf-8",
    },
    body: JSON.stringify(body),
  });
}
afterEach(() => {
  vi.unstubAllEnvs();
  query.mockReset();
});

test("lists public fields for existing staff", async () => {
  query
    .mockResolvedValueOnce({ rows: [{ id: 1 }] })
    .mockResolvedValueOnce({ rows: [user] });
  const response = await GET(request());
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ users: [user] });
  expect(query.mock.calls).toEqual([
    ["SELECT id FROM users WHERE id = $1", [1]],
    ["SELECT id, email FROM users ORDER BY email", []],
  ]);
});
test("stores normalized email and an Argon2id hash", async () => {
  query
    .mockResolvedValueOnce({ rows: [{ id: 1 }] })
    .mockResolvedValueOnce({ rows: [user] });
  const response = await POST(request(input));
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ user });
  const [sql, [email, hash]] = query.mock.calls[1];
  expect(sql).toContain(
    "VALUES ($1, $2) ON CONFLICT (email) DO NOTHING RETURNING id, email",
  );
  expect(email).toBe(user.email);
  expect(hash).toMatch(/^\$argon2id\$/);
  expect(await verify(hash, input.password)).toBe(true);
});
test.each([
  {},
  { ...input, email: "bad" },
  { ...input, password: "a".repeat(11) },
  { ...input, password: "a".repeat(129) },
  { ...input, admin: true },
])("rejects invalid input before storage", async (body) => {
  expect((await POST(request(body))).status).toBe(400);
  expect(query).not.toHaveBeenCalled();
});
test("rejects invalid media type, malformed JSON and query parameters", async () => {
  const req = request(input);
  req.headers.set("content-type", "text/plain");
  expect((await POST(req)).status).toBe(400);
  expect(
    (
      await POST(
        new NextRequest("http://localhost/api/users", {
          method: "POST",
          body: "{",
          headers: { "content-type": "application/json" },
        }),
      )
    ).status,
  ).toBe(400);
  expect(
    (await GET(new NextRequest("http://localhost/api/users?id=1"))).status,
  ).toBe(400);
  expect(query).not.toHaveBeenCalled();
});
test("rejects absent, expired, forged or deleted sessions", async () => {
  expect(
    (await GET(new NextRequest("http://localhost/api/users"))).status,
  ).toBe(401);
  expect((await POST(request(input, 30 * 86400))).status).toBe(401);
  const forged = request();
  vi.stubEnv("SESSION_SECRET", "z".repeat(32));
  expect((await GET(forged)).status).toBe(401);
  expect(query).not.toHaveBeenCalled();
  query.mockResolvedValueOnce({ rows: [] });
  expect((await POST(request(input))).status).toBe(401);
  expect(query).toHaveBeenCalledTimes(1);
});
test("handles conflicts and storage errors with a fake repository", async () => {
  const repo = {
    exists: vi.fn().mockResolvedValue(true),
    list: vi.fn().mockRejectedValue(new Error("private")),
    create: vi.fn().mockResolvedValue(null),
  };
  const handle = usersHandler(
    repo,
    () => 1,
    async () => "hash",
  );
  expect((await handle(request(input))).status).toBe(409);
  expect(repo.create).toHaveBeenCalledWith(user.email, "hash");
  const response = await handle(request());
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({
    error: "Erreur interne du serveur.",
  });
});
