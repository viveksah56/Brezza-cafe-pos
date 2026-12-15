import { connectDb, disconnectDb } from "@/lib/dbConnect.js";
import { seedDevices } from "./devices.seeder.js";
import { seedDomainData } from "./domain-data.seeder.js";
import { seedRoles } from "./roles.seeder.js";
import { seedUsers } from "./users.seeder.js";
import { assertDevelopmentSeedAllowed, resolveSeedConfig } from "./seed.config.js";
import { seedPlatformAndTenants } from "./modules/platform.seed.js";
import { seedCatalogAndInventory } from "./modules/catalog-and-inventory.seed.js";
import { seedOperationsAndFinance } from "./modules/operations-and-finance.seed.js";
import { verifyDatabaseSeed } from "./verification/verify-seed.js";

async function runSeeders() {
  const startedAt = Date.now();
  const config = resolveSeedConfig();
  assertDevelopmentSeedAllowed(config.profile);

  await connectDb();
  console.log(`Connected to PostgreSQL. Running SEED_PROFILE="${config.profile}" (seed=${config.randomSeed}, batch=${config.batchSize})...`);

  const roleIdByKey = await seedRoles();
  console.log(`Seeded ${roleIdByKey.size} roles.`);

  // Always preserve canonical E2E fixtures (.gmail.com accounts, default devices, domain-data)
  const userCount = await seedUsers(roleIdByKey);
  console.log(`Seeded ${userCount} canonical E2E users.`);

  const deviceCount = await seedDevices();
  console.log(`Seeded ${deviceCount} canonical E2E devices.`);

  const domainRes = await seedDomainData();
  console.log("Seeded canonical E2E domain tables:", domainRes);

  if (config.profile !== "e2e") {
    const platform = await seedPlatformAndTenants(config, roleIdByKey);
    console.log(`Seeded platform + ${platform.tenants.length} tenants (demo: ${platform.demoTenant.slug}).`);

    const catalog = await seedCatalogAndInventory(config, platform.tenants);
    console.log("Seeded catalog, recipes, suppliers, purchase orders & inventory.");

    await seedOperationsAndFinance(config, platform.tenants, catalog);
    console.log("Seeded customers, loyalty, udharo, shifts, orders, payments, refunds, expenses & audit logs.");

    if (config.minimumBusinessTableRecords > 0) {
      const report = await verifyDatabaseSeed(config.minimumBusinessTableRecords);
      console.log(
        `Verification: ${report.tables.length} tables audited, ${report.belowTarget.length} below target, financialReconciled=${report.financialSummary.reconciled}.`,
      );
      if (report.belowTarget.length > 0) {
        console.warn("Tables below target:", report.belowTarget.map((b) => `${b.table}:${b.count}`).join(", "));
      }
    }
  }

  console.log(`Database seeding (${config.profile}) completed in ${((Date.now() - startedAt) / 1000).toFixed(2)}s.`);
}

try {
  await runSeeders();
} catch (error) {
  console.error("Database seeding failed:", error);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
