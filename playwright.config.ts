import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";
const demo = process.env.PLAYWRIGHT_DEMO === "1";
const baseURL = demo ? "http://127.0.0.1:3100" : "http://127.0.0.1:3001";
export default defineConfig({
  testDir: "./e2e",
  outputDir: join(tmpdir(), "resaresto-playwright"),
  use: {
    baseURL,
    browserName: "chromium",
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
  },
  webServer: demo
    ? undefined
    : {
        command: "npx --no-install next dev -p 3001 --hostname 127.0.0.1",
        env: {
          CI: "1",
          __NEXT_AGENT_UPGRADE: "security",
          NEXT_TELEMETRY_DISABLED: "1",
          npm_config_offline: "true",
          npm_config_update_notifier: "false",
          // Next dev checks dist-tags directly, even when npm is offline.
          npm_config_registry: "http://127.0.0.1:0/",
        },
        url: baseURL,
        reuseExistingServer: !process.env.CI,
      },
});
