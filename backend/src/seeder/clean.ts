import "@/config/env.js";
import { Pool } from "pg";
import { assertDevelopmentSeedAllowed } from "./seed.config.js";

async function cleanSeededData() {
  assertDevelopmentSeedAllowed("minimal");
  if (!process.argv.includes("--confirm")) {
    throw new Error(
      "BREZZA-SEED-001 CLEAN ABORTED: Pass --confirm to delete seed-owned records (slug LIKE 'brz-seed-%').",
    );
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    // Delete seed-owned audit logs, orders, customers, tenants (cascades cleanly to tenant-owned children)
    const auditRes = await pool.query("DELETE FROM audit_logs WHERE slug LIKE 'brz-seed-%'");
    const tenantRes = await pool.query("DELETE FROM tenants WHERE slug LIKE 'brz-seed-%'");
    const userRes = await pool.query("DELETE FROM users WHERE slug LIKE 'brz-seed-%'");
    console.log(
      `Cleaned seed-owned records: audit_logs=${auditRes.rowCount}, tenants=${tenantRes.rowCount}, users=${userRes.rowCount}. Manually created records preserved.`,
    );
  } finally {
    await pool.end();
  }
}

cleanSeededData().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
