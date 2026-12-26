import { test, expect } from "@playwright/test";
import { ACCOUNTS, PASSWORD, signIn } from "./helpers.js";

/** Signs in from the plain /sign-in page (no ?next), like a visitor clicking "Sign in". */
async function plainSignIn(page, email) {
  await page.goto("/sign-in");
  const main = page.getByRole("main");
  await main.getByLabel("Email address").fill(email);
  await main.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await main.getByRole("button", { name: "Sign in", exact: true }).click();
}

test.describe("sign-in flow", () => {
  for (const [account, home] of [["buyer", "/"], ["seller", "/seller"], ["admin", "/admin"]]) {
    test(`${account} lands on ${home}`, async ({ page }) => {
      await plainSignIn(page, ACCOUNTS[account]);
      await expect(page).toHaveURL((url) => url.pathname === home);
    });
  }

  test("?next wins over the role home page", async ({ page }) => {
    await signIn(page, ACCOUNTS.admin, "/account/orders");
    await expect(page).toHaveURL(/\/account\/orders/);
  });

  test("stays signed in when the 15-minute access token has expired", async ({ page, context }) => {
    await signIn(page, ACCOUNTS.buyer, "/account/orders");
    await context.clearCookies({ name: "at" });
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: /orders/i })).toBeVisible();
    await expect(page).toHaveURL(/\/account\/orders/);
  });

  test("says so when the API is not running", async ({ page }) => {
    await page.route(/\/api\/v1\//, (r) => r.fulfill({ status: 500, body: "" })); // what the Vite proxy returns
    await plainSignIn(page, ACCOUNTS.buyer);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(/can't reach the server/i);
  });
});
