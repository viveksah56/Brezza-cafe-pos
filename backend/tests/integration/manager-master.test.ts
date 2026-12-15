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

describe("ChiyaPOS BREZZA-MANAGER-MASTER-001: Manager & Branch Manager Workspace", () => {
  let adminPool: pg.Pool;
  let server: ReturnType<typeof app.listen>;
  let baseUrl = "";

  let tenantId = "";
  let outletAId = "";
  let outletBId = "";
  let branchManagerCookie = "";
  let cashierCookie = "";
  let validExpenseSlug = "";
  let overLimitExpenseSlug = "";
  let selfCreatedExpenseSlug = "";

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
        slug: `mgr-test-${suf}`,
        name: "Manager Test Cafe",
        planId: "pro",
        status: "active",
      },
    });
    tenantId = tenant.tenantId;

    const outletA = await adminPrisma.outlet.create({
      data: {
        slug: `mgr-out-a-${suf}`,
        tenantId,
        name: "Branch A",
        vatRateBp: 1300,
      },
    });
    outletAId = outletA.outletId;

    const outletB = await adminPrisma.outlet.create({
      data: {
        slug: `mgr-out-b-${suf}`,
        tenantId,
        name: "Branch B",
        vatRateBp: 1300,
      },
    });
    outletBId = outletB.outletId;

    const mgrEmail = `bm-${suf}@test.local`;
    const cashierEmail = `cashier-${suf}@test.local`;

    const mgrUser = await adminPrisma.user.create({
      data: {
        slug: `bm-${suf}`,
        tenantId,
        outletId: outletAId,
        name: "Branch Manager A",
        email: mgrEmail,
        role: "branch_manager",
        passwordHash,
        pinHash,
        isActive: true,
      },
    });

    const cashierUser = await adminPrisma.user.create({
      data: {
        slug: `cashier-${suf}`,
        tenantId,
        outletId: outletAId,
        name: "Cashier A",
        email: cashierEmail,
        role: "cashier",
        passwordHash,
        pinHash,
        isActive: true,
      },
    });

    const expCat = await adminPrisma.expenseCategory.create({
      data: {
        tenantId,
        name: `Supplies-${suf}`,
      },
    });

    const validExp = await adminPrisma.expense.create({
      data: {
        slug: `exp-valid-${suf}`,
        tenantId,
        outletId: outletAId,
        categoryId: expCat.categoryId,
        description: "Milk & Tea Leaves",
        amountPaisa: 250_000n, // NPR 2,500 (within NPR 5,000 limit)
        expenseDate: new Date(),
        status: "draft",
        createdById: cashierUser.userId,
      },
    });
    validExpenseSlug = validExp.slug;

    const overExp = await adminPrisma.expense.create({
      data: {
        slug: `exp-over-${suf}`,
        tenantId,
        outletId: outletAId,
        categoryId: expCat.categoryId,
        description: "Espresso Machine Overhaul",
        amountPaisa: 1_500_000n, // NPR 15,000 (exceeds NPR 5,000 limit)
        expenseDate: new Date(),
        status: "draft",
        createdById: cashierUser.userId,
      },
    });
    overLimitExpenseSlug = overExp.slug;

    const selfExp = await adminPrisma.expense.create({
      data: {
        slug: `exp-self-${suf}`,
        tenantId,
        outletId: outletAId,
        categoryId: expCat.categoryId,
        description: "Manager Self Expense",
        amountPaisa: 100_000n,
        expenseDate: new Date(),
        status: "draft",
        createdById: mgrUser.userId,
      },
    });
    selfCreatedExpenseSlug = selfExp.slug;

    await adminPrisma.$disconnect();

    const mgrLogin = await reqJson(baseUrl, "/auth/login", {
      method: "POST",
      body: { email: mgrEmail, password: "TestPass123!" },
    });
    assert.equal(mgrLogin.status, 200);
    branchManagerCookie = mgrLogin.cookies;

    const cashierLogin = await reqJson(baseUrl, "/auth/login", {
      method: "POST",
      body: { email: cashierEmail, password: "TestPass123!" },
    });
    assert.equal(cashierLogin.status, 200);
    cashierCookie = cashierLogin.cookies;
  });

  after(async () => {
    const adminPrisma = new PrismaClient({ adapter: new PrismaPg(adminPool) });
    await adminPrisma.tenant.deleteMany({ where: { tenantId } });
    await adminPrisma.$disconnect();
    await adminPool.end();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("scopes branch manager to assigned outlet and blocks unassigned outlet", async () => {
    const okOutlets = await reqJson(baseUrl, "/manager/outlets", {
      cookie: branchManagerCookie,
    });
    assert.equal(okOutlets.status, 200);
    const outlets = okOutlets.json.data as Array<{ outletId: string }>;
    assert.equal(outlets.length, 1);
    assert.equal(outlets[0]?.outletId, outletAId);

    const okDash = await reqJson(baseUrl, `/manager/dashboard?outletId=${outletAId}`, {
      cookie: branchManagerCookie,
    });
    assert.equal(okDash.status, 200);

    const forbiddenDash = await reqJson(
      baseUrl,
      `/manager/dashboard?outletId=${outletBId}`,
      { cookie: branchManagerCookie },
    );
    assert.equal(forbiddenDash.status, 403);

    const forbiddenCashier = await reqJson(baseUrl, "/manager/dashboard", {
      cookie: cashierCookie,
    });
    assert.equal(forbiddenCashier.status, 403);

    const forbiddenAdmin = await reqJson(baseUrl, "/admin/overview", {
      cookie: branchManagerCookie,
    });
    assert.equal(forbiddenAdmin.status, 403);
  });

  it("enforces self-approval prevention, approval limits, and duplicate prevention", async () => {
    const listRes = await reqJson(baseUrl, "/manager/approvals?status=pending", {
      cookie: branchManagerCookie,
    });
    assert.equal(listRes.status, 200);

    const selfRes = await reqJson(
      baseUrl,
      `/manager/approvals/expense/${selfCreatedExpenseSlug}/decision`,
      {
        method: "POST",
        cookie: branchManagerCookie,
        body: { decision: "approve" },
      },
    );
    assert.equal(selfRes.status, 403);

    const overRes = await reqJson(
      baseUrl,
      `/manager/approvals/expense/${overLimitExpenseSlug}/decision`,
      {
        method: "POST",
        cookie: branchManagerCookie,
        body: { decision: "approve" },
      },
    );
    assert.equal(overRes.status, 403);

    const okRes = await reqJson(
      baseUrl,
      `/manager/approvals/expense/${validExpenseSlug}/decision`,
      {
        method: "POST",
        cookie: branchManagerCookie,
        body: { decision: "approve", reason: "Verified supplier receipt" },
      },
    );
    assert.equal(okRes.status, 200);

    const dupRes = await reqJson(
      baseUrl,
      `/manager/approvals/expense/${validExpenseSlug}/decision`,
      {
        method: "POST",
        cookie: branchManagerCookie,
        body: { decision: "approve" },
      },
    );
    assert.equal(dupRes.status, 409);
  });

  it("exports daily operations summary in PDF and XLSX", async () => {
    const pdfRes = await fetch(`${baseUrl}/api/v1/manager/export/operations.pdf`, {
      headers: { Cookie: branchManagerCookie },
    });
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get("content-type"), "application/pdf");
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert.ok(pdfBuf.subarray(0, 5).toString("utf8").startsWith("%PDF-"));

    const xlsxRes = await fetch(`${baseUrl}/api/v1/manager/export/operations.xlsx`, {
      headers: { Cookie: branchManagerCookie },
    });
    assert.equal(xlsxRes.status, 200);
    const xlsxBuf = Buffer.from(await xlsxRes.arrayBuffer());
    assert.equal(xlsxBuf.subarray(0, 2).toString("utf8"), "PK");
  });
});
