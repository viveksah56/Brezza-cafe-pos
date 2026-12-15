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

describe("ChiyaPOS BREZZA-INVENTORY-STAFF-MASTER-001: Inventory Staff, Ledger, Purchasing & Documents", () => {
  let adminPool: pg.Pool;
  let server: ReturnType<typeof app.listen>;
  let baseUrl = "";

  let tenantId = "";
  let outletAId = "";
  let outletBId = "";
  let ownerCookie = "";
  let invCookie = "";
  let ingredientId = "";
  let supplierId = "";
  let poId = "";
  let poLineId = "";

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

    const adapter = new PrismaPg(adminPool);
    const prisma = new PrismaClient({ adapter });
    const suffix = Date.now().toString(36);
    const passwordHash = await hashSecret("TestPass123!");

    try {
      const tenant = await prisma.tenant.create({
        data: {
          slug: `inv-staff-${suffix}`,
          name: `Inventory Café ${suffix}`,
          planId: "pro",
          status: "active",
        },
      });
      tenantId = tenant.tenantId;

      const outletA = await prisma.outlet.create({
        data: {
          tenantId,
          slug: `inv-outlet-a-${suffix}`,
          name: "Thamel Main",
          vatRateBp: 1300,
          serviceChargeBp: 0,
          timezone: "Asia/Kathmandu",
        },
      });
      outletAId = outletA.outletId;

      const outletB = await prisma.outlet.create({
        data: {
          tenantId,
          slug: `inv-outlet-b-${suffix}`,
          name: "Patan Branch",
          vatRateBp: 1300,
          serviceChargeBp: 0,
          timezone: "Asia/Kathmandu",
        },
      });
      outletBId = outletB.outletId;

      const ownerEmail = `owner-inv-${suffix}@example.test`;
      await prisma.user.create({
        data: {
          tenantId,
          slug: `owner-inv-${suffix}`,
          name: "Owner Inventory",
          email: ownerEmail,
          role: "owner",
          passwordHash,
          isActive: true,
        },
      });

      const invEmail = `inv-staff-${suffix}@example.test`;
      await prisma.user.create({
        data: {
          tenantId,
          slug: `inv-staff-u-${suffix}`,
          name: "Inventory Manager",
          email: invEmail,
          role: "inventory_manager",
          outletId: outletAId,
          passwordHash,
          isActive: true,
        },
      });

      const ing = await prisma.ingredient.create({
        data: {
          tenantId,
          code: `BEANS_${suffix.toUpperCase()}`,
          nameEn: "Arabica Beans",
          dimension: "mass",
          baseUnit: "g",
          reorderThresholdMilli: 2000n,
          isActive: true,
        },
      });
      ingredientId = ing.ingredientId;

      const sup = await prisma.supplier.create({
        data: {
          tenantId,
          code: `SUP_${suffix.toUpperCase()}`,
          name: "Himalayan Roasters",
          phone: "+977-9800000010",
          isActive: true,
        },
      });
      supplierId = sup.supplierId;

      const ownerLogin = await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: ownerEmail, password: "TestPass123!" },
      });
      assert.equal(ownerLogin.status, 200);
      ownerCookie = ownerLogin.cookies;

      const invLogin = await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: invEmail, password: "TestPass123!" },
      });
      assert.equal(invLogin.status, 200);
      invCookie = invLogin.cookies;
    } finally {
      await prisma.$disconnect();
    }
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await adminPool.end();
  });

  it("enforces dashboard cost visibility and outlet scope for inventory_manager vs owner", async () => {
    const invSummary = await reqJson(baseUrl, "/inventory/dashboard/summary", {
      cookie: invCookie,
    });
    assert.equal(invSummary.status, 200);
    const invData = invSummary.json.data as {
      canViewCost: boolean;
      kpis: Record<string, unknown>;
    };
    assert.equal(invData.canViewCost, false);
    assert.equal(invData.kpis.totalValuationPaisa, undefined);

    const ownerSummary = await reqJson(baseUrl, "/inventory/dashboard/summary", {
      cookie: ownerCookie,
    });
    assert.equal(ownerSummary.status, 200);
    const ownerData = ownerSummary.json.data as {
      canViewCost: boolean;
      kpis: Record<string, unknown>;
    };
    assert.equal(ownerData.canViewCost, true);
    assert.ok(ownerData.kpis.totalValuationPaisa !== undefined);
  });

  it("records opening stock idempotently, prevents duplicates, and blocks cross-outlet writes", async () => {
    const crossOutlet = await reqJson(baseUrl, "/inventory/opening-stock", {
      method: "POST",
      cookie: invCookie,
      body: {
        outletId: outletBId,
        ingredientId,
        quantityMilli: "5000",
        unitCostPaisaPerUnit: "100000",
        idempotencyKey: "open-cross-001",
      },
    });
    assert.equal(crossOutlet.status, 403);

    const open1 = await reqJson(baseUrl, "/inventory/opening-stock", {
      method: "POST",
      cookie: invCookie,
      body: {
        outletId: outletAId,
        ingredientId,
        quantityMilli: "5000",
        unitCostPaisaPerUnit: "100000",
        idempotencyKey: "open-outlet-a-001",
      },
    });
    assert.equal(open1.status, 201);

    const replay = await reqJson(baseUrl, "/inventory/opening-stock", {
      method: "POST",
      cookie: invCookie,
      body: {
        outletId: outletAId,
        ingredientId,
        quantityMilli: "5000",
        unitCostPaisaPerUnit: "100000",
        idempotencyKey: "open-outlet-a-001",
      },
    });
    assert.equal(replay.status, 200);
    assert.equal((replay.json.data as { idempotentReplay: boolean }).idempotentReplay, true);

    const duplicate = await reqJson(baseUrl, "/inventory/opening-stock", {
      method: "POST",
      cookie: invCookie,
      body: {
        outletId: outletAId,
        ingredientId,
        quantityMilli: "3000",
        unitCostPaisaPerUnit: "100000",
        idempotencyKey: "open-outlet-a-002",
      },
    });
    assert.equal(duplicate.status, 409);
  });

  it("creates PO, approves as owner, partially receives with idempotency, and exports GRN PDF & Excel workbook", async () => {
    const poRes = await reqJson(baseUrl, "/inventory/purchase-orders", {
      method: "POST",
      cookie: invCookie,
      body: {
        outletId: outletAId,
        supplierId,
        lines: [
          {
            ingredientId,
            orderedMilli: "10000",
            unitCostPaisa: "120000",
          },
        ],
      },
    });
    assert.equal(poRes.status, 201);
    const po = poRes.json.data as { poId: string };
    poId = po.poId;

    const listPoRes = await reqJson(baseUrl, "/inventory/purchase-orders", {
      cookie: invCookie,
    });
    assert.equal(listPoRes.status, 200);
    const poList = listPoRes.json.data as Array<{
      poId: string;
      lines: Array<{ poLineId: string }>;
    }>;
    const createdPo = poList.find((item) => item.poId === poId);
    assert.ok(createdPo && createdPo.lines.length > 0);
    poLineId = createdPo.lines[0]!.poLineId;

    const invApprove = await reqJson(
      baseUrl,
      `/inventory/purchase-orders/${poId}/approve`,
      { method: "POST", cookie: invCookie },
    );
    assert.equal(invApprove.status, 403);

    const ownerApprove = await reqJson(
      baseUrl,
      `/inventory/purchase-orders/${poId}/approve`,
      { method: "POST", cookie: ownerCookie },
    );
    assert.equal(ownerApprove.status, 200);

    const rec1 = await reqJson(
      baseUrl,
      `/inventory/purchase-orders/${poId}/receipts`,
      {
        method: "POST",
        cookie: invCookie,
        body: {
          idempotencyKey: "grn-part-001",
          lines: [{ poLineId, receivedMilli: "6000" }],
        },
      },
    );
    assert.equal(rec1.status, 201);

    const grnPdfRes = await fetch(
      `${baseUrl}/api/v1/inventory/purchase-orders/${poId}/grn.pdf`,
      { headers: { Cookie: invCookie } },
    );
    assert.equal(grnPdfRes.status, 200);
    assert.equal(grnPdfRes.headers.get("content-type"), "application/pdf");
    const pdfBuf = Buffer.from(await grnPdfRes.arrayBuffer());
    assert.ok(pdfBuf.subarray(0, 5).toString("utf8").startsWith("%PDF-"));

    const xlsxRes = await fetch(
      `${baseUrl}/api/v1/reports/inventory/export.xlsx`,
      { headers: { Cookie: invCookie } },
    );
    assert.equal(xlsxRes.status, 200);
    assert.ok(
      xlsxRes.headers
        .get("content-type")
        ?.includes("spreadsheetml.sheet"),
    );
    const xlsxBuf = Buffer.from(await xlsxRes.arrayBuffer());
    assert.equal(xlsxBuf.subarray(0, 2).toString("utf8"), "PK");

    const countsList = await reqJson(baseUrl, "/inventory/counts", {
      cookie: invCookie,
    });
    assert.equal(countsList.status, 200);

    const adjList = await reqJson(baseUrl, "/inventory/adjustments", {
      cookie: invCookie,
    });
    assert.equal(adjList.status, 200);

    const wasteList = await reqJson(baseUrl, "/inventory/waste", {
      cookie: invCookie,
    });
    assert.equal(wasteList.status, 200);
  });
});
