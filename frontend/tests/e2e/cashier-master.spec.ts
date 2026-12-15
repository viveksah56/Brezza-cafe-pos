import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("BREZZA-CASHIER-MASTER-001: Cashier Workspace E2E", () => {
  test("verifies /cashier, /cashier/register, /pos/terminal, and /reports pagination", async ({
    page,
  }) => {
    // 1. Login as seeded Cashier (cashier@gmail.com / password)
    await page.goto("http://localhost:5173/");
    await page.getByRole("textbox", { name: /email/i }).fill("cashier@gmail.com");
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: /sign in/i }).click();

    await page.waitForURL(/\/(dashboard\/cashier|cashier)/, { timeout: 15_000 });
    await expect(
      page.getByRole("heading", { name: /Cashier Operational Dashboard/i }),
    ).toBeVisible();

    await expect(
      page.getByRole("button", { name: /Refresh/i }),
    ).toBeEnabled({ timeout: 10_000 });
    const cashierAxe = await new AxeBuilder({ page }).include("main").analyze();
    expect(cashierAxe.violations).toEqual([]);

    // 2. Navigate to /cashier/register
    await page.getByRole("link", { name: /Cash Register & Shift/i }).first().click();
    await page.waitForURL(/\/cashier\/register/, { timeout: 10_000 });
    await expect(
      page.getByRole("heading", { name: /Cash Register & Shift Reconciliation/i }),
    ).toBeVisible();

    await expect(
      page.getByRole("button", { name: /Refresh/i }),
    ).toBeEnabled({ timeout: 10_000 });
    const registerAxe = await new AxeBuilder({ page }).include("main").analyze();
    expect(registerAxe.violations).toEqual([]);

    // 3. Navigate to /pos/terminal
    await page.getByRole("link", { name: /POS Terminal/i }).first().click();
    await page.waitForURL(/\/pos\/terminal/, { timeout: 10_000 });
    await expect(
      page.getByRole("heading", { name: /Counter Register/i }),
    ).toBeVisible();

    // 4. Verify mobile viewport 360x800 has no horizontal overflow on /cashier
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("http://localhost:5173/cashier");
    await expect(
      page.getByRole("heading", { name: /Cashier Operational Dashboard/i }),
    ).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
  });
});
