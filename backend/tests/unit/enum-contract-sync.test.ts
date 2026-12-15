import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { APP_CONSTANTS as BACKEND_CONSTANTS } from "../../src/shared/constants/app.constants.js";
import { PAGINATION_DEFAULTS } from "../../src/common/pagination/pagination.constants.js";

function readPrismaEnums(): Record<string, string[]> {
  const schemaDir = path.resolve(process.cwd(), "prisma/schema");
  const out: Record<string, string[]> = {};
  for (const file of fs.readdirSync(schemaDir).filter((f) => f.endsWith(".prisma"))) {
    const src = fs.readFileSync(path.join(schemaDir, file), "utf8");
    for (const match of src.matchAll(/^enum\s+(\w+)\s*\{([\s\S]*?)\}/gm)) {
      out[match[1]] = match[2]
        .split("\n")
        .map((l) => l.replace(/\/\/.*/, "").trim())
        .filter(Boolean);
    }
  }
  return out;
}

function readFrontendDomainEnums(): Record<string, string[]> {
  const fePath = path.resolve(process.cwd(), "../frontend/src/lib/enums/domain.enum.ts");
  const src = fs.readFileSync(fePath, "utf8");
  const out: Record<string, string[]> = {};
  for (const match of src.matchAll(/export const (\w+)\s*=\s*\{([\s\S]*?)\}\s*as const;/g)) {
    const values = [...match[2].matchAll(/:\s*"([^"]+)"/g)].map((m) => m[1]);
    out[match[1]] = values;
  }
  return out;
}

function readMobileDomainEnums(): Record<string, string[]> {
  const dartPath = path.resolve(process.cwd(), "../mobile/lib/core/enums/domain_enums.dart");
  const src = fs.readFileSync(dartPath, "utf8");
  const out: Record<string, string[]> = {};
  for (const match of src.matchAll(/^enum\s+(\w+)\s*\{([\s\S]*?);/gm)) {
    const body = match[2];
    const values = [...body.matchAll(/\w+\(\s*'([^']+)'/g)].map((m) => m[1]);
    out[match[1]] = values;
  }
  return out;
}

describe("BREZZA-ENUM-STANDARD-001: Prisma <-> Frontend Enum & Constant Synchronization", () => {
  it("verifies exact value parity between Prisma schema enums and frontend/src/lib/enums/domain.enum.ts", () => {
    const prismaEnums = readPrismaEnums();
    const feEnums = readFrontendDomainEnums();

    const syncMap: Array<[string, string]> = [
      ["UserRole", "UserRole"],
      ["UserStatus", "UserStatus"],
      ["TenantStatus", "TenantStatus"],
      ["OrderType", "OrderType"],
      ["OrderStatus", "OrderStatus"],
      ["OrderLifecycleStatus", "OrderLifecycleStatus"],
      ["KitchenTicketStatus", "KitchenTicketStatus"],
      ["FulfillmentStatus", "FulfillmentStatus"],
      ["TableStatus", "TableStatus"],
      ["PosPaymentMethod", "PosPaymentMethod"],
      ["GatewayProvider", "PaymentProvider"],
      ["GatewayEnvironment", "GatewayEnvironment"],
      ["GatewayQualificationStatus", "GatewayQualificationStatus"],
      ["PaymentIntentStatus", "PaymentIntentStatus"],
      ["RefundStatus", "RefundStatus"],
      ["ReconciliationRunStatus", "ReconciliationRunStatus"],
      ["StockMovementType", "StockMovementType"],
      ["PurchaseOrderStatus", "PurchaseOrderStatus"],
      ["StockTransferStatus", "StockTransferStatus"],
      ["UnitDimension", "UnitDimension"],
      ["BaseUnit", "BaseUnit"],
      ["ExpenseStatus", "ExpenseStatus"],
      ["CashMovementType", "CashMovementType"],
      ["LoyaltyEntryType", "LoyaltyEntryType"],
      ["CreditEntryType", "CreditEntryType"],
      ["SubscriptionLifecycleStatus", "SubscriptionStatus"],
      ["BillingInterval", "BillingInterval"],
      ["AuditSeverity", "AuditSeverity"],
    ];

    for (const [prismaName, feName] of syncMap) {
      assert.ok(prismaEnums[prismaName], `Missing Prisma enum ${prismaName}`);
      assert.ok(feEnums[feName], `Missing Frontend enum ${feName}`);
      assert.deepEqual(
        [...feEnums[feName]].sort(),
        [...prismaEnums[prismaName]].sort(),
        `Enum mismatch between Prisma.${prismaName} and Frontend.${feName}`,
      );
    }

    // 3-way parity: Frontend <-> Flutter Mobile (domain_enums.dart)
    const mobileEnums = readMobileDomainEnums();
    const mobileSyncNames = [
      "UserRole",
      "UserStatus",
      "TenantStatus",
      "OrderType",
      "OrderStatus",
      "KitchenTicketStatus",
      "TableStatus",
      "PosPaymentMethod",
      "PaymentProvider",
      "PaymentIntentStatus",
      "RefundStatus",
      "SubscriptionStatus",
      "BillingInterval",
      "ExpenseStatus",
      "PurchaseOrderStatus",
      "StockTransferStatus",
      "LifecycleState",
      "SuspensionReason",
      "PublicRestrictionCode",
    ];
    for (const enumName of mobileSyncNames) {
      assert.ok(feEnums[enumName], `Missing Frontend enum ${enumName}`);
      assert.ok(mobileEnums[enumName], `Missing Flutter Mobile enum ${enumName}`);
      assert.deepEqual(
        [...mobileEnums[enumName]].sort(),
        [...feEnums[enumName]].sort(),
        `3-way enum mismatch between Frontend.${enumName} and Mobile.${enumName}`,
      );
    }
  });

  it("enforces canonical numeric constants and pagination defaults", () => {
    assert.equal(BACKEND_CONSTANTS.PAISA_PER_NPR, 100n);
    assert.equal(BACKEND_CONSTANTS.BASIS_POINTS_100_PCT, 10_000);
    assert.equal(PAGINATION_DEFAULTS.DEFAULT_PAGE_SIZE, 20);
    assert.equal(PAGINATION_DEFAULTS.MAX_PAGE_SIZE, 100);
  });

  it("enforces zero duplicate domain enum declarations and zero prohibited raw role/status literals across frontend", () => {
    const walk = (dir: string, out: string[] = []): string[] => {
      if (!fs.existsSync(dir)) return out;
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, out);
        else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
      }
      return out;
    };

    const feSrc = path.resolve(process.cwd(), "../frontend/src");
    const feFiles = walk(feSrc).filter(
      (f) => !f.includes(`${path.sep}components${path.sep}ui${path.sep}`) && !f.includes(`${path.sep}lib${path.sep}enums${path.sep}`),
    );

    const dupEnumRe =
      /\bexport\s+(?:enum|const)\s+(UserRole|OrderStatus|OrderLifecycleStatus|KitchenTicketStatus|TableStatus|PaymentIntentStatus|RefundStatus|SubscriptionStatus|PaymentProvider)\b/;
    const roleCmpRe =
      /\b(?:role|canonicalRole)\s*={2,3}\s*["'](platform_admin|owner|admin|branch_manager|manager|cashier|barista|waiter|accountant|inventory_manager)["']/;
    const statusCmpRe =
      /\bstatus\s*={2,3}\s*["'](succeeded|failed|pending|unknown|requested|approved|processing|rejected|available|occupied|reserved|queued|preparing|ready|served)["']/;

    const violations: string[] = [];
    for (const f of feFiles) {
      const rel = path.relative(feSrc, f);
      const lines = fs.readFileSync(f, "utf8").split("\n");
      lines.forEach((line, idx) => {
        if (dupEnumRe.test(line)) violations.push(`DUP_ENUM ${rel}:${idx + 1}`);
        if (roleCmpRe.test(line)) violations.push(`RAW_ROLE ${rel}:${idx + 1}`);
        if (statusCmpRe.test(line)) violations.push(`RAW_STATUS ${rel}:${idx + 1}`);
      });
    }

    assert.deepEqual(violations, [], `Found prohibited raw domain literals or duplicate enums:\n${violations.join("\n")}`);
  });
});
