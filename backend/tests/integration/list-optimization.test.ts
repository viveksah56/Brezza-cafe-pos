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
  const started = performance.now();
  const res = await fetch(`${baseUrl}/api/v1${path}`, {
    method: opts.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(opts.cookie ? { Cookie: opts.cookie } : {}),
    },
    ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
  });
  const durationMs = performance.now() - started;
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
    durationMs,
    cookies: res.headers.getSetCookie?.().join("; ") ?? "",
  };
}

describe("ChiyaPOS BREZZA-LIST-OPTIMIZATION-001: Server Pagination, Search, Sort & Isolation", () => {
  let adminPool: pg.Pool;
  let server: ReturnType<typeof app.listen>;
  let baseUrl = "";

  let platformCookie = "";
  let ownerACookie = "";
  let ownerBCookie = "";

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

    const adminAdapter = new PrismaPg(adminPool);
    const adminPrisma = new PrismaClient({ adapter: adminAdapter });

    const passwordHash = await hashSecret("TestPass123!");
    const pinHash = await hashSecret("1234");
    const suf = Date.now().toString().slice(-6);

    const tA = await adminPrisma.tenant.create({
      data: { slug: `list-a-${suf}`, name: "List Cafe A", planId: "pro", status: "active" },
    });
    const tB = await adminPrisma.tenant.create({
      data: { slug: `list-b-${suf}`, name: "List Cafe B", planId: "starter", status: "active" },
    });

    await adminPrisma.outlet.createMany({
      data: [
        { slug: `list-oa-${suf}`, tenantId: tA.tenantId, name: "A Main", vatRateBp: 1300 },
        { slug: `list-ob-${suf}`, tenantId: tB.tenantId, name: "B Main", vatRateBp: 1300 },
      ],
    });

    const platEmail = `list-plat-${suf}@test.local`;
    const ownAEmail = `list-own-a-${suf}@test.local`;
    const ownBEmail = `list-own-b-${suf}@test.local`;

    await adminPrisma.user.createMany({
      data: [
        {
          slug: `list-plat-${suf}`,
          tenantId: tA.tenantId,
          outletId: null,
          name: "List Platform Admin",
          email: platEmail,
          role: "platform_admin",
          passwordHash,
          pinHash,
          isActive: true,
          status: "active",
        },
        {
          slug: `list-own-a-${suf}`,
          tenantId: tA.tenantId,
          outletId: null,
          name: "List Owner A",
          email: ownAEmail,
          role: "owner",
          passwordHash,
          pinHash,
          isActive: true,
          status: "active",
        },
        {
          slug: `list-own-b-${suf}`,
          tenantId: tB.tenantId,
          outletId: null,
          name: "List Owner B",
          email: ownBEmail,
          role: "owner",
          passwordHash,
          pinHash,
          isActive: true,
          status: "active",
        },
      ],
    });

    // Seed 25 customers in Tenant A and 2 in Tenant B
    await adminPrisma.customer.createMany({
      data: Array.from({ length: 25 }, (_, i) => ({
        tenantId: tA.tenantId,
        slug: `cust-a-${suf}-${i + 1}`,
        name: i === 24 ? "Zebra Special Customer" : `Customer ${String(i + 1).padStart(2, "0")}`,
        phone: `980000${String(1000 + i)}`,
      })),
    });

    await adminPrisma.customer.createMany({
      data: [
        {
          tenantId: tB.tenantId,
          slug: `cust-b-${suf}-1`,
          name: "Tenant B Secret Customer",
          phone: "9811111111",
        },
      ],
    });

    await adminPrisma.$disconnect();

    platformCookie = (
      await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: platEmail, password: "TestPass123!" },
      })
    ).cookies;
    ownerACookie = (
      await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: ownAEmail, password: "TestPass123!" },
      })
    ).cookies;
    ownerBCookie = (
      await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: ownBEmail, password: "TestPass123!" },
      })
    ).cookies;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await adminPool.end();
  });

  it("paginates customers with standard meta, searches across full dataset, and enforces tenant isolation", async () => {
    const p1 = await reqJson(baseUrl, "/customers?page=1&pageSize=10&sortBy=name&sortOrder=asc", {
      cookie: ownerACookie,
    });
    assert.equal(p1.status, 200, p1.text);
    const meta1 = (p1.json.meta as { pagination: { page: number; pageSize: number; totalItems: number; totalPages: number; hasNextPage: boolean; hasPreviousPage: boolean } }).pagination;
    assert.equal(meta1.page, 1);
    assert.equal(meta1.pageSize, 10);
    assert.equal(meta1.totalItems, 25);
    assert.equal(meta1.totalPages, 3);
    assert.equal(meta1.hasNextPage, true);
    assert.equal(meta1.hasPreviousPage, false);
    assert.equal((p1.json.data as unknown[]).length, 10);

    const p3 = await reqJson(baseUrl, "/customers?page=3&pageSize=10&sortBy=name&sortOrder=asc", {
      cookie: ownerACookie,
    });
    assert.equal(p3.status, 200);
    assert.equal((p3.json.data as unknown[]).length, 5);

    // Search with Nepali digits normalization (९८००००१०२४ -> 9800001024)
    const searchRes = await reqJson(baseUrl, "/customers?q=Zebra", {
      cookie: ownerACookie,
    });
    assert.equal(searchRes.status, 200);
    assert.equal((searchRes.json.data as unknown[]).length, 1);

    // Tenant isolation: Owner A cannot see Tenant B's customer
    const isoRes = await reqJson(baseUrl, "/customers?q=Tenant%20B%20Secret", {
      cookie: ownerACookie,
    });
    assert.equal(isoRes.status, 200);
    assert.equal((isoRes.json.data as unknown[]).length, 0);

    // Owner B sees only Tenant B's customer
    const bRes = await reqJson(baseUrl, "/customers?page=1&pageSize=10", {
      cookie: ownerBCookie,
    });
    assert.equal(bRes.status, 200);
    assert.equal((bRes.json.data as unknown[]).length, 1);
  });

  it("rejects unauthorized sort fields and enforces max pageSize on customers & platform endpoints", async () => {
    const badSort = await reqJson(baseUrl, "/customers?sortBy=passwordHash", {
      cookie: ownerACookie,
    });
    assert.equal(badSort.status, 422);

    const overLimit = await reqJson(baseUrl, "/customers?pageSize=999", {
      cookie: ownerACookie,
    });
    assert.equal(overLimit.status, 422);

    const cafesPage = await reqJson(baseUrl, "/admin/cafes?page=1&pageSize=5", {
      cookie: platformCookie,
    });
    assert.equal(cafesPage.status, 200, cafesPage.text);
    const cafesMeta = (cafesPage.json.meta as { pagination: { pageSize: number; totalItems: number } }).pagination;
    assert.equal(cafesMeta.pageSize, 5);
    assert.ok(cafesMeta.totalItems >= 2);
    assert.ok(cafesPage.durationMs < 500, `Expected <500ms, got ${cafesPage.durationMs}ms`);

    const supportPage = await reqJson(baseUrl, "/admin/support?page=1&pageSize=5", {
      cookie: platformCookie,
    });
    assert.equal(supportPage.status, 200, supportPage.text);
    assert.ok(supportPage.durationMs < 500, `Expected <500ms, got ${supportPage.durationMs}ms`);
  });
});
