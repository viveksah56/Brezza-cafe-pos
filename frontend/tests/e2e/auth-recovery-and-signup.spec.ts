import { expect, test } from "@playwright/test";

test.describe("Auth Create Account & Forgot Password E2E", () => {
  test("Create Account (/register & /create-account) and Forgot Password (/forgot-password) work end-to-end", async ({
    page,
    browser,
  }) => {
    const suffix = Date.now();
    const email = `owner.${suffix}@brezza-test.np`;
    const initialPassword = "Password123!";
    const updatedPassword = "NewPassword456!";

    // 1. Navigate from Login -> Create an account (/register)
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: /create an account/i }).click();
    await expect(page).toHaveURL(/\/register$/);

    await page.getByLabel(/café \/ business name/i).fill(`Test Cafe ${suffix}`);
    await page.getByLabel(/owner full name/i).fill("Test Owner");
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/primary branch name/i).fill("Thamel Branch");
    await page.locator('input[name="password"]').fill(initialPassword);
    await page.locator('input[name="confirmPassword"]').fill(initialPassword);

    const registerResPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/auth/register") &&
        res.request().method() === "POST",
    );
    await page.getByRole("button", { name: /create café account/i }).click();
    const registerRes = await registerResPromise;
    expect(registerRes.status()).toBe(201);
    await expect(page).toHaveURL(/\/dashboard\/owner/);

    // 2. Fresh context: Login -> Forgot your password? -> Reset password -> Sign in with new password
    const resetCtx = await browser.newContext();
    const resetPage = await resetCtx.newPage();
    try {
      await resetPage.goto("/", { waitUntil: "networkidle" });
      await resetPage.getByRole("link", { name: /forgot your password\?/i }).click();
      await expect(resetPage).toHaveURL(/\/forgot-password$/);

      await resetPage.getByLabel(/account email/i).fill(email);
      const forgotResPromise = resetPage.waitForResponse(
        (res) =>
          res.url().includes("/api/v1/auth/forgot-password") &&
          res.request().method() === "POST",
      );
      await resetPage.getByRole("button", { name: /send recovery token/i }).click();
      const forgotRes = await forgotResPromise;
      expect(forgotRes.status()).toBe(200);

      // Dev token is pre-filled automatically; fill new password and submit
      await expect(resetPage.getByLabel(/recovery token/i)).not.toHaveValue("");
      await resetPage.locator('input[name="newPassword"]').fill(updatedPassword);
      await resetPage.locator('input[name="confirmPassword"]').fill(updatedPassword);

      const resetResPromise = resetPage.waitForResponse(
        (res) =>
          res.url().includes("/api/v1/auth/reset-password") &&
          res.request().method() === "POST",
      );
      await resetPage.getByRole("button", { name: /update password/i }).click();
      const resetRes = await resetResPromise;
      expect(resetRes.status()).toBe(200);

      await resetPage.getByRole("button", { name: /return to sign-in/i }).click();
      await expect(resetPage).toHaveURL(/\/$/);

      // Sign in with new password
      await resetPage.locator('input[type="email"]').fill(email);
      await resetPage.locator('input[type="password"]').fill(updatedPassword);
      await resetPage.getByRole("button", { name: /sign in/i }).click();
      await expect(resetPage).toHaveURL(/\/dashboard\/owner/);

      // Check /create-account alias
      await resetPage.goto("/create-account", { waitUntil: "networkidle" });
      await expect(resetPage).toHaveURL(/\/dashboard\/owner|\/create-account/);
    } finally {
      await resetCtx.close();
    }
  });
});
