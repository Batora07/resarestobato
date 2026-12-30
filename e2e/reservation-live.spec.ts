import type { APIRequestContext, Page } from "@playwright/test";
import { expect, futureDate, test } from "./reservation-fixture";

async function chooseDate(page: Page, date: string, size: number) {
  await page.goto("/reserver");
  await page
    .getByRole("group", { name: "Personnes" })
    .getByRole("radio", { name: new RegExp("^" + size + " personne") })
    .check();
  await page.getByRole("combobox", { name: "Date" }).selectOption(date);
}

async function mail(
  request: APIRequestContext,
  email: string,
  subject: string,
) {
  const api = "http://127.0.0.1:8026/api/v1";
  let id: string | undefined;
  await expect
    .poll(async () => {
      const response = await request.get(api + "/search", {
        params: { query: "to:" + email },
      });
      await expect(response).toBeOK();
      const { messages } = await response.json();
      id = messages.find((m: { Subject: string }) =>
        m.Subject.startsWith(subject),
      )?.ID;
      return id;
    })
    .toBeTruthy();
  const response = await request.get(api + "/message/" + id);
  await expect(response).toBeOK();
  return (await response.json()).Text as string;
}

test("un client réserve puis annule depuis le lien reçu par e-mail", async ({
  page,
  booking,
  request,
  baseURL,
}) => {
  const date = futureDate(35);
  const { time, remaining } = await booking.findSlot(date, 3, 10);
  const partySize = Math.min(8, remaining);

  async function available() {
    const response = await request.get("/api/availability", {
      params: { date, partySize },
    });
    await expect(response).toBeOK();
    const { slots } = await response.json();
    return slots.find((s: { time: string }) => s.time === time)?.available;
  }

  expect(await available()).toBe(true);
  await chooseDate(page, date, 3);
  await page.getByLabel(time).check();
  await page.getByLabel("Nom", { exact: true }).fill(booking.name);
  await page.getByLabel("E-mail").fill(booking.email);
  await page.getByLabel("Téléphone").fill("0102030405");
  await page.getByRole("button", { name: "Confirmer la réservation" }).click();
  await expect(
    page.getByRole("heading", { name: "Réservation confirmée" }),
  ).toBeVisible();
  await expect(page.getByText("Merci, " + booking.name)).toContainText(
    time + " pour 3 personnes",
  );

  const text = await mail(
    request,
    booking.email,
    "[Chez Lina] Votre table du ",
  );
  expect(text).toContain(time + " pour 3 personnes");
  const link = text.match(/https?:\/\/\S+\/reservation\/[\w-]+/)?.[0];
  expect(link).toBeDefined();
  const url = new URL(link!);
  expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
  expect(url.port).toBe(new URL(baseURL!).port);
  await page.goto(url.href);
  await expect(
    page.getByRole("heading", { name: "Réservation confirmée" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Annuler ma réservation" }).click();
  expect(await available()).toBe(false);
  await page.getByRole("button", { name: "Confirmer l’annulation" }).click();
  await expect(
    page.getByRole("heading", { name: "Réservation annulée" }),
  ).toBeVisible();
  expect(await available()).toBe(true);
  const cancelled = await mail(
    request,
    booking.email,
    "[Chez Lina] Votre réservation est annulée",
  );
  expect(cancelled).toContain(time + " pour 3 personnes a bien été annulée");
});

test("un créneau rempli par l’API affiche Complet et ne peut plus être choisi", async ({
  booking,
  page,
}) => {
  const date = futureDate(42);
  const { time, remaining } = await booking.findSlot(date);
  const response = await booking.staff.post("/api/reservations", {
    data: {
      date,
      time,
      partySize: remaining,
      name: booking.name,
      phone: "0102030405",
    },
  });
  expect(response.status()).toBe(201);
  await chooseDate(page, date, 1);
  const label = page.locator("label").filter({ hasText: time });
  await expect(label.getByText("Complet", { exact: true })).toBeVisible();
  await expect(label.getByRole("radio")).toBeDisabled();
});
