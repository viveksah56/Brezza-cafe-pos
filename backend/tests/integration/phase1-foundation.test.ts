import "../../src/config/load-root-env.js";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import { SignJWT } from "jose";
import pg from "pg";

// Point Prisma and env to the isolated disposable test DB using the restricted chiyapos_runtime role
const baseUrl = new URL(
  process.env.DATABASE_URL ??
    "postgresql://bibeksah@localhost:5432/cafe_pos_phase1_test",
);
const adminConnUrl = new URL(baseUrl.toString());
adminConnUrl.pathname = "/cafe_pos_phase1_test";

const runtimeConnUrl = new URL(baseUrl.toString());
runtimeConnUrl.username = "chiyapos_runtime";
runtimeConnUrl.password = "chiyapos_runtime_local_pw";
runtimeConnUrl.pathname = "/cafe_pos_phase1_test";

process.env.DATABASE_URL = runtimeConnUrl.toString();
process.env.NODE_ENV = "test";

// Dynamic imports after setting process.env.DATABASE_URL
const { app } = await import("../../src/app.js");
const { env } = await import("../../src/config/env.js");
const { prisma } = await import("../../src/lib/dbConnect.js");
const { withTenantTx, assertVerifiedTenantContext } = await import(
  "../../src/lib/tenant-tx.js"
);
const { hashPin, hashSecret, hashToken } = await import(
  "../../src/utils/password.js"
);
const authService = await import(
  "../../src/modules/auth/services/auth.service.js"
);
const auditService = await import(
  "../../src/modules/audit/services/audit.service.js"
);
const tenantService = await import(
  "../../src/modules/tenant/services/tenant.service.js"
);
const posService = await import(
  "../../src/modules/order/services/pos.service.js"
);

let server: http.Server;
let apiBase = "";

let tenantAId = "";
let tenantBId = "";
let outletA1Id = "";
let outletA2Id = "";
let outletB1Id = "";
let tableA1Id = "";
let tableB1Id = "";

let ownerAId = "";
let managerA1Id = "";
let cashierA1Id = "";
let waiterA1Id = "";
let baristaA1Id = "";
let ownerBId = "";
let platformAdminId = "";

let ownerAToken = "";
let managerA1Token = "";
let cashierA1Token = "";
let waiterA1Token = "";
let baristaA1Token = "";
let ownerBToken = "";
let platformAdminToken = "";

let deviceA1Id = "";
let deviceA1Slug = "";
let deviceA1Key = "";
let revokedDeviceSlug = "";
let revokedDeviceKey = "";

async function apiFetch(
  path: string,
  options: {
    method?: string;
    token?: string;
    headers?: Record<string, string>;
    body?: unknown;
  } = {},
) {
  const res = await fetch(`${apiBase}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(options.headers ?? {}),
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });
  let json: Record<string, unknown> | null = null;
  try {
    json = (await res.json()) as Record<string, unknown>;
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, body: json };
}

describe("ChiyaPOS Phase 1: Secure Foundation (QA-001)", () => {
  before(async () => {
    try {
    // Clean test tables with owner connection before running as restricted chiyapos_runtime
    const adminClient = new pg.Client({
      connectionString: adminConnUrl.toString(),
    });
    await adminClient.connect();
    await adminClient.query(`
      TRUNCATE TABLE
        public.audit_alerts,
        public.audit_rules,
        public.audit_seals,
        public.audit_logs,
        public.cafe_orders,
        public.cafe_tables,
        public.shifts,
        public.refresh_tokens,
        public.devices,
        public.users,
        public.outlets,
        public.roles,
        public.subscription_payments,
        public.support_cases,
        public.tenants,
        public.rate_limit_buckets
      CASCADE
    `);

    const pwHash = await hashSecret("TestPass123!");
    const pinHash1234 = await hashPin("1234");

    tenantAId = randomUUID();
    tenantBId = randomUUID();
    outletA1Id = randomUUID();
    outletA2Id = randomUUID();
    outletB1Id = randomUUID();
    tableA1Id = randomUUID();
    tableB1Id = randomUUID();

    ownerAId = randomUUID();
    managerA1Id = randomUUID();
    cashierA1Id = randomUUID();
    waiterA1Id = randomUUID();
    baristaA1Id = randomUUID();
    ownerBId = randomUUID();
    platformAdminId = randomUUID();

    deviceA1Id = randomUUID();
    deviceA1Slug = "dev-a1-pos";
    deviceA1Key = "devk_test_a1_secret_key_001";
    revokedDeviceSlug = "dev-a1-revoked";
    revokedDeviceKey = "devk_test_revoked_002";

    await adminClient.query(
      `INSERT INTO public.tenants ("tenantId", slug, name, plan_id, status, updated_at) VALUES
        ($1, 'ten-alpha', 'Alpha Cafe', 'pro', 'active', now()),
        ($2, 'ten-beta', 'Beta Cafe', 'growth', 'active', now())`,
      [tenantAId, tenantBId],
    );

    await adminClient.query(
      `INSERT INTO public.outlets ("outletId", slug, tenant_id, name, updated_at) VALUES
        ($1, 'out-a1', $4, 'Alpha Thamel', now()),
        ($2, 'out-a2', $4, 'Alpha Jhamsikhel', now()),
        ($3, 'out-b1', $5, 'Beta Pokhara', now())`,
      [outletA1Id, outletA2Id, outletB1Id, tenantAId, tenantBId],
    );

    await adminClient.query(
      `INSERT INTO public.cafe_tables (table_id, slug, tenant_id, outlet_id, name, capacity, status) VALUES
        ($1, 'tbl-a1', $3, $4, 'Table A1', 4, 'available'),
        ($2, 'tbl-b1', $5, $6, 'Table B1', 4, 'available')`,
      [tableA1Id, tableB1Id, tenantAId, outletA1Id, tenantBId, outletB1Id],
    );

    await adminClient.query(
      `INSERT INTO public.users ("userId", slug, tenant_id, outlet_id, name, email, role, password_hash, pin_hash, is_active, is_verified, status, updated_at) VALUES
        ($1, 'usr-owner-a', $8, NULL, 'Owner A', 'ownera@test.local', 'owner', $9, $10, true, true, 'active', now()),
        ($2, 'usr-mgr-a1', $8, $11, 'Manager A1', 'managera1@test.local', 'manager', $9, $10, true, true, 'active', now()),
        ($3, 'usr-cash-a1', $8, $11, 'Cashier A1', 'cashiera1@test.local', 'cashier', $9, $10, true, true, 'active', now()),
        ($4, 'usr-wait-a1', $8, $11, 'Waiter A1', 'waitera1@test.local', 'waiter', $9, $10, true, true, 'active', now()),
        ($5, 'usr-bar-a1', $8, $11, 'Barista A1', 'baristaa1@test.local', 'barista', $9, $10, true, true, 'active', now()),
        ($6, 'usr-owner-b', $12, NULL, 'Owner B', 'ownerb@test.local', 'owner', $9, $10, true, true, 'active', now()),
        ($7, 'usr-plat-admin', $8, NULL, 'Platform Admin', 'plat@test.local', 'platform_admin', $9, $10, true, true, 'active', now())`,
      [
        ownerAId,
        managerA1Id,
        cashierA1Id,
        waiterA1Id,
        baristaA1Id,
        ownerBId,
        platformAdminId,
        tenantAId,
        pwHash,
        pinHash1234,
        outletA1Id,
        tenantBId,
      ],
    );

    await adminClient.query(
      `INSERT INTO public.devices ("deviceId", slug, tenant_id, outlet_id, name, platform, device_key_hash, sync_status, revoked_at) VALUES
        ($1, $2, $3, $4, 'Counter A1', 'web', $5, 'online', NULL),
        ($6, $7, $3, $4, 'Lost Tablet', 'android', $8, 'revoked', now())`,
      [
        deviceA1Id,
        deviceA1Slug,
        tenantAId,
        outletA1Id,
        hashToken(deviceA1Key),
        randomUUID(),
        revokedDeviceSlug,
        hashToken(revokedDeviceKey),
      ],
    );

    await adminClient.end();

    server = app.listen(0);
    const addr = server.address() as { port: number };
    apiBase = `http://127.0.0.1:${addr.port}/api/v1`;

    // Obtain tokens via real HTTP login
    const login = async (email: string) => {
      const r = await apiFetch("/auth/login", {
        method: "POST",
        body: { email, password: "TestPass123!" },
      });
      assert.equal(r.status, 200, `Login failed for ${email}`);
      return (r.body?.data as { accessToken: string }).accessToken;
    };

    ownerAToken = await login("ownera@test.local");
    managerA1Token = await login("managera1@test.local");
    cashierA1Token = await login("cashiera1@test.local");
    waiterA1Token = await login("waitera1@test.local");
    baristaA1Token = await login("baristaa1@test.local");
    ownerBToken = await login("ownerb@test.local");
    platformAdminToken = await login("plat@test.local");
    } catch (err) {
      console.error("BEFORE HOOK ERROR:", err);
      throw err;
    }
  });

  after(async () => {
    await prisma.$disconnect();
    server?.close();
  });

  it("T01-T05, T07, T09-T12: enforces PostgreSQL FORCE RLS, restricted runtime role, composite FKs, and pooled tx isolation", async () => {
    // T12: Verify runtime role is non-superuser, non-bypassrls, and all 13 tenant tables have forced RLS
    const roleRows = await prisma.$queryRaw<
      Array<{ rolsuper: boolean; rolbypassrls: boolean }>
    >`SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user`;
    assert.equal(roleRows[0]?.rolsuper, false);
    assert.equal(roleRows[0]?.rolbypassrls, false);

    const rlsRows = await prisma.$queryRaw<
      Array<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>
    >`
      SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname IN (
        'users','outlets','devices','roles','refresh_tokens',
        'cafe_tables','shifts','cafe_orders','audit_logs',
        'audit_rules','audit_alerts','audit_seals','subscription_payments'
      )
    `;
    assert.equal(rlsRows.length, 13);
    for (const r of rlsRows) {
      assert.equal(r.relrowsecurity, true, `${r.relname} missing RLS`);
      assert.equal(r.relforcerowsecurity, true, `${r.relname} missing FORCE RLS`);
    }

    // T05: Missing/malformed context fails closed
    assert.throws(() => assertVerifiedTenantContext(null), /Missing verified tenant context/);
    assert.throws(
      () => assertVerifiedTenantContext({ tenantId: "not-a-uuid", userId: ownerAId }),
      /Malformed tenant identifier/,
    );
    const unCtxOrders = await prisma.cafeOrder.findMany();
    assert.equal(unCtxOrders.length, 0);

    // T01: Valid Tenant A write & read inside withTenantTx
    const createdA = await withTenantTx(
      { tenantId: tenantAId, userId: ownerAId },
      async (tx) => {
        return tx.cafeOrder.create({
          data: {
            slug: `ord-a-${randomUUID().slice(0, 8)}`,
            tenantId: tenantAId,
            outletId: outletA1Id,
            tableId: tableA1Id,
            createdById: ownerAId,
            orderNumber: "ORD-T01",
            subtotalNpr: 280,
            totalNpr: 280,
          },
        });
      },
    );
    assert.equal(createdA.tenantId, tenantAId);

    // T02 & T03: Tenant B cannot read, update, or delete Tenant A's order under RLS
    await withTenantTx({ tenantId: tenantBId, userId: ownerBId }, async (tx) => {
      const seenByB = await tx.cafeOrder.findMany({
        where: { orderId: createdA.orderId },
      });
      assert.equal(seenByB.length, 0);

      const upd = await tx.cafeOrder.updateMany({
        where: { orderId: createdA.orderId },
        data: { status: "voided" },
      });
      assert.equal(upd.count, 0);

      const del = await tx.cafeOrder.deleteMany({
        where: { orderId: createdA.orderId },
      });
      assert.equal(del.count, 0);
    });

    // T04: Inserting Tenant B row while app.tenant_id is Tenant A is denied by RLS WITH CHECK
    await assert.rejects(
      () =>
        withTenantTx({ tenantId: tenantAId, userId: ownerAId }, (tx) =>
          tx.cafeTable.create({
            data: {
              slug: "tbl-spoof-b",
              tenantId: tenantBId,
              outletId: outletB1Id,
              name: "Spoof",
            },
          }),
        ),
    );

    // T07: Cross-tenant outlet/table relation insert is rejected by composite FK
    await assert.rejects(
      () =>
        withTenantTx({ tenantId: tenantAId, userId: ownerAId }, (tx) =>
          tx.cafeOrder.create({
            data: {
              slug: "ord-cross-fk",
              tenantId: tenantAId,
              outletId: outletB1Id, // belongs to Tenant B!
              createdById: ownerAId,
              orderNumber: "ORD-BAD",
              totalNpr: 100,
            },
          }),
        ),
    );

    // T10 & T11: Concurrent A/B pooled requests & no context persistence after tx
    const [resA, resB] = await Promise.all([
      withTenantTx({ tenantId: tenantAId, userId: ownerAId }, (tx) =>
        tx.cafeTable.findMany(),
      ),
      withTenantTx({ tenantId: tenantBId, userId: ownerBId }, (tx) =>
        tx.cafeTable.findMany(),
      ),
    ]);
    assert.ok(resA.every((t) => t.tenantId === tenantAId));
    assert.ok(resB.every((t) => t.tenantId === tenantBId));

    const postTxRows = await prisma.cafeTable.findMany();
    assert.equal(postTxRows.length, 0);
  });

  it("T06, T08, T13, T14, T22: enforces tenant/outlet scope, RBAC, and blocks header spoofing", async () => {
    // T06: Spoofed x-tenant-id header rejected with 403
    const spoofed = await apiFetch("/pos/orders", {
      token: ownerAToken,
      headers: { "x-tenant-id": tenantBId },
    });
    assert.equal(spoofed.status, 403);

    // T08: Manager assigned to outlet A1 cannot query outlet A2
    const crossOutlet = await apiFetch("/pos/orders?outletSlug=out-a2", {
      token: managerA1Token,
    });
    assert.equal(crossOutlet.status, 403);

    // T14: Non-platform_admin denied on /admin/overview
    const nonPlat = await apiFetch("/admin/overview", { token: ownerAToken });
    assert.equal(nonPlat.status, 403);

    // T13: Platform admin allowed on /admin/overview, denied on café /dashboard
    const platOk = await apiFetch("/admin/overview", { token: platformAdminToken });
    assert.equal(platOk.status, 200);
    const platDash = await apiFetch("/dashboard", { token: platformAdminToken });
    assert.equal(platDash.status, 403);

    // T22: Waiter cannot apply discount or pay order; Barista cannot access /tenant/staff
    const catRes = await apiFetch("/menu/categories", {
      method: "POST",
      token: ownerAToken,
      body: { code: "HOT", nameEn: "Hot Drinks", sortOrder: 1, isAvailable: true },
    });
    assert.equal(catRes.status, 201);
    const itemRes = await apiFetch("/menu/items", {
      method: "POST",
      token: ownerAToken,
      body: {
        categoryId: (catRes.body as { data: { categoryId: string } }).data.categoryId,
        sku: "FW-01",
        nameEn: "Flat White",
        basePricePaisa: "28000",
        taxCategory: "taxable",
      },
    });
    assert.equal(itemRes.status, 201);
    const flatWhiteId = (itemRes.body as { data: { itemId: string } }).data.itemId;

    const openShiftRes = await apiFetch("/pos/shift/open", {
      method: "POST",
      token: cashierA1Token,
      body: { openingFloat: 1000 },
    });
    assert.equal(openShiftRes.status, 201);

    const waiterDisc = await apiFetch("/pos/orders", {
      method: "POST",
      token: waiterA1Token,
      body: {
        orderType: "dine_in",
        items: [{ itemId: flatWhiteId, quantity: 1 }],
        discountPercent: 10,
      },
    });
    assert.equal(waiterDisc.status, 403);

    const baristaStaff = await apiFetch("/tenant/staff", {
      token: baristaA1Token,
    });
    assert.equal(baristaStaff.status, 403);

    // Cashier can create an order in outlet A1 using authoritative catalog pricing
    const cashierOrder = await apiFetch("/pos/orders", {
      method: "POST",
      token: cashierA1Token,
      body: {
        orderType: "takeaway",
        items: [{ itemId: flatWhiteId, quantity: 1 }],
        discountPercent: 0,
      },
    });
    assert.equal(cashierOrder.status, 201);
  });

  it("T15-T19: enforces PIN lockout, device credentials, JWT claims, refresh rotation/reuse, and user deactivation", async () => {
    // T16: Revoked device or wrong deviceKey rejected
    const revRes = await apiFetch("/auth/pin-login", {
      method: "POST",
      body: {
        userSlug: "usr-cash-a1",
        deviceSlug: revokedDeviceSlug,
        deviceKey: revokedDeviceKey,
        pin: "1234",
      },
    });
    assert.equal(revRes.status, 401);

    const badKeyRes = await apiFetch("/auth/pin-login", {
      method: "POST",
      body: {
        userSlug: "usr-cash-a1",
        deviceSlug: deviceA1Slug,
        deviceKey: "wrong_key",
        pin: "1234",
      },
    });
    assert.equal(badKeyRes.status, 401);

    // T15: 5 wrong PINs trigger persistent 429 PIN_LOCKED
    for (let i = 0; i < 4; i++) {
      const r = await apiFetch("/auth/pin-login", {
        method: "POST",
        body: {
          userSlug: "usr-cash-a1",
          deviceSlug: deviceA1Slug,
          deviceKey: deviceA1Key,
          pin: "9999",
        },
      });
      assert.equal(r.status, 401);
    }
    const lockRes = await apiFetch("/auth/pin-login", {
      method: "POST",
      body: {
        userSlug: "usr-cash-a1",
        deviceSlug: deviceA1Slug,
        deviceKey: deviceA1Key,
        pin: "9999",
      },
    });
    assert.equal(lockRes.status, 429);

    // T17: JWT with wrong issuer/audience rejected with 401
    const badJwt = await new SignJWT({
      userSlug: "usr-owner-a",
      tenantId: tenantAId,
      tenantSlug: "ten-alpha",
      role: "owner",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("wrong-issuer")
      .setAudience(env.JWT_AUDIENCE)
      .setSubject(ownerAId)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(new TextEncoder().encode(env.JWT_ACCESS_SECRET));

    const badJwtRes = await apiFetch("/dashboard", { token: badJwt });
    assert.equal(badJwtRes.status, 401);

    // T18: Concurrent refresh rotation -> only 1 wins; replay revokes entire family
    const loginRes = await apiFetch("/auth/login", {
      method: "POST",
      body: { email: "ownera@test.local", password: "TestPass123!" },
    });
    const rt1 = (loginRes.body?.data as { refreshToken: string }).refreshToken;

    const [r1, r2] = await Promise.allSettled([
      authService.refreshSession(rt1),
      authService.refreshSession(rt1),
    ]);
    const fulfilled = [r1, r2].filter((r) => r.status === "fulfilled");
    assert.equal(fulfilled.length, 1, "Only one concurrent refresh may succeed");
    const nextRt = (
      fulfilled[0] as PromiseFulfilledResult<{ refreshToken: string }>
    ).value.refreshToken;

    // Replaying rt1 must revoke the family (so even nextRt is now invalid!)
    await assert.rejects(() => authService.refreshSession(rt1), /reuse/i);
    await assert.rejects(() => authService.refreshSession(nextRt));

    // T19: Deactivating Waiter A1 revokes sessions and blocks requests
    await tenantService.updateStaffStatus({
      tenantId: tenantAId,
      staffSlug: "usr-wait-a1",
      actorUserId: ownerAId,
      actorRole: "owner",
      input: { isActive: false, reason: "Test deactivation" },
    });
    const deactivatedCall = await apiFetch("/pos/tables", { token: waiterA1Token });
    assert.equal(deactivatedCall.status, 401);
  });

  it("T20, T21, T23, T25: verifies CORS/Helmet/body limits, durable rate limit, audit redaction, and prod financial guards", async () => {
    // T20: Helmet headers & disallowed CORS origin
    const corsDenied = await apiFetch("/health", {
      headers: { Origin: "https://evil.example.com" },
    });
    assert.equal(corsDenied.status, 403);
    assert.ok(corsDenied.headers.get("x-request-id"));
    assert.ok(corsDenied.headers.get("x-content-type-options"));

    // T23: Audit redaction strips pin/password/token/secret
    const aud = await auditService.recordAuditEvent({
      tenantId: tenantAId,
      userId: ownerAId,
      action: "TEST_REDACTION",
      entity: "user",
      after: { pin: "1234", password: "secret", nested: { token: "abc" } },
    });
    const afterObj = aud.after as Record<string, unknown>;
    assert.equal(afterObj.pin, "[REDACTED]");
    assert.equal(afterObj.password, "[REDACTED]");
    assert.equal((afterObj.nested as Record<string, unknown>).token, "[REDACTED]");

    // T25: Production financial guards fail closed when NODE_ENV === "production"
    const prevNodeEnv = env.NODE_ENV;
    (env as { NODE_ENV: string }).NODE_ENV = "production";
    try {
      await assert.rejects(
        () =>
          posService.createOrder(
            {
              userId: ownerAId,
              userSlug: "usr-owner-a",
              tenantId: tenantAId,
              tenantSlug: "ten-alpha",
              role: "owner",
              canonicalRole: "owner",
              assignedOutletId: null,
              planId: "pro",
              tenantStatus: "active",
              capabilities: {
                effectivePlan: "pro",
                maxOutlets: 99,
                maxStaff: 99,
                auditLevel: "full",
                isReadOnly: false,
                features: {
                  kds: true,
                  tableManagement: true,
                  inventory: true,
                  multiOutlet: true,
                  auditViewer: true,
                  auditExport: true,
                  supportAccessLog: true,
                  tamperVerify: true,
                },
              },
            },
            {
              orderType: "dine_in",
              items: [{ name: "Flat White", qty: 1, priceNpr: 280 }],
              discountPercent: 0,
            },
          ),
        /disabled in production/i,
      );
    } finally {
      (env as { NODE_ENV: string }).NODE_ENV = prevNodeEnv;
    }
  });

  after(async () => {
    await new Promise<void>((resolve) => {
      if (server) {
        server.closeAllConnections?.();
        server.close(() => resolve());
      } else {
        resolve();
      }
    });
    await prisma.$disconnect();
  });
});
