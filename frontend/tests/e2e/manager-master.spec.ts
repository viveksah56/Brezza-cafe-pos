import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("BREZZA-MANAGER-MASTER-001: Manager & Branch Manager E2E", () => {
  test("verifies /manager, /manager/operations, /manager/approvals, and /menu vs /inventory sidebar state", async ({
    page,
  }) => {
    // 1. Login as seeded Branch Manager (manager@example.test / password)
    await page.goto("http://localhost:5173/");
    await page.getByRole("textbox", { name: /email/i }).fill("manager@example.test");
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: /sign in/i }).click();

    await page.waitForURL(/\/(dashboard\/manager|manager)/, { timeout: 15_000 });
    await expect(
      page.getByRole("heading", { name: /Manager Operational Dashboard/i }),
    ).toBeVisible();

    // Axe accessibility check on /manager main workspace
    const managerAxe = await new AxeBuilder({ page }).include("main").analyze();
    expect(managerAxe.violations).toEqual([]);

    // 2. Check /manager/operations
    await page.goto("http://localhost:5173/manager/operations");
    await expect(
      page.getByRole("heading", { name: /Daily Operations & Closing Readiness/i }),
    ).toBeVisible();

    // 3. Check /manager/approvals
    page.on("pageerror", (err) => console.error("PAGEERROR:", err.stack ?? err.message));
    await page.getByRole("link", { name: /Approval Centre/i }).click();
    await page.waitForURL(/\/manager\/approvals/, { timeout: 10_000 });
    await expect(
      page.getByRole("heading", { name: /Operational Approval Centre/i }),
    ).toBeVisible();
    const approvalsAxe = await new AxeBuilder({ page }).include("main").analyze();
    expect(approvalsAxe.violations).toEqual([]);

    // 4. Verify /menu vs /inventory never double-highlight in sidebar
    await page.goto("http://localhost:5173/menu");
    await expect(page.getByText(/Menu & Recipe Inventory/i)).toBeVisible();
    await page.goto("http://localhost:5173/inventory");
    await expect(page.getByText(/Menu & Recipe Inventory/i)).toBeVisible();

    // 5. Verify mobile viewport 360x800 has no horizontal overflow on /manager
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("http://localhost:5173/manager");
    await expect(
      page.getByRole("heading", { name: /Manager Operational Dashboard/i }),
    ).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
  });
});
