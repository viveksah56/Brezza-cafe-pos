import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { ROUTE_MATRIX, type RouteMatrixEntry } from "../configuration/route-matrix";
import {
  REPRESENTATIVE_VIEWPORTS,
  VIEWPORT_MATRIX,
} from "../configuration/viewport-matrix";
import { loginAsSeededUser } from "../fixtures/auth.fixture";

interface AuditRecord {
  routeId: string;
  pattern: string;
  testUrl: string;
  role: string;
  browser: string;
  viewport: string;
  width: number;
  height: number;
  overflow: boolean;
  axeViolations: number;
  axeViolationIds: string[];
  consoleErrors: string[];
  screenshot: string;
  status: "PASSED" | "FAILED";
}

const ARTIFACT_ROOT = path.resolve(
  process.cwd(),
  "../docs/ui-audit/artifacts/before",
);
const RESULTS_JSON = path.resolve(
  process.cwd(),
  "../docs/ui-audit/route-audit-results.json",
);

const collectedResults: AuditRecord[] = [];

async function auditRoute(
  page: import("@playwright/test").Page,
  route: RouteMatrixEntry,
  role: string,
  browserName: string,
  viewport: { name: string; width: number; height: number },
  captureScreenshot: boolean,
) {
  const consoleErrors: string[] = [];
  const onConsole = (msg: import("@playwright/test").ConsoleMessage) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  };
  page.on("console", onConsole);

  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.goto(route.testUrl, { waitUntil: "networkidle" }).catch(() =>
    page.goto(route.testUrl, { waitUntil: "domcontentloaded" }),
  );
  await page.waitForTimeout(350);

  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth > root.clientWidth + 1;
  });

  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();

  const screenshotDir = path.join(
    ARTIFACT_ROOT,
    route.module,
    route.id,
    role,
    viewport.name,
  );
  let screenshotPath = "";
  if (captureScreenshot) {
    fs.mkdirSync(screenshotDir, { recursive: true });
    screenshotPath = path.join(screenshotDir, "page.png");
    await page.screenshot({ path: screenshotPath, fullPage: false });
  }

  page.off("console", onConsole);

  const record: AuditRecord = {
    routeId: route.id,
    pattern: route.pattern,
    testUrl: route.testUrl,
    role,
    browser: browserName,
    viewport: viewport.name,
    width: viewport.width,
    height: viewport.height,
    overflow,
    axeViolations: axe.violations.length,
    axeViolationIds: axe.violations.map((v) => `${v.id}(${v.nodes.length})`),
    consoleErrors,
    screenshot: screenshotPath,
    status: !overflow && axe.violations.length === 0 ? "PASSED" : "FAILED",
  };
  collectedResults.push(record);

  expect(overflow, `Horizontal overflow on ${route.testUrl} @ ${viewport.name}`).toBe(
    false,
  );
}

test.describe("UI-AUDIT-001 Route-by-Route Browser Audit", () => {
  test.afterAll(() => {
    fs.mkdirSync(path.dirname(RESULTS_JSON), { recursive: true });
    const existing = fs.existsSync(RESULTS_JSON)
      ? (JSON.parse(fs.readFileSync(RESULTS_JSON, "utf8")) as AuditRecord[])
      : [];
    const merged = [...existing, ...collectedResults];
    fs.writeFileSync(RESULTS_JSON, JSON.stringify(merged, null, 2));
  });

  test("Public routes across all 14 viewports (Chromium) / representative (other)", async ({
    page,
    browserName,
  }) => {
    test.setTimeout(180_000);
    const publicRoutes = ROUTE_MATRIX.filter((r) => r.roleGroup === "public");
    const viewports =
      browserName === "chromium" ? VIEWPORT_MATRIX : REPRESENTATIVE_VIEWPORTS;

    for (const route of publicRoutes) {
      for (const vp of viewports) {
        const shouldSnap =
          browserName === "chromium" &&
          (vp.name === "small-mobile" ||
            vp.name === "tablet-portrait" ||
            vp.name === "pos-terminal");
        await auditRoute(page, route, "public", browserName, vp, shouldSnap);
      }
    }
  });

  test("Owner workspace routes across representative & full Chromium viewports", async ({
    page,
    browserName,
  }) => {
    test.setTimeout(180_000);
    await loginAsSeededUser(page, "owner@gmail.com", "password");
    const ownerRoutes = ROUTE_MATRIX.filter((r) => r.roleGroup === "owner");
    const viewports =
      browserName === "chromium" ? REPRESENTATIVE_VIEWPORTS : [VIEWPORT_MATRIX[9]];

    for (const route of ownerRoutes) {
      for (const vp of viewports) {
        const shouldSnap =
          browserName === "chromium" &&
          (vp.name === "small-mobile" || vp.name === "pos-terminal");
        await auditRoute(page, route, "owner", browserName, vp, shouldSnap);
      }
    }
  });

  test("Platform Admin routes across representative viewports", async ({
    page,
    browserName,
  }) => {
    test.setTimeout(180_000);
    await loginAsSeededUser(page, "platformadmin@gmail.com", "password");
    const adminRoutes = ROUTE_MATRIX.filter(
      (r) => r.roleGroup === "platform_admin",
    );
    const viewports =
      browserName === "chromium" ? REPRESENTATIVE_VIEWPORTS : [VIEWPORT_MATRIX[9]];

    for (const route of adminRoutes) {
      for (const vp of viewports) {
        const shouldSnap =
          browserName === "chromium" &&
          (vp.name === "small-mobile" || vp.name === "pos-terminal");
        await auditRoute(
          page,
          route,
          "platform_admin",
          browserName,
          vp,
          shouldSnap,
        );
      }
    }
  });
});
