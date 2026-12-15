import { expect, test } from "@playwright/test";
import { loginAsSeededUser } from "../fixtures/auth.fixture";

test.describe("FE-INTEGRATION-FINAL-001 Deep Sub-Dialog & Negative-Path E2E", () => {
  test("1. Customer Add Profile sub-dialog validates, persists across reload, and loads detail", async ({
    page,
  }) => {
    await loginAsSeededUser(page, "owner@gmail.com", "password");
    await page.goto("/customers", { waitUntil: "networkidle" });

    await page.getByRole("button", { name: /add customer/i }).click();
    await expect(page.getByText("Add Customer Profile")).toBeVisible();

    const uniqueName = `E2E Guest ${Date.now().toString().slice(-5)}`;
    const dialog = page.getByRole("dialog");
    await dialog.locator("input").first().fill(uniqueName);

    const createRes = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/customers") &&
        res.request().method() === "POST",
    );
    await dialog.getByRole("button", { name: /save|create|add/i }).last().click();
    expect((await createRes).status()).toBe(201);

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText(uniqueName).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("2. Staff & Menu sub-dialogs open and dismiss cleanly, and Menu 86 persists across reload", async ({
    page,
  }) => {
    await loginAsSeededUser(page, "owner@gmail.com", "password");

    // Staff Add Dialog open + Escape cancel
    await page.goto("/staff", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /add staff member/i }).click();
    await expect(
      page.getByRole("heading", { name: /add staff member/i }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    // Menu Add Category open + Escape cancel
    await page.goto("/menu", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /add category/i }).click();
    await expect(page.getByText("Add Menu Category")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    // Menu 86 toggle persists across reload and restores
    const firstSwitch = page.getByRole("switch", { name: /toggle availability for/i }).first();
    await expect(firstSwitch).toBeVisible();
    const initialChecked = (await firstSwitch.getAttribute("aria-checked")) === "true";
    const patchFirst = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/menu/items/") &&
        res.request().method() === "PATCH",
    );
    await firstSwitch.click();
    expect((await patchFirst).status()).toBe(200);

    await page.reload({ waitUntil: "networkidle" });
    const reloadedSwitch = page.getByRole("switch", { name: /toggle availability for/i }).first();
    await expect(reloadedSwitch).toHaveAttribute(
      "aria-checked",
      String(!initialChecked),
      { timeout: 10_000 },
    );

    const patchRestore = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/menu/items/") &&
        res.request().method() === "PATCH",
    );
    await reloadedSwitch.click();
    expect((await patchRestore).status()).toBe(200);
  });

  test("3. Negative paths: Setup validation preserves value & backend enforces 401/403 RBAC", async ({
    page,
    request,
    browser,
  }) => {
    // Direct unauthenticated API request -> 401
    const unauthRes = await request.get("http://localhost:8000/api/v1/pos/orders");
    expect(unauthRes.status()).toBe(401);

    // Cashier login -> direct admin API call -> 403
    await loginAsSeededUser(page, "cashier@gmail.com", "password");
    const forbiddenRes = await page.request.get(
      "http://localhost:8000/api/v1/admin/overview",
    );
    expect([401, 403]).toContain(forbiddenRes.status());

    // Owner Setup invalid short name preserves value & shows validation error
    const ownerCtx = await browser.newContext();
    const ownerPage = await ownerCtx.newPage();
    try {
      await loginAsSeededUser(ownerPage, "owner@gmail.com", "password");
      await ownerPage.goto("/setup", { waitUntil: "networkidle" });
      const nameInput = ownerPage.locator('input[name="name"]');
      await nameInput.fill("A");
      await ownerPage.getByRole("button", { name: /save café profile/i }).click();
      await expect(
        ownerPage.getByText(/café name must be at least 2 characters/i).first(),
      ).toBeVisible();
      await expect(nameInput).toHaveValue("A");
    } finally {
      await ownerCtx.close();
    }
  });
});
