import { z } from "zod";
import {
  SettingCategory,
  type SettingCategoryValue,
  SettingScope,
  type SettingScopeValue,
} from "../enums/settings.enums.js";

export interface SettingDefinition<T = unknown> {
  key: string;
  category: SettingCategoryValue;
  labelEn: string;
  labelNe: string;
  description: string;
  defaultValue: T;
  schema: z.ZodType<T>;
  allowedScopes: readonly SettingScopeValue[];
  lockableAtScopes: readonly SettingScopeValue[];
  sensitive?: boolean;
}

export const SETTINGS_REGISTRY: Record<string, SettingDefinition> = {
  "pos.defaultOrderType": {
    key: "pos.defaultOrderType",
    category: SettingCategory.POS,
    labelEn: "Default POS Order Type",
    labelNe: "डिफल्ट POS अर्डर प्रकार",
    description: "Default order mode when opening a new POS ticket.",
    defaultValue: "dine_in",
    schema: z.enum(["dine_in", "takeaway", "delivery"]),
    allowedScopes: [SettingScope.TENANT, SettingScope.OUTLET, SettingScope.DEVICE],
    lockableAtScopes: [SettingScope.TENANT],
  },
  "pos.allowSplitBilling": {
    key: "pos.allowSplitBilling",
    category: SettingCategory.POS,
    labelEn: "Allow Split Billing",
    labelNe: "बिल विभाजन अनुमति",
    description: "Enable splitting a single order across multiple payment methods or guests.",
    defaultValue: true,
    schema: z.boolean(),
    allowedScopes: [SettingScope.TENANT, SettingScope.OUTLET],
    lockableAtScopes: [SettingScope.TENANT],
  },
  "pos.maxDiscountPercent": {
    key: "pos.maxDiscountPercent",
    category: SettingCategory.POS,
    labelEn: "Max Cashier Discount (%)",
    labelNe: "अधिकतम क्यासियर छुट (%)",
    description: "Maximum percentage discount a cashier may apply without manager approval.",
    defaultValue: 10,
    schema: z.number().min(0).max(100),
    allowedScopes: [SettingScope.TENANT, SettingScope.OUTLET],
    lockableAtScopes: [SettingScope.TENANT],
  },
  "pos.requireManagerVoidApproval": {
    key: "pos.requireManagerVoidApproval",
    category: SettingCategory.POS,
    labelEn: "Require Manager Approval for Voids",
    labelNe: "भोइडको लागि म्यानेजर स्वीकृति",
    description: "Require manager authorization before voiding confirmed orders.",
    defaultValue: true,
    schema: z.boolean(),
    allowedScopes: [SettingScope.TENANT, SettingScope.OUTLET],
    lockableAtScopes: [SettingScope.TENANT],
  },
  "fiscal.vatEnabled": {
    key: "fiscal.vatEnabled",
    category: SettingCategory.FISCAL,
    labelEn: "Apply Nepal 13% VAT",
    labelNe: "नेपाल १३% भ्याट लागू",
    description: "Apply standard 13% IRD VAT to taxable café orders.",
    defaultValue: true,
    schema: z.boolean(),
    allowedScopes: [SettingScope.TENANT],
    lockableAtScopes: [SettingScope.PLATFORM, SettingScope.TENANT],
  },
  "fiscal.serviceChargeBps": {
    key: "fiscal.serviceChargeBps",
    category: SettingCategory.FISCAL,
    labelEn: "Service Charge (Basis Points)",
    labelNe: "सेवा शुल्क (बेसिस पोइन्ट)",
    description: "Service charge in basis points (1000 bps = 10%, 0 = disabled).",
    defaultValue: 1000,
    schema: z.number().int().min(0).max(2500),
    allowedScopes: [SettingScope.TENANT, SettingScope.OUTLET],
    lockableAtScopes: [SettingScope.TENANT],
  },
  "printing.receiptWidthMm": {
    key: "printing.receiptWidthMm",
    category: SettingCategory.PRINTING,
    labelEn: "Thermal Receipt Width (mm)",
    labelNe: "थर्मल रसिद चौडाइ (mm)",
    description: "Thermal paper width for counter receipt printers.",
    defaultValue: 80,
    schema: z.union([z.literal(58), z.literal(80)]),
    allowedScopes: [SettingScope.TENANT, SettingScope.OUTLET, SettingScope.DEVICE],
    lockableAtScopes: [SettingScope.TENANT],
  },
  "printing.autoPrintReceipt": {
    key: "printing.autoPrintReceipt",
    category: SettingCategory.PRINTING,
    labelEn: "Auto-Print Receipt on Settlement",
    labelNe: "भुक्तानी पछि स्वतः रसिद प्रिन्ट",
    description: "Automatically queue thermal receipt print after payment confirmation.",
    defaultValue: true,
    schema: z.boolean(),
    allowedScopes: [SettingScope.TENANT, SettingScope.OUTLET, SettingScope.DEVICE],
    lockableAtScopes: [SettingScope.TENANT],
  },
  "locale.defaultLanguage": {
    key: "locale.defaultLanguage",
    category: SettingCategory.LOCALIZATION,
    labelEn: "Default Interface Language",
    labelNe: "डिफल्ट भाषा",
    description: "Primary UI and receipt display language.",
    defaultValue: "en",
    schema: z.enum(["en", "ne"]),
    allowedScopes: [SettingScope.TENANT, SettingScope.OUTLET, SettingScope.USER],
    lockableAtScopes: [],
  },
  "locale.calendarMode": {
    key: "locale.calendarMode",
    category: SettingCategory.LOCALIZATION,
    labelEn: "Calendar Format (AD / BS)",
    labelNe: "पात्रो ढाँचा (AD / BS)",
    description: "Date display convention for reports and receipts.",
    defaultValue: "AD",
    schema: z.enum(["AD", "BS"]),
    allowedScopes: [SettingScope.TENANT, SettingScope.USER],
    lockableAtScopes: [],
  },
  "ui.defaultTheme": {
    key: "ui.defaultTheme",
    category: SettingCategory.LOCALIZATION,
    labelEn: "Interface Theme",
    labelNe: "थिम",
    description: "Light, Dark, or System appearance theme.",
    defaultValue: "system",
    schema: z.enum(["light", "dark", "system"]),
    allowedScopes: [SettingScope.TENANT, SettingScope.USER],
    lockableAtScopes: [],
  },
  "platform.registrationOpen": {
    key: "platform.registrationOpen",
    category: SettingCategory.PLATFORM,
    labelEn: "Self-Service Café Registration",
    labelNe: "स्वयं-दर्ता खुला",
    description: "Allow new café owners to register via the public SaaS portal.",
    defaultValue: true,
    schema: z.boolean(),
    allowedScopes: [SettingScope.PLATFORM],
    lockableAtScopes: [SettingScope.PLATFORM],
  },
  "platform.maintenanceMode": {
    key: "platform.maintenanceMode",
    category: SettingCategory.PLATFORM,
    labelEn: "Platform Maintenance Mode",
    labelNe: "मर्मत मोड",
    description: "Display maintenance banner across non-admin workspaces.",
    defaultValue: false,
    schema: z.boolean(),
    allowedScopes: [SettingScope.PLATFORM],
    lockableAtScopes: [SettingScope.PLATFORM],
  },
};

export function getSettingDefinition(key: string): SettingDefinition | undefined {
  return SETTINGS_REGISTRY[key];
}
