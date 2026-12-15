import "../../src/config/env.js";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { after, before, describe, it } from "node:test";
import pg from "pg";
import {
  decryptMerchantSecrets,
  encryptMerchantSecrets,
} from "@/lib/crypto/merchant-secrets.js";
import {
  paisaToRupeeStringExact,
  signEsewaPayload,
  verifyEsewaSignatureConstantTime,
} from "@/modules/payment/providers/esewa/esewa.adapter.js";
import { sanitizeCsvCell } from "@/modules/report/report.service.js";
import { hashSecret } from "@/utils/password.js";

const TEST_DB_URL =
  process.env.DATABASE_URL ??
  "postgres://chiyapos_runtime:chiyapos_runtime_local_pw@localhost:5432/cafe_pos_phase1_test";
const ADMIN_DB_URL =
  process.env.DATABASE_MIGRATE_URL ??
  "postgres://bibeksah@localhost:5432/cafe_pos_phase1_test";

process.env.DATABASE_URL = TEST_DB_URL;

let server: ReturnType<typeof import("express").application.listen>;
let baseUrl = "";
let adminPool: pg.Pool;

let tenantAId = "";
let tenantBId = "";
let outletA1Id = "";
let outletB1Id = "";
let tableA1Id = "";
let tableA2Id = "";
let ownerAToken = "";
let ownerBToken = "";
let cashierA1Token = "";
let itemId = "";

async function apiFetch(
  path: string,
  options?: {
    method?: string;
    token?: string;
    headers?: Record<string, string>;
    body?: unknown;
  },
) {
  const res = await fetch(`${baseUrl}/api/v1${path}`, {
    method: options?.method ?? "GET",
    headers: {
      ...(options?.body !== undefined ? { "content-type": "application/json" } : {}),
      ...(options?.token ? { authorization: `Bearer ${options.token}` } : {}),
      ...(options?.headers ?? {}),
    },
    ...(options?.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { status: res.status, body };
}

describe("ChiyaPOS Phase 3: Payments, Splits, Refunds, Shifts, KOT, Receipts & Reports (QA-P3-001)", () => {
  before(async () => {
    adminPool = new pg.Pool({ connectionString: ADMIN_DB_URL });
    await adminPool.query(
      "TRUNCATE TABLE public.print_jobs, public.receipts, public.kitchen_ticket_lines, public.kitchen_tickets, public.cash_movements, public.cash_registers, public.payment_jobs, public.reconciliation_items, public.reconciliation_runs, public.refund_allocations, public.refunds, public.payment_events, public.payment_allocations, public.payments, public.payment_attempts, public.payment_intents, public.bill_line_allocations, public.bills, public.merchant_gateway_configs, public.idempotency_records, public.order_sequences, public.order_item_modifiers, public.order_items, public.price_quotes, public.outlet_pricing_configs, public.item_modifier_groups, public.modifiers, public.modifier_groups, public.item_outlet_overrides, public.item_variants, public.menu_items, public.categories, public.rate_limit_buckets, public.audit_alerts, public.audit_seals, public.audit_rules, public.audit_logs, public.refresh_tokens, public.cafe_orders, public.shifts, public.cafe_tables, public.devices, public.users, public.roles, public.outlets, public.subscription_payments, public.support_cases, public.tenants RESTART IDENTITY CASCADE",
    );

    const pwHash = await hashSecret("Pass@12345!");
    const pinHash = await hashSecret("1234");

    const tA = await adminPool.query<{ tenantId: string }>(
      `INSERT INTO public.tenants ("tenantId", slug, name, plan_id, status, updated_at)
       VALUES (gen_random_uuid(), 'p3-cafe-a', 'Phase3 Cafe A', 'pro', 'active', NOW())
       RETURNING "tenantId"`,
    );
    tenantAId = tA.rows[0]!.tenantId;

    const tB = await adminPool.query<{ tenantId: string }>(
      `INSERT INTO public.tenants ("tenantId", slug, name, plan_id, status, updated_at)
       VALUES (gen_random_uuid(), 'p3-cafe-b', 'Phase3 Cafe B', 'pro', 'active', NOW())
       RETURNING "tenantId"`,
    );
    tenantBId = tB.rows[0]!.tenantId;

    const oA1 = await adminPool.query<{ outletId: string }>(
      `INSERT INTO public.outlets ("outletId", slug, tenant_id, name, vat_rate_bp, service_charge_bp, updated_at)
       VALUES (gen_random_uuid(), 'p3-out-a1', $1, 'A1 Flagship', 1300, 0, NOW())
       RETURNING "outletId"`,
      [tenantAId],
    );
    outletA1Id = oA1.rows[0]!.outletId;

    const oB1 = await adminPool.query<{ outletId: string }>(
      `INSERT INTO public.outlets ("outletId", slug, tenant_id, name, vat_rate_bp, service_charge_bp, updated_at)
       VALUES (gen_random_uuid(), 'p3-out-b1', $1, 'B1 Main', 1300, 0, NOW())
       RETURNING "outletId"`,
      [tenantBId],
    );
    outletB1Id = oB1.rows[0]!.outletId;

    const tbl1 = await adminPool.query<{ table_id: string }>(
      `INSERT INTO public.cafe_tables (table_id, slug, tenant_id, outlet_id, name, capacity, status)
       VALUES (gen_random_uuid(), 'p3-tbl-1', $1, $2, 'Patio 1', 4, 'available')
       RETURNING table_id`,
      [tenantAId, outletA1Id],
    );
    tableA1Id = tbl1.rows[0]!.table_id;

    const tbl2 = await adminPool.query<{ table_id: string }>(
      `INSERT INTO public.cafe_tables (table_id, slug, tenant_id, outlet_id, name, capacity, status)
       VALUES (gen_random_uuid(), 'p3-tbl-2', $1, $2, 'Patio 2', 4, 'available')
       RETURNING table_id`,
      [tenantAId, outletA1Id],
    );
    tableA2Id = tbl2.rows[0]!.table_id;

    await adminPool.query(
      `INSERT INTO public.users ("userId", slug, tenant_id, outlet_id, name, email, role, password_hash, pin_hash, is_active, is_verified, status, updated_at)
       VALUES
         (gen_random_uuid(), 'p3-own-a', $1, NULL, 'Owner A', 'p3ownera@test.local', 'owner', $4, $5, true, true, 'active', NOW()),
         (gen_random_uuid(), 'p3-cash-a1', $1, $2, 'Cashier A1', 'p3casha1@test.local', 'cashier', $4, $5, true, true, 'active', NOW()),
         (gen_random_uuid(), 'p3-own-b', $3, NULL, 'Owner B', 'p3ownerb@test.local', 'owner', $4, $5, true, true, 'active', NOW())`,
      [tenantAId, outletA1Id, tenantBId, pwHash, pinHash],
    );

    const { app } = await import("@/app.js");
    server = app.listen(0);
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const login = async (email: string) => {
      const res = await apiFetch("/auth/login", {
        method: "POST",
        body: { email, password: "Pass@12345!" },
      });
      assert.equal(res.status, 200);
      return (res.body as { data: { accessToken: string } }).data.accessToken;
    };

    ownerAToken = await login("p3ownera@test.local");
    cashierA1Token = await login("p3casha1@test.local");
    ownerBToken = await login("p3ownerb@test.local");

    const catRes = await apiFetch("/menu/categories", {
      method: "POST",
      token: ownerAToken,
      body: { code: "HOT", nameEn: "Hot Drinks", sortOrder: 1 },
    });
    assert.equal(catRes.status, 201);
    const catId = (catRes.body as { data: { categoryId: string } }).data.categoryId;

    const itemRes = await apiFetch("/menu/items", {
      method: "POST",
      token: ownerAToken,
      body: {
        categoryId: catId,
        sku: "P3-FW",
        nameEn: "Flat White",
        nameNe: "फ्ल्याट ह्वाइट",
        basePricePaisa: "10000",
        taxCategory: "taxable",
      },
    });
    assert.equal(itemRes.status, 201);
    itemId = (itemRes.body as { data: { itemId: string } }).data.itemId;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await adminPool.end();
  });

  it("T07, T08, T34, T43: verifies AES-256-GCM secret AAD isolation, eSewa HMAC & exact decimal conversion, and CSV injection protection", () => {
    const enc = encryptMerchantSecrets(
      { secretKey: "super-secret-khalti-key" },
      {
        tenantId: tenantAId,
        configId: "cfg-1",
        provider: "khalti",
        environment: "sandbox",
        secretVersion: 1,
      },
    );
    const dec = decryptMerchantSecrets(enc, {
      tenantId: tenantAId,
      configId: "cfg-1",
      provider: "khalti",
      environment: "sandbox",
      secretVersion: 1,
    });
    assert.equal(dec.secretKey, "super-secret-khalti-key");
    // Cross-tenant AAD mismatch must fail
    assert.throws(() =>
      decryptMerchantSecrets(enc, {
        tenantId: tenantBId,
        configId: "cfg-1",
        provider: "khalti",
        environment: "sandbox",
        secretVersion: 1,
      }),
    );

    // eSewa exact paisa -> rupee string + HMAC verification
    assert.equal(paisaToRupeeStringExact(11300n), "113");
    assert.equal(paisaToRupeeStringExact(12550n), "125.50");
    const msg = "total_amount=113,transaction_uuid=tx-1,product_code=EPAYTEST";
    const sig = signEsewaPayload(msg, "8gBm/:&EnhH.1/q");
    assert.equal(verifyEsewaSignatureConstantTime(msg, sig, "8gBm/:&EnhH.1/q"), true);
    assert.equal(verifyEsewaSignatureConstantTime(msg, sig, "wrong-secret"), false);

    // CSV formula injection sanitization
    assert.equal(sanitizeCsvCell("=CMD()"), `"'=CMD()"`);
    assert.equal(sanitizeCsvCell("+SUM(A1)"), `"'+SUM(A1)"`);
  });

  it("T05, T07, T09, T32, T35: enforces merchant config isolation, write-only secrets, and blocks unqualified/external providers", async () => {
    const cfgRes = await apiFetch("/payment-configs", {
      method: "POST",
      token: ownerAToken,
      body: {
        provider: "khalti",
        environment: "sandbox",
        alias: "Cafe A Khalti",
        secrets: { secretKey: "live_secret_1234567890" },
        identifierToMask: "live_secret_1234567890",
      },
    });
    assert.equal(cfgRes.status, 201);
    const cfgBody = JSON.stringify(cfgRes.body);
    assert.equal(cfgBody.includes("live_secret_1234567890"), false);

    // Tenant B cannot see Tenant A's config
    const listB = await apiFetch("/payment-configs", { token: ownerBToken });
    assert.equal(listB.status, 200);
    assert.equal((listB.body as { data: unknown[] }).data.length, 0);

    // Fonepay cannot be activated when BLOCKED_EXTERNAL
    const fonepayCfg = await apiFetch("/payment-configs", {
      method: "POST",
      token: ownerAToken,
      body: { provider: "fonepay", environment: "sandbox", alias: "Fonepay" },
    });
    assert.equal(fonepayCfg.status, 201);
    const fpId = (fonepayCfg.body as { data: { configId: string } }).data.configId;
    const actFp = await apiFetch(`/payment-configs/${fpId}/activate`, {
      method: "POST",
      token: ownerAToken,
      body: { active: true },
    });
    assert.equal(actFp.status, 403);
  });

  it("T10-T12, T21-T28, T36, T38-T40, T43: verifies shift open/movements/close, split bills, cash/manual card settlement, refunds, KOT, tables, receipts & reports", async () => {
    // 1. Open shift for cashier
    const shiftRes = await apiFetch("/shifts/open", {
      method: "POST",
      token: cashierA1Token,
      body: { outletId: outletA1Id, openingFloatPaisa: "50000" },
    });
    assert.equal(shiftRes.status, 201);
    const shiftId = (shiftRes.body as { data: { shiftId: string } }).data.shiftId;

    // 2. Create dine-in order (1 x 10000 + 13% VAT = 11300 paisa)
    const ordRes = await apiFetch("/pos/orders", {
      method: "POST",
      token: cashierA1Token,
      body: {
        outletId: outletA1Id,
        tableId: tableA1Id,
        orderType: "dine_in",
        items: [{ itemId, quantity: 1 }],
      },
    });
    assert.equal(ordRes.status, 201);
    const orderId = (ordRes.body as { data: { orderId: string } }).data.orderId;

    // 3. KOT generation (idempotent per order revision)
    const kot1 = await apiFetch(`/kitchen/orders/${orderId}/tickets`, {
      method: "POST",
      token: cashierA1Token,
    });
    assert.equal(kot1.status, 201);
    const kot2 = await apiFetch(`/kitchen/orders/${orderId}/tickets`, {
      method: "POST",
      token: cashierA1Token,
    });
    assert.equal(kot2.status, 201);
    assert.equal(
      (kot1.body as { data: { ticketId: string } }).data.ticketId,
      (kot2.body as { data: { ticketId: string } }).data.ticketId,
    );

    // 4. Table transfer from tableA1 -> tableA2
    const xfer = await apiFetch(`/tables/${tableA1Id}/transfer`, {
      method: "POST",
      token: cashierA1Token,
      body: { targetTableId: tableA2Id },
    });
    assert.equal(xfer.status, 200);

    // 5. Split bill into 2 equal parts (5650 + 5650 = 11300)
    const splitRes = await apiFetch(`/orders/${orderId}/bills/split`, {
      method: "POST",
      token: cashierA1Token,
      body: { splitType: "equal", parts: 2 },
    });
    assert.equal(splitRes.status, 200);
    const bills = (splitRes.body as { data: Array<{ billId: string; totalPaisa: string }> }).data;
    assert.equal(bills.length, 2);
    assert.equal(BigInt(bills[0]!.totalPaisa) + BigInt(bills[1]!.totalPaisa), 11300n);

    // 6. Cash tender on Bill 1 with insufficient cash rejected (422)
    const shortCash = await apiFetch(`/bills/${bills[0]!.billId}/payment-intents`, {
      method: "POST",
      token: cashierA1Token,
      body: {
        provider: "cash",
        amountPaisa: bills[0]!.totalPaisa,
        tenderedPaisa: "1000",
      },
    });
    assert.equal(shortCash.status, 422);

    // 7. Cash tender on Bill 1 with exact idempotency replay
    const cashIdem = crypto.randomUUID();
    const cash1 = await apiFetch(`/bills/${bills[0]!.billId}/payment-intents`, {
      method: "POST",
      token: cashierA1Token,
      headers: { "Idempotency-Key": cashIdem },
      body: {
        provider: "cash",
        amountPaisa: bills[0]!.totalPaisa,
        tenderedPaisa: "10000",
      },
    });
    assert.equal(cash1.status, 201);
    assert.equal(
      (cash1.body as { data: { payment: { changePaisa: string } } }).data.payment.changePaisa,
      (10000n - BigInt(bills[0]!.totalPaisa)).toString(),
    );

    const cashReplay = await apiFetch(`/bills/${bills[0]!.billId}/payment-intents`, {
      method: "POST",
      token: cashierA1Token,
      headers: { "Idempotency-Key": cashIdem },
      body: {
        provider: "cash",
        amountPaisa: bills[0]!.totalPaisa,
        tenderedPaisa: "10000",
      },
    });
    assert.equal(cashReplay.status, 200);
    const bill1PaymentId = (cash1.body as { data: { payment: { paymentId: string } } }).data.payment.paymentId;

    // 8. Manual card on Bill 2 (enable & activate manual_card first)
    const cardCfg = await apiFetch("/payment-configs", {
      method: "POST",
      token: ownerAToken,
      body: { provider: "manual_card", environment: "sandbox", alias: "POS Card" },
    });
    const cardCfgId = (cardCfg.body as { data: { configId: string } }).data.configId;
    await apiFetch(`/payment-configs/${cardCfgId}/test`, { method: "POST", token: ownerAToken });
    await apiFetch(`/payment-configs/${cardCfgId}/activate`, {
      method: "POST",
      token: ownerAToken,
      body: { active: true },
    });

    const cardPay = await apiFetch(`/bills/${bills[1]!.billId}/payment-intents`, {
      method: "POST",
      token: cashierA1Token,
      body: {
        provider: "manual_card",
        amountPaisa: bills[1]!.totalPaisa,
        manualRef: "TERM-REF-991",
      },
    });
    assert.equal(cardPay.status, 201);

    // Order is now completed & paid
    const paidOrder = await apiFetch(`/pos/orders/${orderId}`, { token: cashierA1Token });
    assert.equal((paidOrder.body as { data: { paymentStatus: string; lifecycleStatus: string } }).data.paymentStatus, "paid");
    assert.equal((paidOrder.body as { data: { lifecycleStatus: string } }).data.lifecycleStatus, "completed");

    // 9. Receipt + reprint
    const rcpt = await apiFetch(`/orders/${orderId}/receipt`, { token: cashierA1Token });
    assert.equal(rcpt.status, 200);
    const receiptId = (rcpt.body as { data: { receiptId: string } }).data.receiptId;
    const reprint = await apiFetch(`/receipts/${receiptId}/reprint`, {
      method: "POST",
      token: cashierA1Token,
      body: { format: "thermal_80mm", reason: "Customer copy" },
    });
    assert.equal(reprint.status, 200);
    assert.equal((reprint.body as { data: { reprintCount: number } }).data.reprintCount, 1);

    // 10. Refund request > payment amount rejected (422), valid partial cash refund approved
    const overRefund = await apiFetch(`/payments/${bill1PaymentId}/refunds`, {
      method: "POST",
      token: cashierA1Token,
      body: { amountPaisa: "99999", reason: "Too much" },
    });
    assert.equal(overRefund.status, 422);

    const refReq = await apiFetch(`/payments/${bill1PaymentId}/refunds`, {
      method: "POST",
      token: cashierA1Token,
      body: { amountPaisa: "1000", reason: "Spilled drink" },
    });
    assert.equal(refReq.status, 201);
    const refundId = (refReq.body as { data: { refundId: string } }).data.refundId;

    const refApp = await apiFetch(`/refunds/${refundId}/approve`, {
      method: "POST",
      token: ownerAToken,
      body: { decision: "approve", managerPin: "1234" },
    });
    assert.equal(refApp.status, 200);
    assert.equal((refApp.body as { data: { status: string } }).data.status, "succeeded");

    // 11. Shift cash movement + summary + close (50000 + 5650 - 1000 - 2000 safe_drop = 52650)
    const drop = await apiFetch(`/shifts/${shiftId}/cash-movements`, {
      method: "POST",
      token: cashierA1Token,
      body: { type: "safe_drop", amountPaisa: "2000", reason: "Midday drop" },
    });
    assert.equal(drop.status, 201);

    const closedShift = await apiFetch(`/shifts/${shiftId}/close`, {
      method: "POST",
      token: cashierA1Token,
      body: { countedCashPaisa: "52650" },
    });
    assert.equal(closedShift.status, 200);
    assert.equal((closedShift.body as { data: { expectedCashPaisa: string; variancePaisa: string } }).data.expectedCashPaisa, "52650");
    assert.equal((closedShift.body as { data: { variancePaisa: string } }).data.variancePaisa, "0");

    // 12. Reports match ledger
    const payRep = await apiFetch(`/reports/payments?outletId=${outletA1Id}`, {
      token: ownerAToken,
    });
    assert.equal(payRep.status, 200);
    assert.equal((payRep.body as { data: { totalCollectedPaisa: string; totalRefundedPaisa: string; netCollectedPaisa: string } }).data.totalCollectedPaisa, "11300");
    assert.equal((payRep.body as { data: { totalRefundedPaisa: string } }).data.totalRefundedPaisa, "1000");
    assert.equal((payRep.body as { data: { netCollectedPaisa: string } }).data.netCollectedPaisa, "10300");
  });
});
