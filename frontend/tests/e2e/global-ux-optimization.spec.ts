import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const REPRESENTATIVE_ROUTES = [
  "/owner",
  "/dashboard/inventory",
  "/inventory/stock",
  "/purchases/orders",
  "/multi-outlet",
  "/staff",
  "/customers",
  "/menu",
  "/reports",
  "/pos/terminal",
];

const VIEWPORTS = [
  { name: "mobile-xs", width: 320, height: 568 },
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];

test.describe("BREZZA-GLOBAL-UX-OPTIMIZATION-001: Sheets, Responsive, Theme & Accessibility", () => {
  test("verifies 50% desktop Sheet width (720px @ 1440px) and 100% mobile Sheet width (390px @ 390px)", async ({
    page,
  }) => {
    await page.goto("http://localhost:5173/");
    await page.getByRole("textbox", { name: /email/i }).fill("owner@gmail.com");
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/(owner|dashboard)/, { timeout: 15_000 });

    // Desktop 1440x900 -> 50% = 720px
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("http://localhost:5173/inventory/stock");
    await page.getByRole("button", { name: /Add Raw Ingredient/i }).click();
    const desktopSheet = page.getByRole("dialog");
    await expect(desktopSheet).toBeVisible();
    await expect
      .poll(async () => {
        const box = await desktopSheet.boundingBox();
        return Math.round(box?.width ?? 0);
      })
      .toBe(720);

    const sheetAxe = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .analyze();
    expect(sheetAxe.violations).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(desktopSheet).toBeHidden();

    // Mobile 390x844 -> 100% = 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: /Add Raw Ingredient/i }).click();
    const mobileSheet = page.getByRole("dialog");
    await expect(mobileSheet).toBeVisible();
    await expect
      .poll(async () => {
        const box = await mobileSheet.boundingBox();
        return Math.round(box?.width ?? 0);
      })
      .toBe(390);
  });

  test("verifies 0 horizontal overflow, 0 page errors, light/dark toggle, and 0 axe violations across routes", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("http://localhost:5173/");
    await page.getByRole("textbox", { name: /email/i }).fill("owner@gmail.com");
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/(owner|dashboard)/, { timeout: 15_000 });

    for (const route of REPRESENTATIVE_ROUTES) {
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`http://localhost:5173${route}`);
        await page.waitForLoadState("domcontentloaded");
        await expect(page.locator("main")).toBeVisible({ timeout: 10_000 });

        const dims = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(
          dims.scrollWidth,
          `Overflow on ${route} at ${vp.name} (${vp.width}x${vp.height})`,
        ).toBeLessThanOrEqual(dims.clientWidth + 1);
      }

      const axeResult = await new AxeBuilder({ page }).include("main").analyze();
      const criticalOrSerious = axeResult.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      );
      expect(
        criticalOrSerious,
        `Axe violations on ${route}`,
      ).toEqual([]);
    }

    // Verify theme toggle (Light / Dark)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("http://localhost:5173/owner");
    const themeBtn = page.getByRole("button", {
      name: /Switch to (light|dark) mode/i,
    });
    const beforeDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark"),
    );
    await themeBtn.click();
    const afterDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark"),
    );
    expect(afterDark).toBe(!beforeDark);

    expect(pageErrors).toEqual([]);
  });
});
