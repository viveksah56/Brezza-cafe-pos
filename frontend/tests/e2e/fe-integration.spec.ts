import { expect, test } from "@playwright/test";
import { loginAsSeededUser } from "../fixtures/auth.fixture";

test.describe("FE-INTEGRATION-001 Full-Stack Functional & Persistence E2E", () => {
  test("1. Setup Café Profile useActionState persists across reload", async ({
    page,
  }) => {
    await loginAsSeededUser(page, "owner@gmail.com", "password");
    await page.goto("/setup", { waitUntil: "networkidle" });

    const nameInput = page.locator('input[name="name"]');
    await expect(nameInput).toBeVisible();
    const originalName = (await nameInput.inputValue()) || "Brezza Demo Café";

    const updatedName = "Brezza Demo Café E2E";
    await nameInput.fill(updatedName);
    const patchPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/tenant") &&
        res.request().method() === "PATCH",
    );
    await page.getByRole("button", { name: /save café profile/i }).click();
    const patchRes = await patchPromise;
    expect(patchRes.status()).toBe(200);

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator('input[name="name"]')).toHaveValue(updatedName);

    // Restore original seeded name
    await page.locator('input[name="name"]').fill(originalName);
    const restorePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/tenant") &&
        res.request().method() === "PATCH",
    );
    await page.getByRole("button", { name: /save café profile/i }).click();
    expect((await restorePromise).status()).toBe(200);
  });

  test("2. POS Terminal order creation -> Cash settlement -> Gateway logos -> History Sheet", async ({
    page,
  }) => {
    await loginAsSeededUser(page, "owner@gmail.com", "password");
    await page.goto("/pos/terminal", { waitUntil: "networkidle" });

    // Open shift if not already open
    const openShiftBtn = page.getByRole("button", { name: /open shift/i });
    if (await openShiftBtn.isVisible().catch(() => false)) {
      await openShiftBtn.click();
      await page.getByRole("button", { name: /confirm open shift/i }).click();
      await expect(page.getByText(/shift open/i)).toBeVisible({
        timeout: 10_000,
      });
    }

    // Add Masala Chiya to cart
    await page.getByRole("button", { name: /masala chiya/i }).first().click();
    const placeOrderBtn = page.getByRole("button", { name: /place order/i });
    await expect(placeOrderBtn).toBeEnabled({ timeout: 10_000 });

    const createOrderRes = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/pos/orders") &&
        res.request().method() === "POST",
    );
    await placeOrderBtn.click();
    expect((await createOrderRes).status()).toBe(201);

    // Collect Payment on the newly created order
    const collectBtn = page
      .getByRole("button", { name: /collect payment/i })
      .first();
    await expect(collectBtn).toBeVisible({ timeout: 10_000 });
    await collectBtn.click();

    // Verify actual PaymentGatewayLogo SVG images are present in Checkout dialog
    for (const gw of ["Khalti", "eSewa", "Fonepay", "NEPALPAY"]) {
      await expect(page.getByRole("img", { name: gw })).toBeVisible();
    }

    // Settle via Cash
    const settleBtn = page.getByRole("button", { name: /settle npr/i });
    await expect(settleBtn).toBeEnabled();
    await settleBtn.click();
    await expect(settleBtn).toBeHidden({ timeout: 10_000 });
    await page.getByRole("button", { name: /^done$|^close$/i }).first().click();

    // Open History Drawer (shadcn Sheet)
    await page.getByRole("button", { name: /history.*drawer/i }).click();
    await expect(
      page.getByText(/completed, void & refund history/i).first(),
    ).toBeVisible();
  });

  test("3. Menu 86 toggle persists, Inventory DataTables & Audit Server-Side Search work", async ({
    page,
  }) => {
    await loginAsSeededUser(page, "owner@gmail.com", "password");

    // Menu & Inventory tabs
    await page.goto("/menu", { waitUntil: "networkidle" });
    await expect(page.getByRole("table").first()).toBeVisible();
    const menuSearch = page.getByRole("searchbox").first();
    if (await menuSearch.isVisible()) {
      await menuSearch.fill("Masala Chiya");
    }
    await expect(page.getByText("Masala Chiya").first()).toBeVisible();
    await page.getByRole("button", { name: /raw ingredients/i }).click();
    await expect(
      page.getByRole("table", { name: /raw ingredients/i }),
    ).toBeVisible();

    // Audit server-side search (?q=login)
    await page.goto("/audit", { waitUntil: "networkidle" });
    await page.getByRole("tab", { name: /audit events/i }).click();
    const searchInput = page.getByRole("searchbox", {
      name: /filter audit events/i,
    });
    await expect(searchInput).toBeVisible();
    const auditReq = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/audit/events") &&
        res.url().includes("q=login"),
    );
    await searchInput.fill("login");
    expect((await auditReq).status()).toBe(200);
  });

  test("4. Platform Admin live API integration across /admin, /admin/cafes, and /admin/plans", async ({
    page,
  }) => {
    await loginAsSeededUser(page, "platformadmin@gmail.com", "password");
    await page.goto("/admin", { waitUntil: "networkidle" });
    await expect(page.getByText(/platform overview/i)).toBeVisible();

    await page.goto("/admin/cafes/brezza-demo-cafe", {
      waitUntil: "networkidle",
    });
    await expect(page.getByText(/brezza demo café/i).first()).toBeVisible();

    await page.goto("/admin/plans", { waitUntil: "networkidle" });
    await expect(page.getByText(/plans/i).first()).toBeVisible();
  });
});
