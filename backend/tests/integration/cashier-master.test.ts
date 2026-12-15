import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { app } from "../../src/app.js";
import { hashSecret } from "../../src/utils/password.js";

const ADMIN_DB_URL =
  process.env.TEST_ADMIN_DATABASE_URL ??
  "postgresql://bibeksah@localhost:5432/cafe_pos_phase1_test";

async function reqJson(
  baseUrl: string,
  path: string,
  opts: { method?: string; cookie?: string; body?: unknown } = {},
) {
  const res = await fetch(`${baseUrl}/api/v1${path}`, {
    method: opts.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(opts.cookie ? { Cookie: opts.cookie } : {}),
    },
    ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = { raw: text };
  }
  return {
    status: res.status,
    json,
    cookies: res.headers.getSetCookie?.().join("; ") ?? "",
  };
}

describe("ChiyaPOS BREZZA-CASHIER-MASTER-001: Cashier Dashboard, Register & Security", () => {
  let adminPool: pg.Pool;
  let server: ReturnType<typeof app.listen>;
  let baseUrl = "";

  let tenantId = "";
  let outletAId = "";
  let outletBId = "";
  let cashierCookie = "";
  let shiftId = "";

  before(async () => {
    adminPool = new pg.Pool({ connectionString: ADMIN_DB_URL });
    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        if (addr && typeof addr === "object") {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });

    const adminPrisma = new PrismaClient({ adapter: new PrismaPg(adminPool) });
    const passwordHash = await hashSecret("TestPass123!");
    const pinHash = await hashSecret("1234");
    const suf = Date.now().toString().slice(-6);

    const tenant = await adminPrisma.tenant.create({
      data: {
        slug: `cashier-test-${suf}`,
        name: "Cashier Test Cafe",
        planId: "pro",
        status: "active",
      },
    });
    tenantId = tenant.tenantId;

    const outletA = await adminPrisma.outlet.create({
      data: {
        slug: `cash-out-a-${suf}`,
        tenantId,
        name: "Counter Outlet A",
        vatRateBp: 1300,
      },
    });
    outletAId = outletA.outletId;

    const outletB = await adminPrisma.outlet.create({
      data: {
        slug: `cash-out-b-${suf}`,
        tenantId,
        name: "Other Outlet B",
        vatRateBp: 1300,
      },
    });
    outletBId = outletB.outletId;

    const cashierEmail = `cashier-m-${suf}@test.local`;
    await adminPrisma.user.create({
      data: {
        slug: `cashier-m-${suf}`,
        tenantId,
        outletId: outletAId,
        name: "Cashier One",
        email: cashierEmail,
        role: "cashier",
        passwordHash,
        pinHash,
        isActive: true,
      },
    });

    await adminPrisma.$disconnect();

    const loginRes = await reqJson(baseUrl, "/auth/login", {
      method: "POST",
      body: { email: cashierEmail, password: "TestPass123!" },
    });
    assert.equal(loginRes.status, 200);
    cashierCookie = loginRes.cookies;
  });

  after(async () => {
    const adminPrisma = new PrismaClient({ adapter: new PrismaPg(adminPool) });
    await adminPrisma.tenant.deleteMany({ where: { tenantId } });
    await adminPrisma.$disconnect();
    await adminPool.end();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("enforces outlet isolation and restricts cashier from manager/admin endpoints", async () => {
    const okDash = await reqJson(baseUrl, `/cashier/dashboard?outletId=${outletAId}`, {
      cookie: cashierCookie,
    });
    assert.equal(okDash.status, 200);

    const forbiddenOutlet = await reqJson(
      baseUrl,
      `/cashier/dashboard?outletId=${outletBId}`,
      { cookie: cashierCookie },
    );
    assert.equal(forbiddenOutlet.status, 403);

    const forbiddenMgr = await reqJson(baseUrl, "/manager/dashboard", {
      cookie: cashierCookie,
    });
    assert.equal(forbiddenMgr.status, 403);

    const forbiddenAdmin = await reqJson(baseUrl, "/admin/overview", {
      cookie: cashierCookie,
    });
    assert.equal(forbiddenAdmin.status, 403);
  });

  it("opens shift, records cash-in/cash-out, reconciles expected cash, and exports PDF/XLSX", async () => {
    const openRes = await reqJson(baseUrl, "/shifts/open", {
      method: "POST",
      cookie: cashierCookie,
      body: { outletId: outletAId, openingFloatPaisa: "200000" }, // NPR 2,000
    });
    assert.equal(openRes.status, 201);
    const openData = openRes.json.data as { shiftId: string };
    shiftId = openData.shiftId;

    const dupOpen = await reqJson(baseUrl, "/shifts/open", {
      method: "POST",
      cookie: cashierCookie,
      body: { outletId: outletAId, openingFloatPaisa: "200000" },
    });
    assert.equal(dupOpen.status, 409);

    const cashInRes = await reqJson(baseUrl, `/shifts/${shiftId}/cash-movements`, {
      method: "POST",
      cookie: cashierCookie,
      body: { type: "cash_in", amountPaisa: "30000", reason: "Change float" }, // +300
    });
    assert.equal(cashInRes.status, 201);

    const cashOutRes = await reqJson(baseUrl, `/shifts/${shiftId}/cash-movements`, {
      method: "POST",
      cookie: cashierCookie,
      body: { type: "cash_out", amountPaisa: "20000", reason: "Ice purchase" }, // -200
    });
    assert.equal(cashOutRes.status, 201);

    const dashRes = await reqJson(baseUrl, "/cashier/dashboard", {
      cookie: cashierCookie,
    });
    assert.equal(dashRes.status, 200);
    const dashData = dashRes.json.data as { kpis: { expectedCashPaisa: string } };
    assert.equal(dashData.kpis.expectedCashPaisa, "210000"); // 2000 + 300 - 200 = NPR 2,100

    const regRes = await reqJson(baseUrl, "/cashier/register", {
      cookie: cashierCookie,
    });
    assert.equal(regRes.status, 200);

    const pdfRes = await fetch(`${baseUrl}/api/v1/cashier/export/shift.pdf`, {
      headers: { Cookie: cashierCookie },
    });
    assert.equal(pdfRes.status, 200);
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert.ok(pdfBuf.subarray(0, 5).toString("utf8").startsWith("%PDF-"));

    const xlsxRes = await fetch(`${baseUrl}/api/v1/cashier/export/shift.xlsx`, {
      headers: { Cookie: cashierCookie },
    });
    assert.equal(xlsxRes.status, 200);
    const xlsxBuf = Buffer.from(await xlsxRes.arrayBuffer());
    assert.equal(xlsxBuf.subarray(0, 2).toString("utf8"), "PK");
  });
});
