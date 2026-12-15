import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("BREZZA-ACCOUNTANT-MASTER-001: Accountant Workspace E2E", () => {
  test("verifies /dashboard/accounting, /accountant, /finance, /expenses, /reports, /audit, mobile layout, and 0 axe violations", async ({
    page,
  }) => {
    await page.goto("http://localhost:5173/");
    await page.getByRole("textbox", { name: /email/i }).fill("owner@gmail.com");
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/(owner|dashboard)/, { timeout: 15_000 });

    await page.goto("http://localhost:5173/dashboard/accounting");
    await expect(
      page.getByRole("heading", { name: /Financial Dashboard & Reconciliation/i }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(
      page.getByText(/Operational Financial Reporting Scope/i),
    ).toBeVisible();

    const accAxe = await new AxeBuilder({ page }).include("main").analyze();
    expect(accAxe.violations).toEqual([]);

    for (const route of ["/accountant", "/finance", "/expenses", "/reports", "/audit"]) {
      await page.goto(`http://localhost:5173${route}`);
      await expect(page.locator("main")).toBeVisible({ timeout: 10_000 });
    }

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("http://localhost:5173/dashboard/accounting");
    await expect(
      page.getByRole("heading", { name: /Financial Dashboard & Reconciliation/i }),
    ).toBeVisible({ timeout: 10_000 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
  });
});
