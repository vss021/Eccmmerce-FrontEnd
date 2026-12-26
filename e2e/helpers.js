import { expect } from "@playwright/test";

export const PASSWORD = "Passw0rd!";
export const ACCOUNTS = {
  buyer: "buyer@shopsphere.dev",
  seller: "seller@shopsphere.dev",
  admin: "admin@shopsphere.dev",
};

/** Signs in through the real UI. */
export async function signIn(page, email, next = "/") {
  await page.goto(`/sign-in?next=${encodeURIComponent(next)}`);
  const main = page.getByRole("main");
  await main.getByLabel("Email address").fill(email);
  await main.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await main.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).not.toHaveURL(/sign-in/);
}

/** Collect console errors + failed API calls so tests can assert a clean run. */
export function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/favicon|picsum|placehold|Failed to load resource/.test(m.text()) && errors.push(`console: ${m.text()}`));
  page.on("response", (r) => r.url().includes("/api/") && r.status() >= 500 && errors.push(`api ${r.status()}: ${r.url()}`));
  return errors;
}
