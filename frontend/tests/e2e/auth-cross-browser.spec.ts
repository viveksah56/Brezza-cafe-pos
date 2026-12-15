import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PREVIEW_URL = process.env.PREVIEW_BASE_URL ?? "http://127.0.0.1:4173";

test.describe("BREZZA-AUTH-QA-FINAL-002: Cross-Browser Static Preview, HttpOnly Cookies & Axe", () => {
  test("verifies static vite preview, zero browser token storage, HttpOnly auth cookies, reload persistence, and 0 Axe violations", async ({
    page,
    context,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // 1. Public landing page on static production build (vite preview)
    await page.goto(`${PREVIEW_URL}/`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toBeVisible();

    const landingAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(landingAxe.violations).toEqual([]);

    // 2. Navigate to /login and verify Axe + clean unauthenticated state
    await page.goto(`${PREVIEW_URL}/login`, { waitUntil: "domcontentloaded" });
    const emailInput = page.getByRole("textbox", { name: /email/i });
    await expect(emailInput).toBeVisible({ timeout: 10_000 });

    const loginAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(loginAxe.violations).toEqual([]);

    // 3. Sign in with seeded owner account
    await emailInput.fill("owner@gmail.com");
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/(owner|dashboard)/, { timeout: 15_000 });

    // 4. Verify HttpOnly cookies exist on browser context AND are NOT readable by JS or web storage
    const browserCookies = await context.cookies();
    const accessCookie = browserCookies.find((c) => c.name === "brezza_access_token");
    const refreshCookie = browserCookies.find((c) => c.name === "brezza_refresh_token");
    expect(accessCookie?.httpOnly).toBe(true);
    expect(refreshCookie?.httpOnly).toBe(true);

    const storageAudit = await page.evaluate(() => ({
      documentCookie: document.cookie,
      localStorageKeys: Object.keys(localStorage),
      sessionStorageKeys: Object.keys(sessionStorage),
    }));
    expect(storageAudit.documentCookie).not.toContain("brezza_access_token");
    expect(storageAudit.documentCookie).not.toContain("brezza_refresh_token");
    expect(
      storageAudit.localStorageKeys.some((k) => /token|jwt|refresh/i.test(k)),
    ).toBe(false);
    expect(
      storageAudit.sessionStorageKeys.some((k) => /token|jwt|refresh/i.test(k)),
    ).toBe(false);

    // 5. Wait for initial dashboard chunks to settle, then verify session persists across full reload
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/(owner|dashboard)/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });

    expect(pageErrors).toEqual([]);
  });
});
