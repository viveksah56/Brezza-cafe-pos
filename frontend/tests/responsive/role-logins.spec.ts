import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { loginAsSeededUser } from "../fixtures/auth.fixture";

const ROLE_SCENARIOS = [
  {
    id: "ROL-01",
    role: "admin",
    email: "admin@gmail.com",
    expectedPath: "/dashboard/administration",
    forbiddenPath: "/admin",
  },
  {
    id: "ROL-02",
    role: "branch_manager",
    email: "manager@gmail.com",
    expectedPath: "/dashboard/manager",
    forbiddenPath: "/admin",
  },
  {
    id: "ROL-03",
    role: "cashier",
    email: "cashier@gmail.com",
    expectedPath: "/dashboard/cashier",
    forbiddenPath: "/staff",
  },
  {
    id: "ROL-04",
    role: "barista",
    email: "barista@gmail.com",
    expectedPath: "/dashboard/barista",
    forbiddenPath: "/staff",
  },
  {
    id: "ROL-05",
    role: "waiter",
    email: "waiter@gmail.com",
    expectedPath: "/dashboard/waiter",
    forbiddenPath: "/staff",
  },
  {
    id: "ROL-06",
    role: "employee",
    email: "employee@gmail.com",
    expectedPath: "/dashboard/staff",
    forbiddenPath: "/settings/payments",
  },
  {
    id: "ROL-07",
    role: "accountant",
    email: "accountant@gmail.com",
    expectedPath: "/dashboard/accounting",
    forbiddenPath: "/staff",
  },
  {
    id: "ROL-08",
    role: "inventory_manager",
    email: "inventory@gmail.com",
    expectedPath: "/dashboard/inventory",
    forbiddenPath: "/staff",
  },
  {
    id: "ROL-09",
    role: "branch_manager_alias",
    email: "manager@gmail.com",
    expectedPath: "/manager",
    forbiddenPath: "/admin",
  },
] as const;

test.describe("UI-FINAL-004 Dedicated Role-Based Login & Authorization Verification", () => {
  for (const scenario of ROLE_SCENARIOS) {
    test(`${scenario.id}: ${scenario.role} logs in, loads ${scenario.expectedPath}, and is blocked from ${scenario.forbiddenPath}`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        viewport: { width: 1366, height: 768 },
      });
      const page = await context.newPage();

      await loginAsSeededUser(page, scenario.email, "password");
      await page.goto(scenario.expectedPath, { waitUntil: "networkidle" }).catch(() =>
        page.goto(scenario.expectedPath, { waitUntil: "domcontentloaded" }),
      );
      await page.waitForTimeout(300);

      expect(new URL(page.url()).pathname).toBe(scenario.expectedPath);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(overflow, `Overflow for ${scenario.id}`).toBe(false);

      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze();
      expect(axe.violations, `Axe violations for ${scenario.id}`).toEqual([]);

      // Verify unauthorized route redirects away
      await page.goto(scenario.forbiddenPath, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(300);
      expect(new URL(page.url()).pathname).not.toBe(scenario.forbiddenPath);

      await context.close();
    });
  }
});
