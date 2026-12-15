import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RoleRouteGuard } from "@/components/shared/role-route-guard";
import { UserRole } from "@/lib/enums/domain.enum";

const LoginPage = lazy(() => import("@/features/auth/pages/login-page"));
const RegisterPage = lazy(() => import("@/features/auth/pages/register-page"));
const ForgotPasswordPage = lazy(
  () => import("@/features/auth/pages/forgot-password-page"),
);
const PinLoginPage = lazy(
  () => import("@/features/auth/pages/pin-login-page"),
);
const AccessUnavailablePage = lazy(
  () => import("@/features/auth/pages/access-unavailable-page"),
);

const SetupPage = lazy(() => import("@/features/setup/pages/setup-page"));
const StaffRolesPage = lazy(
  () => import("@/features/staff/pages/staff-roles-page"),
);

const OwnerDashboardPage = lazy(
  () => import("@/features/pos/pages/owner-dashboard-page"),
);
const ManagerDashboardPage = lazy(
  () => import("@/features/manager/pages/manager-dashboard-page"),
);
const ManagerApprovalsPage = lazy(
  () => import("@/features/manager/pages/manager-approvals-page"),
);
const ManagerOperationsPage = lazy(
  () => import("@/features/manager/pages/manager-operations-page"),
);
const CashierDashboardPage = lazy(
  () => import("@/features/cashier/pages/cashier-dashboard-page"),
);
const CashierRegisterPage = lazy(
  () => import("@/features/cashier/pages/cashier-register-page"),
);
const WaiterDashboardPage = lazy(
  () => import("@/features/waiter/pages/waiter-dashboard-page"),
);
const PosTerminalPage = lazy(
  () => import("@/features/pos/pages/pos-terminal-page"),
);
const OrderDetailPage = lazy(() =>
  import("@/features/pos/pages/order-detail-page").then((m) => ({
    default: m.OrderDetailPage,
  })),
);
const KdsPage = lazy(() => import("@/features/pos/pages/kds-page"));
const TablesPage = lazy(() => import("@/features/pos/pages/tables-page"));
const MenuManagementPage = lazy(
  () => import("@/features/menu/pages/menu-management-page"),
);
const PaymentSettingsPage = lazy(
  () => import("@/features/payments/pages/payment-settings-page"),
);
const CafeBrandingSettingsPage = lazy(
  () => import("@/features/tenant/pages/cafe-branding-settings-page"),
);
const NotificationCenterPage = lazy(
  () => import("@/features/notifications/pages/notification-center-page"),
);
const CentralizedSettingsPage = lazy(
  () => import("@/features/settings/pages/centralized-settings-page"),
);
const PaymentsWorkspacePage = lazy(
  () => import("@/features/payments/pages/payments-workspace-page"),
);
const ReportsPage = lazy(
  () => import("@/features/reports/pages/reports-page"),
);
const PrintQueuePage = lazy(() =>
  import("@/features/printing/pages/print-queue-page").then((m) => ({
    default: m.PrintQueuePage,
  })),
);

const PlatformOverviewPage = lazy(
  () => import("@/features/platform-admin/pages/platform-overview-page"),
);
const CafesSubscriptionsPage = lazy(
  () => import("@/features/platform-admin/pages/cafes-subscriptions-page"),
);
const SaasInvoiceDetailPage = lazy(() =>
  import("@/features/platform-admin/pages/saas-invoice-detail-page").then((m) => ({
    default: m.SaasInvoiceDetailPage,
  })),
);
const CafeDetailPage = lazy(
  () => import("@/features/platform-admin/pages/cafe-detail-page"),
);
const PlansFeaturesPage = lazy(
  () => import("@/features/platform-admin/pages/plans-features-page"),
);
const SaasBillingPage = lazy(
  () => import("@/features/platform-admin/pages/saas-billing-page"),
);
const DevicesSyncPage = lazy(
  () => import("@/features/platform-admin/pages/devices-sync-page"),
);
const SupportPage = lazy(
  () => import("@/features/platform-admin/pages/support-page"),
);
const AdminActivityPage = lazy(
  () => import("@/features/platform-admin/pages/admin-activity-page"),
);
const AdminUsersPage = lazy(
  () => import("@/features/platform-admin/pages/admin-users-page"),
);
const PlatformSettingsPage = lazy(
  () => import("@/features/platform-admin/pages/platform-settings-page"),
);
const MonitoringPage = lazy(
  () => import("@/features/platform-admin/pages/monitoring-page"),
);
const AuditSecurityPage = lazy(
  () => import("@/features/audit/pages/audit-security-page"),
);
const MultiOutletPage = lazy(
  () => import("@/features/multi-outlet/pages/multi-outlet-page"),
);
const CustomersUdharoPage = lazy(
  () => import("@/features/customers/pages/customers-udharo-page"),
);
const ExpensesPage = lazy(
  () => import("@/features/expenses/pages/expenses-page"),
);
const FinanceOverviewPage = lazy(
  () => import("@/features/finance/pages/finance-overview-page"),
);
const InventoryDashboardPage = lazy(
  () => import("@/features/inventory/pages/inventory-dashboard-page"),
);
const AccountantDashboardPage = lazy(
  () => import("@/features/accountant/pages/accountant-dashboard-page"),
);
const LandingPage = lazy(
  () => import("@/features/marketing/pages/landing-page"),
);
const PricingPage = lazy(
  () => import("@/features/marketing/pages/pricing-page"),
);
const DemoPage = lazy(
  () => import("@/features/marketing/pages/demo-page"),
);
const PublicInfoPage = lazy(
  () => import("@/features/marketing/pages/public-info-page"),
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
      Loading workspace...
    </div>
  );
}

export function RouteConfig() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
        {/* Public Auth & Marketing Website (BREZZA-WEBSITE-001) */}
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/home" element={<LandingPage />} />
        <Route path="/features" element={<PublicInfoPage mode="features" />} />
        <Route path="/features/*" element={<PublicInfoPage mode="features" />} />
        <Route path="/solutions/*" element={<PublicInfoPage mode="features" />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/book-demo" element={<PublicInfoPage mode="book-demo" />} />
        <Route path="/checkout" element={<Navigate to="/register" replace />} />
        <Route path="/about" element={<PublicInfoPage mode="about" />} />
        <Route path="/contact" element={<PublicInfoPage mode="contact" />} />
        <Route path="/blog" element={<PublicInfoPage mode="help" />} />
        <Route path="/help" element={<PublicInfoPage mode="help" />} />
        <Route path="/status" element={<PublicInfoPage mode="status" />} />
        <Route path="/privacy" element={<PublicInfoPage mode="privacy" />} />
        <Route path="/terms" element={<PublicInfoPage mode="terms" />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/create-account" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/pin-login" element={<PinLoginPage />} />
        <Route path="/access-unavailable" element={<AccessUnavailablePage />} />

        {/* Platform Admin */}
        <Route
          path="/admin"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <PlatformOverviewPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/cafes"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <CafesSubscriptionsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/cafes/:slug"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <CafeDetailPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/plans"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <PlansFeaturesPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/billing"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <SaasBillingPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/billing/invoices/:invoiceId"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <SaasInvoiceDetailPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/devices"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <DevicesSyncPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/support"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <SupportPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/activity"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <AdminActivityPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <AdminUsersPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <PlatformSettingsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/monitoring"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <MonitoringPage />
            </RoleRouteGuard>
          }
        />

        {/* Café Workspaces (Exact Role Routes) */}
        <Route
          path="/dashboard/owner"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER]}>
              <OwnerDashboardPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/menu"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER]}>
              <MenuManagementPage key="menu" initialTab="menu" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/inventory"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.INVENTORY_MANAGER]}>
              <MenuManagementPage key="inventory" initialTab="ingredients" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}
            >
              <PaymentsWorkspacePage initialTab="transactions" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments/transactions"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}
            >
              <PaymentsWorkspacePage initialTab="transactions" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments/pending"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.CASHIER]}
            >
              <PaymentsWorkspacePage initialTab="recovery" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments/exceptions"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}
            >
              <PaymentsWorkspacePage initialTab="recovery" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments/refunds"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}
            >
              <PaymentsWorkspacePage initialTab="refunds" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments/disputes"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}
            >
              <PaymentsWorkspacePage initialTab="refunds" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments/settlements"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}
            >
              <PaymentsWorkspacePage initialTab="reconciliation" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments/reconciliation"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}
            >
              <PaymentsWorkspacePage initialTab="reconciliation" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments/health"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN]}
            >
              <PaymentsWorkspacePage initialTab="reconciliation" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments/operations"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN]}
            >
              <PaymentsWorkspacePage initialTab="reconciliation" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/payments/support"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER]}
            >
              <PaymentsWorkspacePage initialTab="recovery" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/payments/operations"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.PLATFORM_ADMIN]}
            >
              <PlatformSettingsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/notifications"
          element={<NotificationCenterPage />}
        />
        <Route
          path="/settings"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN]}>
              <CentralizedSettingsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/settings/branding"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN]}>
              <CafeBrandingSettingsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/settings/payments"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN]}>
              <PaymentSettingsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/settings/payments/accounts"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN]}>
              <PaymentSettingsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/settings/payments/routing"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN]}>
              <PaymentSettingsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/settings/payments/activity"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN]}>
              <PaymentSettingsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/settings/payments/:provider"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN]}>
              <PaymentSettingsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/admin/settings/payments"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.PLATFORM_ADMIN]}>
              <PlatformSettingsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/reports"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}
            >
              <ReportsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/printing/queue"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.CASHIER, UserRole.ACCOUNTANT]}
            >
              <PrintQueuePage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/dashboard/administration"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.ADMIN]}>
              <OwnerDashboardPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/dashboard/manager"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.MANAGER, UserRole.BRANCH_MANAGER]}>
              <ManagerDashboardPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/dashboard/cashier"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.CASHIER]}>
              <CashierDashboardPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/dashboard/barista"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.BARISTA]}>
              <KdsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/dashboard/waiter"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.WAITER]}>
              <WaiterDashboardPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/dashboard/staff"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.EMPLOYEE]}>
              <PosTerminalPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/dashboard/accounting"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.ACCOUNTANT,
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
              ]}
            >
              <AccountantDashboardPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/accountant"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.ACCOUNTANT,
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
              ]}
            >
              <AccountantDashboardPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/dashboard/inventory"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.INVENTORY_MANAGER,
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
              ]}
            >
              <InventoryDashboardPage key="dashboard-inventory" initialTab="overview" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/inventory-staff"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.INVENTORY_MANAGER,
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
              ]}
            >
              <InventoryDashboardPage key="inventory-staff" initialTab="overview" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/inventory/stock"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.INVENTORY_MANAGER,
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
                UserRole.ACCOUNTANT,
              ]}
            >
              <InventoryDashboardPage key="inventory-stock" initialTab="ingredients" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/inventory/counts"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.INVENTORY_MANAGER,
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
              ]}
            >
              <InventoryDashboardPage key="inventory-counts" initialTab="counts" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/inventory/wastage"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.INVENTORY_MANAGER,
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
              ]}
            >
              <InventoryDashboardPage key="inventory-wastage" initialTab="wastage" />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/purchases/orders"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.INVENTORY_MANAGER,
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
              ]}
            >
              <InventoryDashboardPage key="purchases-orders" initialTab="purchasing" />
            </RoleRouteGuard>
          }
        />
        {/* Compatible Inventory & Purchasing Route Aliases (BREZZA-INVENTORY-001) */}
        <Route path="/inventory/ingredients" element={<Navigate to="/inventory/stock" replace />} />
        <Route path="/inventory/units" element={<Navigate to="/inventory/stock" replace />} />
        <Route path="/inventory/recipes" element={<Navigate to="/inventory" replace />} />
        <Route path="/inventory/costing" element={<Navigate to="/inventory" replace />} />
        <Route path="/inventory/movements" element={<Navigate to="/inventory/wastage" replace />} />
        <Route path="/inventory/adjustments" element={<Navigate to="/inventory/counts" replace />} />
        <Route path="/inventory/transfers" element={<Navigate to="/dashboard/inventory" replace />} />
        <Route path="/inventory/batches" element={<Navigate to="/inventory/stock" replace />} />
        <Route path="/inventory/valuation" element={<Navigate to="/dashboard/inventory" replace />} />
        <Route path="/inventory/reports" element={<Navigate to="/reports" replace />} />
        <Route path="/purchases" element={<Navigate to="/purchases/orders" replace />} />
        <Route path="/purchases/receiving" element={<Navigate to="/purchases/orders" replace />} />
        <Route path="/purchases/returns" element={<Navigate to="/purchases/orders" replace />} />
        <Route path="/purchases/suppliers" element={<Navigate to="/purchases/orders" replace />} />
        <Route path="/purchases/payables" element={<Navigate to="/purchases/orders" replace />} />

        {/* Preserved Café Workspace Routes */}
        <Route
          path="/owner"
          element={
            <RoleRouteGuard
              allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.ACCOUNTANT, UserRole.INVENTORY_MANAGER]}
            >
              <OwnerDashboardPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/manager"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER]}>
              <ManagerDashboardPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/manager/operations"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER]}>
              <ManagerOperationsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/manager/closing"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER]}>
              <ManagerOperationsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/manager/outlets"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER]}>
              <ManagerOperationsPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/manager/approvals"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER]}>
              <ManagerApprovalsPage />
            </RoleRouteGuard>
          }
        />
        {/* Compatible Branch Manager Route Aliases (BREZZA-MANAGER-001) */}
        <Route path="/manager/staff" element={<Navigate to="/staff" replace />} />
        <Route path="/manager/attendance" element={<Navigate to="/staff" replace />} />
        <Route path="/manager/schedules" element={<Navigate to="/staff" replace />} />
        <Route path="/manager/shifts" element={<Navigate to="/cashier/register" replace />} />
        <Route path="/manager/inventory" element={<Navigate to="/dashboard/inventory" replace />} />
        <Route path="/manager/purchases" element={<Navigate to="/purchases/orders" replace />} />
        <Route path="/manager/expenses" element={<Navigate to="/expenses" replace />} />
        <Route path="/manager/reconciliation" element={<Navigate to="/cashier/register" replace />} />
        <Route path="/manager/reports" element={<Navigate to="/reports" replace />} />
        <Route path="/manager/devices" element={<Navigate to="/pos/terminal" replace />} />
        <Route path="/manager/activity" element={<Navigate to="/audit" replace />} />
        <Route path="/manager/settings" element={<Navigate to="/settings/payments" replace />} />
        <Route
          path="/cashier"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
                UserRole.CASHIER,
                UserRole.EMPLOYEE,
              ]}
            >
              <CashierDashboardPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/waiter"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
                UserRole.WAITER,
              ]}
            >
              <WaiterDashboardPage />
            </RoleRouteGuard>
          }
        />
        {/* Compatible Waiter Workspace Route Aliases (BREZZA-WAITER-001) */}
        <Route path="/waiter/tables" element={<Navigate to="/pos/tables" replace />} />
        <Route path="/waiter/orders" element={<Navigate to="/waiter" replace />} />
        <Route path="/waiter/orders/active" element={<Navigate to="/waiter" replace />} />
        <Route path="/waiter/orders/history" element={<Navigate to="/waiter" replace />} />
        <Route path="/waiter/service" element={<Navigate to="/waiter" replace />} />
        <Route path="/waiter/service/ready" element={<Navigate to="/waiter" replace />} />
        <Route path="/waiter/bill-requests" element={<Navigate to="/waiter" replace />} />
        <Route path="/waiter/notifications" element={<Navigate to="/waiter" replace />} />
        <Route path="/waiter/shift" element={<Navigate to="/waiter" replace />} />
        <Route path="/waiter/settings" element={<Navigate to="/waiter" replace />} />
        <Route
          path="/cashier/register"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
                UserRole.CASHIER,
                UserRole.EMPLOYEE,
              ]}
            >
              <CashierRegisterPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/pos/terminal"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
                UserRole.CASHIER,
                UserRole.EMPLOYEE,
              ]}
            >
              <PosTerminalPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/pos/orders/:orderId"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
                UserRole.CASHIER,
                UserRole.WAITER,
                UserRole.EMPLOYEE,
                UserRole.ACCOUNTANT,
              ]}
            >
              <OrderDetailPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/pos/kds"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
                UserRole.BARISTA,
                UserRole.CASHIER,
                UserRole.EMPLOYEE,
              ]}
            >
              <KdsPage />
            </RoleRouteGuard>
          }
        />
        {/* Compatible KDS Station & Kitchen Route Aliases (BREZZA-KDS-001) */}
        <Route path="/pos/kds/coffee-bar" element={<Navigate to="/pos/kds?station=coffee-bar" replace />} />
        <Route path="/pos/kds/kitchen" element={<Navigate to="/pos/kds?station=kitchen" replace />} />
        <Route path="/pos/kds/beverages" element={<Navigate to="/pos/kds?station=beverages" replace />} />
        <Route path="/pos/kds/expeditor" element={<Navigate to="/pos/kds" replace />} />
        <Route path="/pos/kds/history" element={<Navigate to="/pos/kds" replace />} />
        <Route path="/kitchen/settings" element={<Navigate to="/pos/kds" replace />} />
        <Route path="/kitchen/stations" element={<Navigate to="/pos/kds" replace />} />
        <Route path="/kitchen/performance" element={<Navigate to="/reports" replace />} />
        <Route
          path="/pos/tables"
          element={
            <RoleRouteGuard
              allowedRoles={[
                UserRole.OWNER,
                UserRole.ADMIN,
                UserRole.MANAGER,
                UserRole.BRANCH_MANAGER,
                UserRole.WAITER,
                UserRole.CASHIER,
                UserRole.EMPLOYEE,
              ]}
            >
              <TablesPage />
            </RoleRouteGuard>
          }
        />
        {/* Compatible Cashier Workspace Route Aliases (BREZZA-CASHIER-001) */}
        <Route path="/pos/orders" element={<Navigate to="/pos/terminal" replace />} />
        <Route path="/pos/orders/held" element={<Navigate to="/pos/terminal" replace />} />
        <Route path="/pos/orders/open" element={<Navigate to="/pos/terminal" replace />} />
        <Route path="/pos/customers" element={<Navigate to="/customers" replace />} />
        <Route path="/pos/receipts" element={<Navigate to="/printing/queue" replace />} />
        <Route path="/pos/shift" element={<Navigate to="/cashier/register" replace />} />
        <Route path="/pos/shift/open" element={<Navigate to="/cashier/register" replace />} />
        <Route path="/pos/shift/close" element={<Navigate to="/cashier/register" replace />} />
        <Route path="/pos/shift/cash-movements" element={<Navigate to="/cashier/register" replace />} />
        <Route path="/pos/sync" element={<Navigate to="/pos/terminal" replace />} />
        <Route path="/pos/settings" element={<Navigate to="/printing/queue" replace />} />
        <Route
          path="/setup"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER]}>
              <SetupPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/staff"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER]}>
              <StaffRolesPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/audit"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}>
              <AuditSecurityPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/multi-outlet"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER]}>
              <MultiOutletPage />
            </RoleRouteGuard>
          }
        />
        <Route path="/hq" element={<Navigate to="/multi-outlet" replace />} />
        {/* Compatible Multi-Outlet / Legacy HQ Route Aliases (BREZZA-HQ-001) */}
        <Route path="/hq/outlets" element={<Navigate to="/multi-outlet?tab=overview" replace />} />
        <Route path="/hq/menu" element={<Navigate to="/multi-outlet?tab=menu-overrides" replace />} />
        <Route path="/hq/pricing" element={<Navigate to="/multi-outlet?tab=menu-overrides" replace />} />
        <Route path="/hq/menu/publications" element={<Navigate to="/multi-outlet?tab=menu-overrides" replace />} />
        <Route path="/hq/staff" element={<Navigate to="/staff" replace />} />
        <Route path="/hq/inventory" element={<Navigate to="/dashboard/inventory" replace />} />
        <Route path="/hq/transfers" element={<Navigate to="/multi-outlet?tab=transfers" replace />} />
        <Route path="/hq/purchasing" element={<Navigate to="/purchases/orders" replace />} />
        <Route path="/hq/targets" element={<Navigate to="/multi-outlet?tab=consolidated" replace />} />
        <Route path="/hq/reports" element={<Navigate to="/multi-outlet?tab=consolidated" replace />} />
        <Route path="/hq/approvals" element={<Navigate to="/manager/approvals" replace />} />
        <Route path="/hq/activity" element={<Navigate to="/audit" replace />} />
        <Route path="/hq/settings" element={<Navigate to="/setup" replace />} />
        <Route
          path="/customers"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.CASHIER, UserRole.ACCOUNTANT]}>
              <CustomersUdharoPage />
            </RoleRouteGuard>
          }
        />
        {/* Compatible CRM, Loyalty, Udharo & Campaign Route Aliases (BREZZA-CRM-001) */}
        <Route path="/customers/segments" element={<Navigate to="/customers" replace />} />
        <Route path="/customers/feedback" element={<Navigate to="/customers" replace />} />
        <Route path="/customers/settings" element={<Navigate to="/customers" replace />} />
        <Route path="/loyalty" element={<Navigate to="/customers?segment=loyalty" replace />} />
        <Route path="/loyalty/programs" element={<Navigate to="/customers?segment=loyalty" replace />} />
        <Route path="/loyalty/rewards" element={<Navigate to="/customers?segment=loyalty" replace />} />
        <Route path="/loyalty/transactions" element={<Navigate to="/customers?segment=loyalty" replace />} />
        <Route path="/udharo" element={<Navigate to="/customers?segment=udharo" replace />} />
        <Route path="/udharo/repayments" element={<Navigate to="/customers?segment=udharo" replace />} />
        <Route path="/udharo/overdue" element={<Navigate to="/customers?segment=udharo" replace />} />
        <Route path="/campaigns" element={<Navigate to="/customers" replace />} />
        <Route
          path="/expenses"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}>
              <ExpensesPage />
            </RoleRouteGuard>
          }
        />
        <Route
          path="/finance"
          element={
            <RoleRouteGuard allowedRoles={[UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER, UserRole.BRANCH_MANAGER, UserRole.ACCOUNTANT]}>
              <FinanceOverviewPage />
            </RoleRouteGuard>
          }
        />
        {/* Compatible Finance & Reporting Route Aliases (BREZZA-FINANCE-001) */}
        <Route path="/finance/sales" element={<Navigate to="/finance" replace />} />
        <Route path="/finance/expenses" element={<Navigate to="/expenses" replace />} />
        <Route path="/finance/cogs" element={<Navigate to="/finance" replace />} />
        <Route path="/finance/profit-loss" element={<Navigate to="/finance" replace />} />
        <Route path="/finance/cash-flow" element={<Navigate to="/finance" replace />} />
        <Route path="/finance/accounts" element={<Navigate to="/cashier/register" replace />} />
        <Route path="/finance/receivables" element={<Navigate to="/customers?segment=udharo" replace />} />
        <Route path="/finance/payables" element={<Navigate to="/purchases/orders" replace />} />
        <Route path="/finance/reconciliation" element={<Navigate to="/reports" replace />} />
        <Route path="/finance/ledger" element={<Navigate to="/accountant" replace />} />
        <Route path="/finance/periods" element={<Navigate to="/accountant" replace />} />
        <Route path="/reports/tax" element={<Navigate to="/reports" replace />} />
        <Route path="/reports/exports" element={<Navigate to="/reports" replace />} />

        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
