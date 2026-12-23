import { test, expect } from "@playwright/test";
import { ACCOUNTS, signIn, watchErrors } from "./helpers.js";

test.describe("shopper journey", () => {
  test("guest browses, searches and filters the catalog", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    await expect(page.getByRole("link", { name: "ShopSphere home" }).first()).toBeVisible();
    await expect(page.locator("main a[href^='/product/']").first()).toBeVisible();

    await page.getByRole("searchbox", { name: "Search products" }).first().fill("running shoes");
    await page.getByRole("searchbox", { name: "Search products" }).first().press("Enter");
    await expect(page).toHaveURL(/\/search\?q=running/);
    await expect(page.getByRole("link", { name: /Stride Pro Running Shoes/ }).first()).toBeVisible();

    await page.goto("/category/fashion");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Fashion/);
    await expect(page.locator("main a[href^='/product/']").first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("guest cart → sign in → cash-on-delivery order", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/product/tri-ply-stainless-steel-kadai-24cm");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Tri-Ply Stainless Steel Kadai");
    await page.getByRole("button", { name: "Add to cart" }).first().click();
    await expect(page.getByText("Added to cart").first()).toBeVisible();

    await page.goto("/cart");
    await expect(page.getByText(/Tri-Ply Stainless Steel Kadai/).first()).toBeVisible();
    await page.getByRole("link", { name: /Sign in to checkout/i }).click();
    await expect(page).toHaveURL(/sign-in/);

    const main = page.getByRole("main");
    await main.getByLabel("Email address").fill(ACCOUNTS.buyer);
    await main.getByLabel("Password", { exact: true }).fill("Passw0rd!");
    await main.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/checkout/);

    // guest cart was merged into the server cart
    await expect(page.getByText(/Tri-Ply Stainless Steel Kadai/).first()).toBeVisible();
    await page.getByText("Cash on delivery", { exact: true }).click();
    await page.getByRole("button", { name: "Place order" }).first().click();

    await expect(page).toHaveURL(/order-success/);
    await expect(page.getByRole("heading", { name: /Thank you! Your order is confirmed/ })).toBeVisible();
    const orderNumber = (await page.locator("strong").filter({ hasText: /^OD/ }).first().textContent()).trim();

    await page.goto("/account/orders");
    await expect(page.getByText(orderNumber).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("online payment through the (mock) gateway", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, ACCOUNTS.buyer);
    await page.goto("/product/assam-gold-tea-500g");
    await page.getByRole("button", { name: "Buy now" }).first().click();
    await expect(page).toHaveURL(/\/checkout/);
    await page.getByText("Pay online", { exact: true }).click();
    await page.getByRole("button", { name: /^Pay / }).first().click();

    const gateway = page.getByRole("dialog");
    await expect(gateway).toBeVisible();
    await gateway.getByRole("button", { name: /Pay successfully/ }).click();
    await expect(page).toHaveURL(/order-success/);
    await expect(page.getByRole("heading", { name: /Thank you! Your order is confirmed/ })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("account area and protected routes", async ({ page }) => {
    await page.goto("/account/orders");
    await expect(page).toHaveURL(/sign-in\?next=%2Faccount%2Forders/);
    await signIn(page, ACCOUNTS.buyer, "/account/orders");
    await expect(page).toHaveURL(/\/account\/orders/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/forbidden/);
    // open redirect is neutralised
    await page.goto("/sign-in?next=//evil.example.com");
    await expect(page).toHaveURL(/localhost/);
  });
});

test.describe("seller & admin", () => {
  test("seller sees analytics and their products", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, ACCOUNTS.seller, "/seller");
    await expect(page).toHaveURL(/\/seller/);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await page.goto("/seller/products");
    await expect(page.getByText(/Stride Pro Running Shoes|Nova X5/).first()).toBeVisible();
    await page.goto("/seller/products/new");
    await expect(page.getByLabel(/Product name|Name/).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("admin sees KPIs and moderation queues", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, ACCOUNTS.admin, "/admin");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    for (const path of ["/admin/orders", "/admin/users", "/admin/sellers", "/admin/products", "/admin/categories", "/admin/coupons", "/admin/reports"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
});
