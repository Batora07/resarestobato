import { defineConfig } from "@playwright/test";
const demo = process.env.PLAYWRIGHT_DEMO === "1";
const baseURL = demo ? "http://127.0.0.1:3100" : "http://127.0.0.1:3000";
export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL,
    browserName: "chromium",
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
  },
  webServer: demo ? undefined : {
    command: "npm run dev",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
