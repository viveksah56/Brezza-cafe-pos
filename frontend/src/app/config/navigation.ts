import type { ComponentType } from "react";
import type { PlanCapabilities } from "@/context";
import {
  APP_ICON_REGISTRY,
  type AppIconName,
  type IconModuleTone,
} from "@/components/shared/icons";
import { normalizeClientRole } from "@/lib/rbac";

export interface SidebarNavItem {
  title: string;
  to: string;
  iconName: AppIconName;
  icon: ComponentType<{ className?: string }>;
  tone: IconModuleTone;
  badge?: string | number;
}

export interface SidebarNavGroup {
  label: string;
  items: SidebarNavItem[];
}

function navItem(
  title: string,
  to: string,
  iconName: AppIconName,
  badge?: string | number,
): SidebarNavItem {
  const entry = APP_ICON_REGISTRY[iconName];
  return {
    title,
    to,
    iconName,
    icon: entry.component,
    tone: entry.tone,
    ...(badge !== undefined ? { badge } : {}),
  };
}

export function getWorkspaceNavGroups(
  role?: string | null,
  capabilities?: PlanCapabilities | null,
): SidebarNavGroup[] {
  const rawRole = role?.trim().toLowerCase() ?? "";
  const canonical = normalizeClientRole(role);

  if (canonical === "platform_admin") {
    return [
      {
        label: "Overview",
        items: [navItem("Dashboard", "/admin", "dashboard")],
      },
      {
        label: "Business Management",
        items: [
          navItem("Tenants & Cafés", "/admin/cafes", "multiOutlet"),
          navItem("Devices & Sync", "/admin/devices", "devices"),
        ],
      },
      {
        label: "SaaS Management",
        items: [
          navItem("Plans & Feature Flags", "/admin/plans", "inventory"),
          navItem("SaaS Billing (NPR)", "/admin/billing", "payments"),
        ],
      },
      {
        label: "Operations",
        items: [
          navItem("Support & Access", "/admin/support", "support"),
          navItem("System Monitoring", "/admin/monitoring", "security"),
        ],
      },
      {
        label: "Governance & Settings",
        items: [
          navItem("Audit Log", "/admin/activity", "audit"),
          navItem("Platform Staff", "/admin/users", "staff"),
          navItem("Platform Settings", "/admin/settings", "settings"),
        ],
      },
    ];
  }

  const kdsEnabled = capabilities ? capabilities.features.kds : true;
  const tablesEnabled = capabilities
    ? capabilities.features.tableManagement
    : true;

  if (rawRole === "admin") {
    const opsItems: SidebarNavItem[] = [
      navItem("Administration", "/dashboard/administration", "dashboard"),
      navItem("POS Terminal", "/pos/terminal", "pos"),
    ];
    if (kdsEnabled) {
      opsItems.push(navItem("Barista Display", "/pos/kds", "kitchen"));
    }
    if (tablesEnabled) {
      opsItems.push(navItem("Table Map", "/pos/tables", "tables"));
    }
    opsItems.push(navItem("Staff PIN Pad", "/pin-login", "pinPad"));
    return [{ label: "Café Administration", items: opsItems }];
  }

  if (canonical === "owner") {
    const opsItems: SidebarNavItem[] = [
      navItem("POS Terminal", "/pos/terminal", "pos"),
    ];
    if (kdsEnabled) {
      opsItems.push(navItem("Kitchen Display", "/pos/kds", "kitchen"));
    }
    if (tablesEnabled) {
      opsItems.push(navItem("Tables", "/pos/tables", "tables"));
    }

    return [
      {
        label: "Overview",
        items: [
          navItem("Dashboard", "/dashboard/owner", "dashboard"),
          navItem("Multi-Outlet", "/multi-outlet", "multiOutlet"),
        ],
      },
      { label: "Café Operations", items: opsItems },
      {
        label: "Products & Inventory",
        items: [
          navItem("Menu & Pricing", "/menu", "menu"),
          navItem("Inventory & Suppliers", "/inventory", "inventory"),
        ],
      },
      {
        label: "Customers & Finance",
        items: [
          navItem("Customers & Udharo", "/customers", "customers"),
          navItem("Expenses", "/expenses", "expenses"),
          navItem("Financial Overview", "/finance", "finance"),
          navItem("Payments & Settlement", "/payments", "payments"),
          navItem("Reports & Analytics", "/reports", "reports"),
        ],
      },
      {
        label: "Administration",
        items: [
          navItem("Staff & Roles", "/staff", "staff"),
          navItem("Audit & Security", "/audit", "security"),
          navItem("Café Branding & Logo", "/settings/branding", "outlet"),
          navItem("Payment Gateways", "/settings/payments", "payments"),
          navItem("Café & Branch Setup", "/setup", "outlet"),
          navItem("Staff PIN Access", "/pin-login", "pinPad"),
        ],
      },
    ];
  }

  if (canonical === "manager") {
    const opsItems: SidebarNavItem[] = [
      navItem("POS Terminal", "/pos/terminal", "pos"),
    ];
    if (kdsEnabled) {
      opsItems.push(navItem("Kitchen Display", "/pos/kds", "kitchen"));
    }
    if (tablesEnabled) {
      opsItems.push(navItem("Tables", "/pos/tables", "tables"));
    }

    return [
      {
        label: "Workspace",
        items: [
          navItem("Manager Dashboard", "/manager", "dashboard"),
          navItem("Daily Operations", "/manager/operations", "outlet"),
          navItem("Approval Centre", "/manager/approvals", "security"),
        ],
      },
      { label: "Operations", items: opsItems },
      {
        label: "Menu & Inventory",
        items: [
          navItem("Menu & Pricing", "/menu", "menu"),
          navItem("Inventory & Suppliers", "/inventory", "inventory"),
        ],
      },
      {
        label: "Customers & Finance",
        items: [
          navItem("Customers & Udharo", "/customers", "customers"),
          navItem("Expenses", "/expenses", "expenses"),
          navItem("Reports & Analytics", "/reports", "reports"),
        ],
      },
      {
        label: "System",
        items: [
          navItem("Print Queue", "/printing/queue", "printer"),
          navItem("Audit & Activity", "/audit", "audit"),
          navItem("Staff PIN Pad", "/pin-login", "pinPad"),
        ],
      },
    ];
  }

  if (canonical === "barista") {
    return [
      {
        label: "Kitchen Display",
        items: [
          navItem("Barista Queue", "/dashboard/barista", "kitchen"),
          navItem("Switch Operator", "/pin-login", "pinPad"),
        ],
      },
    ];
  }

  if (canonical === "waiter") {
    return [
      {
        label: "Floor & Service",
        items: [
          navItem("Waiter Dashboard", "/waiter", "dashboard"),
          navItem("Tables & Orders", "/pos/tables", "tables"),
          navItem("Switch Operator", "/pin-login", "pinPad"),
        ],
      },
    ];
  }

  if (canonical === "accountant") {
    return [
      {
        label: "Workspace",
        items: [
          navItem("Financial Overview", "/dashboard/accounting", "finance"),
          navItem("Payments & Settlement", "/payments", "payments"),
          navItem("Profit & Loss", "/finance", "reports"),
        ],
      },
      {
        label: "Accounting & Control",
        items: [
          navItem("Expenses", "/expenses", "expenses"),
          navItem("Reports & Exports", "/reports", "reports"),
          navItem("Inventory Valuation", "/inventory/stock", "inventory"),
          navItem("Audit & Security", "/audit", "security"),
        ],
      },
      {
        label: "Account",
        items: [navItem("Switch Operator", "/pin-login", "pinPad")],
      },
    ];
  }

  if (canonical === "inventory_manager") {
    return [
      {
        label: "Workspace",
        items: [
          navItem("Inventory Overview", "/dashboard/inventory", "inventory"),
          navItem("Stock Alerts", "/inventory-staff", "stockAlerts"),
        ],
      },
      {
        label: "Stock & Purchasing",
        items: [
          navItem("Ingredients & Stock", "/inventory/stock", "inventory"),
          navItem("Suppliers & POs", "/purchases/orders", "purchasing"),
          navItem("Counts & Adjustments", "/inventory/counts", "counts"),
          navItem("Movements & Wastage", "/inventory/wastage", "wastage"),
        ],
      },
      {
        label: "Account",
        items: [navItem("Switch Operator", "/pin-login", "pinPad")],
      },
    ];
  }

  if (rawRole === "employee") {
    const employeeItems: SidebarNavItem[] = [
      navItem("Staff Terminal", "/dashboard/staff", "pos"),
    ];
    if (tablesEnabled) {
      employeeItems.push(navItem("Table Map", "/pos/tables", "tables"));
    }
    if (kdsEnabled) {
      employeeItems.push(navItem("Barista Display", "/pos/kds", "kitchen"));
    }
    employeeItems.push(navItem("Switch Operator", "/pin-login", "pinPad"));
    return [{ label: "POS Terminal", items: employeeItems }];
  }

  // Cashier
  const cashierOpsItems: SidebarNavItem[] = [
    navItem("POS Terminal", "/pos/terminal", "pos"),
  ];
  if (tablesEnabled) {
    cashierOpsItems.push(navItem("Table Map", "/pos/tables", "tables"));
  }
  if (kdsEnabled) {
    cashierOpsItems.push(navItem("Barista Display", "/pos/kds", "kitchen"));
  }

  return [
    {
      label: "Workspace",
      items: [
        navItem("Cashier Dashboard", "/cashier", "dashboard"),
        navItem("Cash Register & Shift", "/cashier/register", "finance"),
      ],
    },
    { label: "POS & Floor", items: cashierOpsItems },
    {
      label: "Customers & Queue",
      items: [
        navItem("Customers", "/customers", "customers"),
        navItem("Print Queue", "/printing/queue", "printer"),
        navItem("Switch Operator", "/pin-login", "pinPad"),
      ],
    },
  ];
}
