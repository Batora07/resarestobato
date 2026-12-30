import { test, expect } from "@playwright/test";
test("keeps details after a conflict and confirms without email", async ({
  page,
}) => {
  await page.route("**/api/availability?*", (route) =>
    route.fulfill({
      json: {
        slots: [
          { time: "12:00", available: false },
          { time: "19:30", available: true },
          { time: "20:00", available: true },
        ],
      },
    }),
  );
  let attempts = 0;
  await page.route("**/api/reservations", (route) =>
    route.fulfill(
      ++attempts === 1
        ? { status: 409, json: {} }
        : {
            status: 201,
            json: {
              reservation: route.request().postDataJSON(),
              emailSent: false,
            },
          },
    ),
  );
  await page.goto("/reserver");
  await expect(page.getByRole("radio", { name: /Complet/ })).toBeDisabled();
  await page.getByLabel("19:30").check();
  await page.getByLabel("Nom", { exact: true }).fill("Lina");
  await page.getByLabel("E-mail").fill("lina@example.com");
  await page.getByLabel("Téléphone").fill("0102030405");
  const submit = page.getByRole("button", { name: /Confirmer/ });
  await submit.click();
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "Ce créneau vient de se remplir",
  );
  await page.getByLabel("20:00").check();
  await submit.click();
  await expect(
    page.getByRole("heading", { name: "Réservation confirmée" }),
  ).toBeVisible();
  await expect(page.getByText(/Merci, Lina/)).toContainText("20:00");
  await expect(page.getByText(/Pour annuler/)).toBeVisible();
});

test("updates availability when the party size changes", async ({ page }) => {
  await page.route("**/api/availability?*", (route) => {
    const size = new URL(route.request().url()).searchParams.get("partySize");
    return route.fulfill({
      json: { slots: [{ time: "19:30", available: size === "2" }] },
    });
  });
  await page.goto("/reserver");
  const group = page.getByRole("group", { name: "Personnes" });
  await expect(group.getByRole("radio")).toHaveCount(8);
  await expect(group.getByLabel("2 personnes")).toBeChecked();
  await page.getByLabel("19:30").check();
  await group.getByLabel("8 personnes").check();
  await expect(page.getByRole("radio", { name: /Complet/ })).toBeDisabled();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);
});
