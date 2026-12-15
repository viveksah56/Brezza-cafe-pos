import "@/config/env.js";
import { Pool } from "pg";

export const EXEMPT_TABLES: Record<string, string> = {
  _prisma_migrations: "Prisma internal migration history",
  roles: "Fixed canonical RBAC role registry (11 system roles)",
  feature_definitions: "Canonical subscription feature flag registry (10 keys)",
  plans: "Canonical SaaS plan tiers (starter, growth, pro, custom)",
  plan_versions: "Canonical published plan versions",
  plan_features: "Plan-to-feature matrix entries",
  platform_plans: "Legacy platform plan summary rows",
  platform_settings: "Singleton platform configuration keys",
  refresh_tokens: "Authentication session secret tokens (runtime only)",
  rate_limit_buckets: "Transient rate-limiter state",
  support_access_grants: "Scoped test-only support grants (must not be bulk-populated)",
  subscription_payments: "Legacy subscription payment table (replaced by subscription_billing_payments)",
};

export interface TableCountReport {
  table: string;
  count: number;
  exemptReason: string | null;
  meetsTarget: boolean;
}

export async function verifyDatabaseSeed(minTarget = 100): Promise<{
  tables: TableCountReport[];
  belowTarget: TableCountReport[];
  financialSummary: {
    paidOrders: number;
    paidOrderTotalPaisa: string;
    settledPaymentsTotalPaisa: string;
    reconciled: boolean;
  };
}> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const res = await pool.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
    );

    const tables: TableCountReport[] = [];
    for (const row of res.rows) {
      const cntRes = await pool.query<{ cnt: number }>(
        `SELECT COUNT(*)::int AS cnt FROM "${row.tablename}"`,
      );
      const count = cntRes.rows[0]?.cnt ?? 0;
      const exemptReason = EXEMPT_TABLES[row.tablename] ?? null;
      const meetsTarget = exemptReason !== null || count >= minTarget;
      tables.push({ table: row.tablename, count, exemptReason, meetsTarget });
    }

    const finRes = await pool.query<{
      paid_orders: number;
      order_total: string;
      payment_total: string;
    }>(`
      SELECT
        (SELECT COUNT(*)::int FROM cafe_orders WHERE slug LIKE 'brz-seed-%' AND payment_status = 'paid') AS paid_orders,
        (SELECT COALESCE(SUM(total_paisa), 0)::text FROM cafe_orders WHERE slug LIKE 'brz-seed-%' AND payment_status = 'paid') AS order_total,
        (SELECT COALESCE(SUM(p.amount_paisa), 0)::text FROM payments p JOIN cafe_orders o ON o.order_id = p.order_id WHERE o.slug LIKE 'brz-seed-%' AND o.payment_status = 'paid') AS payment_total
    `);

    const fin = finRes.rows[0]!;
    const belowTarget = tables.filter((t) => !t.meetsTarget);

    return {
      tables,
      belowTarget,
      financialSummary: {
        paidOrders: fin.paid_orders,
        paidOrderTotalPaisa: fin.order_total,
        settledPaymentsTotalPaisa: fin.payment_total,
        reconciled: fin.order_total === fin.payment_total,
      },
    };
  } finally {
    await pool.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const minTarget = Number(process.env.SEED_MIN_TARGET ?? 100);
  verifyDatabaseSeed(minTarget)
    .then((report) => {
      console.log(`Audited ${report.tables.length} PostgreSQL tables (target >= ${minTarget} for business tables):`);
      for (const t of report.tables) {
        const tag = t.exemptReason ? `[EXEMPT: ${t.exemptReason}]` : t.meetsTarget ? "[PASS]" : "[BELOW TARGET]";
        console.log(`  ${t.table.padEnd(36)} ${String(t.count).padStart(7)}  ${tag}`);
      }
      console.log("Financial reconciliation (seeded paid orders vs payments):", report.financialSummary);
      if (report.belowTarget.length > 0 && minTarget > 0) {
        console.error(`Found ${report.belowTarget.length} non-exempt tables below target ${minTarget}.`);
        process.exitCode = 1;
      }
    })
    .catch((err) => {
      console.error("Verification failed:", err);
      process.exitCode = 1;
    });
}
