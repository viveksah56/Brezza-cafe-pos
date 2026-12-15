import {
  SCOPE_PRECEDENCE,
  SettingScope,
  type SettingScopeValue,
  SettingState,
  type SettingStateValue,
} from "../enums/settings.enums.js";
import type { SettingDefinition } from "../registry/settings.registry.js";

export interface ScopedSettingEntry {
  key: string;
  scope: SettingScopeValue;
  scopeId: string;
  value: unknown;
  locked: boolean;
  revision: number;
  updatedAt: string;
  updatedBy: string;
}

export interface EffectiveSettingResult {
  key: string;
  category: string;
  labelEn: string;
  labelNe: string;
  description: string;
  value: unknown;
  defaultValue: unknown;
  sourceScope: SettingScopeValue;
  state: SettingStateValue;
  editable: boolean;
  lockedByScope: SettingScopeValue | null;
  revision: number;
}

/**
 * Resolves the effective value for a registered setting across SYSTEM -> PLATFORM -> TENANT -> OUTLET -> DEVICE -> USER.
 * Explicit `false`, `0`, and `""` are preserved as real configured values (never treated as missing).
 * A higher-scope lock stops lower-scope overrides from taking effect.
 */
export function resolveEffectiveSetting(params: {
  definition: SettingDefinition;
  entriesByScope: Partial<Record<SettingScopeValue, ScopedSettingEntry>>;
  targetScope: SettingScopeValue;
}): EffectiveSettingResult {
  const { definition, entriesByScope, targetScope } = params;
  const targetIdx = SCOPE_PRECEDENCE.indexOf(targetScope);

  let effectiveValue: unknown = definition.defaultValue;
  let sourceScope: SettingScopeValue = SettingScope.SYSTEM;
  let state: SettingStateValue = SettingState.DEFAULT;
  let lockedByScope: SettingScopeValue | null = null;
  let revision = 0;

  for (let i = 0; i <= targetIdx; i++) {
    const scope = SCOPE_PRECEDENCE[i];
    if (!scope) continue;
    const entry = entriesByScope[scope];
    if (!entry) continue;

    // A locked higher scope prevents any lower scope from overriding it
    if (lockedByScope !== null && scope !== lockedByScope) {
      continue;
    }

    // Explicitly preserve false, 0, and "" — only undefined means unset
    if (entry.value !== undefined) {
      effectiveValue = entry.value;
      sourceScope = scope;
      revision = entry.revision;
      if (entry.locked && definition.lockableAtScopes.includes(scope)) {
        lockedByScope = scope;
        state = SettingState.LOCKED;
      } else if (scope === targetScope) {
        state = entry.value === false ? SettingState.DISABLED : SettingState.OVERRIDE;
      } else {
        state = SettingState.INHERITED;
      }
    }
  }

  const scopeAllowed = definition.allowedScopes.includes(targetScope);
  const lockedAboveTarget =
    lockedByScope !== null &&
    SCOPE_PRECEDENCE.indexOf(lockedByScope) < targetIdx;

  return {
    key: definition.key,
    category: definition.category,
    labelEn: definition.labelEn,
    labelNe: definition.labelNe,
    description: definition.description,
    value: effectiveValue,
    defaultValue: definition.defaultValue,
    sourceScope,
    state,
    editable: scopeAllowed && !lockedAboveTarget,
    lockedByScope: lockedAboveTarget ? lockedByScope : null,
    revision,
  };
}
