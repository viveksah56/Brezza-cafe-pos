import assert from "node:assert/strict";
import crypto from "node:crypto";
import { after, before, describe, it } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { app } from "../../src/app.js";
import {
  adToBs,
  bsToAd,
  formatBigIntPaisaToNpr,
  getKathmanduDayBounds,
  getNepalFiscalYear,
} from "../../src/modules/localization/nepal-calendar.service.js";
import { normalizeNepalPhone } from "../../src/modules/customer/services/customer.service.js";
import { hashSecret } from "../../src/utils/password.js";

const ADMIN_DB_URL =
  process.env.TEST_ADMIN_DATABASE_URL ??
  "postgresql://bibeksah@localhost:5432/cafe_pos_phase1_test";
const RUNTIME_DB_URL =
  process.env.DATABASE_URL ??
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
    setCookie: res.headers.getSetCookie(),
  };
}

describe("ChiyaPOS Phase 6: Offline Sync, CRM, Loyalty, Udharo & Nepal Localization (QA-P6-001)", () => {
  let adminPool: pg.Pool;
  let adminPrisma: PrismaClient;
  let runtimePool: pg.Pool;
  let server: ReturnType<typeof app.listen>;
  let baseUrl = "";

  let tenantId = "";
  let outletId = "";
  let ownerUserId = "";
  let deviceId = "";
  let menuItemId = "";
  let ownerCookie = "";

  before(async () => {
    adminPool = new pg.Pool({ connectionString: ADMIN_DB_URL });
    adminPrisma = new PrismaClient({ adapter: new PrismaPg(adminPool) });
    runtimePool = new pg.Pool({ connectionString: RUNTIME_DB_URL });

    const runId = Date.now().toString(36);
    const pwHash = await hashSecret("TestPass123!");

    const tenant = await adminPrisma.tenant.create({
      data: {
        slug: `p6-tenant-${runId}`,
        name: "Phase 6 Test Cafe",
        planId: "pro",
        status: "active",
      },
    });
    tenantId = tenant.tenantId;

    const outlet = await adminPrisma.outlet.create({
      data: {
        tenantId,
        slug: `p6-outlet-${runId}`,
        name: "Thamel Flagship",
        vatRateBp: 1300,
        serviceChargeBp: 0,
      },
    });
    outletId = outlet.outletId;

    const ownerRole = await adminPrisma.role.create({
      data: { tenantId, slug: `p6-owner-role-${runId}`, key: "owner", name: "owner", permissions: [] },
    });

    const owner = await adminPrisma.user.create({
      data: {
        tenantId,
        slug: `p6-owner-${runId}`,
        name: "Phase 6 Owner",
        email: `p6-owner-${runId}@test.local`,
        passwordHash: pwHash,
        roleId: ownerRole.roleId,
        role: "owner",
        isActive: true,
      },
    });
    ownerUserId = owner.userId;

    const device = await adminPrisma.device.create({
      data: {
        tenantId,
        outletId,
        slug: `p6-dev-${runId}`,
        name: "Counter Web",
        platform: "web",
      },
    });
    deviceId = device.deviceId;

    const cat = await adminPrisma.category.create({
      data: { tenantId, slug: `p6-cat-${runId}`, code: `CAT-${runId}`, nameEn: "Chiya" },
    });

    const item = await adminPrisma.menuItem.create({
      data: {
        tenantId,
        categoryId: cat.categoryId,
        slug: `p6-item-${runId}`,
        sku: `P6-${runId}`,
        nameEn: "Matka Chiya",
        basePricePaisa: 12000n,
        isAvailable: true,
      },
    });
    menuItemId = item.itemId;

    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === "string") throw new Error("Failed to bind server");
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const login = await reqJson(baseUrl, "/auth/login", {
      method: "POST",
      body: { email: `p6-owner-${runId}@test.local`, password: "TestPass123!" },
    });
    assert.equal(login.status, 200);
    ownerCookie = login.setCookie.map((c) => c.split(";")[0]).join("; ");
  });

  after(async () => {
    if (server) server.close();
    if (tenantId) {
      await adminPrisma.tenant.delete({ where: { tenantId } }).catch(() => {});
    }
    await adminPrisma.$disconnect();
    await adminPool.end();
    await runtimePool.end();
  });

  it("NEP-002/003/004/006: AD/BS round-trip, fiscal year, Kathmandu day bounds, and BigInt NPR > MAX_SAFE_INTEGER", () => {
    const bs = adToBs("2026-12-07");
    assert.equal(bs.year, 2083);
    assert.equal(bs.month, 8);
    assert.equal(bs.day, 22);
    assert.equal(bsToAd(2083, 8, 22), "2026-12-07");
    assert.throws(() => bsToAd(2069, 1, 1));
    assert.throws(() => bsToAd(2083, 13, 1));

    // Shrawan 1, 2083 BS === 2026-07-17 AD
    assert.equal(getNepalFiscalYear("2026-07-16"), "2082/83");
    assert.equal(getNepalFiscalYear("2026-07-17"), "2083/84");

    const bounds = getKathmanduDayBounds(new Date("2026-12-07T04:00:00.000Z"));
    assert.equal(bounds.businessDateAd, "2026-12-07");
    assert.equal(bounds.endUtc.getTime() - bounds.startUtc.getTime(), 86_400_000);

    // BigInt > Number.MAX_SAFE_INTEGER (900719925474099512 paisa)
    const bigFormatted = formatBigIntPaisaToNpr(900719925474099512n);
    assert.ok(bigFormatted.startsWith("NPR "));
    assert.ok(bigFormatted.endsWith(".12"));

    assert.equal(normalizeNepalPhone("9841000000"), "+9779841000000");
    assert.equal(normalizeNepalPhone("+977-1-4412345"), "+97714412345");
  });

  it("SYNC-001..011: enforces FORCE RLS, lease issuance, bootstrap, push idempotency, digest/price conflict & resolution", async () => {
    // Direct runtime query without app.tenant_id returns 0 rows
    const unscoped = await runtimePool.query("SELECT count(*)::int AS cnt FROM public.customers");
    assert.equal(unscoped.rows[0].cnt, 0);

    const leaseRes = await reqJson(baseUrl, `/sync/devices/${deviceId}/offline-lease`, {
      method: "POST",
      cookie: ownerCookie,
      body: { outletId, catalogVersion: "v1", durationHours: 8 },
    });
    assert.equal(leaseRes.status, 201);
    const leaseId = (leaseRes.json.data as { leaseId: string }).leaseId;

    const boot = await reqJson(baseUrl, `/sync/bootstrap?outletId=${outletId}`, {
      cookie: ownerCookie,
    });
    assert.equal(boot.status, 200);

    const eventId = crypto.randomUUID();
    const clientOrderUuid = crypto.randomUUID();
    const baseEvent = {
      eventId,
      clientOrderUuid,
      deviceId,
      sequence: "1",
      type: "offline_order_checkout",
      protocolVersion: 1,
      occurredAt: new Date().toISOString(),
      leaseId,
      catalogVersion: "v1",
      pricingVersion: "v2",
      payload: {
        orderType: "takeaway",
        outletId,
        localOrderNumber: "0001",
        items: [
          {
            itemId: menuItemId,
            quantity: 2,
            unitPricePaisa: "12000",
            nameEn: "Matka Chiya",
          },
        ],
        subtotalPaisa: "24000",
        taxPaisa: "3120",
        totalPaisa: "27120",
        cashTenderedPaisa: "30000",
        changeDuePaisa: "2880",
      },
    };

    const push1 = await reqJson(baseUrl, "/sync/push", {
      method: "POST",
      cookie: ownerCookie,
      body: { events: [baseEvent] },
    });
    assert.equal(push1.status, 200);
    const r1 = (push1.json.data as { results: Array<{ outcome: string; serverOrderId?: string }> }).results[0]!;
    assert.equal(r1.outcome, "applied");
    assert.ok(r1.serverOrderId);

    // Replay same eventId + digest -> duplicate
    const push2 = await reqJson(baseUrl, "/sync/push", {
      method: "POST",
      cookie: ownerCookie,
      body: { events: [baseEvent] },
    });
    const r2 = (push2.json.data as { results: Array<{ outcome: string; serverOrderId?: string }> }).results[0]!;
    assert.equal(r2.outcome, "duplicate");
    assert.equal(r2.serverOrderId, r1.serverOrderId);

    // Same eventId with tampered payload -> conflict (DIGEST_MISMATCH)
    const tampered = {
      ...baseEvent,
      payload: { ...baseEvent.payload, totalPaisa: "99999" },
    };
    const push3 = await reqJson(baseUrl, "/sync/push", {
      method: "POST",
      cookie: ownerCookie,
      body: { events: [tampered] },
    });
    const r3 = (push3.json.data as { results: Array<{ outcome: string; code?: string; conflictId?: string }> }).results[0]!;
    assert.equal(r3.outcome, "conflict");
    assert.equal(r3.code, "DIGEST_MISMATCH");

    // Price mismatch event -> conflict (PRICE_MISMATCH) + resolution
    const priceMismatch = {
      ...baseEvent,
      eventId: crypto.randomUUID(),
      clientOrderUuid: crypto.randomUUID(),
      sequence: "2",
      payload: {
        ...baseEvent.payload,
        localOrderNumber: "0002",
        subtotalPaisa: "10000",
        totalPaisa: "11300",
      },
    };
    const push4 = await reqJson(baseUrl, "/sync/push", {
      method: "POST",
      cookie: ownerCookie,
      body: { events: [priceMismatch] },
    });
    const r4 = (push4.json.data as { results: Array<{ outcome: string; code?: string; conflictId?: string }> }).results[0]!;
    assert.equal(r4.outcome, "conflict");
    assert.equal(r4.code, "PRICE_MISMATCH");

    const resolveRes = await reqJson(baseUrl, `/sync/conflicts/${r4.conflictId}/resolve`, {
      method: "POST",
      cookie: ownerCookie,
      body: { status: "approved_compensating", note: "Approved variance by manager" },
    });
    assert.equal(resolveRes.status, 200);

    const pullRes = await reqJson(baseUrl, "/sync/pull?since=0", { cookie: ownerCookie });
    assert.equal(pullRes.status, 200);
    assert.ok((pullRes.json.data as { changes: unknown[] }).changes.length >= 1);
  });

  it("CRM-001..008: customer profile, consent, loyalty earn/redeem/duplicate protection, and Udharo credit limit & FIFO repayment", async () => {
    const custRes = await reqJson(baseUrl, "/customers", {
      method: "POST",
      cookie: ownerCookie,
      body: { name: "Sita Gurung", phone: "9841112233" },
    });
    assert.equal(custRes.status, 201);
    const customerId = (custRes.json.data as { customerId: string }).customerId;

    // Loyalty earn + duplicate check + redeem overspend guard
    const earn1 = await reqJson(baseUrl, `/loyalty/customers/${customerId}/earn`, {
      method: "POST",
      cookie: ownerCookie,
      body: { eligibleSpendPaisa: "50000", operationKey: `earn-${ownerUserId}-1` },
    });
    assert.equal(earn1.status, 201);
    assert.equal((earn1.json.data as { pointsAwarded: string }).pointsAwarded, "50");

    const earnDup = await reqJson(baseUrl, `/loyalty/customers/${customerId}/earn`, {
      method: "POST",
      cookie: ownerCookie,
      body: { eligibleSpendPaisa: "50000", operationKey: `earn-${ownerUserId}-1` },
    });
    assert.equal((earnDup.json.data as { duplicate: boolean }).duplicate, true);

    const overspend = await reqJson(baseUrl, `/loyalty/customers/${customerId}/redeem`, {
      method: "POST",
      cookie: ownerCookie,
      body: { points: 999, orderRef: "ORD-1", operationKey: `redeem-${ownerUserId}-fail` },
    });
    assert.equal(overspend.status, 409);

    // Udharo credit limit + atomic charge + FIFO repayment + overpayment guard
    const policyRes = await reqJson(baseUrl, `/customers/${customerId}/credit-policy`, {
      method: "PATCH",
      cookie: ownerCookie,
      body: { creditLimitPaisa: "100000", reason: "Regular patron" },
    });
    assert.equal(policyRes.status, 200);

    const ch1 = await reqJson(baseUrl, `/customers/${customerId}/credit-charges`, {
      method: "POST",
      cookie: ownerCookie,
      body: { outletId, amountPaisa: "60000", operationKey: `ch-${ownerUserId}-1` },
    });
    assert.equal(ch1.status, 201);

    const chLimitErr = await reqJson(baseUrl, `/customers/${customerId}/credit-charges`, {
      method: "POST",
      cookie: ownerCookie,
      body: { outletId, amountPaisa: "50000", operationKey: `ch-${ownerUserId}-2` },
    });
    assert.equal(chLimitErr.status, 409);

    const rep1 = await reqJson(baseUrl, `/customers/${customerId}/credit-repayments`, {
      method: "POST",
      cookie: ownerCookie,
      body: {
        outletId,
        amountPaisa: "25000",
        operationKey: `rep-${ownerUserId}-1`,
        paymentMethod: "cash",
      },
    });
    assert.equal(rep1.status, 201);
    assert.equal((rep1.json.data as { outstandingPaisa: string }).outstandingPaisa, "35000");

    const overpay = await reqJson(baseUrl, `/customers/${customerId}/credit-repayments`, {
      method: "POST",
      cookie: ownerCookie,
      body: {
        outletId,
        amountPaisa: "50000",
        operationKey: `rep-${ownerUserId}-over`,
        paymentMethod: "cash",
      },
    });
    assert.equal(overpay.status, 409);
  });
});
