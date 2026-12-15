import "../../src/config/env.js";
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { Pool } from "pg";
import { assertDevelopmentSeedAllowed } from "../../src/seeder/seed.config.js";
import { verifyDatabaseSeed } from "../../src/seeder/verification/verify-seed.js";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

describe("BREZZA-SEED-001 Database Seeding Verification", () => {
  after(async () => {
    await pool.end();
  });

  it("rejects production execution and unapproved non-e2e seed runs", () => {
    const prevEnv = process.env.NODE_ENV;
    const prevAllow = process.env.ALLOW_DEVELOPMENT_SEED;
    try {
      process.env.NODE_ENV = "production";
      assert.throws(() => assertDevelopmentSeedAllowed("full"), /NODE_ENV=production/);

      process.env.NODE_ENV = "development";
      delete process.env.ALLOW_DEVELOPMENT_SEED;
      assert.throws(() => assertDevelopmentSeedAllowed("full"), /ALLOW_DEVELOPMENT_SEED=true/);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevAllow !== undefined) process.env.ALLOW_DEVELOPMENT_SEED = prevAllow;
    }
  });

  it("verifies all eligible business tables >= 100 records and financial reconciliation", async () => {
    const report = await verifyDatabaseSeed(100);
    assert.equal(report.belowTarget.length, 0, `Below target: ${report.belowTarget.map((b) => b.table).join(",")}`);
    assert.equal(report.financialSummary.reconciled, true);
    assert.ok(report.financialSummary.paidOrders >= 15000);
  });

  it("verifies high-volume brezza-demo-cafe tenant and all 8 .example.test accounts", async () => {
    const res = await pool.query<{
      outlets: number;
      users: number;
      items: number;
      customers: number;
      orders: number;
      audits: number;
    }>(`
      SELECT
        (SELECT COUNT(*)::int FROM outlets o JOIN tenants t ON t."tenantId" = o.tenant_id WHERE t.slug = 'brezza-demo-cafe') AS outlets,
        (SELECT COUNT(*)::int FROM users u JOIN tenants t ON t."tenantId" = u.tenant_id WHERE t.slug = 'brezza-demo-cafe') AS users,
        (SELECT COUNT(*)::int FROM menu_items m JOIN tenants t ON t."tenantId" = m.tenant_id WHERE t.slug = 'brezza-demo-cafe') AS items,
        (SELECT COUNT(*)::int FROM customers c JOIN tenants t ON t."tenantId" = c.tenant_id WHERE t.slug = 'brezza-demo-cafe') AS customers,
        (SELECT COUNT(*)::int FROM cafe_orders co JOIN tenants t ON t."tenantId" = co.tenant_id WHERE t.slug = 'brezza-demo-cafe') AS orders,
        (SELECT COUNT(*)::int FROM audit_logs a JOIN tenants t ON t."tenantId" = a.tenant_id WHERE t.slug = 'brezza-demo-cafe') AS audits
    `);
    const row = res.rows[0]!;
    assert.ok(row.outlets >= 5);
    assert.ok(row.users >= 100);
    assert.ok(row.items >= 150);
    assert.ok(row.customers >= 1000);
    assert.ok(row.orders >= 5000);
    assert.ok(row.audits >= 20000);

    const accRes = await pool.query<{ cnt: number }>(
      "SELECT COUNT(*)::int AS cnt FROM users WHERE email LIKE '%@example.test' AND password_hash LIKE '$argon2%' AND pin_hash LIKE '$argon2%'",
    );
    assert.ok(accRes.rows[0]!.cnt >= 8);
  });

  it("enforces Starter plan 1-outlet limit and cross-tenant order item isolation", async () => {
    const starterViolation = await pool.query<{ cnt: number }>(`
      SELECT COUNT(*)::int AS cnt FROM (
        SELECT t."tenantId" FROM tenants t
        JOIN outlets o ON o.tenant_id = t."tenantId"
        WHERE t.plan_id = 'starter'
        GROUP BY t."tenantId"
        HAVING COUNT(o."outletId") > 1
      ) v
    `);
    assert.equal(starterViolation.rows[0]!.cnt, 0);

    const crossTenantItems = await pool.query<{ cnt: number }>(`
      SELECT COUNT(*)::int AS cnt FROM order_items oi
      JOIN menu_items mi ON mi.item_id = oi.menu_item_id
      WHERE oi.tenant_id <> mi.tenant_id
    `);
    assert.equal(crossTenantItems.rows[0]!.cnt, 0);
  });
});
