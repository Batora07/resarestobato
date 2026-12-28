import { test, expect } from "@playwright/test";
test("renders the French home page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("heading", { name: "RésaResto" })).toBeVisible();
});
