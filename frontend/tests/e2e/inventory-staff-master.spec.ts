import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("BREZZA-INVENTORY-STAFF-MASTER-001: Inventory Workspace E2E", () => {
  test("verifies /dashboard/inventory, /inventory/stock, /purchases/orders, /inventory/counts, /inventory/wastage, mobile layout, and 0 axe violations", async ({
    page,
  }) => {
    // 1. Login as seeded Owner
    await page.goto("http://localhost:5173/");
    await page.getByRole("textbox", { name: /email/i }).fill("owner@gmail.com");
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: /sign in/i }).click();

    await page.waitForURL(/\/(owner|dashboard)/, { timeout: 15_000 });

    // 2. Navigate to /dashboard/inventory
    await page.goto("http://localhost:5173/dashboard/inventory");
    await expect(
      page.getByRole("heading", { name: /Inventory Stock, Purchasing & Control/i }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(
      page.getByRole("button", { name: /Opening Stock/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Export Excel/i }),
    ).toBeVisible();

    const invAxe = await new AxeBuilder({ page }).include("main").analyze();
    expect(invAxe.violations).toEqual([]);

    // 3. Navigate across Inventory tabs / routes
    await page.goto("http://localhost:5173/inventory/stock");
    await expect(
      page.getByRole("button", { name: /Add Raw Ingredient/i }),
    ).toBeVisible({ timeout: 10_000 });

    await page.goto("http://localhost:5173/purchases/orders");
    await expect(
      page.getByRole("heading", { name: /Purchase Orders & Goods Receiving/i }),
    ).toBeVisible({ timeout: 10_000 });

    await page.goto("http://localhost:5173/inventory/counts");
    await expect(
      page.getByRole("heading", { name: /Physical Stock Counts/i }),
    ).toBeVisible({ timeout: 10_000 });

    await page.goto("http://localhost:5173/inventory/wastage");
    await expect(
      page.getByRole("button", { name: /Record Wastage/i }),
    ).toBeVisible({ timeout: 10_000 });

    // 4. Verify mobile viewport 360x800 has 0 horizontal overflow
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("http://localhost:5173/dashboard/inventory");
    await expect(
      page.getByRole("heading", { name: /Inventory Stock, Purchasing & Control/i }),
    ).toBeVisible({ timeout: 10_000 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
  });
});
