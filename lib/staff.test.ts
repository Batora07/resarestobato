import { expect, vi, test } from "vitest";
import { NextRequest } from "next/server";
import Dashboard from "../app/dashboard/page";
import Slots from "../app/dashboard/creneaux/page";
import { GET, PUT } from "../app/api/slots/route";
import { GET as reservations } from "../app/api/reservations/route";
import { PATCH } from "../app/api/reservations/[id]/route";
vi.mock("next/headers", () => ({ cookies: async () => new Map() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error("redirect " + path);
  },
}));
vi.mock("./db", () => ({ getPool: vi.fn() }));
test("redirects anonymous requests on both staff pages", async () => {
  for (const page of [Dashboard, Slots])
    await expect(page()).rejects.toThrow("redirect /login");
});
test("protects staff operations before any business logic", async () => {
  const result = await PATCH(
    new NextRequest("http://localhost/api/reservations/1", { method: "PATCH" }),
    { params: Promise.resolve({ id: "1" }) },
  );
  expect(result.status).toBe(401);
  for (const route of [GET, PUT, reservations]) {
    const response = await route(new NextRequest("http://localhost/"));
    expect(response.status).toBe(401);
  }
});
