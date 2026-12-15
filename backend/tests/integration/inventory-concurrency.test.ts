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
  return { status: res.status, json, cookies: res.headers.getSetCookie?.().join("; ") ?? "" };
}

describe("ChiyaPOS BREZZA-INVENTORY-FINAL-REMEDIATION-001: Concurrency & Ledger Reconciliation", () => {
  let adminPool: pg.Pool;
  let server: ReturnType<typeof app.listen>;
  let baseUrl = "";
  let tenantId = "";
  let outletId = "";
  let ownerCookie = "";
  let invCookie = "";
  let ingredientId = "";
  let supplierId = "";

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

    const prisma = new PrismaClient({ adapter: new PrismaPg(adminPool) });
    const suffix = Date.now().toString(36);
    const passwordHash = await hashSecret("TestPass123!");

    try {
      const tenant = await prisma.tenant.create({
        data: {
          slug: `inv-conc-${suffix}`,
          name: `Concurrency Café ${suffix}`,
          planId: "pro",
          status: "active",
        },
      });
      tenantId = tenant.tenantId;

      const outlet = await prisma.outlet.create({
        data: {
          tenantId,
          slug: `conc-out-${suffix}`,
          name: "Main Outlet",
          vatRateBp: 1300,
          timezone: "Asia/Kathmandu",
        },
      });
      outletId = outlet.outletId;

      const ownerEmail = `owner-conc-${suffix}@example.test`;
      await prisma.user.create({
        data: {
          tenantId,
          slug: `owner-conc-${suffix}`,
          name: "Owner Conc",
          email: ownerEmail,
          role: "owner",
          passwordHash,
          isActive: true,
        },
      });

      const invEmail = `inv-conc-${suffix}@example.test`;
      await prisma.user.create({
        data: {
          tenantId,
          slug: `inv-conc-u-${suffix}`,
          name: "Inv Conc",
          email: invEmail,
          role: "inventory_manager",
          outletId,
          passwordHash,
          isActive: true,
        },
      });

      const ing = await prisma.ingredient.create({
        data: {
          tenantId,
          code: `CONC_BEANS_${suffix.toUpperCase()}`,
          nameEn: "Espresso Beans",
          dimension: "mass",
          baseUnit: "g",
          reorderThresholdMilli: 1000n,
          isActive: true,
        },
      });
      ingredientId = ing.ingredientId;

      const sup = await prisma.supplier.create({
        data: {
          tenantId,
          code: `CONC_SUP_${suffix.toUpperCase()}`,
          name: "Roaster Co",
          isActive: true,
        },
      });
      supplierId = sup.supplierId;

      const oLogin = await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: ownerEmail, password: "TestPass123!" },
      });
      assert.equal(oLogin.status, 200);
      ownerCookie = oLogin.cookies;

      const iLogin = await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: invEmail, password: "TestPass123!" },
      });
      assert.equal(iLogin.status, 200);
      invCookie = iLogin.cookies;
    } finally {
      await prisma.$disconnect();
    }
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await adminPool.end();
  });

  it("prevents duplicate opening stock under concurrent requests", async () => {
    const [r1, r2] = await Promise.all([
      reqJson(baseUrl, "/inventory/opening-stock", {
        method: "POST",
        cookie: invCookie,
        body: {
          outletId,
          ingredientId,
          quantityMilli: "1000000",
          unitCostPaisaPerUnit: "1000",
          idempotencyKey: "conc-open-1",
        },
      }),
      reqJson(baseUrl, "/inventory/opening-stock", {
        method: "POST",
        cookie: invCookie,
        body: {
          outletId,
          ingredientId,
          quantityMilli: "1000000",
          unitCostPaisaPerUnit: "1000",
          idempotencyKey: "conc-open-2",
        },
      }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 409]);
  });

  it("prevents over-receiving under concurrent GRN submissions and reconciles ledger", async () => {
    const poRes = await reqJson(baseUrl, "/inventory/purchase-orders", {
      method: "POST",
      cookie: invCookie,
      body: {
        outletId,
        supplierId,
        lines: [{ ingredientId, orderedMilli: "500000", unitCostPaisa: "1000" }],
      },
    });
    assert.equal(poRes.status, 201);
    const poId = (poRes.json.data as { poId: string }).poId;

    const appRes = await reqJson(baseUrl, `/inventory/purchase-orders/${poId}/approve`, {
      method: "POST",
      cookie: ownerCookie,
    });
    assert.equal(appRes.status, 200);

    const listRes = await reqJson(baseUrl, "/inventory/purchase-orders", { cookie: invCookie });
    const po = (listRes.json.data as Array<{ poId: string; lines: Array<{ poLineId: string }> }>).find(
      (p) => p.poId === poId,
    )!;
    const poLineId = po.lines[0]!.poLineId;

    // Two concurrent requests each trying to receive 300,000 of 500,000
    const [g1, g2] = await Promise.all([
      reqJson(baseUrl, `/inventory/purchase-orders/${poId}/receipts`, {
        method: "POST",
        cookie: invCookie,
        body: {
          idempotencyKey: "conc-grn-1",
          lines: [{ poLineId, receivedMilli: "300000" }],
        },
      }),
      reqJson(baseUrl, `/inventory/purchase-orders/${poId}/receipts`, {
        method: "POST",
        cookie: invCookie,
        body: {
          idempotencyKey: "conc-grn-2",
          lines: [{ poLineId, receivedMilli: "300000" }],
        },
      }),
    ]);

    const grnStatuses = [g1.status, g2.status].sort((a, b) => a - b);
    assert.equal(grnStatuses[0], 201);
    assert.ok(grnStatuses[1] === 409 || grnStatuses[1] === 422);

    // Concurrent duplicate wastage with same idempotencyKey -> only 1 deduction
    const [w1, w2] = await Promise.all([
      reqJson(baseUrl, "/inventory/waste", {
        method: "POST",
        cookie: invCookie,
        body: {
          outletId,
          ingredientId,
          quantityMilli: "50000",
          wasteKind: "raw_spoilage",
          reason: "Spilled beans",
          idempotencyKey: "conc-waste-same-key",
        },
      }),
      reqJson(baseUrl, "/inventory/waste", {
        method: "POST",
        cookie: invCookie,
        body: {
          outletId,
          ingredientId,
          quantityMilli: "50000",
          wasteKind: "raw_spoilage",
          reason: "Spilled beans",
          idempotencyKey: "conc-waste-same-key",
        },
      }),
    ]);
    assert.ok([200, 201].includes(w1.status));
    assert.ok([200, 201].includes(w2.status));

    // Reconcile stock_movements sum === stock_balances.on_hand_milli (1,000,000 + 300,000 - 50,000 = 1,250,000)
    const ledgerRes = await adminPool.query<{ sum_milli: string }>(
      `SELECT COALESCE(SUM(quantity_delta_milli), 0)::text AS sum_milli
       FROM public.stock_movements
       WHERE tenant_id = $1::uuid AND outlet_id = $2::uuid AND ingredient_id = $3::uuid`,
      [tenantId, outletId, ingredientId],
    );
    const balRes = await adminPool.query<{ on_hand_milli: string }>(
      `SELECT on_hand_milli::text AS on_hand_milli
       FROM public.stock_balances
       WHERE tenant_id = $1::uuid AND outlet_id = $2::uuid AND ingredient_id = $3::uuid`,
      [tenantId, outletId, ingredientId],
    );
    assert.equal(ledgerRes.rows[0]!.sum_milli, "1250000");
    assert.equal(balRes.rows[0]!.on_hand_milli, "1250000");
  });
});
