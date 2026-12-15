import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import pg from "pg";
import { app } from "../../src/app.js";
import { env } from "../../src/config/env.js";
import { markServerShuttingDown } from "../../src/routes/health.routes.js";

const RUNTIME_DB_URL =
  process.env.DATABASE_URL ??
  "postgres://chiyapos_runtime:chiyapos_runtime_local_pw@localhost:5432/cafe_pos_phase1_test";

describe("ChiyaPOS Phase 7: Production Readiness, Health, Security & RLS", () => {
  let server: ReturnType<typeof app.listen>;
  let baseUrl = "";
  let runtimePool: pg.Pool;

  before(async () => {
    runtimePool = new pg.Pool({ connectionString: RUNTIME_DB_URL });
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === "object") {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await runtimePool.end();
  });

  it("OPS-001: /api/v1/health returns liveness payload", async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      success: boolean;
      statusCode: number;
      data: {
        status: string;
        version: string;
        uptimeSeconds: number;
      };
    };
    assert.equal(body.success, true);
    assert.equal(body.statusCode, 200);
    assert.equal(body.data.status, "ok");
    assert.equal(typeof body.data.version, "string");
    assert.equal(typeof body.data.uptimeSeconds, "number");
  });

  it("OPS-001: /api/v1/health/ready verifies live PostgreSQL connectivity", async () => {
    const res = await fetch(`${baseUrl}/api/v1/health/ready`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      success: boolean;
      statusCode: number;
      data: {
        status: string;
        checks: { database: { status: string; latencyMs: number } };
      };
    };
    assert.equal(body.success, true);
    assert.equal(body.statusCode, 200);
    assert.equal(body.data.status, "ready");
    assert.equal(body.data.checks.database.status, "up");
    assert.equal(typeof body.data.checks.database.latencyMs, "number");
  });

  it("SEC-006: Helmet security headers are set and X-Powered-By is stripped", async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
    assert.equal(res.headers.get("x-powered-by"), null);
  });

  it("SEC-006: Disallowed CORS origins do not receive Access-Control-Allow-Origin", async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: "https://evil-attacker.example.com" },
    });
    assert.equal(res.headers.get("access-control-allow-origin"), null);
  });

  it("SEC-007: Unauthenticated requests to protected POS, Admin & Reports endpoints return 401", async () => {
    for (const path of [
      "/api/v1/pos/orders",
      "/api/v1/admin/overview",
      "/api/v1/reports/daily-summary",
      "/api/v1/customers",
    ]) {
      const res = await fetch(`${baseUrl}${path}`);
      assert.equal(res.status, 401, `Expected 401 for ${path}, got ${res.status}`);
    }
  });

  it("SEC-008: Runtime PostgreSQL role is non-superuser and FORCE ROW LEVEL SECURITY is active", async () => {
    const roleCheck = await runtimePool.query<{
      rolsuper: boolean;
      rolbypassrls: boolean;
    }>(
      `SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user`,
    );
    assert.equal(roleCheck.rows[0]?.rolsuper, false);
    assert.equal(roleCheck.rows[0]?.rolbypassrls, false);

    const rlsCheck = await runtimePool.query<{
      relname: string;
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
    }>(
      `SELECT relname, relrowsecurity, relforcerowsecurity
       FROM pg_class
       WHERE relname IN ('cafe_orders', 'order_items', 'payments', 'customers', 'ingredients')`,
    );
    assert.equal(rlsCheck.rows.length, 5);
    for (const row of rlsCheck.rows) {
      assert.equal(row.relrowsecurity, true, `${row.relname} must enable RLS`);
      assert.equal(row.relforcerowsecurity, true, `${row.relname} must FORCE RLS`);
    }

    // Without app.current_tenant_id set, runtime role sees 0 tenant rows
    const isolated = await runtimePool.query(`SELECT count(*)::int AS cnt FROM cafe_orders`);
    assert.equal(isolated.rows[0]?.cnt, 0);
  });

  it("OPS-008: Unsafe pricing and unverified digital settlement bypass flags are disabled", () => {
    assert.equal(env.ALLOW_UNSAFE_LOCAL_PRICING, false);
    assert.equal(env.ALLOW_UNVERIFIED_DIGITAL_SETTLEMENT, false);
  });

  it("OPS-007: Readiness endpoint returns 503 draining when shutdown begins", async () => {
    markServerShuttingDown();
    const res = await fetch(`${baseUrl}/api/v1/health/ready`);
    assert.equal(res.status, 503);
    const body = (await res.json()) as {
      status?: string;
      data?: { status?: string };
    };
    assert.equal(body.status ?? body.data?.status, "draining");
  });
});
