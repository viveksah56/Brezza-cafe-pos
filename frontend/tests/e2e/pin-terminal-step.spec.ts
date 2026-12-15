import { expect, test } from "@playwright/test";
import { loginAsSeededUser } from "../fixtures/auth.fixture";

test.describe("PIN Login Terminal Registration & Sign-In", () => {
  test("Owner registers terminal inline on /pin-login and unlocks shift with PIN 1234", async ({
    page,
  }) => {
    await loginAsSeededUser(page, "owner@gmail.com", "password");
    await page.goto("/pin-login", { waitUntil: "networkidle" });

    // Terminal not registered yet -> click Register This Terminal
    const registerBtn = page.getByRole("button", {
      name: /register this terminal/i,
    });
    await expect(registerBtn).toBeVisible();

    const regResPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/devices/register") &&
        res.request().method() === "POST",
    );
    await registerBtn.click();
    const regRes = await regResPromise;
    expect(regRes.status()).toBe(201);

    // Registration alert disappears and deviceSlug is shown
    await expect(registerBtn).toBeHidden();

    // Enter 4-digit PIN 1234 and submit (input-otp uses a single numeric input)
    await page.locator('input[inputmode="numeric"]').first().fill("1234");

    const pinResPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/auth/pin-login") &&
        res.request().method() === "POST",
    );
    await page
      .getByRole("button", { name: /clock in & open shift/i })
      .click();
    const pinRes = await pinResPromise;
    expect(pinRes.status()).toBe(200);
    await expect(page).toHaveURL(/\/dashboard\//);
  });
});
