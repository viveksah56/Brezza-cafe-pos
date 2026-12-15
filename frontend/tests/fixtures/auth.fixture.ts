import type { Page } from "@playwright/test";

export async function loginAsSeededUser(
  page: Page,
  email: string,
  password = "password",
): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const emailInput = page.locator('input[type="email"]');
  await emailInput.waitFor({ state: "visible", timeout: 15_000 });
  await emailInput.fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL((url) => url.pathname !== "/", { timeout: 15_000 });
}
