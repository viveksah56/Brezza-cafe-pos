import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("UI-TOAST-001 Global Custom Toast Notification System", () => {
  test("1. Login triggers custom navy NotificationToast with timestamp and accessible dismiss (desktop & mobile)", async ({
    page,
  }) => {
    // Desktop (1440x900)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });

    // Error toast on invalid credentials
    await page.locator('input[type="email"]').fill("owner@gmail.com");
    await page.locator('input[type="password"]').fill("wrong-password-123");
    await page.getByRole("button", { name: /sign in/i }).click();

    const errorToast = page.locator('.notification-toast[data-type="error"]').first();
    await expect(errorToast).toBeVisible({ timeout: 10_000 });
    await expect(errorToast).toHaveAttribute("role", "alert");
    await expect(errorToast.locator(".notification-toast__time")).toContainText(
      /Today,|Yesterday,/,
    );
    // Allow Sonner entrance opacity transition to settle before axe contrast check
    await page.waitForTimeout(450);

    // Accessibility check while toast is visible
    const axeResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(axeResults.violations).toEqual([]);

    // Dismiss error toast via accessible close button
    await errorToast
      .getByRole("button", { name: /dismiss notification/i })
      .click();
    await expect(errorToast).toBeHidden();

    // Success toast on valid login
    await page.locator('input[type="password"]').fill("password");
    await page.getByRole("button", { name: /sign in/i }).click();
    const successToast = page
      .locator('.notification-toast[data-type="success"]')
      .first();
    await expect(successToast).toBeVisible({ timeout: 10_000 });
    await expect(successToast).toContainText(/welcome back/i);
  });

  test("2. Mobile 320px viewport has no horizontal overflow with visible NotificationToast", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/", { waitUntil: "networkidle" });

    await page.locator('input[type="email"]').fill("owner@gmail.com");
    await page.locator('input[type="password"]').fill("wrong-password-123");
    await page.getByRole("button", { name: /sign in/i }).click();

    const errorToast = page.locator('.notification-toast[data-type="error"]').first();
    await expect(errorToast).toBeVisible({ timeout: 10_000 });

    const box = await errorToast.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.width).toBeLessThanOrEqual(320);
      expect(box.x).toBeGreaterThanOrEqual(0);
    }

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });
});
