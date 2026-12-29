import { randomUUID } from "node:crypto";
import { test as base, expect, type APIRequestContext } from "@playwright/test";
import { todayInParis } from "../lib/reservation-input";

export { expect };

export function futureDate(offset: number) {
  const day = new Date(todayInParis());
  day.setUTCDate(day.getUTCDate() + offset);
  while (day.getUTCDay() < 2) day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

type Reservation = {
  id: number;
  time: string;
  partySize: number;
  status: string;
  name: string;
  email: string | null;
};

type Booking = {
  staff: APIRequestContext;
  name: string;
  email: string;
  watch(date: string): void;
  list(date: string): Promise<Reservation[]>;
  findSlot(
    date: string,
    min?: number,
    max?: number,
  ): Promise<{ time: string; remaining: number }>;
};

export const test = base.extend<{ booking: Booking }>({
  booking: async ({ playwright, baseURL }, runFixture) => {
    const staff = await playwright.request.newContext({ baseURL });
    const dates = new Set<string>();
    const name = "Playwright-" + randomUUID();
    const email = name.toLowerCase() + "@example.com";

    async function list(date: string): Promise<Reservation[]> {
      const response = await staff.get("/api/reservations", {
        params: { date },
      });
      await expect(response).toBeOK();
      return (await response.json()).reservations;
    }

    async function findSlot(date: string, min = 1, max = 1000) {
      dates.add(date);
      const response = await staff.get("/api/slots");
      await expect(response).toBeOK();
      const reservations = await list(date);
      for (const slot of (await response.json()).slots) {
        if (slot.weekday !== new Date(date).getUTCDay()) continue;
        const occupied = reservations
          .filter((r) => r.time === slot.time && r.status !== "cancelled")
          .reduce((sum, r) => sum + r.partySize, 0);
        const remaining = slot.capacity - occupied;
        if (remaining >= min && remaining <= max)
          return { time: slot.time, remaining };
      }
      throw new Error(
        `Aucun créneau de ${min} à ${max} places libres le ${date}`,
      );
    }

    // Le nom unique permet de retrouver aussi une création dont la réponse a été perdue.
    async function clean(date: string) {
      const active = (r: Reservation) =>
        r.name === name && r.status !== "cancelled";
      for (const { id } of (await list(date)).filter(active)) {
        const response = await staff.patch("/api/reservations/" + id, {
          data: { status: "cancelled" },
        });
        await expect(response).toBeOK();
      }
      expect((await list(date)).filter(active)).toHaveLength(0);
    }

    try {
      const login = await staff.post("/api/auth", {
        data: { email: "demo@example.com", password: "demo1234" },
      });
      expect(login.status()).toBe(204);
      await runFixture({
        staff,
        name,
        email,
        list,
        findSlot,
        watch: (date) => dates.add(date),
      });
    } finally {
      try {
        await expect(async () => {
          await Promise.all([...dates].map(clean));
        }).toPass({ timeout: 10000 });
      } finally {
        await staff.dispose();
      }
    }
  },
});
