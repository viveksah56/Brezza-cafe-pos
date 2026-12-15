export const SettingScope = {
  SYSTEM: "SYSTEM",
  PLATFORM: "PLATFORM",
  TENANT: "TENANT",
  OUTLET: "OUTLET",
  DEVICE: "DEVICE",
  USER: "USER",
} as const;

export type SettingScopeValue = (typeof SettingScope)[keyof typeof SettingScope];

export const SettingState = {
  INHERITED: "INHERITED",
  OVERRIDE: "OVERRIDE",
  LOCKED: "LOCKED",
  DISABLED: "DISABLED",
  DEFAULT: "DEFAULT",
} as const;

export type SettingStateValue = (typeof SettingState)[keyof typeof SettingState];

export const SettingCategory = {
  POS: "POS",
  FISCAL: "FISCAL",
  PRINTING: "PRINTING",
  LOCALIZATION: "LOCALIZATION",
  NOTIFICATIONS: "NOTIFICATIONS",
  PLATFORM: "PLATFORM",
} as const;

export type SettingCategoryValue =
  (typeof SettingCategory)[keyof typeof SettingCategory];

export const SCOPE_PRECEDENCE: readonly SettingScopeValue[] = [
  SettingScope.SYSTEM,
  SettingScope.PLATFORM,
  SettingScope.TENANT,
  SettingScope.OUTLET,
  SettingScope.DEVICE,
  SettingScope.USER,
] as const;
