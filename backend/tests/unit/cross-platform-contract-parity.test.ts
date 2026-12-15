import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");

function collectDartFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectDartFiles(full));
    } else if (entry.name.endsWith(".dart")) {
      out.push(full);
    }
  }
  return out;
}

describe("BREZZA-WEB-MOBILE-SYNC-001: Cross-Platform API Contract Parity", () => {
  it("verifies every /api/v1/* endpoint prefix called by Flutter mobile exists in backend routes.config.ts", () => {
    const routesConfig = fs.readFileSync(
      path.join(REPO_ROOT, "backend/src/routes/routes.config.ts"),
      "utf8",
    );

    // Collect mounted prefixes in routes.config.ts + root-mounted routers (payment, operations, printing)
    const mountedPrefixes = new Set<string>();
    for (const m of routesConfig.matchAll(/routesConfig\.(?:use|get|post|patch|put|delete)\(\s*["']([^"']+)["']/g)) {
      if (m[1] && m[1] !== "/") {
        mountedPrefixes.add(m[1].replace(/^\//, ""));
      }
    }
    // Root-mounted routers expose these top-level segments
    for (const rootMounted of [
      "approvals",
      "staff",
      "payments",
      "payment-intents",
      "payment-configs",
      "shifts",
      "kitchen",
      "sync",
    ]) {
      mountedPrefixes.add(rootMounted);
    }

    const mobileFiles = collectDartFiles(path.join(REPO_ROOT, "mobile/lib"));
    const discoveredEndpoints = new Set<string>();
    const unmapped: string[] = [];

    for (const file of mobileFiles) {
      const content = fs.readFileSync(file, "utf8");
      for (const m of content.matchAll(/\/api\/v1\/([a-z0-9_-]+)/g)) {
        const segment = m[1];
        if (!segment) continue;
        discoveredEndpoints.add(segment);
        if (!mountedPrefixes.has(segment)) {
          unmapped.push(`${path.relative(REPO_ROOT, file)} -> /api/v1/${segment}`);
        }
      }
    }

    assert.ok(discoveredEndpoints.size >= 15, "Expected at least 15 mobile API route prefixes");
    assert.deepEqual(
      unmapped,
      [],
      `Found mobile endpoints without matching backend route prefix:\n${unmapped.join("\n")}`,
    );
  });

  it("verifies Flutter mobile sync states align with canonical 10-state cross-platform contract", () => {
    const mobileSyncStatus = fs.readFileSync(
      path.join(REPO_ROOT, "mobile/lib/core/synchronization/sync_status.dart"),
      "utf8",
    );
    const webSyncState = fs.readFileSync(
      path.join(REPO_ROOT, "frontend/src/lib/sync/sync-state.ts"),
      "utf8",
    );

    const requiredStates = [
      "connecting",
      "connected",
      "reconnecting",
      "offline",
      "staleData",
      "syncPending",
      "syncProcessing",
      "syncFailed",
      "conflictDetected",
      "syncCompleted",
    ];
    for (const state of requiredStates) {
      assert.ok(
        mobileSyncStatus.includes(state),
        `Mobile SyncStatus missing canonical state: ${state}`,
      );
      assert.ok(
        webSyncState.includes(state),
        `Web ConnectionSyncState missing canonical state: ${state}`,
      );
    }
  });
});
