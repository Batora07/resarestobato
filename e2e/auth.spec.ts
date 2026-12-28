import { test, expect } from "@playwright/test";
test("redirects anonymous staff and protects API routes", async ({
  page,
  request,
}) => {
  for (const path of ["/dashboard", "/dashboard/creneaux"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
    await expect(page.getByLabel("Mot de passe")).toBeVisible();
  }
  for (const path of ["/api/users", "/api/slots", "/api/reservations"]) {
    expect((await request.get(path)).status()).toBe(401);
  }
  expect((await request.patch("/api/reservations/1")).status()).toBe(401);
  expect((await request.delete("/api/auth")).status()).toBe(401);
});
