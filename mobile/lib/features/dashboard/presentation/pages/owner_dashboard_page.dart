import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/providers/theme_provider.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/responsive/breakpoints.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../data/repositories/dashboard_repository.dart';

class OwnerDashboardPage extends ConsumerWidget {
  const OwnerDashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final mode = ref.watch(themeModeProvider);
    final overviewAsync = ref.watch(dashboardOverviewProvider);
    final isTablet = AppBreakpoints.isTabletOrLarger(MediaQuery.sizeOf(context).width);
    final padding = isTablet ? AppSpacing.pagePaddingTablet : AppSpacing.pagePaddingPhone;

    final summary = overviewAsync.valueOrNull;
    final salesText = summary != null ? MoneyUtils.formatNpr(summary.todaySalesPaisa) : 'NPR —';
    final avgText = summary != null ? MoneyUtils.formatNpr(summary.averageBillPaisa) : 'NPR —';
    final cashText = summary != null ? MoneyUtils.formatNpr(summary.expectedCashPaisa) : 'NPR —';
    final approvalsText = summary != null ? '${summary.pendingApprovals}' : '—';

    return RefreshIndicator(
      onRefresh: () => ref.refresh(dashboardOverviewProvider.future),
      child: ListView(
        padding: EdgeInsets.all(padding),
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Owner Overview',
                      style: Theme.of(context).textTheme.headlineLarge,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Live café revenue, shifts, and operational shortcuts',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: Theme.of(context).colorScheme.onSurfaceVariant,
                          ),
                    ),
                  ],
                ),
              ),
              IconButton(
                tooltip: 'Refresh dashboard',
                onPressed: () => ref.invalidate(dashboardOverviewProvider),
                icon: const Icon(Icons.refresh_rounded),
              ),
              IconButton(
                tooltip: 'Toggle theme',
                onPressed: () {
                  final next = mode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
                  ref.read(themeModeProvider.notifier).setThemeMode(next);
                },
                icon: Icon(
                  mode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.lg),
          LayoutBuilder(
            builder: (context, c) {
              final cols = c.maxWidth >= 900 ? 4 : c.maxWidth >= 560 ? 2 : 1;
              return GridView.count(
                crossAxisCount: cols,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisSpacing: AppSpacing.md,
                mainAxisSpacing: AppSpacing.md,
                childAspectRatio: cols == 1 ? 2.4 : 1.65,
                children: [
                  AppMetricCard(
                    title: "Today's Sales",
                    value: salesText,
                    icon: Icons.payments_outlined,
                    subtitle: overviewAsync.hasError
                        ? 'Pull down to retry live sales'
                        : 'Synced from backend API',
                    badgeLabel: overviewAsync.isLoading ? 'Syncing' : 'Live',
                    badgeKind:
                        overviewAsync.hasError ? AppStatusKind.warning : AppStatusKind.success,
                    onTap: () => context.go('/reports'),
                  ),
                  AppMetricCard(
                    title: 'Average Bill',
                    value: avgText,
                    icon: Icons.receipt_long_outlined,
                    subtitle: 'Across active outlets',
                    onTap: () => context.go('/orders'),
                  ),
                  AppMetricCard(
                    title: 'Expected Cash',
                    value: cashText,
                    icon: Icons.point_of_sale_outlined,
                    subtitle: 'Open register float + cash sales',
                    badgeLabel: 'Shift Open',
                    badgeKind: AppStatusKind.info,
                    onTap: () => context.go('/shifts'),
                  ),
                  AppMetricCard(
                    title: 'Pending Approvals',
                    value: approvalsText,
                    icon: Icons.verified_user_outlined,
                    subtitle: 'Voids, refunds & adjustments',
                    badgeLabel: (summary?.pendingApprovals ?? 0) > 0 ? 'Action' : 'Clear',
                    badgeKind: (summary?.pendingApprovals ?? 0) > 0
                        ? AppStatusKind.warning
                        : AppStatusKind.neutral,
                    onTap: () => context.go('/manager'),
                  ),
                ],
              );
            },
          ),
          const SizedBox(height: AppSpacing.lg),
          AppSectionCard(
            title: 'Quick Workspaces',
            subtitle: 'Jump straight into daily café operations',
            icon: Icons.bolt_rounded,
            child: Wrap(
              spacing: AppSpacing.sm,
              runSpacing: AppSpacing.sm,
              children: [
                _QuickWorkspaceChip(
                  icon: Icons.point_of_sale_outlined,
                  label: 'POS Terminal',
                  onTap: () => context.go('/pos'),
                ),
                _QuickWorkspaceChip(
                  icon: Icons.table_restaurant_outlined,
                  label: 'Floor & Tables',
                  onTap: () => context.go('/tables'),
                ),
                _QuickWorkspaceChip(
                  icon: Icons.kitchen_outlined,
                  label: 'Kitchen KDS',
                  onTap: () => context.go('/kds'),
                ),
                _QuickWorkspaceChip(
                  icon: Icons.room_service_outlined,
                  label: 'Waiter Service',
                  onTap: () => context.go('/waiter'),
                ),
                _QuickWorkspaceChip(
                  icon: Icons.account_balance_wallet_outlined,
                  label: 'Finance & P&L',
                  onTap: () => context.go('/finance'),
                ),
                _QuickWorkspaceChip(
                  icon: Icons.inventory_2_outlined,
                  label: 'Inventory',
                  onTap: () => context.go('/inventory'),
                ),
                _QuickWorkspaceChip(
                  icon: Icons.people_outline,
                  label: 'Udharo & CRM',
                  onTap: () => context.go('/udharo'),
                ),
                _QuickWorkspaceChip(
                  icon: Icons.storefront_outlined,
                  label: 'Multi-Outlet',
                  onTap: () => context.go('/multi-outlet'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _QuickWorkspaceChip extends StatelessWidget {
  const _QuickWorkspaceChip({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return ActionChip(
      avatar: Icon(icon, size: 17, color: Theme.of(context).colorScheme.primary),
      label: Text(label),
      onPressed: onTap,
    );
  }
}
