import { test, expect } from "@playwright/test";

for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [360, 740],
]) {
  test(`home navigation and phone booking at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(
      page.getByRole("heading", { name: "Chez Lina", level: 1 }),
    ).toBeVisible();
    await expect(page.locator(".hours")).toBeInViewport();
    const overflow = await page
      .locator("html")
      .evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBe(0);

    const call = page.getByRole("link", { name: "Appeler pour réserver" });
    await expect(call).toHaveAttribute("href", "tel:+33199001234");
    await call.hover();
    await expect(call).toHaveCSS("color", "rgb(255, 255, 255)");

    const menu = page.getByRole("link", { name: "La carte" });
    await menu.click();
    await expect(menu).toHaveAttribute("aria-current", "location");
    await expect(page.getByText("Œufs mayonnaise")).toBeInViewport();
    await expect(call).toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator('a[href="#infos"]')).toHaveAttribute(
      "aria-current",
      "location",
    );
  });
}
