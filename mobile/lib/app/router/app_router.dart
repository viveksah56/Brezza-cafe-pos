import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../design_system/widgets/app_adaptive_navigation.dart';
import '../../features/admin/presentation/pages/platform_admin_page.dart';
import '../../features/audit/presentation/pages/audit_security_page.dart';
import '../../features/auth/presentation/pages/forgot_password_page.dart';
import '../../features/auth/presentation/pages/login_page.dart';
import '../../features/auth/presentation/pages/pin_login_page.dart';
import '../../features/auth/presentation/pages/register_page.dart';
import '../../features/cashier/presentation/pages/cashier_workspace_page.dart';
import '../../features/compliance/presentation/pages/tax_compliance_page.dart';
import '../../features/customers/presentation/pages/customers_loyalty_page.dart';
import '../../features/dashboard/presentation/pages/owner_dashboard_page.dart';
import '../../features/expenses/presentation/pages/expense_tracking_page.dart';
import '../../features/finance/presentation/pages/finance_overview_page.dart';
import '../../features/inventory/presentation/pages/inventory_stock_page.dart';
import '../../features/inventory/presentation/pages/purchase_order_page.dart';
import '../../features/kitchen/presentation/pages/kds_page.dart';
import '../../features/manager/presentation/pages/manager_workspace_page.dart';
import '../../features/menu/presentation/pages/menu_management_page.dart';
import '../../features/multi_outlet/presentation/pages/multi_outlet_page.dart';
import '../../features/notifications/presentation/pages/notifications_inbox_page.dart';
import '../../features/onboarding/presentation/pages/welcome_onboarding_page.dart';
import '../../features/orders/presentation/pages/order_history_page.dart';
import '../../features/payments/presentation/pages/merchant_gateways_page.dart';
import '../../features/payments/presentation/pages/payment_operations_page.dart';
import '../../features/payments/presentation/pages/payment_terminal_page.dart';
import '../../features/pos/presentation/pages/pos_terminal_page.dart';
import '../../features/reports/presentation/pages/reports_analytics_page.dart';
import '../../features/settings/presentation/pages/branding_settings_page.dart';
import '../../features/settings/presentation/pages/effective_settings_page.dart';
import '../../features/settings/presentation/pages/settings_more_page.dart';
import '../../features/shifts/presentation/pages/shift_management_page.dart';
import '../../features/staff/presentation/pages/staff_roles_page.dart';
import '../../features/subscription/presentation/pages/subscription_page.dart';
import '../../features/sync/presentation/pages/sync_devices_page.dart';
import '../../features/tables/presentation/pages/tables_page.dart';
import '../../features/udharo/presentation/pages/udharo_ledger_page.dart';
import '../../features/waiter/presentation/pages/waiter_workspace_page.dart';

const _destinations = [
  AppNavDestination(
    label: 'Overview',
    icon: Icons.dashboard_outlined,
    selectedIcon: Icons.dashboard,
    route: '/owner',
  ),
  AppNavDestination(
    label: 'POS',
    icon: Icons.point_of_sale_outlined,
    selectedIcon: Icons.point_of_sale,
    route: '/pos',
  ),
  AppNavDestination(
    label: 'Kitchen',
    icon: Icons.kitchen_outlined,
    selectedIcon: Icons.kitchen,
    route: '/kds',
  ),
  AppNavDestination(
    label: 'Tables',
    icon: Icons.table_restaurant_outlined,
    selectedIcon: Icons.table_restaurant,
    route: '/tables',
  ),
  AppNavDestination(
    label: 'More',
    icon: Icons.grid_view_outlined,
    selectedIcon: Icons.grid_view,
    route: '/settings',
  ),
];

final GoRouter appRouter = GoRouter(
  initialLocation: '/login',
  routes: [
    GoRoute(path: '/welcome', builder: (_, __) => const WelcomeOnboardingPage()),
    GoRoute(path: '/login', builder: (_, __) => const LoginPage()),
    GoRoute(path: '/register', builder: (_, __) => const RegisterPage()),
    GoRoute(path: '/forgot-password', builder: (_, __) => const ForgotPasswordPage()),
    GoRoute(path: '/pin-login', builder: (_, __) => const PinLoginPage()),
    ShellRoute(
      builder: (context, state, child) {
        final idx = _destinations.indexWhere((d) => state.uri.path.startsWith(d.route));
        return AppAdaptiveNavigation(
          destinations: _destinations,
          selectedIndex: idx < 0 ? 4 : idx,
          onSelect: (i) => context.go(_destinations[i].route),
          body: child,
        );
      },
      routes: [
        GoRoute(path: '/owner', builder: (_, __) => const OwnerDashboardPage()),
        GoRoute(path: '/manager', builder: (_, __) => const ManagerWorkspacePage()),
        GoRoute(path: '/cashier', builder: (_, __) => const CashierWorkspacePage()),
        GoRoute(path: '/waiter', builder: (_, __) => const WaiterWorkspacePage()),
        GoRoute(path: '/pos', builder: (_, __) => const PosTerminalPage()),
        GoRoute(
          path: '/payments',
          builder: (_, state) => PaymentTerminalPage(
            initialSubtotalPaisa: state.extra is BigInt ? state.extra as BigInt : null,
          ),
        ),
        GoRoute(
          path: '/payments/operations',
          builder: (_, __) => const PaymentOperationsPage(),
        ),
        GoRoute(path: '/kds', builder: (_, __) => const KdsPage()),
        GoRoute(path: '/tables', builder: (_, __) => const TablesPage()),
        GoRoute(path: '/orders', builder: (_, __) => const OrderHistoryPage()),
        GoRoute(path: '/menu', builder: (_, __) => const MenuManagementPage()),
        GoRoute(path: '/inventory', builder: (_, __) => const InventoryStockPage()),
        GoRoute(path: '/purchase-orders', builder: (_, __) => const PurchaseOrderPage()),
        GoRoute(path: '/expenses', builder: (_, __) => const ExpenseTrackingPage()),
        GoRoute(path: '/finance', builder: (_, __) => const FinanceOverviewPage()),
        GoRoute(path: '/tax-compliance', builder: (_, __) => const TaxCompliancePage()),
        GoRoute(path: '/multi-outlet', builder: (_, __) => const MultiOutletPage()),
        GoRoute(path: '/staff', builder: (_, __) => const StaffRolesPage()),
        GoRoute(path: '/customers', builder: (_, __) => const CustomersLoyaltyPage()),
        GoRoute(path: '/udharo', builder: (_, __) => const UdharoLedgerPage()),
        GoRoute(path: '/shifts', builder: (_, __) => const ShiftManagementPage()),
        GoRoute(path: '/reports', builder: (_, __) => const ReportsAnalyticsPage()),
        GoRoute(path: '/audit', builder: (_, __) => const AuditSecurityPage()),
        GoRoute(path: '/subscription', builder: (_, __) => const SubscriptionPage()),
        GoRoute(path: '/sync', builder: (_, __) => const SyncDevicesPage()),
        GoRoute(path: '/admin', builder: (_, __) => const PlatformAdminPage()),
        GoRoute(
          path: '/notifications',
          builder: (_, __) => const NotificationsInboxPage(),
        ),
        GoRoute(
          path: '/settings/system',
          builder: (_, __) => const EffectiveSettingsPage(),
        ),
        GoRoute(
          path: '/settings/branding',
          builder: (_, __) => const BrandingSettingsPage(),
        ),
        GoRoute(
          path: '/settings/payments',
          builder: (_, __) => const MerchantGatewaysPage(),
        ),
        GoRoute(path: '/settings', builder: (_, __) => const SettingsMorePage()),
      ],
    ),
  ],
);
