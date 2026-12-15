export type SeedProfileName = "minimal" | "demo" | "full" | "performance" | "e2e";

export interface SeedProfileConfig {
  profile: SeedProfileName;
  randomSeed: number;
  minimumBusinessTableRecords: number;
  tenants: number;
  outletsTarget: number;
  usersTarget: number;
  devicesTarget: number;
  productsTarget: number;
  ordersTarget: number;
  customersTarget: number;
  shiftsTarget: number;
  expensesTarget: number;
  suppliersTarget: number;
  purchaseOrdersTarget: number;
  refundsTarget: number;
  saasInvoicesTarget: number;
  supportCasesTarget: number;
  auditLogsTarget: number;
  historyMonths: number;
  batchSize: number;
  demoTenantOrders: number;
  demoTenantCustomers: number;
  demoTenantProducts: number;
  demoTenantStaff: number;
  demoTenantOutlets: number;
  demoTenantExpenses: number;
  demoTenantAuditLogs: number;
}

export const SEED_PROFILES: Record<SeedProfileName, SeedProfileConfig> = {
  e2e: {
    profile: "e2e",
    randomSeed: 20261208,
    minimumBusinessTableRecords: 0,
    tenants: 2,
    outletsTarget: 3,
    usersTarget: 15,
    devicesTarget: 5,
    productsTarget: 10,
    ordersTarget: 20,
    customersTarget: 15,
    shiftsTarget: 4,
    expensesTarget: 5,
    suppliersTarget: 2,
    purchaseOrdersTarget: 2,
    refundsTarget: 2,
    saasInvoicesTarget: 4,
    supportCasesTarget: 2,
    auditLogsTarget: 50,
    historyMonths: 1,
    batchSize: 200,
    demoTenantOrders: 15,
    demoTenantCustomers: 10,
    demoTenantProducts: 5,
    demoTenantStaff: 10,
    demoTenantOutlets: 3,
    demoTenantExpenses: 4,
    demoTenantAuditLogs: 30,
  },
  minimal: {
    profile: "minimal",
    randomSeed: 20261208,
    minimumBusinessTableRecords: 0,
    tenants: 2,
    outletsTarget: 4,
    usersTarget: 25,
    devicesTarget: 8,
    productsTarget: 60,
    ordersTarget: 100,
    customersTarget: 40,
    shiftsTarget: 20,
    expensesTarget: 20,
    suppliersTarget: 10,
    purchaseOrdersTarget: 15,
    refundsTarget: 5,
    saasInvoicesTarget: 12,
    supportCasesTarget: 10,
    auditLogsTarget: 300,
    historyMonths: 3,
    batchSize: 250,
    demoTenantOrders: 60,
    demoTenantCustomers: 25,
    demoTenantProducts: 30,
    demoTenantStaff: 12,
    demoTenantOutlets: 2,
    demoTenantExpenses: 12,
    demoTenantAuditLogs: 180,
  },
  demo: {
    profile: "demo",
    randomSeed: 20261208,
    minimumBusinessTableRecords: 0,
    tenants: 10,
    outletsTarget: 25,
    usersTarget: 120,
    devicesTarget: 40,
    productsTarget: 350,
    ordersTarget: 2000,
    customersTarget: 500,
    shiftsTarget: 300,
    expensesTarget: 200,
    suppliersTarget: 60,
    purchaseOrdersTarget: 120,
    refundsTarget: 50,
    saasInvoicesTarget: 120,
    supportCasesTarget: 60,
    auditLogsTarget: 6000,
    historyMonths: 6,
    batchSize: 500,
    demoTenantOrders: 800,
    demoTenantCustomers: 200,
    demoTenantProducts: 60,
    demoTenantStaff: 25,
    demoTenantOutlets: 4,
    demoTenantExpenses: 50,
    demoTenantAuditLogs: 2000,
  },
  full: {
    profile: "full",
    randomSeed: 20261208,
    minimumBusinessTableRecords: 100,
    tenants: 100,
    outletsTarget: 200,
    usersTarget: 1000,
    devicesTarget: 300,
    productsTarget: 3000,
    ordersTarget: 20000,
    customersTarget: 5000,
    shiftsTarget: 3000,
    expensesTarget: 2000,
    suppliersTarget: 500,
    purchaseOrdersTarget: 1000,
    refundsTarget: 500,
    saasInvoicesTarget: 1200,
    supportCasesTarget: 500,
    auditLogsTarget: 100000,
    historyMonths: 12,
    batchSize: 500,
    demoTenantOrders: 5000,
    demoTenantCustomers: 1000,
    demoTenantProducts: 150,
    demoTenantStaff: 100,
    demoTenantOutlets: 5,
    demoTenantExpenses: 200,
    demoTenantAuditLogs: 20000,
  },
  performance: {
    profile: "performance",
    randomSeed: 20261208,
    minimumBusinessTableRecords: 100,
    tenants: 120,
    outletsTarget: 260,
    usersTarget: 1200,
    devicesTarget: 400,
    productsTarget: 3600,
    ordersTarget: 100000,
    customersTarget: 10000,
    shiftsTarget: 6000,
    expensesTarget: 3000,
    suppliersTarget: 600,
    purchaseOrdersTarget: 1200,
    refundsTarget: 1000,
    saasInvoicesTarget: 1500,
    supportCasesTarget: 600,
    auditLogsTarget: 150000,
    historyMonths: 12,
    batchSize: 1000,
    demoTenantOrders: 15000,
    demoTenantCustomers: 2000,
    demoTenantProducts: 200,
    demoTenantStaff: 120,
    demoTenantOutlets: 5,
    demoTenantExpenses: 300,
    demoTenantAuditLogs: 30000,
  },
};

export function assertDevelopmentSeedAllowed(profile: SeedProfileName): void {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "BREZZA-SEED-001 BLOCKED: Seeding is forbidden when NODE_ENV=production.",
    );
  }
  const dbUrl = process.env.DATABASE_URL ?? "";
  if (!dbUrl) {
    throw new Error("DATABASE_URL is required for seeding.");
  }
  if (/prod|production|rds\.amazonaws\.com|neon\.tech|supabase\.co/i.test(dbUrl)) {
    throw new Error(
      "BREZZA-SEED-001 BLOCKED: Production-like DATABASE_URL detected.",
    );
  }
  if (profile !== "e2e" && process.env.ALLOW_DEVELOPMENT_SEED !== "true") {
    throw new Error(
      `BREZZA-SEED-001 BLOCKED: Set ALLOW_DEVELOPMENT_SEED=true to run profile "${profile}".`,
    );
  }
}

export function resolveSeedConfig(): SeedProfileConfig {
  const rawProfile = (process.env.SEED_PROFILE ?? "e2e").toLowerCase() as SeedProfileName;
  const base = SEED_PROFILES[rawProfile] ?? SEED_PROFILES.e2e;
  const randomSeed = Number(process.env.SEED_RANDOM_SEED ?? base.randomSeed);
  const batchSize = Number(process.env.SEED_BATCH_SIZE ?? base.batchSize);
  return {
    ...base,
    randomSeed: Number.isFinite(randomSeed) ? randomSeed : base.randomSeed,
    batchSize: Number.isFinite(batchSize) && batchSize > 0 ? batchSize : base.batchSize,
  };
}
