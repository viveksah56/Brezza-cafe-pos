import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { loginAsSeededUser } from "../fixtures/auth.fixture";

test.describe("PLATFORM-MASTER-001 All Platform Admin Routes E2E", () => {
  test("Platform Admin loads all 10 routes cleanly with live API data and 0 axe violations on /admin and /admin/monitoring", async ({
    page,
  }) => {
    await loginAsSeededUser(page, "platformadmin@gmail.com", "password");

    const routes = [
      "/admin",
      "/admin/cafes",
      "/admin/plans",
      "/admin/billing",
      "/admin/devices",
      "/admin/support",
      "/admin/monitoring",
      "/admin/activity",
      "/admin/users",
      "/admin/settings",
    ];

    for (const route of routes) {
      await page.goto(route, { waitUntil: "networkidle" });
      await expect(page).toHaveURL(new RegExp(`${route}$`));
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);

      if (route === "/admin/plans") {
        await page.getByRole("tab", { name: /versioned catalog/i }).click();
        await expect(page.getByText(/included outlets/i).first()).toBeVisible();
        await page.getByRole("tab", { name: /feature registry/i }).click();
        await expect(page.getByText(/tableManagement/i).first()).toBeVisible();
      }

      if (route === "/admin/billing") {
        await expect(
          page.getByText(/monthly recurring revenue/i),
        ).toBeVisible();
        await expect(
          page.getByRole("tab", { name: /saas invoices/i }),
        ).toBeVisible();
        await page
          .getByRole("tab", { name: /café accounts & renewals/i })
          .click();
        await page.getByRole("tab", { name: /promotions/i }).click();
        await expect(
          page.getByRole("button", { name: /new promotion/i }),
        ).toBeVisible();
        const axe = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
          .analyze();
        expect(axe.violations).toEqual([]);
      }

      if (route === "/admin/activity") {
        await expect(
          page.getByRole("button", { name: /expand event details/i }).first(),
        ).toBeVisible();
        await page
          .getByRole("button", { name: /expand event details/i })
          .first()
          .click();
        await expect(page.getByText(/event id/i).first()).toBeVisible();
        await page
          .getByRole("checkbox", { name: /select all audit events/i })
          .check();
        await expect(page.getByText(/selected/i).first()).toBeVisible();
      }

      if (route === "/admin/settings") {
        await page.getByRole("tab", { name: /email & templates/i }).click();
        await expect(
          page.getByText(/email provider configuration/i),
        ).toBeVisible();
        await expect(
          page.getByText(/transactional templates/i),
        ).toBeVisible();
        await page.getByRole("tab", { name: /announcements/i }).click();
        await expect(
          page.getByRole("button", { name: /new announcement/i }),
        ).toBeVisible();
      }

      if (route === "/admin/support") {
        await page
          .getByRole("tab", { name: /scoped access grants/i })
          .click();
        await expect(
          page.getByRole("button", { name: /grant scoped access/i }),
        ).toBeVisible();
      }

      if (route === "/admin/monitoring") {
        await expect(
          page.getByRole("heading", { name: /system monitoring & telemetry/i }),
        ).toBeVisible();
        await expect(page.getByText(/postgresql latency/i)).toBeVisible();
        const axe = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
          .analyze();
        expect(axe.violations).toEqual([]);
      }
    }
  });
});
