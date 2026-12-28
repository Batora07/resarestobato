import type { NextRequest } from "next/server";
import type { slotRepository } from "../../../lib/slots";
import { staffOnly } from "../../../lib/staff";

function invalid() {
  return Response.json(
    { error: "Paramètres de créneau invalides." },
    { status: 400 },
  );
}

function isUpdate(value: unknown): value is { id: number; capacity: number } {
  if (
    !value ||
    typeof value !== "object" ||
    !("id" in value) ||
    !("capacity" in value) ||
    Object.keys(value).length !== 2
  )
    return false;
  const { id, capacity } = value;
  return (
    typeof id === "number" &&
    Number.isInteger(id) &&
    id > 0 &&
    id <= 2147483647 &&
    typeof capacity === "number" &&
    Number.isInteger(capacity) &&
    capacity >= 0 &&
    capacity <= 1000
  );
}

export function slotHandlers(repo: ReturnType<typeof slotRepository>) {
  const list = staffOnly(async () =>
    Response.json(
      { slots: await repo.list() },
      { headers: { "Cache-Control": "no-store" } },
    ),
  );
  return {
    async GET(request: NextRequest) {
      if (new URL(request.url).search) return invalid();
      return list(request);
    },
    async PUT(request: NextRequest) {
      if (!request.cookies.has("session"))
        return Response.json({ error: "Connexion requise." }, { status: 401 });
      if (
        new URL(request.url).search ||
        request.headers
          .get("content-type")
          ?.split(";")[0]
          .trim()
          .toLowerCase() !== "application/json"
      )
        return invalid();
      const body: unknown = await request.json().catch(() => null);
      if (!isUpdate(body)) return invalid();
      return staffOnly(async () => {
        const slot = await repo.setCapacity(body.id, body.capacity);
        return slot
          ? Response.json({ slot })
          : Response.json({ error: "Créneau introuvable." }, { status: 404 });
      })(request);
    },
  };
}
