import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  SettingScope,
  SettingState,
} from "../../src/modules/settings/enums/settings.enums.js";
import {
  _resetSettingsStoreForTests,
  getEffectiveSettings,
  listSettingsHistory,
  resetScopedSetting,
  upsertScopedSetting,
} from "../../src/modules/settings/services/settings.service.js";

describe("BREZZA-SETTINGS-FINAL-001: Centralized Settings Registry & Inheritance", () => {
  beforeEach(() => {
    _resetSettingsStoreForTests();
  });

  it("preserves explicit false and 0 overrides and resolves TENANT -> OUTLET inheritance", () => {
    upsertScopedSetting({
      tenantId: "tenant-1",
      scope: SettingScope.TENANT,
      scopeId: "tenant-1",
      key: "pos.allowSplitBilling",
      value: false,
      actorUserId: "owner-1",
    });
    upsertScopedSetting({
      tenantId: "tenant-1",
      scope: SettingScope.OUTLET,
      scopeId: "tenant-1:outlet-a",
      key: "fiscal.serviceChargeBps",
      value: 0,
      actorUserId: "mgr-1",
    });

    const outletSettings = getEffectiveSettings({
      tenantId: "tenant-1",
      outletId: "outlet-a",
      targetScope: SettingScope.OUTLET,
    });
    const split = outletSettings.find((s) => s.key === "pos.allowSplitBilling")!;
    const svcCharge = outletSettings.find((s) => s.key === "fiscal.serviceChargeBps")!;

    assert.equal(split.value, false);
    assert.equal(split.sourceScope, SettingScope.TENANT);
    assert.equal(svcCharge.value, 0);
    assert.equal(svcCharge.sourceScope, SettingScope.OUTLET);
    assert.equal(svcCharge.state, SettingState.OVERRIDE);

    // Tenant B must remain isolated on default values
    const tenantB = getEffectiveSettings({
      tenantId: "tenant-2",
      targetScope: SettingScope.TENANT,
    });
    assert.equal(
      tenantB.find((s) => s.key === "pos.allowSplitBilling")!.value,
      true,
    );
  });

  it("blocks outlet override when setting is locked at TENANT scope and supports reset-to-inherited", () => {
    upsertScopedSetting({
      tenantId: "tenant-1",
      scope: SettingScope.TENANT,
      scopeId: "tenant-1",
      key: "pos.maxDiscountPercent",
      value: 5,
      locked: true,
      actorUserId: "owner-1",
    });

    assert.throws(
      () =>
        upsertScopedSetting({
          tenantId: "tenant-1",
          scope: SettingScope.OUTLET,
          scopeId: "tenant-1:outlet-a",
          key: "pos.maxDiscountPercent",
          value: 20,
          actorUserId: "mgr-1",
        }),
      /locked at TENANT scope/,
    );

    const resetRes = resetScopedSetting({
      tenantId: "tenant-1",
      scope: SettingScope.TENANT,
      scopeId: "tenant-1",
      key: "pos.maxDiscountPercent",
      actorUserId: "owner-1",
    });
    assert.equal(resetRes.reset, true);
    const afterReset = getEffectiveSettings({
      tenantId: "tenant-1",
      targetScope: SettingScope.TENANT,
    }).find((s) => s.key === "pos.maxDiscountPercent")!;
    assert.equal(afterReset.value, 10);
    assert.equal(afterReset.state, SettingState.DEFAULT);
  });

  it("rejects unknown keys and enforces optimistic concurrency conflicts (409)", () => {
    assert.throws(
      () =>
        upsertScopedSetting({
          tenantId: "tenant-1",
          scope: SettingScope.TENANT,
          scopeId: "tenant-1",
          key: "unknown.injected.key",
          value: true,
          actorUserId: "owner-1",
        }),
      /Unknown setting key/,
    );

    const rev1 = upsertScopedSetting({
      tenantId: "tenant-1",
      scope: SettingScope.TENANT,
      scopeId: "tenant-1",
      key: "printing.receiptWidthMm",
      value: 58,
      expectedRevision: 0,
      actorUserId: "owner-1",
    });
    assert.equal(rev1.revision, 1);

    assert.throws(
      () =>
        upsertScopedSetting({
          tenantId: "tenant-1",
          scope: SettingScope.TENANT,
          scopeId: "tenant-1",
          key: "printing.receiptWidthMm",
          value: 80,
          expectedRevision: 0,
          actorUserId: "owner-2",
        }),
      /Stale configuration revision/,
    );

    const history = listSettingsHistory({ tenantId: "tenant-1" });
    assert.equal(history.items.length, 1);
  });
});
