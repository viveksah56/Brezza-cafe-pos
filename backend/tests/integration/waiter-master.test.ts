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

describe("ChiyaPOS BREZZA-WAITER-MASTER-001: Waiter Dashboard, Serving & Security", () => {
  let adminPool: pg.Pool;
  let server: ReturnType<typeof app.listen>;
  let baseUrl = "";

  let tenantId = "";
  let outletAId = "";
  let outletBId = "";
  let waiterCookie = "";
  let orderId = "";
  let queuedTicketId = "";
  let readyTicketId = "";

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

    const adminPrisma = new PrismaClient({ adapter: new PrismaPg(adminPool) });
    const passwordHash = await hashSecret("TestPass123!");
    const pinHash = await hashSecret("1234");
    const suf = Date.now().toString().slice(-6);

    const tenant = await adminPrisma.tenant.create({
      data: {
        slug: `waiter-test-${suf}`,
        name: "Waiter Test Cafe",
        planId: "pro",
        status: "active",
      },
    });
    tenantId = tenant.tenantId;

    const outletA = await adminPrisma.outlet.create({
      data: {
        slug: `wtr-out-a-${suf}`,
        tenantId,
        name: "Garden Patio A",
        vatRateBp: 1300,
      },
    });
    outletAId = outletA.outletId;

    const outletB = await adminPrisma.outlet.create({
      data: {
        slug: `wtr-out-b-${suf}`,
        tenantId,
        name: "Other Branch B",
        vatRateBp: 1300,
      },
    });
    outletBId = outletB.outletId;

    const waiterEmail = `waiter-m-${suf}@test.local`;
    const waiter = await adminPrisma.user.create({
      data: {
        slug: `waiter-m-${suf}`,
        tenantId,
        outletId: outletAId,
        name: "Waiter One",
        email: waiterEmail,
        role: "waiter",
        passwordHash,
        pinHash,
        isActive: true,
      },
    });

    const table = await adminPrisma.cafeTable.create({
      data: {
        slug: `tbl-wtr-${suf}`,
        tenantId,
        outletId: outletAId,
        name: "Table 01",
        capacity: 4,
        status: "occupied",
      },
    });

    const order = await adminPrisma.cafeOrder.create({
      data: {
        slug: `ord-wtr-${suf}`,
        tenantId,
        outletId: outletAId,
        tableId: table.tableId,
        createdById: waiter.userId,
        orderNumber: `ORD-WTR-${suf}`,
        orderType: "dine_in",
        status: "preparing",
        totalPaisa: 45000n,
      },
    });
    orderId = order.orderId;

    const qTicket = await adminPrisma.kitchenTicket.create({
      data: {
        tenantId,
        outletId: outletAId,
        orderId,
        ticketNumber: `KOT-Q-${suf}`,
        orderRevision: 1n,
        station: "kitchen",
        status: "queued",
      },
    });
    queuedTicketId = qTicket.ticketId;

    const rTicket = await adminPrisma.kitchenTicket.create({
      data: {
        tenantId,
        outletId: outletAId,
        orderId,
        ticketNumber: `KOT-R-${suf}`,
        orderRevision: 1n,
        station: "barista",
        status: "ready",
      },
    });
    readyTicketId = rTicket.ticketId;

    await adminPrisma.kitchenTicketLine.create({
      data: {
        tenantId,
        ticketId: readyTicketId,
        itemNameSnapshot: "Cappuccino",
        quantity: 2,
        status: "ready",
      },
    });

    await adminPrisma.$disconnect();

    const loginRes = await reqJson(baseUrl, "/auth/login", {
      method: "POST",
      body: { email: waiterEmail, password: "TestPass123!" },
    });
    assert.equal(loginRes.status, 200);
    waiterCookie = loginRes.cookies;
  });

  after(async () => {
    const adminPrisma = new PrismaClient({ adapter: new PrismaPg(adminPool) });
    await adminPrisma.tenant.deleteMany({ where: { tenantId } });
    await adminPrisma.$disconnect();
    await adminPool.end();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("enforces outlet isolation and restricts waiter from cashier/manager/admin endpoints", async () => {
    const okDash = await reqJson(baseUrl, `/waiter/dashboard?outletId=${outletAId}`, {
      cookie: waiterCookie,
    });
    assert.equal(okDash.status, 200);
    const data = okDash.json.data as {
      kpis: { readyToServe: number; occupiedTables: number };
      readyToServe: Array<{ ticketId: string }>;
    };
    assert.equal(data.kpis.readyToServe, 1);
    assert.equal(data.kpis.occupiedTables, 1);
    assert.equal(data.readyToServe[0]?.ticketId, readyTicketId);

    const forbiddenOutlet = await reqJson(
      baseUrl,
      `/waiter/dashboard?outletId=${outletBId}`,
      { cookie: waiterCookie },
    );
    assert.equal(forbiddenOutlet.status, 403);

    const forbiddenCashier = await reqJson(baseUrl, "/cashier/dashboard", {
      cookie: waiterCookie,
    });
    assert.equal(forbiddenCashier.status, 403);

    const forbiddenMgr = await reqJson(baseUrl, "/manager/dashboard", {
      cookie: waiterCookie,
    });
    assert.equal(forbiddenMgr.status, 403);

    const forbiddenAdmin = await reqJson(baseUrl, "/admin/overview", {
      cookie: waiterCookie,
    });
    assert.equal(forbiddenAdmin.status, 403);
  });

  it("serves ready tickets, rejects queued tickets, and records bill requests", async () => {
    const badServe = await reqJson(
      baseUrl,
      `/waiter/tickets/${queuedTicketId}/serve`,
      { method: "POST", cookie: waiterCookie },
    );
    assert.equal(badServe.status, 409);

    const okServe = await reqJson(
      baseUrl,
      `/waiter/tickets/${readyTicketId}/serve`,
      { method: "POST", cookie: waiterCookie },
    );
    assert.equal(okServe.status, 200);

    const dupServe = await reqJson(
      baseUrl,
      `/waiter/tickets/${readyTicketId}/serve`,
      { method: "POST", cookie: waiterCookie },
    );
    assert.equal(dupServe.status, 409);

    const billRes = await reqJson(
      baseUrl,
      `/waiter/orders/${orderId}/request-bill`,
      {
        method: "POST",
        cookie: waiterCookie,
        body: { note: "Customer ready to pay by QR" },
      },
    );
    assert.equal(billRes.status, 200);
  });
});
