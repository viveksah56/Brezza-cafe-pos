import "../../src/config/env.js";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { after, before, describe, it } from "node:test";
import pg from "pg";
import { hashSecret } from "@/utils/password.js";

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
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
let outletA2Id = "";
let outletB1Id = "";
let ownerAToken = "";
let ownerBToken = "";
let managerA1Token = "";
let cashierA1Token = "";
let tableA1Id = "";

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

describe("ChiyaPOS Phase 2: Menu, Financial Engine & Atomic Orders (QA-P2-001)", () => {
  before(async () => {
    adminPool = new pg.Pool({ connectionString: ADMIN_DB_URL });
    await adminPool.query(
      "TRUNCATE TABLE public.idempotency_records, public.order_sequences, public.order_item_modifiers, public.order_items, public.price_quotes, public.outlet_pricing_configs, public.item_modifier_groups, public.modifiers, public.modifier_groups, public.item_outlet_overrides, public.item_variants, public.menu_items, public.categories, public.rate_limit_buckets, public.audit_alerts, public.audit_seals, public.audit_rules, public.audit_logs, public.refresh_tokens, public.cafe_orders, public.shifts, public.cafe_tables, public.devices, public.users, public.roles, public.outlets, public.subscription_payments, public.support_cases, public.tenants RESTART IDENTITY CASCADE",
    );

    const pwHash = await hashSecret("Pass@12345!");
    const pinHash = await hashSecret("1234");

    const tA = await adminPool.query<{ tenantId: string }>(
      `INSERT INTO public.tenants ("tenantId", slug, name, plan_id, status, updated_at)
       VALUES (gen_random_uuid(), 'p2-cafe-a', 'Phase2 Cafe A', 'pro', 'active', NOW())
       RETURNING "tenantId"`,
    );
    tenantAId = tA.rows[0]!.tenantId;

    const tB = await adminPool.query<{ tenantId: string }>(
      `INSERT INTO public.tenants ("tenantId", slug, name, plan_id, status, updated_at)
       VALUES (gen_random_uuid(), 'p2-cafe-b', 'Phase2 Cafe B', 'pro', 'active', NOW())
       RETURNING "tenantId"`,
    );
    tenantBId = tB.rows[0]!.tenantId;

    const oA1 = await adminPool.query<{ outletId: string }>(
      `INSERT INTO public.outlets ("outletId", slug, tenant_id, name, vat_rate_bp, service_charge_bp, updated_at)
       VALUES (gen_random_uuid(), 'p2-out-a1', $1, 'A1 Flagship', 1300, 0, NOW())
       RETURNING "outletId"`,
      [tenantAId],
    );
    outletA1Id = oA1.rows[0]!.outletId;

    const oA2 = await adminPool.query<{ outletId: string }>(
      `INSERT INTO public.outlets ("outletId", slug, tenant_id, name, vat_rate_bp, service_charge_bp, updated_at)
       VALUES (gen_random_uuid(), 'p2-out-a2', $1, 'A2 Branch', 1300, 0, NOW())
       RETURNING "outletId"`,
      [tenantAId],
    );
    outletA2Id = oA2.rows[0]!.outletId;

    const oB1 = await adminPool.query<{ outletId: string }>(
      `INSERT INTO public.outlets ("outletId", slug, tenant_id, name, vat_rate_bp, service_charge_bp, updated_at)
       VALUES (gen_random_uuid(), 'p2-out-b1', $1, 'B1 Main', 1300, 0, NOW())
       RETURNING "outletId"`,
      [tenantBId],
    );
    outletB1Id = oB1.rows[0]!.outletId;

    const tbl = await adminPool.query<{ table_id: string }>(
      `INSERT INTO public.cafe_tables (table_id, slug, tenant_id, outlet_id, name, capacity, status)
       VALUES (gen_random_uuid(), 'p2-tbl-1', $1, $2, 'Patio 1', 4, 'available')
       RETURNING table_id`,
      [tenantAId, outletA1Id],
    );
    tableA1Id = tbl.rows[0]!.table_id;

    await adminPool.query(
      `INSERT INTO public.users ("userId", slug, tenant_id, outlet_id, name, email, role, password_hash, pin_hash, is_active, is_verified, status, updated_at)
       VALUES
         (gen_random_uuid(), 'p2-own-a', $1, NULL, 'Owner A', 'p2ownera@test.local', 'owner', $4, $5, true, true, 'active', NOW()),
         (gen_random_uuid(), 'p2-mgr-a1', $1, $2, 'Manager A1', 'p2mgra1@test.local', 'branch_manager', $4, $5, true, true, 'active', NOW()),
         (gen_random_uuid(), 'p2-cash-a1', $1, $2, 'Cashier A1', 'p2casha1@test.local', 'cashier', $4, $5, true, true, 'active', NOW()),
         (gen_random_uuid(), 'p2-own-b', $3, NULL, 'Owner B', 'p2ownerb@test.local', 'owner', $4, $5, true, true, 'active', NOW())`,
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

    ownerAToken = await login("p2ownera@test.local");
    managerA1Token = await login("p2mgra1@test.local");
    cashierA1Token = await login("p2casha1@test.local");
    ownerBToken = await login("p2ownerb@test.local");
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await adminPool.end();
  });

  it("P2-T04 to P2-T14: enforces catalog RLS, composite FKs, strict BigInt DTOs, variants, modifiers & outlet pricing", async () => {
    // Create Category for Tenant A
    const catRes = await apiFetch("/menu/categories", {
      method: "POST",
      token: ownerAToken,
      body: { code: "ESP", nameEn: "Espresso", nameNe: "एस्प्रेसो", sortOrder: 1 },
    });
    assert.equal(catRes.status, 201);
    const catAId = (catRes.body as { data: { categoryId: string } }).data.categoryId;

    // P2-T08: Cashier cannot write catalog
    const cashierWrite = await apiFetch("/menu/categories", {
      method: "POST",
      token: cashierA1Token,
      body: { code: "HACK", nameEn: "Hack" },
    });
    assert.equal(cashierWrite.status, 403);

    // P2-T04: Invalid BigInt JSON input rejected
    const badPrice = await apiFetch("/menu/items", {
      method: "POST",
      token: ownerAToken,
      body: {
        categoryId: catAId,
        sku: "BAD-1",
        nameEn: "Bad Float",
        basePricePaisa: "12.50",
      },
    });
    assert.equal(badPrice.status, 422);

    // Create 2 items for Tenant A
    const item1Res = await apiFetch("/menu/items", {
      method: "POST",
      token: ownerAToken,
      body: {
        categoryId: catAId,
        sku: "FW-01",
        nameEn: "Flat White",
        nameNe: "फ्ल्याट ह्वाइट",
        basePricePaisa: "28000",
        taxCategory: "taxable",
      },
    });
    assert.equal(item1Res.status, 201);
    const item1Id = (item1Res.body as { data: { itemId: string } }).data.itemId;

    const item2Res = await apiFetch("/menu/items", {
      method: "POST",
      token: ownerAToken,
      body: {
        categoryId: catAId,
        sku: "ESP-01",
        nameEn: "Espresso",
        basePricePaisa: "18000",
        taxCategory: "taxable",
      },
    });
    assert.equal(item2Res.status, 201);
    const item2Id = (item2Res.body as { data: { itemId: string } }).data.itemId;

    // P2-T05: Tenant B cannot read Tenant A's item
    const crossRead = await apiFetch(`/menu/items/${item1Id}`, { token: ownerBToken });
    assert.equal(crossRead.status, 404);

    // P2-T06: DB composite FK rejects cross-tenant category reference
    await assert.rejects(
      adminPool.query(
        `INSERT INTO public.menu_items (tenant_id, category_id, slug, sku, name_en, base_price_paisa)
         VALUES ($1, $2, 'cross-cat', 'CROSS-1', 'Cross', 10000)`,
        [tenantBId, catAId],
      ),
    );

    // P2-T07: Manager A1 cannot override Outlet A2
    const unauthOverride = await apiFetch(
      `/menu/items/${item1Id}/outlet-overrides/${outletA2Id}`,
      {
        method: "PUT",
        token: managerA1Token,
        body: { priceOverridePaisa: "30000", isAvailable: true },
      },
    );
    assert.equal(unauthOverride.status, 403);

    // Add variant to item2, try to use it on item1 -> P2-T10
    const varRes = await apiFetch(`/menu/items/${item2Id}/variants`, {
      method: "POST",
      token: ownerAToken,
      body: { code: "DBL", nameEn: "Double", priceAdjustmentPaisa: "5000" },
    });
    assert.equal(varRes.status, 201);
    const item2VariantId = (varRes.body as { data: { variantId: string } }).data.variantId;

    const wrongVarQuote = await apiFetch("/pos/orders/quote", {
      method: "POST",
      token: cashierA1Token,
      body: {
        outletId: outletA1Id,
        items: [{ itemId: item1Id, variantId: item2VariantId, quantity: 1 }],
      },
    });
    assert.equal(wrongVarQuote.status, 422);

    // Modifier group (min 1, max 1) + assignment -> P2-T11, P2-T12
    const mgRes = await apiFetch("/menu/modifier-groups", {
      method: "POST",
      token: ownerAToken,
      body: { titleEn: "Milk Choice", minSelections: 1, maxSelections: 1 },
    });
    assert.equal(mgRes.status, 201);
    const mgId = (mgRes.body as { data: { groupId: string } }).data.groupId;

    const mod1Res = await apiFetch(`/menu/modifier-groups/${mgId}/modifiers`, {
      method: "POST",
      token: ownerAToken,
      body: { code: "OAT", titleEn: "Oat Milk", priceDeltaPaisa: "5000" },
    });
    assert.equal(mod1Res.status, 201);
    const modOatId = (mod1Res.body as { data: { modifierId: string } }).data.modifierId;

    const mod2Res = await apiFetch(`/menu/modifier-groups/${mgId}/modifiers`, {
      method: "POST",
      token: ownerAToken,
      body: { code: "SOY", titleEn: "Soy Milk", priceDeltaPaisa: "4000", isAvailable: false },
    });
    assert.equal(mod2Res.status, 201);
    const modSoyDisabledId = (mod2Res.body as { data: { modifierId: string } }).data.modifierId;

    const assignRes = await apiFetch(`/menu/items/${item1Id}/modifier-groups`, {
      method: "PUT",
      token: ownerAToken,
      body: { groups: [{ groupId: mgId, displayOrder: 0 }] },
    });
    assert.equal(assignRes.status, 200);

    // Missing required modifier -> 422 MODIFIER_LIMIT_EXCEEDED
    const missingMod = await apiFetch("/pos/orders/quote", {
      method: "POST",
      token: cashierA1Token,
      body: { outletId: outletA1Id, items: [{ itemId: item1Id, quantity: 1 }] },
    });
    assert.equal(missingMod.status, 422);

    // Disabled modifier -> 422 INVALID_MODIFIER
    const disabledMod = await apiFetch("/pos/orders/quote", {
      method: "POST",
      token: cashierA1Token,
      body: {
        outletId: outletA1Id,
        items: [{ itemId: item1Id, quantity: 1, modifiers: [{ modifierId: modSoyDisabledId }] }],
      },
    });
    assert.equal(disabledMod.status, 422);

    // P2-T13: Tampered client priceNpr/name rejected by strict schema
    const tamperRes = await apiFetch("/pos/orders", {
      method: "POST",
      token: ownerAToken,
      body: {
        outletId: outletA1Id,
        orderType: "takeaway",
        items: [{ itemId: item1Id, quantity: 1, priceNpr: 1, modifiers: [{ modifierId: modOatId }] }],
      },
    });
    assert.equal(tamperRes.status, 422);

    // P2-T14: Outlet override price resolution (28000 -> 30000 + 5000 modifier = 35000 subtotal + 13% VAT 4550 = 39550)
    const overrideRes = await apiFetch(
      `/menu/items/${item1Id}/outlet-overrides/${outletA1Id}`,
      {
        method: "PUT",
        token: ownerAToken,
        body: { priceOverridePaisa: "30000", isAvailable: true },
      },
    );
    assert.equal(overrideRes.status, 200);

    const validQuote = await apiFetch("/pos/orders/quote", {
      method: "POST",
      token: ownerAToken,
      body: {
        outletId: outletA1Id,
        items: [{ itemId: item1Id, quantity: 1, modifiers: [{ modifierId: modOatId }] }],
      },
    });
    assert.equal(validQuote.status, 200);
    const qData = (validQuote.body as { data: { quoteId: string; pricing: { totalPaisa: string } } }).data;
    assert.equal(qData.pricing.totalPaisa, "39550");

    // P2-T20: Change price after quote -> PRICE_MISMATCH (409)
    await apiFetch(`/menu/items/${item1Id}/outlet-overrides/${outletA1Id}`, {
      method: "PUT",
      token: ownerAToken,
      body: { priceOverridePaisa: "32000", isAvailable: true },
    });
    const staleConfirm = await apiFetch("/pos/orders", {
      method: "POST",
      token: ownerAToken,
      body: {
        outletId: outletA1Id,
        orderType: "takeaway",
        expectedQuoteId: qData.quoteId,
        items: [{ itemId: item1Id, quantity: 1, modifiers: [{ modifierId: modOatId }] }],
      },
    });
    assert.equal(staleConfirm.status, 409);

    // P2-T21 & P2-T09: Create order at 32000 (+5000 mod -> 37000 + 13% VAT 4810 = 41810), then archive item; history stays unchanged
    const createdOrd = await apiFetch("/pos/orders", {
      method: "POST",
      token: ownerAToken,
      body: {
        outletId: outletA1Id,
        orderType: "takeaway",
        items: [{ itemId: item1Id, quantity: 1, modifiers: [{ modifierId: modOatId }] }],
      },
    });
    assert.equal(createdOrd.status, 201);
    const ordId = (createdOrd.body as { data: { orderId: string; totalPaisa: string } }).data.orderId;
    assert.equal((createdOrd.body as { data: { totalPaisa: string } }).data.totalPaisa, "41810");

    const archRes = await apiFetch(`/menu/items/${item1Id}/archive`, {
      method: "POST",
      token: ownerAToken,
    });
    assert.equal(archRes.status, 200);

    // Cannot sell archived item
    const sellArchived = await apiFetch("/pos/orders", {
      method: "POST",
      token: ownerAToken,
      body: {
        outletId: outletA1Id,
        orderType: "takeaway",
        items: [{ itemId: item1Id, quantity: 1, modifiers: [{ modifierId: modOatId }] }],
      },
    });
    assert.equal(sellArchived.status, 422);

    // Historical order remains readable with original snapshot
    const histOrd = await apiFetch(`/pos/orders/${ordId}`, { token: ownerAToken });
    assert.equal(histOrd.status, 200);
    assert.equal((histOrd.body as { data: { totalPaisa: string } }).data.totalPaisa, "41810");
  });

  it("P2-T22 to P2-T30: enforces atomic numbering under concurrency, idempotency, state machine, shift gate & payment block", async () => {
    const catRes = await apiFetch("/menu/categories", {
      method: "POST",
      token: ownerAToken,
      body: { code: "TEA", nameEn: "Tea", sortOrder: 2 },
    });
    const catId = (catRes.body as { data: { categoryId: string } }).data.categoryId;

    const chiyaRes = await apiFetch("/menu/items", {
      method: "POST",
      token: ownerAToken,
      body: {
        categoryId: catId,
        sku: "TEA-MC",
        nameEn: "Masala Chiya",
        basePricePaisa: "12000",
        taxCategory: "taxable",
      },
    });
    const chiyaId = (chiyaRes.body as { data: { itemId: string } }).data.itemId;

    // P2-T27: Cashier without open shift rejected (403 SHIFT_REQUIRED)
    const noShift = await apiFetch("/pos/orders", {
      method: "POST",
      token: cashierA1Token,
      body: { outletId: outletA1Id, orderType: "takeaway", items: [{ itemId: chiyaId, quantity: 1 }] },
    });
    assert.equal(noShift.status, 403);

    // Open shift for cashier
    const openShift = await apiFetch("/pos/shift/open", {
      method: "POST",
      token: cashierA1Token,
      body: { openingFloat: 5000 },
    });
    assert.equal(openShift.status, 201);

    // P2-T23 & P2-T24: Idempotency replay & conflict
    const idemKey = crypto.randomUUID();
    const first = await apiFetch("/pos/orders", {
      method: "POST",
      token: cashierA1Token,
      headers: { "Idempotency-Key": idemKey },
      body: { outletId: outletA1Id, orderType: "takeaway", items: [{ itemId: chiyaId, quantity: 1 }] },
    });
    assert.equal(first.status, 201);

    const replay = await apiFetch("/pos/orders", {
      method: "POST",
      token: cashierA1Token,
      headers: { "Idempotency-Key": idemKey },
      body: { outletId: outletA1Id, orderType: "takeaway", items: [{ itemId: chiyaId, quantity: 1 }] },
    });
    assert.equal(replay.status, 201);
    assert.equal(
      (replay.body as { data: { orderId: string } }).data.orderId,
      (first.body as { data: { orderId: string } }).data.orderId,
    );

    const conflict = await apiFetch("/pos/orders", {
      method: "POST",
      token: cashierA1Token,
      headers: { "Idempotency-Key": idemKey },
      body: { outletId: outletA1Id, orderType: "takeaway", items: [{ itemId: chiyaId, quantity: 2 }] },
    });
    assert.equal(conflict.status, 409);

    // P2-T22: 20 concurrent order creates produce 20 unique order numbers
    const concurrentResults = await Promise.all(
      Array.from({ length: 20 }, (_, idx) =>
        apiFetch("/pos/orders", {
          method: "POST",
          token: ownerAToken,
          body: {
            outletId: outletA1Id,
            clientUuid: crypto.randomUUID(),
            orderType: "takeaway",
            items: [{ itemId: chiyaId, quantity: (idx % 3) + 1 }],
          },
        }),
      ),
    );
    for (const r of concurrentResults) {
      assert.equal(r.status, 201);
    }
    const orderNumbers = concurrentResults.map(
      (r) => (r.body as { data: { orderNumber: string } }).data.orderNumber,
    );
    assert.equal(new Set(orderNumbers).size, 20);

    // P2-T25, P2-T26, P2-T29, P2-T30: State machine, version conflict, table occupancy, payment block
    const draftOrd = await apiFetch("/pos/orders", {
      method: "POST",
      token: ownerAToken,
      body: {
        outletId: outletA1Id,
        tableId: tableA1Id,
        orderType: "dine_in",
        mode: "draft",
        items: [{ itemId: chiyaId, quantity: 1 }],
      },
    });
    assert.equal(draftOrd.status, 201);
    const draftId = (draftOrd.body as { data: { orderId: string; slug: string; version: string } }).data.orderId;
    const draftSlug = (draftOrd.body as { data: { slug: string } }).data.slug;

    // Stale version conflict
    const stalePatch = await apiFetch(`/pos/orders/${draftId}`, {
      method: "PATCH",
      token: ownerAToken,
      body: { expectedVersion: "999", items: [{ itemId: chiyaId, quantity: 2 }] },
    });
    assert.equal(stalePatch.status, 409);

    // Valid hold -> confirm -> table occupied
    const held = await apiFetch(`/pos/orders/${draftId}/hold`, {
      method: "POST",
      token: ownerAToken,
      body: { expectedVersion: "1" },
    });
    assert.equal(held.status, 200);

    const confirmed = await apiFetch(`/pos/orders/${draftId}/confirm`, {
      method: "POST",
      token: ownerAToken,
      body: { expectedVersion: "2" },
    });
    assert.equal(confirmed.status, 200);

    // Second confirmed order on occupied table rejected
    const tableConflict = await apiFetch("/pos/orders", {
      method: "POST",
      token: ownerAToken,
      body: {
        outletId: outletA1Id,
        tableId: tableA1Id,
        orderType: "dine_in",
        mode: "confirmed",
        items: [{ itemId: chiyaId, quantity: 1 }],
      },
    });
    assert.equal(tableConflict.status, 409);

    // Payment endpoint blocked until Phase 3
    const payBlocked = await apiFetch(`/pos/orders/${draftSlug}/pay`, {
      method: "POST",
      token: ownerAToken,
      body: { paymentMethod: "cash" },
    });
    assert.equal(payBlocked.status, 403);
  });
});
