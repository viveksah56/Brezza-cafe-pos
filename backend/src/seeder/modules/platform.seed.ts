import { prisma } from "@/lib/dbConnect.js";
import { hashSecret } from "@/utils/password.js";
import type { SeedProfileConfig } from "../seed.config.js";
import {
  CAFE_NAME_PREFIXES,
  CAFE_NAME_SUFFIXES,
  FIRST_NAMES,
  LAST_NAMES,
  NEPAL_CITIES,
  SUPPORT_SUBJECTS,
} from "../data/nepal-catalog.js";
import { deterministicUuid, insertInChunks, seedSlug } from "../utils/identifiers.js";
import { SeededRandom } from "../utils/random.js";
import type { UserRole } from "../../../generated/prisma/client.js";

export interface SeedTenantContext {
  tenantId: string;
  slug: string;
  name: string;
  planCode: "starter" | "growth" | "pro" | "custom";
  status: "trial" | "active" | "past_due" | "suspended" | "cancelled";
  isDemo: boolean;
  isEmpty: boolean;
  outlets: { outletId: string; slug: string; name: string }[];
  users: { userId: string; role: UserRole; outletId: string | null }[];
}

export interface PlatformSeedResult {
  tenants: SeedTenantContext[];
  demoTenant: SeedTenantContext;
  platformAdminId: string;
}

const FEATURE_DEFS = [
  { featureKey: "maxOutlets", name: "Max Outlets", valueType: "integer" as const, defaultValue: 1 },
  { featureKey: "maxStaff", name: "Max Staff", valueType: "integer" as const, defaultValue: 5 },
  { featureKey: "tableManagement", name: "Table Management", valueType: "boolean" as const, defaultValue: true },
  { featureKey: "kdsDisplay", name: "Kitchen Display System", valueType: "boolean" as const, defaultValue: true },
  { featureKey: "inventoryTracking", name: "Inventory Tracking", valueType: "boolean" as const, defaultValue: true },
  { featureKey: "loyaltyProgram", name: "Loyalty Program", valueType: "boolean" as const, defaultValue: false },
  { featureKey: "udharoCredit", name: "Udharo Credit Ledger", valueType: "boolean" as const, defaultValue: false },
  { featureKey: "multiOutletHq", name: "Multi-Outlet", valueType: "boolean" as const, defaultValue: false },
  { featureKey: "offlineSync", name: "Offline Sync", valueType: "boolean" as const, defaultValue: true },
  { featureKey: "advancedReports", name: "Advanced Financial Reports", valueType: "boolean" as const, defaultValue: false },
];

export async function seedPlatformAndTenants(
  config: SeedProfileConfig,
  roleIdByKey: Map<UserRole, string>,
): Promise<PlatformSeedResult> {
  const rng = new SeededRandom(config.randomSeed);
  const now = new Date();

  // 1. Platform Settings (singleton configuration keys)
  const settingsData = [
    { key: "platform.brand", value: { name: "Brezza Café POS", currency: "NPR", timezone: "Asia/Kathmandu" } },
    { key: "platform.vat", value: { defaultRateBp: 1300, taxMode: "exclusive" } },
    { key: "platform.support", value: { phone: "+977-1-5550192", email: "support@example.test" } },
  ];
  for (const s of settingsData) {
    await prisma.platformSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }

  // 2. Feature Definitions & Plans (starter, growth, pro, custom)
  for (const fd of FEATURE_DEFS) {
    await prisma.featureDefinition.upsert({
      where: { featureKey: fd.featureKey },
      update: { name: fd.name, valueType: fd.valueType, defaultValue: fd.defaultValue },
      create: fd,
    });
  }

  const planSpecs = [
    { code: "starter", name: "Starter", visibility: "public" as const, priceNpr: 2000, basePaisa: 200000n, outletPaisa: 0n, maxBranches: 1, maxStaff: 5, order: 1 },
    { code: "growth", name: "Growth", visibility: "public" as const, priceNpr: 4500, basePaisa: 450000n, outletPaisa: 150000n, maxBranches: 3, maxStaff: 25, order: 2 },
    { code: "pro", name: "Pro", visibility: "public" as const, priceNpr: 8500, basePaisa: 850000n, outletPaisa: 200000n, maxBranches: 10, maxStaff: 150, order: 3 },
    { code: "custom", name: "Enterprise Custom", visibility: "private" as const, priceNpr: 15000, basePaisa: 1500000n, outletPaisa: 250000n, maxBranches: 25, maxStaff: 500, order: 4 },
  ] as const;

  const planVersionMap = new Map<string, string>();
  for (const p of planSpecs) {
    await prisma.platformPlan.upsert({
      where: { planId: p.code },
      update: { name: p.name, priceNpr: p.priceNpr, maxBranches: p.maxBranches, maxStaff: p.maxStaff },
      create: {
        planId: p.code,
        name: p.name,
        priceNpr: p.priceNpr,
        maxBranches: p.maxBranches,
        maxStaff: p.maxStaff,
        features: FEATURE_DEFS.map((f) => f.featureKey),
      },
    });

    const plan = await prisma.plan.upsert({
      where: { code: p.code },
      update: { name: p.name, visibility: p.visibility, displayOrder: p.order },
      create: { code: p.code, name: p.name, visibility: p.visibility, displayOrder: p.order },
    });

    const version = await prisma.planVersion.upsert({
      where: { planId_versionNumber: { planId: plan.planId, versionNumber: 1 } },
      update: {
        status: "published",
        basePricePaisa: p.basePaisa,
        outletUnitPricePaisa: p.outletPaisa,
        includedOutlets: 1,
        maxOutlets: p.maxBranches,
        maxStaff: p.maxStaff,
      },
      create: {
        planId: plan.planId,
        versionNumber: 1,
        status: "published",
        billingInterval: "monthly",
        pricingBasis: "flat_plus_outlet",
        basePricePaisa: p.basePaisa,
        outletUnitPricePaisa: p.outletPaisa,
        includedOutlets: 1,
        maxOutlets: p.maxBranches,
        maxStaff: p.maxStaff,
        effectiveAt: new Date(now.getTime() - 365 * 86_400_000),
        publishedAt: new Date(now.getTime() - 365 * 86_400_000),
      },
    });
    planVersionMap.set(p.code, version.versionId);

    for (const fd of FEATURE_DEFS) {
      const enabled =
        p.code === "pro" ||
        p.code === "custom" ||
        (p.code === "growth" && fd.featureKey !== "multiOutletHq") ||
        (p.code === "starter" &&
          ["maxOutlets", "maxStaff", "tableManagement", "kdsDisplay", "offlineSync"].includes(fd.featureKey));
      await prisma.planFeature.upsert({
        where: { planVersionId_featureKey: { planVersionId: version.versionId, featureKey: fd.featureKey } },
        update: { value: fd.featureKey === "maxOutlets" ? p.maxBranches : fd.featureKey === "maxStaff" ? p.maxStaff : enabled },
        create: {
          planVersionId: version.versionId,
          featureKey: fd.featureKey,
          value: fd.featureKey === "maxOutlets" ? p.maxBranches : fd.featureKey === "maxStaff" ? p.maxStaff : enabled,
          isUnlimited: p.code === "custom" && fd.valueType === "integer",
        },
      });
    }
  }

  // 3. Shared password & PIN hashes (computed once with Argon2 for speed + security)
  const devPassword = process.env.SEED_DEFAULT_PASSWORD ?? "password";
  const devPin = process.env.SEED_DEFAULT_PIN ?? "1234";
  const [sharedPasswordHash, sharedPinHash] = await Promise.all([
    hashSecret(devPassword),
    hashSecret(devPin),
  ]);

  // Ensure canonical demo tenant is Pro & active
  const demoTenantRec = await prisma.tenant.upsert({
    where: { slug: "brezza-demo-cafe" },
    update: { planId: "pro", status: "active" },
    create: {
      slug: "brezza-demo-cafe",
      name: "Brezza Demo Café",
      planId: "pro",
      status: "active",
      panVatNo: "301000001",
      settings: { syntheticFixture: true, currency: "NPR", timezone: "Asia/Kathmandu", language: "en" },
    },
  });

  // 4. Generate Tenants (50 Starter, 30 Growth, 15 Pro, 5 Custom in full profile)
  const tenantRows: {
    tenantId: string;
    slug: string;
    name: string;
    panVatNo: string;
    planId: "starter" | "growth" | "pro" | "custom";
    status: "trial" | "active" | "past_due" | "suspended" | "cancelled";
    trialEndsAt: Date | null;
    subscriptionEndsAt: Date;
    settings: object;
  }[] = [];

  const totalTenants = Math.max(2, config.tenants);
  for (let i = 1; i < totalTenants; i++) {
    const idx = i;
    const isEmpty = i === totalTenants - 1 && config.tenants >= 10;
    const planCode: "starter" | "growth" | "pro" | "custom" =
      i <= Math.floor(totalTenants * 0.5)
        ? "starter"
        : i <= Math.floor(totalTenants * 0.8)
          ? "growth"
          : i <= Math.floor(totalTenants * 0.95)
            ? "pro"
            : "custom";

    const status = isEmpty
      ? "active"
      : rng.weightedPick([
          { value: "active" as const, weight: 72 },
          { value: "trial" as const, weight: 14 },
          { value: "past_due" as const, weight: 7 },
          { value: "suspended" as const, weight: 4 },
          { value: "cancelled" as const, weight: 3 },
        ]);

    const loc = NEPAL_CITIES[idx % NEPAL_CITIES.length]!;
    const area = loc.areas[idx % loc.areas.length]!;
    const prefix = CAFE_NAME_PREFIXES[idx % CAFE_NAME_PREFIXES.length]!;
    const suffix = CAFE_NAME_SUFFIXES[(idx >> 1) % CAFE_NAME_SUFFIXES.length]!;
    const name = isEmpty
      ? "Empty Fixture Café (Zero State)"
      : `${prefix} ${suffix} — ${area} #${String(idx).padStart(3, "0")}`;

    tenantRows.push({
      tenantId: deterministicUuid("tenant", idx),
      slug: isEmpty ? seedSlug("tenant", "empty") : seedSlug("tenant", idx),
      name,
      panVatNo: `301${String(100000 + idx)}`,
      planId: planCode,
      status,
      trialEndsAt: status === "trial" ? new Date(now.getTime() + 10 * 86_400_000) : null,
      subscriptionEndsAt: new Date(now.getTime() + 30 * 86_400_000),
      settings: {
        syntheticFixture: true,
        city: loc.city,
        area,
        currency: "NPR",
        timezone: "Asia/Kathmandu",
        language: idx % 5 === 0 ? "ne" : "en",
        businessDayCutoff: "04:00",
        isEmptyFixture: isEmpty,
      },
    });
  }

  await insertInChunks(tenantRows, config.batchSize, (chunk) =>
    prisma.tenant.createMany({ data: chunk, skipDuplicates: true }),
  );

  // Build unified tenant context list (demo tenant + generated tenants)
  const demoCtx: SeedTenantContext = {
    tenantId: demoTenantRec.tenantId,
    slug: demoTenantRec.slug,
    name: demoTenantRec.name,
    planCode: "pro",
    status: "active",
    isDemo: true,
    isEmpty: false,
    outlets: [],
    users: [],
  };

  const allTenants: SeedTenantContext[] = [
    demoCtx,
    ...tenantRows.map((t, idx) => ({
      tenantId: t.tenantId,
      slug: t.slug,
      name: t.name,
      planCode: t.planId,
      status: t.status,
      isDemo: false,
      isEmpty: idx === tenantRows.length - 1 && config.tenants >= 10,
      outlets: [],
      users: [],
    })),
  ];

  // 5. Seed Outlets (~200+ total in full profile, Starter strictly 1 outlet)
  const existingDemoOutlets = await prisma.outlet.findMany({
    where: { tenantId: demoTenantRec.tenantId },
    orderBy: { createdAt: "asc" },
  });
  for (const o of existingDemoOutlets) {
    demoCtx.outlets.push({ outletId: o.outletId, slug: o.slug, name: o.name });
  }
  const extraDemoOutletsNeeded = Math.max(0, config.demoTenantOutlets - demoCtx.outlets.length);
  const outletRows: {
    outletId: string;
    slug: string;
    tenantId: string;
    name: string;
    address: string;
    vatRateBp: number;
    serviceChargeBp: number;
  }[] = [];

  for (let d = 1; d <= extraDemoOutletsNeeded; d++) {
    const loc = NEPAL_CITIES[d % NEPAL_CITIES.length]!;
    const area = loc.areas[d % loc.areas.length]!;
    const outletId = deterministicUuid("outlet-demo", d);
    const slug = seedSlug("outlet-demo", d);
    const name = `Brezza ${area} Branch ${d}`;
    outletRows.push({
      outletId,
      slug,
      tenantId: demoTenantRec.tenantId,
      name,
      address: `${area}, ${loc.city}`,
      vatRateBp: 1300,
      serviceChargeBp: d % 2 === 0 ? 1000 : 0,
    });
    demoCtx.outlets.push({ outletId, slug, name });
  }

  for (let i = 1; i < allTenants.length; i++) {
    const t = allTenants[i]!;
    const maxForPlan = t.planCode === "starter" ? 1 : t.planCode === "growth" ? 3 : 4;
    const count = t.isEmpty ? 1 : t.planCode === "starter" ? 1 : rng.int(2, maxForPlan);
    for (let o = 1; o <= count; o++) {
      const loc = NEPAL_CITIES[(i + o) % NEPAL_CITIES.length]!;
      const area = loc.areas[(i + o) % loc.areas.length]!;
      const outletId = deterministicUuid("outlet", `${i}-${o}`);
      const slug = seedSlug("outlet", `${i}-${o}`);
      const name = o === 1 ? `${area} Flagship` : `${area} Outlet ${o}`;
      outletRows.push({
        outletId,
        slug,
        tenantId: t.tenantId,
        name,
        address: `${area}, ${loc.city}`,
        vatRateBp: 1300,
        serviceChargeBp: o % 3 === 0 ? 1000 : 0,
      });
      t.outlets.push({ outletId, slug, name });
    }
  }

  await insertInChunks(outletRows, config.batchSize, (chunk) =>
    prisma.outlet.createMany({ data: chunk, skipDuplicates: true }),
  );

  // 6. Subscriptions, Changes, Invoices, Invoice Lines, Billing Payments, Overrides
  const subRows: {
    subscriptionId: string;
    tenantId: string;
    planVersionId: string;
    status: "trialing" | "active" | "past_due" | "suspended" | "cancelled" | "expired";
    periodStart: Date;
    periodEnd: Date;
    graceEndsAt: Date | null;
  }[] = [];
  const changeRows: {
    changeId: string;
    tenantId: string;
    subscriptionId: string;
    fromPlanVersionId: string;
    toPlanVersionId: string;
    changeKind: "upgrade" | "downgrade" | "renewal";
    timing: "immediate" | "period_end";
    status: "applied";
    quoteAmountPaisa: bigint;
    billableOutlets: number;
    idempotencyKey: string;
    effectiveAt: Date;
    expiresAt: Date;
  }[] = [];
  const invoiceRows: {
    invoiceId: string;
    invoiceNumber: string;
    tenantId: string;
    subscriptionId: string;
    planVersionId: string;
    periodKey: string;
    kind: "initial" | "renewal" | "upgrade" | "adjustment";
    status: "paid" | "open" | "partially_paid" | "void";
    subtotalPaisa: bigint;
    taxPaisa: bigint;
    totalPaisa: bigint;
    paidPaisa: bigint;
    dueAt: Date;
    issuedAt: Date;
    paidAt: Date | null;
  }[] = [];
  const invoiceLineRows: {
    lineId: string;
    invoiceId: string;
    tenantId: string;
    description: string;
    quantity: number;
    unitPricePaisa: bigint;
    amountPaisa: bigint;
  }[] = [];
  const billingPaymentRows: {
    billingPaymentId: string;
    invoiceId: string;
    tenantId: string;
    method: "bank_transfer" | "fonepay" | "esewa" | "khalti";
    amountPaisa: bigint;
    referenceNo: string;
    status: "verified" | "pending";
    verifiedAt: Date | null;
    idempotencyKey: string;
  }[] = [];
  const overrideRows: {
    overrideId: string;
    tenantId: string;
    featureKey: string;
    value: boolean;
    reason: string;
  }[] = [];

  const monthsPerTenant = Math.max(2, Math.ceil(config.saasInvoicesTarget / Math.max(1, allTenants.length)));
  let invSeq = 1;

  const existingSubs = await prisma.subscription.findMany({
    select: { subscriptionId: true, tenantId: true },
  });
  const existingSubByTenant = new Map(existingSubs.map((s) => [s.tenantId, s.subscriptionId]));

  for (let i = 0; i < allTenants.length; i++) {
    const t = allTenants[i]!;
    const pvId = planVersionMap.get(t.planCode)!;
    const existingSubId = existingSubByTenant.get(t.tenantId);
    const subId = existingSubId ?? deterministicUuid("subscription", t.tenantId);
    const subStatus =
      t.status === "trial"
        ? ("trialing" as const)
        : t.status === "past_due"
          ? ("past_due" as const)
          : t.status === "suspended"
            ? ("suspended" as const)
            : t.status === "cancelled"
              ? ("cancelled" as const)
              : ("active" as const);

    if (!existingSubId) {
      subRows.push({
        subscriptionId: subId,
        tenantId: t.tenantId,
        planVersionId: pvId,
        status: subStatus,
        periodStart: new Date(now.getTime() - 15 * 86_400_000),
        periodEnd: new Date(now.getTime() + 15 * 86_400_000),
        graceEndsAt: subStatus === "past_due" ? new Date(now.getTime() + 5 * 86_400_000) : null,
      });
    }

    if (i > 0 && (i % 2 === 0 || changeRows.length < 120)) {
      const starterPv = planVersionMap.get("starter")!;
      const repeat = i <= 5 ? 2 : 1;
      for (let r = 0; r < repeat; r++) {
        changeRows.push({
          changeId: deterministicUuid("sub-change", `${t.tenantId}-${r}`),
          tenantId: t.tenantId,
          subscriptionId: subId,
          fromPlanVersionId: starterPv,
          toPlanVersionId: pvId,
          changeKind: t.planCode === "starter" ? "renewal" : "upgrade",
          timing: "immediate",
          status: "applied",
          quoteAmountPaisa: 250000n,
          billableOutlets: t.outlets.length,
          idempotencyKey: seedSlug("subchg", `${t.tenantId}-${r}`),
          effectiveAt: new Date(now.getTime() - (30 + r) * 86_400_000),
          expiresAt: new Date(now.getTime() - (29 + r) * 86_400_000),
        });
      }
    }

    if (t.planCode === "custom" || i % 2 === 0) {
      overrideRows.push({
        overrideId: deterministicUuid("override", `${t.tenantId}-reports`),
        tenantId: t.tenantId,
        featureKey: "advancedReports",
        value: true,
        reason: "Seeded promotional entitlement",
      });
      overrideRows.push({
        overrideId: deterministicUuid("override", `${t.tenantId}-loyalty`),
        tenantId: t.tenantId,
        featureKey: "loyaltyProgram",
        value: true,
        reason: "Seeded loyalty trial entitlement",
      });
    }

    const basePlan = planSpecs.find((p) => p.code === t.planCode)!;
    for (let m = 0; m < monthsPerTenant; m++) {
      const invId = deterministicUuid("saas-invoice", `${i}-${m}`);
      const issuedAt = new Date(now.getTime() - m * 30 * 86_400_000);
      const periodKey = `${issuedAt.getUTCFullYear()}-${String(issuedAt.getUTCMonth() + 1).padStart(2, "0")}`;
      const isPaid = m > 0 || t.status === "active";
      const subtotal = basePlan.basePaisa + BigInt(Math.max(0, t.outlets.length - 1)) * basePlan.outletPaisa;
      const tax = (subtotal * 1300n) / 10000n;
      const total = subtotal + tax;
      const status = isPaid ? ("paid" as const) : ("open" as const);

      invoiceRows.push({
        invoiceId: invId,
        invoiceNumber: `BRZ-INV-${String(invSeq++).padStart(6, "0")}`,
        tenantId: t.tenantId,
        subscriptionId: subId,
        planVersionId: pvId,
        periodKey,
        kind: m === monthsPerTenant - 1 ? "initial" : "renewal",
        status,
        subtotalPaisa: subtotal,
        taxPaisa: tax,
        totalPaisa: total,
        paidPaisa: isPaid ? total : 0n,
        dueAt: new Date(issuedAt.getTime() + 7 * 86_400_000),
        issuedAt,
        paidAt: isPaid ? new Date(issuedAt.getTime() + 86_400_000) : null,
      });

      invoiceLineRows.push({
        lineId: deterministicUuid("saas-inv-line", `${i}-${m}`),
        invoiceId: invId,
        tenantId: t.tenantId,
        description: `${basePlan.name} Plan (${t.outlets.length} outlet(s))`,
        quantity: 1,
        unitPricePaisa: subtotal,
        amountPaisa: subtotal,
      });

      if (isPaid) {
        billingPaymentRows.push({
          billingPaymentId: deterministicUuid("saas-bill-pay", `${i}-${m}`),
          invoiceId: invId,
          tenantId: t.tenantId,
          method: rng.pick(["bank_transfer", "fonepay", "esewa", "khalti"]),
          amountPaisa: total,
          referenceNo: `SAAS-REF-${String(invSeq).padStart(6, "0")}`,
          status: "verified",
          verifiedAt: new Date(issuedAt.getTime() + 86_400_000),
          idempotencyKey: seedSlug("saaspay", `${i}-${m}`),
        });
      }
    }
  }

  await insertInChunks(subRows, config.batchSize, (c) => prisma.subscription.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(changeRows, config.batchSize, (c) => prisma.subscriptionChange.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(invoiceRows, config.batchSize, (c) => prisma.subscriptionInvoice.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(invoiceLineRows, config.batchSize, (c) => prisma.subscriptionInvoiceLine.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(billingPaymentRows, config.batchSize, (c) => prisma.subscriptionBillingPayment.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(overrideRows, config.batchSize, (c) => prisma.tenantFeatureOverride.createMany({ data: c, skipDuplicates: true }));

  // 7. Users (existing .gmail.com preserved + .example.test accounts + 100 staff on demo tenant + distributed staff)
  const exampleTestAccounts: { name: string; email: string; role: UserRole }[] = [
    { name: "Platform Admin (Test)", email: "platform-admin@example.test", role: "platform_admin" },
    { name: "Café Owner (Test)", email: "owner@example.test", role: "owner" },
    { name: "Outlet Manager (Test)", email: "manager@example.test", role: "branch_manager" },
    { name: "POS Cashier (Test)", email: "cashier@example.test", role: "cashier" },
    { name: "Barista KDS (Test)", email: "barista@example.test", role: "barista" },
    { name: "Table Waiter (Test)", email: "waiter@example.test", role: "waiter" },
    { name: "Finance Accountant (Test)", email: "accountant@example.test", role: "accountant" },
    { name: "Inventory Staff (Test)", email: "inventory@example.test", role: "inventory_manager" },
  ];

  const userRows: {
    userId: string;
    slug: string;
    tenantId: string;
    outletId: string | null;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    roleId: string | null;
    pinHash: string;
    passwordHash: string;
    isActive: boolean;
    isVerified: boolean;
    status: "active" | "inactive" | "suspended";
  }[] = [];

  for (const acc of exampleTestAccounts) {
    const uid = deterministicUuid("user-example", acc.email);
    const outletId = acc.role === "platform_admin" ? null : (demoCtx.outlets[0]?.outletId ?? null);
    userRows.push({
      userId: uid,
      slug: seedSlug("user", acc.email.split("@")[0]!),
      tenantId: demoCtx.tenantId,
      outletId,
      name: acc.name,
      email: acc.email,
      phone: "+977-9800000000",
      role: acc.role,
      roleId: roleIdByKey.get(acc.role) ?? null,
      pinHash: sharedPinHash,
      passwordHash: sharedPasswordHash,
      isActive: true,
      isVerified: true,
      status: "active",
    });
    demoCtx.users.push({ userId: uid, role: acc.role, outletId });
  }

  // Add existing demo users into demoCtx.users
  const existingDemoUsers = await prisma.user.findMany({
    where: { tenantId: demoCtx.tenantId },
    select: { userId: true, role: true, outletId: true },
  });
  for (const u of existingDemoUsers) {
    demoCtx.users.push(u);
  }

  const demoStaffRoles: UserRole[] = ["cashier", "barista", "waiter", "branch_manager", "manager", "accountant", "inventory_manager", "employee"];
  const demoExtraStaff = Math.max(0, config.demoTenantStaff - demoCtx.users.length);
  for (let s = 1; s <= demoExtraStaff; s++) {
    const uid = deterministicUuid("user-demo", s);
    const role = demoStaffRoles[s % demoStaffRoles.length]!;
    const outlet = demoCtx.outlets[s % demoCtx.outlets.length]!;
    const name = `${FIRST_NAMES[s % FIRST_NAMES.length]} ${LAST_NAMES[(s * 3) % LAST_NAMES.length]}`;
    const status = s % 25 === 0 ? ("suspended" as const) : s % 19 === 0 ? ("inactive" as const) : ("active" as const);
    userRows.push({
      userId: uid,
      slug: seedSlug("user-demo", s),
      tenantId: demoCtx.tenantId,
      outletId: outlet.outletId,
      name,
      email: `staff.demo.${String(s).padStart(3, "0")}@example.test`,
      phone: `+977-9801${String(100000 + s)}`,
      role,
      roleId: roleIdByKey.get(role) ?? null,
      pinHash: sharedPinHash,
      passwordHash: sharedPasswordHash,
      isActive: status === "active",
      isVerified: status === "active",
      status,
    });
    demoCtx.users.push({ userId: uid, role, outletId: outlet.outletId });
  }

  // Staff for all other tenants (respecting plan maxStaff)
  const perTenantUsers = Math.max(2, Math.ceil((config.usersTarget - config.demoTenantStaff) / Math.max(1, allTenants.length - 1)));
  for (let i = 1; i < allTenants.length; i++) {
    const t = allTenants[i]!;
    const maxStaff = t.planCode === "starter" ? 5 : perTenantUsers;
    const count = t.isEmpty ? 1 : Math.min(maxStaff, perTenantUsers);
    for (let u = 1; u <= count; u++) {
      const role: UserRole = u === 1 ? "owner" : demoStaffRoles[u % demoStaffRoles.length]!;
      const outlet = t.outlets[u % t.outlets.length]!;
      const uid = deterministicUuid("user-tenant", `${i}-${u}`);
      const name = `${FIRST_NAMES[(i + u) % FIRST_NAMES.length]} ${LAST_NAMES[(i * 2 + u) % LAST_NAMES.length]}`;
      userRows.push({
        userId: uid,
        slug: seedSlug("user-t", `${i}-${u}`),
        tenantId: t.tenantId,
        outletId: role === "owner" ? null : outlet.outletId,
        name,
        email: `${role}.${String(i).padStart(3, "0")}.${u}@example.test`,
        phone: `+977-9802${String(i * 100 + u).padStart(6, "0")}`,
        role,
        roleId: roleIdByKey.get(role) ?? null,
        pinHash: sharedPinHash,
        passwordHash: sharedPasswordHash,
        isActive: true,
        isVerified: true,
        status: "active",
      });
      t.users.push({ userId: uid, role, outletId: role === "owner" ? null : outlet.outletId });
    }
  }

  await insertInChunks(userRows, config.batchSize, (c) => prisma.user.createMany({ data: c, skipDuplicates: true }));

  const platformAdmin = await prisma.user.findFirst({
    where: { role: "platform_admin" },
    select: { userId: true },
  });
  const platformAdminId = platformAdmin?.userId ?? deterministicUuid("user-example", "platform-admin@example.test");

  // 8. Support Cases (500+ in full profile)
  const supportRows: {
    caseId: string;
    slug: string;
    tenantId: string;
    branchName: string;
    issue: string;
    notes: string;
    status: "open" | "investigating" | "resolved";
    assignedToId: string;
    createdAt: Date;
  }[] = [];

  for (let s = 1; s <= config.supportCasesTarget; s++) {
    const t = allTenants[s % (allTenants.length - 1)]!;
    const outlet = t.outlets[0];
    const subject = SUPPORT_SUBJECTS[s % SUPPORT_SUBJECTS.length]!;
    supportRows.push({
      caseId: deterministicUuid("support-case", s),
      slug: seedSlug("support", s),
      tenantId: t.tenantId,
      branchName: outlet?.name ?? "Main Outlet",
      issue: subject,
      notes: `Synthetic support ticket #${s} for ${t.name}`,
      status: s % 3 === 0 ? "resolved" : s % 3 === 1 ? "open" : "investigating",
      assignedToId: platformAdminId,
      createdAt: new Date(now.getTime() - rng.int(0, 90) * 86_400_000),
    });
  }
  await insertInChunks(supportRows, config.batchSize, (c) => prisma.supportCase.createMany({ data: c, skipDuplicates: true }));

  return { tenants: allTenants, demoTenant: demoCtx, platformAdminId };
}
