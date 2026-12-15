export type AuditRoleGroup = "public" | "owner" | "platform_admin" | "role_alias";

export interface RouteMatrixEntry {
  id: string;
  pattern: string;
  testUrl: string;
  module: string;
  component: string;
  roleGroup: AuditRoleGroup;
  allowedRoles: readonly string[];
}

export const ROUTE_MATRIX: readonly RouteMatrixEntry[] = [
  // Public
  { id: "PUB-01", pattern: "/", testUrl: "/", module: "auth", component: "LoginPage", roleGroup: "public", allowedRoles: ["public"] },
  { id: "PUB-02", pattern: "/pin-login", testUrl: "/pin-login", module: "auth", component: "PinLoginPage", roleGroup: "public", allowedRoles: ["public"] },
  { id: "PUB-03", pattern: "/access-unavailable", testUrl: "/access-unavailable", module: "auth", component: "AccessUnavailablePage", roleGroup: "public", allowedRoles: ["public"] },

  // Platform Admin (10 routes)
  { id: "ADM-01", pattern: "/admin", testUrl: "/admin", module: "platform-admin", component: "PlatformOverviewPage", roleGroup: "platform_admin", allowedRoles: ["platform_admin"] },
  { id: "ADM-02", pattern: "/admin/cafes", testUrl: "/admin/cafes", module: "platform-admin", component: "CafesSubscriptionsPage", roleGroup: "platform_admin", allowedRoles: ["platform_admin"] },
  { id: "ADM-03", pattern: "/admin/cafes/:slug", testUrl: "/admin/cafes/brezza-demo-cafe", module: "platform-admin", component: "CafeDetailPage", roleGroup: "platform_admin", allowedRoles: ["platform_admin"] },
  { id: "ADM-04", pattern: "/admin/plans", testUrl: "/admin/plans", module: "platform-admin", component: "PlansFeaturesPage", roleGroup: "platform_admin", allowedRoles: ["platform_admin"] },
  { id: "ADM-05", pattern: "/admin/billing", testUrl: "/admin/billing", module: "platform-admin", component: "SaasBillingPage", roleGroup: "platform_admin", allowedRoles: ["platform_admin"] },
  { id: "ADM-06", pattern: "/admin/devices", testUrl: "/admin/devices", module: "platform-admin", component: "DevicesSyncPage", roleGroup: "platform_admin", allowedRoles: ["platform_admin"] },
  { id: "ADM-07", pattern: "/admin/support", testUrl: "/admin/support", module: "platform-admin", component: "SupportPage", roleGroup: "platform_admin", allowedRoles: ["platform_admin"] },
  { id: "ADM-08", pattern: "/admin/activity", testUrl: "/admin/activity", module: "platform-admin", component: "AdminActivityPage", roleGroup: "platform_admin", allowedRoles: ["platform_admin"] },
  { id: "ADM-09", pattern: "/admin/users", testUrl: "/admin/users", module: "platform-admin", component: "AdminUsersPage", roleGroup: "platform_admin", allowedRoles: ["platform_admin"] },
  { id: "ADM-10", pattern: "/admin/settings", testUrl: "/admin/settings", module: "platform-admin", component: "PlatformSettingsPage", roleGroup: "platform_admin", allowedRoles: ["platform_admin"] },

  // Owner & Café Workspace (13 primary routes)
  { id: "OWN-01", pattern: "/dashboard/owner", testUrl: "/dashboard/owner", module: "pos", component: "OwnerDashboardPage", roleGroup: "owner", allowedRoles: ["owner"] },
  { id: "OWN-02", pattern: "/owner", testUrl: "/owner", module: "pos", component: "OwnerDashboardPage", roleGroup: "owner", allowedRoles: ["owner", "admin", "accountant", "inventory_manager"] },
  { id: "OWN-03", pattern: "/pos/terminal", testUrl: "/pos/terminal", module: "pos", component: "PosTerminalPage", roleGroup: "owner", allowedRoles: ["owner", "admin", "manager", "branch_manager", "cashier", "employee"] },
  { id: "OWN-04", pattern: "/pos/kds", testUrl: "/pos/kds", module: "pos", component: "KdsPage", roleGroup: "owner", allowedRoles: ["owner", "admin", "manager", "branch_manager", "barista", "cashier", "employee"] },
  { id: "OWN-05", pattern: "/pos/tables", testUrl: "/pos/tables", module: "pos", component: "TablesPage", roleGroup: "owner", allowedRoles: ["owner", "admin", "manager", "branch_manager", "waiter", "cashier", "employee"] },
  { id: "OWN-06", pattern: "/menu", testUrl: "/menu", module: "menu", component: "MenuManagementPage", roleGroup: "owner", allowedRoles: ["owner", "admin", "manager", "branch_manager"] },
  { id: "OWN-07", pattern: "/settings/payments", testUrl: "/settings/payments", module: "payments", component: "PaymentSettingsPage", roleGroup: "owner", allowedRoles: ["owner", "admin"] },
  { id: "OWN-08", pattern: "/reports", testUrl: "/reports", module: "reports", component: "ReportsPage", roleGroup: "owner", allowedRoles: ["owner", "admin", "manager", "branch_manager", "accountant"] },
  { id: "OWN-09", pattern: "/setup", testUrl: "/setup", module: "setup", component: "SetupPage", roleGroup: "owner", allowedRoles: ["owner"] },
  { id: "OWN-10", pattern: "/staff", testUrl: "/staff", module: "staff", component: "StaffRolesPage", roleGroup: "owner", allowedRoles: ["owner"] },
  { id: "OWN-11", pattern: "/audit", testUrl: "/audit", module: "audit", component: "AuditSecurityPage", roleGroup: "owner", allowedRoles: ["owner", "admin", "manager", "branch_manager", "accountant"] },
  { id: "OWN-12", pattern: "/multi-outlet", testUrl: "/multi-outlet", module: "multi-outlet", component: "MultiOutletPage", roleGroup: "owner", allowedRoles: ["owner", "admin", "manager", "branch_manager"] },
  { id: "OWN-13", pattern: "/customers", testUrl: "/customers", module: "customers", component: "CustomersUdharoPage", roleGroup: "owner", allowedRoles: ["owner", "admin", "manager", "branch_manager", "cashier", "accountant"] },

  // Role Dashboard Aliases (9 routes)
  { id: "ROL-01", pattern: "/dashboard/administration", testUrl: "/dashboard/administration", module: "pos", component: "OwnerDashboardPage", roleGroup: "role_alias", allowedRoles: ["admin"] },
  { id: "ROL-02", pattern: "/dashboard/manager", testUrl: "/dashboard/manager", module: "pos", component: "OwnerDashboardPage", roleGroup: "role_alias", allowedRoles: ["manager", "branch_manager"] },
  { id: "ROL-03", pattern: "/dashboard/cashier", testUrl: "/dashboard/cashier", module: "pos", component: "PosTerminalPage", roleGroup: "role_alias", allowedRoles: ["cashier"] },
  { id: "ROL-04", pattern: "/dashboard/barista", testUrl: "/dashboard/barista", module: "pos", component: "KdsPage", roleGroup: "role_alias", allowedRoles: ["barista"] },
  { id: "ROL-05", pattern: "/dashboard/waiter", testUrl: "/dashboard/waiter", module: "pos", component: "TablesPage", roleGroup: "role_alias", allowedRoles: ["waiter"] },
  { id: "ROL-06", pattern: "/dashboard/staff", testUrl: "/dashboard/staff", module: "pos", component: "PosTerminalPage", roleGroup: "role_alias", allowedRoles: ["employee"] },
  { id: "ROL-07", pattern: "/dashboard/accounting", testUrl: "/dashboard/accounting", module: "pos", component: "OwnerDashboardPage", roleGroup: "role_alias", allowedRoles: ["accountant"] },
  { id: "ROL-08", pattern: "/dashboard/inventory", testUrl: "/dashboard/inventory", module: "pos", component: "OwnerDashboardPage", roleGroup: "role_alias", allowedRoles: ["inventory_manager"] },
  { id: "ROL-09", pattern: "/manager", testUrl: "/manager", module: "pos", component: "OwnerDashboardPage", roleGroup: "role_alias", allowedRoles: ["manager", "branch_manager"] },
] as const;
