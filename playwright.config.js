import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests run against the real API with seed data.
 *   1. Start the API on :4100 with PAYMENT_PROVIDER=mock and seed it (`node scripts/seed.js --reset`)
 *   2. npm run test:e2e          (starts Vite on :5180 proxying /api to VITE_PROXY_TARGET)
 * Locally uses the installed Microsoft Edge; CI sets E2E_BROWSER=chromium.
 */
const PORT = 5180;
const browser = process.env.E2E_BROWSER || "msedge";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", testIgnore: /mobile\.spec/, use: { ...devices["Desktop Chrome"], ...(browser === "chromium" ? {} : { channel: browser }) } },
    { name: "mobile", use: { ...devices["Pixel 7"], ...(browser === "chromium" ? {} : { channel: browser }) }, testMatch: /mobile\.spec/ },
  ],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: { VITE_PROXY_TARGET: process.env.VITE_PROXY_TARGET || "http://localhost:4100" },
    timeout: 120_000,
  },
});
