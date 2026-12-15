import type { IconType } from "react-icons";
import {
  FaBowlFood,
  FaCashRegister,
  FaMugSaucer,
  FaHandHoldingDollar,
  FaKitchenSet,
  FaMugHot,
  FaReceipt,
  FaStore,
  FaUtensils,
} from "react-icons/fa6";
import {
  FcBullish,
  FcComboChart,
  FcMoneyTransfer,
  FcShop,
} from "react-icons/fc";
import {
  PiBuildingsDuotone,
  PiChartBarDuotone,
  PiChefHatDuotone,
  PiClipboardTextDuotone,
  PiClockCounterClockwiseDuotone,
  PiCoinsDuotone,
  PiCreditCardDuotone,
  PiDevicesDuotone,
  PiGearSixDuotone,
  PiGiftDuotone,
  PiIdentificationBadgeDuotone,
  PiKeyDuotone,
  PiLifebuoyDuotone,
  PiPackageDuotone,
  PiPrinterDuotone,
  PiReceiptDuotone,
  PiShieldCheckDuotone,
  PiShoppingCartDuotone,
  PiSquaresFourDuotone,
  PiStorefrontDuotone,
  PiTableDuotone,
  PiTrashDuotone,
  PiUsersThreeDuotone,
  PiWalletDuotone,
  PiWarningDuotone,
} from "react-icons/pi";

export type IconModuleTone =
  | "dashboard"
  | "pos"
  | "orders"
  | "kitchen"
  | "tables"
  | "menu"
  | "inventory"
  | "purchasing"
  | "customers"
  | "loyalty"
  | "udharo"
  | "finance"
  | "reports"
  | "settings";

export interface IconRegistryEntry {
  component: IconType;
  tone: IconModuleTone;
  label: string;
}

/**
 * Canonical Brezza Icon Registry (BREZZA-ICONS-001).
 * Uses static named imports only so Vite tree-shakes unused icons.
 */
export const APP_ICON_REGISTRY = {
  dashboard: { component: PiSquaresFourDuotone, tone: "dashboard", label: "Dashboard" },
  multiOutlet: { component: PiBuildingsDuotone, tone: "dashboard", label: "Multi-Outlet" },
  pos: { component: FaCashRegister, tone: "pos", label: "POS Terminal" },
  orders: { component: PiReceiptDuotone, tone: "orders", label: "Orders" },
  kitchen: { component: PiChefHatDuotone, tone: "kitchen", label: "Kitchen Display" },
  kitchenSet: { component: FaKitchenSet, tone: "kitchen", label: "Kitchen Station" },
  tables: { component: PiTableDuotone, tone: "tables", label: "Tables" },
  menu: { component: FaMugHot, tone: "menu", label: "Menu & Pricing" },
  coffee: { component: FaMugSaucer, tone: "menu", label: "Coffee & Beverages" },
  food: { component: FaBowlFood, tone: "menu", label: "Food" },
  dining: { component: FaUtensils, tone: "tables", label: "Dining" },
  inventory: { component: PiPackageDuotone, tone: "inventory", label: "Inventory" },
  stockAlerts: { component: PiWarningDuotone, tone: "orders", label: "Stock Alerts" },
  counts: { component: PiClipboardTextDuotone, tone: "inventory", label: "Stock Counts" },
  wastage: { component: PiTrashDuotone, tone: "kitchen", label: "Wastage" },
  purchasing: { component: PiShoppingCartDuotone, tone: "purchasing", label: "Purchasing" },
  customers: { component: PiUsersThreeDuotone, tone: "customers", label: "Customers" },
  loyalty: { component: PiGiftDuotone, tone: "loyalty", label: "Loyalty & Rewards" },
  udharo: { component: FaHandHoldingDollar, tone: "udharo", label: "Udharo Credit" },
  finance: { component: PiWalletDuotone, tone: "finance", label: "Finance" },
  expenses: { component: PiCoinsDuotone, tone: "orders", label: "Expenses" },
  payments: { component: PiCreditCardDuotone, tone: "pos", label: "Payments" },
  receipt: { component: FaReceipt, tone: "orders", label: "Receipts" },
  reports: { component: PiChartBarDuotone, tone: "reports", label: "Reports & Analytics" },
  audit: { component: PiClockCounterClockwiseDuotone, tone: "settings", label: "Audit Log" },
  security: { component: PiShieldCheckDuotone, tone: "inventory", label: "Security & Approvals" },
  staff: { component: PiIdentificationBadgeDuotone, tone: "customers", label: "Staff & Roles" },
  pinPad: { component: PiKeyDuotone, tone: "settings", label: "Staff PIN Access" },
  outlet: { component: PiStorefrontDuotone, tone: "dashboard", label: "Café & Branch Setup" },
  store: { component: FaStore, tone: "dashboard", label: "Outlet" },
  devices: { component: PiDevicesDuotone, tone: "settings", label: "Devices & Sync" },
  printer: { component: PiPrinterDuotone, tone: "settings", label: "Print Queue" },
  support: { component: PiLifebuoyDuotone, tone: "purchasing", label: "Support & Access" },
  settings: { component: PiGearSixDuotone, tone: "settings", label: "Settings" },
  // Multicolor business highlights (react-icons/fc)
  fcGrowth: { component: FcBullish, tone: "finance", label: "Growth Trend" },
  fcAnalytics: { component: FcComboChart, tone: "reports", label: "Business Analytics" },
  fcMoney: { component: FcMoneyTransfer, tone: "finance", label: "Settlements" },
  fcShop: { component: FcShop, tone: "dashboard", label: "Café Business" },
} as const satisfies Record<string, IconRegistryEntry>;

export type AppIconName = keyof typeof APP_ICON_REGISTRY;

export const ICON_TONE_STYLES: Record<
  IconModuleTone,
  { color: string; backgroundColor: string }
> = {
  dashboard: { color: "var(--icon-dashboard-fg)", backgroundColor: "var(--icon-dashboard-bg)" },
  pos: { color: "var(--icon-pos-fg)", backgroundColor: "var(--icon-pos-bg)" },
  orders: { color: "var(--icon-orders-fg)", backgroundColor: "var(--icon-orders-bg)" },
  kitchen: { color: "var(--icon-kitchen-fg)", backgroundColor: "var(--icon-kitchen-bg)" },
  tables: { color: "var(--icon-tables-fg)", backgroundColor: "var(--icon-tables-bg)" },
  menu: { color: "var(--icon-menu-fg)", backgroundColor: "var(--icon-menu-bg)" },
  inventory: { color: "var(--icon-inventory-fg)", backgroundColor: "var(--icon-inventory-bg)" },
  purchasing: { color: "var(--icon-purchasing-fg)", backgroundColor: "var(--icon-purchasing-bg)" },
  customers: { color: "var(--icon-customers-fg)", backgroundColor: "var(--icon-customers-bg)" },
  loyalty: { color: "var(--icon-loyalty-fg)", backgroundColor: "var(--icon-loyalty-bg)" },
  udharo: { color: "var(--icon-udharo-fg)", backgroundColor: "var(--icon-udharo-bg)" },
  finance: { color: "var(--icon-finance-fg)", backgroundColor: "var(--icon-finance-bg)" },
  reports: { color: "var(--icon-reports-fg)", backgroundColor: "var(--icon-reports-bg)" },
  settings: { color: "var(--icon-settings-fg)", backgroundColor: "var(--icon-settings-bg)" },
};
