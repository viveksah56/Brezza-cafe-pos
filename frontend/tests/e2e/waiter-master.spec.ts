import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("BREZZA-WAITER-MASTER-001: Waiter Workspace E2E", () => {
  test("verifies /waiter, /pos/tables, mobile bottom navigation, and 0 axe violations", async ({
    page,
  }) => {
    // 1. Login as seeded Waiter (waiter@gmail.com / password)
    await page.goto("http://localhost:5173/");
    await page.getByRole("textbox", { name: /email/i }).fill("waiter@gmail.com");
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: /sign in/i }).click();

    await page.waitForURL(/\/(dashboard\/waiter|waiter)/, { timeout: 15_000 });
    await expect(
      page.getByRole("heading", { name: /Waiter Service Dashboard/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Refresh/i }),
    ).toBeEnabled({ timeout: 10_000 });

    const waiterAxe = await new AxeBuilder({ page }).include("main").analyze();
    expect(waiterAxe.violations).toEqual([]);

    // 2. Navigate to /pos/tables
    await page.getByRole("link", { name: /Tables & New Order/i }).click();
    await page.waitForURL(/\/pos\/tables/, { timeout: 10_000 });

    // 3. Verify mobile viewport 360x800 has bottom nav and 0 horizontal overflow on /waiter
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("http://localhost:5173/waiter");
    await expect(
      page.getByRole("heading", { name: /Waiter Service Dashboard/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: /Waiter mobile navigation/i }),
    ).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
  });
});
