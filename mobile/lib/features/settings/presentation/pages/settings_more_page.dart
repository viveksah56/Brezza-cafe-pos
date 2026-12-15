import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/providers/theme_provider.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_status_badge.dart';

class SettingsMorePage extends ConsumerWidget {
  const SettingsMorePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final mode = ref.watch(themeModeProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('More & Settings')),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          AppSectionCard(
            title: 'Appearance',
            icon: Icons.palette_outlined,
            padding: EdgeInsets.zero,
            child: ListTile(
              leading: const Icon(Icons.brightness_6_outlined),
              title: const Text('Appearance Theme'),
              subtitle: Text('Current: ${mode.name.toUpperCase()}'),
              trailing: SegmentedButton<ThemeMode>(
                segments: const [
                  ButtonSegment(value: ThemeMode.light, label: Text('Light')),
                  ButtonSegment(value: ThemeMode.dark, label: Text('Dark')),
                  ButtonSegment(value: ThemeMode.system, label: Text('Sys')),
                ],
                selected: {mode},
                onSelectionChanged: (s) =>
                    ref.read(themeModeProvider.notifier).setThemeMode(s.first),
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          AppSectionCard(
            title: 'Front of House & Operations',
            icon: Icons.point_of_sale_outlined,
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                _NavRow(
                  icon: Icons.point_of_sale_outlined,
                  title: 'Cashier Register Workspace',
                  onTap: () => context.go('/cashier'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.room_service_outlined,
                  title: 'Waiter Floor Service',
                  onTap: () => context.go('/waiter'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.supervisor_account_outlined,
                  title: 'Manager Operations & Approvals',
                  onTap: () => context.go('/manager'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.receipt_long_outlined,
                  title: 'Order History & Receipts',
                  onTap: () => context.go('/orders'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.schedule_outlined,
                  title: 'Shift & Cash Drawer',
                  onTap: () => context.go('/shifts'),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          AppSectionCard(
            title: 'Catalog, Inventory & CRM',
            icon: Icons.inventory_2_outlined,
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                _NavRow(
                  icon: Icons.restaurant_menu_outlined,
                  title: 'Menu & Availability (86)',
                  onTap: () => context.go('/menu'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.inventory_2_outlined,
                  title: 'Inventory & Purchase Orders',
                  onTap: () => context.go('/inventory'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.shopping_cart_outlined,
                  title: 'Purchase Orders',
                  onTap: () => context.go('/purchase-orders'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.people_outline,
                  title: 'Customers, Loyalty & Udharo',
                  onTap: () => context.go('/customers'),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          AppSectionCard(
            title: 'Finance, Payments & Compliance',
            icon: Icons.account_balance_wallet_outlined,
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                _NavRow(
                  icon: Icons.account_balance_wallet_outlined,
                  title: 'Finance & P&L Overview',
                  onTap: () => context.go('/finance'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.payments_outlined,
                  title: 'Payment Operations & Recovery',
                  onTap: () => context.go('/payments/operations'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.settings_ethernet_outlined,
                  title: 'Merchant Payment Gateways',
                  onTap: () => context.go('/settings/payments'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.receipt_outlined,
                  title: 'Expense Tracking',
                  onTap: () => context.go('/expenses'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.bar_chart_outlined,
                  title: 'Reports & VAT Compliance',
                  onTap: () => context.go('/reports'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.account_balance_outlined,
                  title: 'Tax & IRD Compliance',
                  onTap: () => context.go('/tax-compliance'),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          AppSectionCard(
            title: 'Management, Devices & Platform',
            icon: Icons.storefront_outlined,
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                _NavRow(
                  icon: Icons.notifications_outlined,
                  title: 'Notifications & Alerts',
                  onTap: () => context.go('/notifications'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.tune_outlined,
                  title: 'System & POS Settings',
                  onTap: () => context.go('/settings/system'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.palette_outlined,
                  title: 'Café Branding & Logo',
                  onTap: () => context.go('/settings/branding'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.storefront_outlined,
                  title: 'Multi-Outlet Management',
                  onTap: () => context.go('/multi-outlet'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.badge_outlined,
                  title: 'Staff & Roles',
                  onTap: () => context.go('/staff'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.workspace_premium_outlined,
                  title: 'Subscription & Entitlements',
                  onTap: () => context.go('/subscription'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.security_outlined,
                  title: 'Audit & Security Log',
                  onTap: () => context.go('/audit'),
                ),
                const Divider(height: 1),
                _NavRow(
                  icon: Icons.admin_panel_settings_outlined,
                  title: 'Platform Admin · Cafés',
                  onTap: () => context.go('/admin'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.sync_outlined),
                  title: const Text('Offline Sync & POS Devices'),
                  trailing: const AppStatusBadge(
                    label: 'Online',
                    kind: AppStatusKind.success,
                  ),
                  onTap: () => context.go('/sync'),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.lg),
          Center(
            child: Text(
              '© 2026 Bibek Sah · Brezza Café POS. All rights reserved.',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
              textAlign: TextAlign.center,
            ),
          ),
        ],
      ),
    );
  }
}

class _NavRow extends StatelessWidget {
  const _NavRow({
    required this.icon,
    required this.title,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(icon),
      title: Text(title),
      trailing: const Icon(Icons.chevron_right_rounded),
      onTap: onTap,
    );
  }
}
