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
    text,
    cookies: res.headers.getSetCookie?.().join("; ") ?? "",
  };
}

describe("ChiyaPOS BREZZA-SUBSCRIPTION-001: Dynamic Plan Builder, Assignment & Overrides", () => {
  let adminPool: pg.Pool;
  let server: ReturnType<typeof app.listen>;
  let baseUrl = "";

  let platformCookie = "";
  let ownerCookie = "";
  let tenantId = "";

  let customVersionId = "";
  let overrideId = "";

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

    const t = await adminPrisma.tenant.create({
      data: {
        slug: `sub-master-${suf}`,
        name: "Sub Master Cafe",
        planId: "starter",
        status: "active",
      },
    });
    tenantId = t.tenantId;

    await adminPrisma.outlet.create({
      data: {
        slug: `sub-out-${suf}`,
        tenantId,
        name: "Main Counter",
        vatRateBp: 1300,
      },
    });

    const platEmail = `sub-plat-${suf}@test.local`;
    const ownEmail = `sub-own-${suf}@test.local`;

    await adminPrisma.user.createMany({
      data: [
        {
          slug: `sub-plat-${suf}`,
          tenantId,
          outletId: null,
          name: "Sub Platform Admin",
          email: platEmail,
          role: "platform_admin",
          passwordHash,
          pinHash,
          isActive: true,
          status: "active",
        },
        {
          slug: `sub-own-${suf}`,
          tenantId,
          outletId: null,
          name: "Sub Owner",
          email: ownEmail,
          role: "owner",
          passwordHash,
          pinHash,
          isActive: true,
          status: "active",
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

    ownerCookie = (
      await reqJson(baseUrl, "/auth/login", {
        method: "POST",
        body: { email: ownEmail, password: "TestPass123!" },
      })
    ).cookies;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await adminPool.end();
  });

  it("rejects enabling unimplemented features and missing dependencies", async () => {
    const suf = Date.now().toString().slice(-6);
    const unimplRes = await reqJson(baseUrl, "/platform/plans", {
      method: "POST",
      cookie: platformCookie,
      body: {
        code: `bad_unimpl_${suf}`,
        name: "Bad Unimpl",
        visibility: "private",
        billingInterval: "monthly",
        pricingBasis: "flat_plus_outlet",
        basePricePaisa: "450000",
        outletUnitPricePaisa: "0",
        includedOutlets: 1,
        trialDays: 14,
        graceDays: 7,
        auditWindowDays: 90,
        features: [{ featureKey: "loyaltyUdharo", value: true, isUnlimited: false }],
      },
    });
    assert.equal(unimplRes.status, 422);

    const depRes = await reqJson(baseUrl, "/platform/plans", {
      method: "POST",
      cookie: platformCookie,
      body: {
        code: `bad_dep_${suf}`,
        name: "Bad Dep",
        visibility: "private",
        billingInterval: "monthly",
        pricingBasis: "flat_plus_outlet",
        basePricePaisa: "450000",
        outletUnitPricePaisa: "0",
        includedOutlets: 3,
        trialDays: 14,
        graceDays: 7,
        auditWindowDays: 90,
        features: [{ featureKey: "multiOutlet", value: true, isUnlimited: false }],
      },
    });
    assert.equal(depRes.status, 422);
  });

  it("creates, publishes, and enforces immutability on Custom Growth private plan", async () => {
    const suf = Date.now().toString().slice(-6);
    const createRes = await reqJson(baseUrl, "/platform/plans", {
      method: "POST",
      cookie: platformCookie,
      body: {
        code: `custom_growth_${suf}`,
        name: "Custom Growth",
        description: "Custom subscription for growing cafés",
        visibility: "private",
        displayOrder: 50,
        billingInterval: "monthly",
        pricingBasis: "flat_plus_outlet",
        basePricePaisa: "450000",
        outletUnitPricePaisa: "0",
        includedOutlets: 3,
        maxOutlets: 3,
        maxStaff: 15,
        trialDays: 14,
        graceDays: 7,
        auditWindowDays: 180,
        features: [
          { featureKey: "kds", value: true, isUnlimited: false },
          { featureKey: "tableManagement", value: true, isUnlimited: false },
          { featureKey: "inventory", value: true, isUnlimited: false },
          { featureKey: "multiOutlet", value: false, isUnlimited: false },
        ],
      },
    });
    assert.equal(createRes.status, 201, createRes.text);
    const createdData = createRes.json.data as { versionId: string; status: string };
    assert.equal(createdData.status, "draft");
    customVersionId = createdData.versionId;

    const publishRes = await reqJson(baseUrl, `/platform/plans/${customVersionId}/publish`, {
      method: "POST",
      cookie: platformCookie,
    });
    assert.equal(publishRes.status, 200, publishRes.text);

    const mutateRes = await reqJson(baseUrl, `/platform/plans/${customVersionId}/draft`, {
      method: "PATCH",
      cookie: platformCookie,
      body: { basePricePaisa: "999999" },
    });
    assert.equal(mutateRes.status, 409);
  });

  it("assigns Custom Growth to tenant, verifies usage quotas, and grants/revokes feature overrides", async () => {
    const assignRes = await reqJson(baseUrl, "/platform/subscriptions/assign", {
      method: "POST",
      cookie: platformCookie,
      body: {
        tenantId,
        planVersionId: customVersionId,
        billingInterval: "monthly",
        startTrial: true,
        reason: "Assign Custom Growth trial to growing café",
      },
    });
    assert.equal(assignRes.status, 200, assignRes.text);
    const assignData = assignRes.json.data as {
      planName: string;
      status: string;
    };
    assert.equal(assignData.planName, "Custom Growth");
    assert.equal(assignData.status, "trialing");

    const usageRes = await reqJson(baseUrl, "/subscription/usage", {
      cookie: ownerCookie,
    });
    assert.equal(usageRes.status, 200, usageRes.text);
    const usageData = usageRes.json.data as {
      quotas: { outlets: { used: number; limit: number }; staff: { used: number; limit: number } };
    };
    assert.equal(usageData.quotas.outlets.limit, 3);
    assert.equal(usageData.quotas.staff.limit, 15);

    const grantRes = await reqJson(baseUrl, `/platform/tenants/${tenantId}/overrides`, {
      method: "POST",
      cookie: platformCookie,
      body: {
        featureKey: "multiOutlet",
        value: true,
        reason: "Temporary multi-outlet pilot",
      },
    });
    assert.equal(grantRes.status, 201, grantRes.text);
    overrideId = (grantRes.json.data as { overrideId: string }).overrideId;

    const entAfterGrant = await reqJson(baseUrl, "/subscription/entitlements", {
      cookie: ownerCookie,
    });
    assert.equal(entAfterGrant.status, 200);
    const featAfterGrant = (
      entAfterGrant.json.data as { features: Record<string, { enabled: boolean }> }
    ).features;
    assert.equal(featAfterGrant.multiOutlet?.enabled, true);

    const platInspect = await reqJson(baseUrl, `/platform/tenants/${tenantId}/entitlements`, {
      cookie: platformCookie,
    });
    assert.equal(platInspect.status, 200);

    const revokeRes = await reqJson(
      baseUrl,
      `/platform/tenants/${tenantId}/overrides/${overrideId}/revoke`,
      { method: "POST", cookie: platformCookie },
    );
    assert.equal(revokeRes.status, 200, revokeRes.text);

    const entAfterRevoke = await reqJson(baseUrl, "/subscription/entitlements", {
      cookie: ownerCookie,
    });
    const featAfterRevoke = (
      entAfterRevoke.json.data as { features: Record<string, { enabled: boolean }> }
    ).features;
    assert.equal(featAfterRevoke.multiOutlet?.enabled, false);
  });
});
