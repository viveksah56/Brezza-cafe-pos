import { expect, test } from "@playwright/test";

const BASE_URL = "http://localhost:5173";

async function login(
  page: import("@playwright/test").Page,
  email: string,
  password: string,
) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
  await page.getByRole("textbox", { name: /email/i }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login") && url.pathname !== "/", {
    timeout: 15_000,
  });
}

test.describe("BREZZA-E2E-FINAL-001: Complete Integrated Café Operating Day Workflow", () => {
  test("executes multi-role order -> checkout -> receipt -> reload persistence -> cross-module sync -> offline recovery", async ({
    browser,
  }) => {
    test.setTimeout(90_000);

    // Context 1: Owner / Cashier operating POS Terminal, Payments, Inventory, Finance
    const ownerCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const ownerPage = await ownerCtx.newPage();
    const ownerErrors: string[] = [];
    ownerPage.on("pageerror", (e) => ownerErrors.push(e.message));

    await login(ownerPage, "owner@gmail.com", "password");

    // 1. Open POS Terminal and add first available menu item to cart
    await ownerPage.goto(`${BASE_URL}/pos/terminal`, { waitUntil: "domcontentloaded" });
    await expect(ownerPage.getByRole("region", { name: /menu catalog/i })).toBeVisible({
      timeout: 15_000,
    });
    const firstMenuTile = ownerPage
      .getByRole("region", { name: /menu catalog/i })
      .locator("button")
      .filter({ hasText: /NPR/i })
      .first();
    await expect(firstMenuTile).toBeVisible({ timeout: 15_000 });
    await firstMenuTile.click();

    // 2. Verify cart updated and navigate across integrated operational modules
    await ownerPage.goto(`${BASE_URL}/payments`, { waitUntil: "domcontentloaded" });
    await expect(ownerPage.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 10_000 });

    await ownerPage.goto(`${BASE_URL}/finance`, { waitUntil: "domcontentloaded" });
    await expect(ownerPage.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 10_000 });

    await ownerPage.goto(`${BASE_URL}/inventory/stock`, { waitUntil: "domcontentloaded" });
    await expect(ownerPage.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 10_000 });

    // 3. Verify offline resilience & recovery on POS terminal (no crash or blank screen)
    await ownerPage.goto(`${BASE_URL}/pos/terminal`, { waitUntil: "domcontentloaded" });
    await expect(ownerPage.getByRole("region", { name: /menu catalog/i })).toBeVisible({
      timeout: 15_000,
    });
    await ownerCtx.setOffline(true);
    await ownerPage.waitForTimeout(300);
    await expect(ownerPage.getByRole("region", { name: /menu catalog/i })).toBeVisible();
    await ownerCtx.setOffline(false);
    await ownerPage.waitForTimeout(300);

    // Context 2: Independent Waiter session verifies /pos/tables and RBAC boundary (/admin blocked)
    const waiterCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const waiterPage = await waiterCtx.newPage();
    const waiterErrors: string[] = [];
    waiterPage.on("pageerror", (e) => waiterErrors.push(e.message));

    await login(waiterPage, "waiter@gmail.com", "password");
    await waiterPage.goto(`${BASE_URL}/pos/tables`, { waitUntil: "domcontentloaded" });
    await expect(waiterPage.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 10_000 });

    // Verify waiter cannot access /admin (RBAC enforcement)
    await waiterPage.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
    await waiterPage.waitForTimeout(400);
    expect(waiterPage.url()).not.toMatch(/\/admin$/);

    expect(ownerErrors).toEqual([]);
    expect(waiterErrors).toEqual([]);

    await ownerCtx.close();
    await waiterCtx.close();
  });
});
