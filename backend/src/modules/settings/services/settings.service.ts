import crypto from "node:crypto";
import {
  buildStandardPaginationMeta,
  parseOffsetPagination,
} from "@/common/pagination/index.js";
import { AppError } from "@/error/app-error.js";
import {
  SCOPE_PRECEDENCE,
  SettingScope,
  type SettingScopeValue,
} from "../enums/settings.enums.js";
import {
  SETTINGS_REGISTRY,
  getSettingDefinition,
} from "../registry/settings.registry.js";
import {
  type EffectiveSettingResult,
  type ScopedSettingEntry,
  resolveEffectiveSetting,
} from "../resolvers/settings.resolver.js";

export interface SettingsRevisionRecord {
  id: string;
  tenantId: string | null;
  scope: SettingScopeValue;
  scopeId: string;
  key: string;
  previousValue: unknown;
  newValue: unknown;
  revision: number;
  actorUserId: string;
  reason: string | null;
  createdAt: string;
}

const entriesStore = new Map<string, ScopedSettingEntry>();
const historyStore: SettingsRevisionRecord[] = [];

function storageKey(scope: SettingScopeValue, scopeId: string, key: string): string {
  return `${scope}:${scopeId}:${key}`;
}

export function getEffectiveSettings(params: {
  tenantId: string;
  outletId?: string | null;
  deviceId?: string | null;
  userId?: string | null;
  targetScope: SettingScopeValue;
}): EffectiveSettingResult[] {
  const results: EffectiveSettingResult[] = [];
  for (const def of Object.values(SETTINGS_REGISTRY)) {
    const entriesByScope: Partial<Record<SettingScopeValue, ScopedSettingEntry>> = {};
    const platformEntry = entriesStore.get(storageKey(SettingScope.PLATFORM, "platform", def.key));
    if (platformEntry) entriesByScope[SettingScope.PLATFORM] = platformEntry;

    const tenantEntry = entriesStore.get(storageKey(SettingScope.TENANT, params.tenantId, def.key));
    if (tenantEntry) entriesByScope[SettingScope.TENANT] = tenantEntry;

    if (params.outletId) {
      const outletEntry = entriesStore.get(
        storageKey(SettingScope.OUTLET, `${params.tenantId}:${params.outletId}`, def.key),
      );
      if (outletEntry) entriesByScope[SettingScope.OUTLET] = outletEntry;
    }
    if (params.deviceId) {
      const deviceEntry = entriesStore.get(
        storageKey(SettingScope.DEVICE, `${params.tenantId}:${params.deviceId}`, def.key),
      );
      if (deviceEntry) entriesByScope[SettingScope.DEVICE] = deviceEntry;
    }
    if (params.userId) {
      const userEntry = entriesStore.get(
        storageKey(SettingScope.USER, `${params.tenantId}:${params.userId}`, def.key),
      );
      if (userEntry) entriesByScope[SettingScope.USER] = userEntry;
    }

    results.push(
      resolveEffectiveSetting({
        definition: def,
        entriesByScope,
        targetScope: params.targetScope,
      }),
    );
  }
  return results;
}

export function upsertScopedSetting(params: {
  tenantId: string | null;
  scope: SettingScopeValue;
  scopeId: string;
  key: string;
  value: unknown;
  locked?: boolean;
  expectedRevision?: number;
  actorUserId: string;
  reason?: string | null;
}): ScopedSettingEntry {
  const def = getSettingDefinition(params.key);
  if (!def) {
    throw new AppError(
      `Unknown setting key "${params.key}"`,
      400,
      "UNKNOWN_SETTING_KEY",
    );
  }
  if (!def.allowedScopes.includes(params.scope)) {
    throw new AppError(
      `Setting "${params.key}" cannot be modified at scope ${params.scope}`,
      403,
      "SETTING_SCOPE_FORBIDDEN",
    );
  }

  // Enforce higher-scope locks
  const targetIdx = SCOPE_PRECEDENCE.indexOf(params.scope);
  if (params.tenantId && targetIdx > SCOPE_PRECEDENCE.indexOf(SettingScope.TENANT)) {
    const tenantParent = entriesStore.get(
      storageKey(SettingScope.TENANT, params.tenantId, params.key),
    );
    if (tenantParent?.locked) {
      throw new AppError(
        `Setting "${params.key}" is locked at TENANT scope and cannot be overridden`,
        403,
        "SETTING_LOCKED_BY_PARENT",
      );
    }
  }
  if (targetIdx > SCOPE_PRECEDENCE.indexOf(SettingScope.PLATFORM)) {
    const platformParent = entriesStore.get(
      storageKey(SettingScope.PLATFORM, "platform", params.key),
    );
    if (platformParent?.locked) {
      throw new AppError(
        `Setting "${params.key}" is locked at PLATFORM scope`,
        403,
        "SETTING_LOCKED_BY_PARENT",
      );
    }
  }

  const parsed = def.schema.safeParse(params.value);
  if (!parsed.success) {
    throw new AppError(
      `Invalid value for "${params.key}": ${parsed.error.issues[0]?.message ?? "validation failed"}`,
      422,
      "INVALID_SETTING_VALUE",
    );
  }

  const sKey = storageKey(params.scope, params.scopeId, params.key);
  const existing = entriesStore.get(sKey);
  const currentRevision = existing?.revision ?? 0;

  if (
    params.expectedRevision !== undefined &&
    params.expectedRevision !== currentRevision
  ) {
    throw new AppError(
      `Stale configuration revision for "${params.key}" (expected ${params.expectedRevision}, current ${currentRevision})`,
      409,
      "SETTINGS_CONFLICT",
    );
  }

  const canLock = def.lockableAtScopes.includes(params.scope);
  const next: ScopedSettingEntry = {
    key: params.key,
    scope: params.scope,
    scopeId: params.scopeId,
    value: parsed.data,
    locked: canLock ? (params.locked ?? existing?.locked ?? false) : false,
    revision: currentRevision + 1,
    updatedAt: new Date().toISOString(),
    updatedBy: params.actorUserId,
  };

  entriesStore.set(sKey, next);
  historyStore.unshift({
    id: crypto.randomUUID(),
    tenantId: params.tenantId,
    scope: params.scope,
    scopeId: params.scopeId,
    key: params.key,
    previousValue: existing?.value ?? def.defaultValue,
    newValue: next.value,
    revision: next.revision,
    actorUserId: params.actorUserId,
    reason: params.reason ?? null,
    createdAt: next.updatedAt,
  });

  return next;
}

export function resetScopedSetting(params: {
  tenantId: string | null;
  scope: SettingScopeValue;
  scopeId: string;
  key: string;
  actorUserId: string;
}): { reset: boolean } {
  const def = getSettingDefinition(params.key);
  if (!def) {
    throw new AppError(`Unknown setting key "${params.key}"`, 400, "UNKNOWN_SETTING_KEY");
  }
  const sKey = storageKey(params.scope, params.scopeId, params.key);
  const existing = entriesStore.get(sKey);
  if (!existing) return { reset: false };

  entriesStore.delete(sKey);
  historyStore.unshift({
    id: crypto.randomUUID(),
    tenantId: params.tenantId,
    scope: params.scope,
    scopeId: params.scopeId,
    key: params.key,
    previousValue: existing.value,
    newValue: null,
    revision: existing.revision + 1,
    actorUserId: params.actorUserId,
    reason: "Reset to inherited value",
    createdAt: new Date().toISOString(),
  });
  return { reset: true };
}

export function listSettingsHistory(params: {
  tenantId: string | null;
  page?: number;
  pageSize?: number;
}) {
  const { page, pageSize, skip, take } = parseOffsetPagination(
    { page: params.page, pageSize: params.pageSize },
    { pageSize: 20 },
  );
  const scoped = historyStore.filter((h) => h.tenantId === params.tenantId);
  return {
    items: scoped.slice(skip, skip + take),
    pagination: buildStandardPaginationMeta(scoped.length, page, pageSize),
  };
}

export function _resetSettingsStoreForTests() {
  entriesStore.clear();
  historyStore.length = 0;
}
