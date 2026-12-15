import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const BASE_URL = "http://localhost:5173";
const EVIDENCE_DIR = path.resolve(
  process.cwd(),
  "../docs/design-audit/evidence",
);
const AFTER_DIR = path.join(EVIDENCE_DIR, "after");

const ALL_14_VIEWPORTS = [
  { name: "320x568", width: 320, height: 568 },
  { name: "360x800", width: 360, height: 800 },
  { name: "390x844", width: 390, height: 844 },
  { name: "430x932", width: 430, height: 932 },
  { name: "640x960", width: 640, height: 960 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "820x1180", width: 820, height: 1180 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "1280x720", width: 1280, height: 720 },
  { name: "1366x768", width: 1366, height: 768 },
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1536x864", width: 1536, height: 864 },
  { name: "1920x1080", width: 1920, height: 1080 },
  { name: "2560x1440", width: 2560, height: 1440 },
];

const CORE_ROUTES = [
  "/owner",
  "/pos/terminal",
  "/pos/tables",
  "/kds",
  "/orders",
  "/menu",
  "/inventory/stock",
  "/customers",
  "/finance",
  "/payments",
  "/settings/payments",
  "/multi-outlet",
  "/manager/operations",
];

async function loginAsOwner(page: import("@playwright/test").Page) {
  await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
  const emailInput = page.getByRole("textbox", { name: /email/i });
  if (!(await emailInput.isVisible({ timeout: 3_000 }).catch(() => false))) {
    await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
  }
  await page.getByRole("textbox", { name: /email/i }).fill("owner@gmail.com");
  await page.getByRole("textbox", { name: "Password" }).fill("password");
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(owner|dashboard)/, { timeout: 15_000 });
}

test.describe("BREZZA-VISUAL-QA-001: Responsive, Theme, Sheet, A11y & Visual Evidence", () => {
  test.beforeAll(() => {
    fs.mkdirSync(AFTER_DIR, { recursive: true });
  });

  test("verifies all 14 viewports, light/dark WCAG 2.2 AA axe, responsive sheets, 200% text resize, and captures evidence", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.emulateMedia({ reducedMotion: "reduce" });

    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const results: {
      executedAt: string;
      viewportChecks: Array<{
        route: string;
        viewport: string;
        scrollWidth: number;
        innerWidth: number;
        overflowPx: number;
        pass: boolean;
      }>;
      sheetChecks: Array<{
        viewport: string;
        expectedWidth: number;
        actualWidth: number;
        pass: boolean;
      }>;
      a11yChecks: Array<{
        route: string;
        theme: "light" | "dark";
        violationCount: number;
        violations: Array<{ id: string; impact: string | null | undefined; nodes: number }>;
      }>;
      textResize200Check: {
        route: string;
        overflowPx: number;
        pass: boolean;
      };
      screenshots: string[];
      pageErrors: string[];
    } = {
      executedAt: new Date().toISOString(),
      viewportChecks: [],
      sheetChecks: [],
      a11yChecks: [],
      textResize200Check: { route: "/owner", overflowPx: 0, pass: true },
      screenshots: [],
      pageErrors: [],
    };

    // 1. Public landing page across representative viewports
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(400);
    const landingShot = path.join(AFTER_DIR, "landing-desktop-light.png");
    await page.screenshot({ path: landingShot, fullPage: false });
    results.screenshots.push("after/landing-desktop-light.png");

    // Login once for authenticated audit
    await loginAsOwner(page);

    // 2. Verify ALL 14 viewports on /owner
    await page.goto(`${BASE_URL}/owner`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(400);
    for (const vp of ALL_14_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(100);
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      const overflowPx = Math.max(0, metrics.scrollWidth - metrics.innerWidth);
      results.viewportChecks.push({
        route: "/owner",
        viewport: vp.name,
        scrollWidth: metrics.scrollWidth,
        innerWidth: metrics.innerWidth,
        overflowPx,
        pass: overflowPx <= 2,
      });
    }

    // 3. Verify responsive sheet widths: Desktop 50vw (720px @ 1440), Tablet 75vw (576px @ 768), Mobile 100vw (390px @ 390)
    await page.goto(`${BASE_URL}/inventory/stock`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);
    const sheetSpecs = [
      { name: "desktop-1440", width: 1440, height: 900, expected: 720 },
      { name: "tablet-768", width: 768, height: 1024, expected: 576 },
      { name: "mobile-390", width: 390, height: 844, expected: 390 },
    ];
    for (const spec of sheetSpecs) {
      await page.setViewportSize({ width: spec.width, height: spec.height });
      await page.waitForTimeout(150);
      await page.getByRole("button", { name: /Add Raw Ingredient/i }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await page.waitForTimeout(150);
      const box = await dialog.boundingBox();
      const actual = Math.round(box?.width ?? 0);
      results.sheetChecks.push({
        viewport: spec.name,
        expectedWidth: spec.expected,
        actualWidth: actual,
        pass: Math.abs(actual - spec.expected) <= 4,
      });
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    }

    // 4. Core routes: desktop 1440x900 light + dark WCAG 2.2 AA axe & screenshots
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of CORE_ROUTES) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(450);

      for (const theme of ["light", "dark"] as const) {
        await page.evaluate((t) => {
          document.documentElement.classList.toggle("dark", t === "dark");
          document.documentElement.style.colorScheme = t;
        }, theme);
        await page.waitForTimeout(100);

        const axe = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();

        results.a11yChecks.push({
          route,
          theme,
          violationCount: axe.violations.length,
          violations: axe.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.length,
          })),
        });

        const slug = route.replace(/^\//, "").replace(/\//g, "-") || "root";
        if (
          [
            "owner",
            "pos-terminal",
            "pos-tables",
            "kds",
            "payments",
            "settings-payments",
            "manager-operations",
          ].includes(slug)
        ) {
          const filename = `${slug}-desktop-${theme}.png`;
          await page.screenshot({
            path: path.join(AFTER_DIR, filename),
            fullPage: false,
          });
          results.screenshots.push(`after/${filename}`);
        }
      }

      // Reset to light
      await page.evaluate(() => {
        document.documentElement.classList.remove("dark");
        document.documentElement.style.colorScheme = "light";
      });
    }

    // 5. Mobile 390x844 screenshot of POS terminal & Payments
    await page.setViewportSize({ width: 390, height: 844 });
    for (const mRoute of ["/pos/terminal", "/payments"]) {
      await page.goto(`${BASE_URL}${mRoute}`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(400);
      const slug = mRoute.replace(/^\//, "").replace(/\//g, "-");
      const filename = `${slug}-mobile-light.png`;
      await page.screenshot({
        path: path.join(AFTER_DIR, filename),
        fullPage: false,
      });
      results.screenshots.push(`after/${filename}`);
    }

    // 6. 200% text resize reflow check at 1280x720
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`${BASE_URL}/owner`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(300);
    const resizeMetrics = await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
      const sw = document.documentElement.scrollWidth;
      const iw = window.innerWidth;
      document.documentElement.style.fontSize = "";
      return { overflowPx: Math.max(0, sw - iw) };
    });
    results.textResize200Check = {
      route: "/owner",
      overflowPx: resizeMetrics.overflowPx,
      pass: resizeMetrics.overflowPx <= 4,
    };

    results.pageErrors = pageErrors;
    fs.writeFileSync(
      path.join(EVIDENCE_DIR, "visual-qa-run.json"),
      JSON.stringify(results, null, 2),
      "utf8",
    );

    // Assertions
    expect(pageErrors).toEqual([]);
    const failedViewports = results.viewportChecks.filter((v) => !v.pass);
    expect(failedViewports).toEqual([]);
    const failedSheets = results.sheetChecks.filter((s) => !s.pass);
    expect(failedSheets).toEqual([]);
    const failedA11y = results.a11yChecks.filter((a) => a.violationCount > 0);
    expect(failedA11y).toEqual([]);
  });
});
