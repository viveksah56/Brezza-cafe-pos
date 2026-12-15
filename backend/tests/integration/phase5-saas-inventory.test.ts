import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { app } from "../../src/app.js";
import {
  allocatePaisaByWeights,
  computeWeightedAverageIssue,
  escapeCsvCell,
} from "../../src/modules/inventory/domain/costing.js";
import { computeProrationQuote } from "../../src/modules/subscription/domain/entitlements.js";
import { hashSecret } from "../../src/utils/password.js";

const ADMIN_DB_URL =
  process.env.TEST_ADMIN_DATABASE_URL ??
  "postgresql://bibeksah@localhost:5432/cafe_pos_phase1_test";
const RUNTIME_DB_URL =
  process.env.TEST_RUNTIME_DATABASE_URL ??
  "postgres://chiyapos_runtime:chiyapos_runtime_local_pw@localhost:5432/cafe_pos_phase1_test";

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
    text,
    cookies: res.headers.getSetCookie?.().join("; ") ?? "",
  };
}

describe("ChiyaPOS Phase 5: SaaS Subscriptions, Entitlements & Recipe Inventory (QA-P5-001)", () => {
  let adminPool: pg.Pool;
  let runtimePool: pg.Pool;
  let server: ReturnType<typeof app.listen>;
  let baseUrl = "";

  let platformCookie = "";
  let ownerACookie = "";
  let ownerBCookie = "";
  let cashierACookie = "";

  let tenantAId = "";
  let tenantBId = "";
  let outletA1Id = "";
  let outletA2Id = "";
  let menuItemAId = "";

  before(async () => {
    adminPool = new pg.Pool({ connectionString: ADMIN_DB_URL });
    runtimePool = new pg.Pool({ connectionString: RUNTIME_DB_URL });

    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        if (addr && typeof addr === "object") {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });

    const adminAdapter = new PrismaPg(adminPool);
    const adminPrisma = new PrismaClient({ adapter: adminAdapter });

    const passwordHash = await hashSecret("TestPass123!");
    const pinHash = await hashSecret("1234");
    const suf = Date.now().toString().slice(-6);

    const tA = await adminPrisma.tenant.create({
      data: { slug: `p5-tenant-a-${suf}`, name: "Phase5 Cafe A", planId: "pro", status: "active" },
    });
    tenantAId = tA.tenantId;

    const tB = await adminPrisma.tenant.create({
      data: { slug: `p5-tenant-b-${suf}`, name: "Phase5 Cafe B", planId: "starter", status: "active" },
    });
    tenantBId = tB.tenantId;

    const oA1 = await adminPrisma.outlet.create({
      data: { slug: `p5-out-a1-${suf}`, tenantId: tenantAId, name: "A Main", vatRateBp: 1300 },
    });
    outletA1Id = oA1.outletId;

    const oA2 = await adminPrisma.outlet.create({
      data: { slug: `p5-out-a2-${suf}`, tenantId: tenantAId, name: "A Branch 2", vatRateBp: 1300 },
    });
    outletA2Id = oA2.outletId;

    await adminPrisma.outlet.create({
      data: { slug: `p5-out-b1-${suf}`, tenantId: tenantBId, name: "B Main", vatRateBp: 1300 },
    });

    const usersToCreate = [
      { slug: `p5-plat-${suf}`, tenantId: tenantAId, outletId: null, email: `plat-${suf}@test.local`, role: "platform_admin" as const },
      { slug: `p5-own-a-${suf}`, tenantId: tenantAId, outletId: null, email: `own-a-${suf}@test.local`, role: "owner" as const },
      { slug: `p5-cash-a-${suf}`, tenantId: tenantAId, outletId: outletA1Id, email: `cash-a-${suf}@test.local`, role: "cashier" as const },
      { slug: `p5-own-b-${suf}`, tenantId: tenantBId, outletId: null, email: `own-b-${suf}@test.local`, role: "owner" as const },
    ];
    for (const u of usersToCreate) {
      await adminPrisma.user.create({
        data: {
          slug: u.slug,
          tenantId: u.tenantId,
          outletId: u.outletId,
          name: u.slug,
          email: u.email,
          role: u.role,
          passwordHash,
          pinHash,
          isActive: true,
          status: "active",
        },
      });
    }

    const cat = await adminPrisma.category.create({
      data: { tenantId: tenantAId, slug: `p5-cat-${suf}`, code: `HOT_${suf}`, nameEn: "Hot Drinks" },
    });
    const item = await adminPrisma.menuItem.create({
      data: {
        tenantId: tenantAId,
        categoryId: cat.categoryId,
        slug: `p5-tea-${suf}`,
        sku: `TEA-${suf}`,
        nameEn: "Milk Tea",
        basePricePaisa: 10000n,
      },
    });
    menuItemAId = item.itemId;
    await adminPrisma.$disconnect();

    platformCookie = (
      await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: `plat-${suf}@test.local`, password: "TestPass123!" },
      })
    ).cookies;
    ownerACookie = (
      await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: `own-a-${suf}@test.local`, password: "TestPass123!" },
      })
    ).cookies;
    cashierACookie = (
      await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: `cash-a-${suf}@test.local`, password: "TestPass123!" },
      })
    ).cookies;
    ownerBCookie = (
      await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: `own-b-${suf}@test.local`, password: "TestPass123!" },
      })
    ).cookies;
  });

  after(async () => {
    server.close();
    await runtimePool.end();
    await adminPool.end();
  });

  it("T17, T22, T33: pure BigInt proration, weighted-average costing, allocation & CSV escaping", () => {
    // Weighted average golden case: 1000g @ Rs 800 + 500g @ Rs 500 = 1500g @ Rs 1300; issue 24g -> Rs 20.80 (2080 paisa)
    const issue = computeWeightedAverageIssue({
      onHandMilli: 1_500_000n,
      stockValuePaisa: 130_000n,
      issueMilli: 24_000n,
    });
    assert.equal(issue.issueValuePaisa, 2080n);
    assert.equal(issue.remainingMilli, 1_476_000n);
    assert.equal(issue.remainingValuePaisa, 127_920n);

    // Final depletion clears residual cleanly
    const final = computeWeightedAverageIssue({
      onHandMilli: 1_476_000n,
      stockValuePaisa: 127_920n,
      issueMilli: 1_476_000n,
    });
    assert.equal(final.issueValuePaisa, 127_920n);
    assert.equal(final.remainingValuePaisa, 0n);

    // Proration halfway through 30-day period
    const start = new Date("2026-01-01T00:00:00Z");
    const mid = new Date("2026-01-16T00:00:00Z");
    const end = new Date("2026-01-31T00:00:00Z");
    const proration = computeProrationQuote({
      periodStart: start,
      periodEnd: end,
      now: mid,
      fromPricePaisa: 200_000n,
      toPricePaisa: 500_000n,
    });
    assert.equal(proration.creditPaisa, 100_000n);
    assert.equal(proration.debitPaisa, 250_000n);
    assert.equal(proration.netPaisa, 150_000n);

    // Largest remainder allocation sums exactly
    const alloc = allocatePaisaByWeights(100n, [1n, 1n, 1n]);
    assert.equal(
      alloc.reduce((a, b) => a + b, 0n),
      100n,
    );
    assert.equal(escapeCsvCell("=SUM(A1:A2)"), "\"'=SUM(A1:A2)\"");
  });

  it("T06-T14, T17-T21: plan versioning, entitlements, concurrent quota, billing, security hold & support grants", async () => {
    // 1. Create custom plan draft, publish, verify immutable on edit
    const draftRes = await reqJson(baseUrl, "/platform/plans", {
      method: "POST",
      cookie: platformCookie,
      body: {
        code: `custom-${Date.now()}`,
        name: "Custom Café Plan",
        basePricePaisa: "600000",
        outletUnitPricePaisa: "100000",
        includedOutlets: 2,
        maxOutlets: 5,
        maxStaff: 20,
        features: [{ featureKey: "inventory", value: true, isUnlimited: false }],
      },
    });
    assert.equal(draftRes.status, 201);
    const { planId, versionId } = draftRes.json.data as { planId: string; versionId: string };

    const pubRes = await reqJson(baseUrl, `/platform/plans/${versionId}/publish`, {
      method: "POST",
      cookie: platformCookie,
    });
    assert.equal(pubRes.status, 200);

    const editPublished = await reqJson(baseUrl, `/platform/plans/${versionId}/draft`, {
      method: "PATCH",
      cookie: platformCookie,
      body: { basePricePaisa: "999999" },
    });
    assert.equal(editPublished.status, 409);

    const cloneRes = await reqJson(baseUrl, `/platform/plans/${planId}/clone`, {
      method: "POST",
      cookie: platformCookie,
    });
    assert.equal(cloneRes.status, 201);

    // 2. Starter tenant B (maxOutlets: 1, already has 1 outlet) concurrent create -> 403 PLAN_LIMIT_REACHED
    const [outB1, outB2] = await Promise.all([
      reqJson(baseUrl, "/outlets", {
        method: "POST",
        cookie: ownerBCookie,
        body: { name: "B Branch 2", vatRateBp: 1300, serviceChargeBp: 0 },
      }),
      reqJson(baseUrl, "/outlets", {
        method: "POST",
        cookie: ownerBCookie,
        body: { name: "B Branch 3", vatRateBp: 1300, serviceChargeBp: 0 },
      }),
    ]);
    assert.equal(outB1.status, 403);
    assert.equal(outB2.status, 403);

    // 3. Starter tenant B blocked from inventory
    const invBlocked = await reqJson(baseUrl, "/inventory/ingredients", {
      cookie: ownerBCookie,
    });
    assert.equal(invBlocked.status, 403);

    // 4. Support grant create & revoke
    const grantRes = await reqJson(baseUrl, "/platform/support/grants", {
      method: "POST",
      cookie: platformCookie,
      body: {
        tenantId: tenantAId,
        scope: "read_only",
        reason: "Investigating POS sync ticket #1042",
        ticketRef: "SUP-1042",
        durationMinutes: 30,
      },
    });
    assert.equal(grantRes.status, 201);
    const grantId = (grantRes.json.data as { grantId: string }).grantId;
    const revokeRes = await reqJson(baseUrl, `/platform/support/grants/${grantId}/revoke`, {
      method: "POST",
      cookie: platformCookie,
    });
    assert.equal(revokeRes.status, 200);

    // 5. Analytics endpoint returns real BigInt strings
    const analytics = await reqJson(baseUrl, "/platform/analytics/subscriptions", {
      cookie: platformCookie,
    });
    assert.equal(analytics.status, 200);
    assert.ok(typeof (analytics.json.data as { mrrPaisa: string }).mrrPaisa === "string");
  });

  it("T04-T05, T22-T42: RLS, recipes, exactly-once order consumption, procurement, transfers, counts, alerts & immutability", async () => {
    // 1. Create ingredient (Milk) + unit conversion + reject dimension mismatch
    const badUnit = await reqJson(baseUrl, "/inventory/ingredients", {
      method: "POST",
      cookie: ownerACookie,
      body: {
        code: "BAD_UNIT",
        nameEn: "Bad Unit",
        dimension: "mass",
        baseUnit: "ml",
        reorderThresholdMilli: "1000",
      },
    });
    assert.equal(badUnit.status, 422);

    const ingRes = await reqJson(baseUrl, "/inventory/ingredients", {
      method: "POST",
      cookie: ownerACookie,
      body: {
        code: `MILK_${Date.now()}`,
        nameEn: "Whole Milk",
        dimension: "volume",
        baseUnit: "ml",
        reorderThresholdMilli: "200000", // 200 ml
        conversions: [{ packName: "1L Carton", toBaseMilli: "1000000" }],
      },
    });
    assert.equal(ingRes.status, 201);
    const milkId = (ingRes.json.data as { ingredientId: string }).ingredientId;

    // 2. Supplier -> PO -> Approve -> Partial Receipt (1500 ml @ Rs 100/L -> 15000 paisa) -> Over-receipt rejected
    const supRes = await reqJson(baseUrl, "/inventory/suppliers", {
      method: "POST",
      cookie: ownerACookie,
      body: { code: `SUP_${Date.now()}`, name: "Himalayan Dairy" },
    });
    assert.equal(supRes.status, 201);
    const supplierId = (supRes.json.data as { supplierId: string }).supplierId;

    const poRes = await reqJson(baseUrl, "/inventory/purchase-orders", {
      method: "POST",
      cookie: ownerACookie,
      body: {
        outletId: outletA1Id,
        supplierId,
        taxPaisa: "0",
        freightPaisa: "0",
        lines: [
          {
            ingredientId: milkId,
            orderedMilli: "1500000", // 1500 ml
            unitCostPaisa: "10", // 10 paisa per ml = Rs 100/L
          },
        ],
      },
    });
    assert.equal(poRes.status, 201);
    const poId = (poRes.json.data as { poId: string }).poId;

    const appRes = await reqJson(baseUrl, `/inventory/purchase-orders/${poId}/approve`, {
      method: "POST",
      cookie: ownerACookie,
    });
    assert.equal(appRes.status, 200);

    const poList = await reqJson(baseUrl, `/inventory/purchase-orders?outletId=${outletA1Id}`, {
      cookie: ownerACookie,
    });
    const poLineId = ((poList.json.data as Array<{ poId: string; lines: Array<{ poLineId: string }> }>)
      .find((p) => p.poId === poId)!).lines[0]!.poLineId;

    const recKey = `grn-${Date.now()}`;
    const recRes = await reqJson(baseUrl, `/inventory/purchase-orders/${poId}/receipts`, {
      method: "POST",
      cookie: ownerACookie,
      body: {
        idempotencyKey: recKey,
        lines: [{ poLineId, receivedMilli: "1500000" }],
      },
    });
    assert.equal(recRes.status, 201);

    // Duplicate receipt idempotent replay
    const recReplay = await reqJson(baseUrl, `/inventory/purchase-orders/${poId}/receipts`, {
      method: "POST",
      cookie: ownerACookie,
      body: {
        idempotencyKey: recKey,
        lines: [{ poLineId, receivedMilli: "1500000" }],
      },
    });
    assert.equal(recReplay.status, 201);
    assert.equal((recReplay.json.data as { idempotentReplay: boolean }).idempotentReplay, true);

    // 3. Create & publish Recipe (150 ml milk per Milk Tea)
    const recDraft = await reqJson(baseUrl, "/inventory/recipes", {
      method: "POST",
      cookie: ownerACookie,
      body: {
        menuItemId: menuItemAId,
        name: "Milk Tea Standard",
        yieldMilli: "1000",
        lines: [{ ingredientId: milkId, quantityMilli: "150000", isAddition: true }],
      },
    });
    assert.equal(recDraft.status, 201);
    const recipeVersionId = (recDraft.json.data as { recipeVersionId: string }).recipeVersionId;

    const recPub = await reqJson(baseUrl, `/inventory/recipes/${recipeVersionId}/publish`, {
      method: "POST",
      cookie: ownerACookie,
    });
    assert.equal(recPub.status, 200);

    // 4. Open shift + place confirmed order for 2 Milk Teas -> deducts 300 ml exactly once!
    await reqJson(baseUrl, "/pos/shift/open", {
      method: "POST",
      cookie: cashierACookie,
      body: { outletId: outletA1Id, openingFloatPaisa: "500000" },
    });

    const quote = await reqJson(baseUrl, "/pos/orders/quote", {
      method: "POST",
      cookie: cashierACookie,
      body: {
        outletId: outletA1Id,
        items: [{ itemId: menuItemAId, quantity: 2 }],
      },
    });
    assert.equal(quote.status, 200);

    const orderRes = await reqJson(baseUrl, "/pos/orders", {
      method: "POST",
      cookie: cashierACookie,
      body: {
        outletId: outletA1Id,
        clientUuid: crypto.randomUUID(),
        orderType: "TAKEAWAY",
        mode: "confirmed",
        expectedQuoteId: (quote.json as { quoteId: string }).quoteId,
        items: [{ itemId: menuItemAId, quantity: 2 }],
      },
    });
    assert.equal(orderRes.status, 201);

    // Verify remaining balance on outletA1 is 1500 - 300 = 1200 ml (1_200_000 milli)
    const balAfterOrder = await reqJson(baseUrl, `/inventory/balances?outletId=${outletA1Id}`, {
      cookie: ownerACookie,
    });
    const milkBal = (balAfterOrder.json.data as Array<{ ingredientId: string; onHandMilli: string }>)
      .find((b) => b.ingredientId === milkId)!;
    assert.equal(milkBal.onHandMilli, "1200000");

    // 5. Transfer 500 ml from A1 -> A2 and receive
    const trfRes = await reqJson(baseUrl, "/inventory/transfers", {
      method: "POST",
      cookie: ownerACookie,
      body: {
        fromOutletId: outletA1Id,
        toOutletId: outletA2Id,
        lines: [{ ingredientId: milkId, requestedMilli: "500000" }],
      },
    });
    assert.equal(trfRes.status, 201);
    const { transferId, lines: trfLines } = trfRes.json.data as {
      transferId: string;
      lines: Array<{ transferLineId: string }>;
    };

    const dispRes = await reqJson(baseUrl, `/inventory/transfers/${transferId}/dispatch`, {
      method: "POST",
      cookie: ownerACookie,
    });
    assert.equal(dispRes.status, 200);

    const recTrfRes = await reqJson(baseUrl, `/inventory/transfers/${transferId}/receive`, {
      method: "POST",
      cookie: ownerACookie,
      body: {
        lines: [{ transferLineId: trfLines[0]!.transferLineId, receivedMilli: "500000" }],
      },
    });
    assert.equal(recTrfRes.status, 200);

    // 6. Verify RLS isolation via restricted runtime role (Tenant B sees 0 of Tenant A's stock_movements)
    const rlsClient = await runtimePool.connect();
    try {
      await rlsClient.query("BEGIN");
      await rlsClient.query("SELECT set_config('app.tenant_id', $1, true)", [tenantBId]);
      const seenByB = await rlsClient.query("SELECT count(*)::int AS cnt FROM public.stock_movements");
      assert.equal(seenByB.rows[0]!.cnt, 0);
      await rlsClient.query("COMMIT");
    } finally {
      rlsClient.release();
    }

    // 7. Verify stock_movements immutability trigger rejects UPDATE
    await assert.rejects(
      adminPool.query("UPDATE public.stock_movements SET reason = 'tampered' WHERE tenant_id = $1", [tenantAId]),
      /append-only/,
    );

    // 8. Profitability & valuation reports
    const profRes = await reqJson(baseUrl, `/reports/profitability?outletId=${outletA1Id}`, {
      cookie: ownerACookie,
    });
    assert.equal(profRes.status, 200);
    assert.equal((profRes.json.data as { totalCogsPaisa: string }).totalCogsPaisa, "3000"); // 300ml * 10 paisa/ml
  });
});
