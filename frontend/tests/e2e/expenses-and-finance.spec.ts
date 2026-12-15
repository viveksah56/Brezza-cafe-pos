import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { loginAsSeededUser } from "../fixtures/auth.fixture";

test.describe("OWNER-018 & OWNER-019 Expenses & Financial Overview E2E", () => {
  test("Owner records, approves, and pays expense (persisting across reload) and verifies /finance P&L", async ({
    page,
  }) => {
    const desc = `Electricity E2E ${Date.now()}`;
    await loginAsSeededUser(page, "owner@gmail.com", "password");

    // 1. /expenses
    await page.goto("/expenses", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { name: /expenses & approvals/i }),
    ).toBeVisible();

    await page.getByRole("button", { name: /record expense/i }).click();
    await page.getByLabel(/^description/i).fill(desc);
    await page.getByLabel(/amount \(npr\)/i).fill("1500");

    const createPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/expenses") &&
        res.request().method() === "POST",
    );
    await page.getByRole("button", { name: /save draft expense/i }).click();
    const createRes = await createPromise;
    expect(createRes.status()).toBe(201);

    await expect(page.getByText(desc)).toBeVisible();

    // Reload persistence
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText(desc)).toBeVisible();

    // Approve -> Pay
    const approveBtn = page.getByRole("button", {
      name: new RegExp(`approve ${desc}`, "i"),
    });
    const approvePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/approve") && res.request().method() === "POST",
    );
    await approveBtn.click();
    expect((await approvePromise).status()).toBe(200);

    const payBtn = page.getByRole("button", {
      name: new RegExp(`mark paid ${desc}`, "i"),
    });
    const payPromise = page.waitForResponse(
      (res) => res.url().includes("/pay") && res.request().method() === "POST",
    );
    await payBtn.click();
    expect((await payPromise).status()).toBe(200);

    // 2. /finance
    await page.goto("/finance", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { name: /profit, loss & collections/i }),
    ).toBeVisible();
    await expect(page.getByText(/net sales \(ex-tax\)/i).first()).toBeVisible();
    await expect(
      page.getByText(/estimated operating profit/i).first(),
    ).toBeVisible();

    const axeResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(axeResults.violations).toEqual([]);
  });
});
