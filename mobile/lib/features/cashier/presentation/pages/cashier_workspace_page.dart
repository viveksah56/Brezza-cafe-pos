import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class CashierWorkspacePage extends ConsumerWidget {
  const CashierWorkspacePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final shiftAsync = ref.watch(activeShiftProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Cashier Register'),
        actions: [
          IconButton(
            tooltip: 'Refresh shift',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(activeShiftProvider),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => ref.refresh(activeShiftProvider.future),
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            shiftAsync.when(
              loading: () => const LinearProgressIndicator(),
              error: (e, _) => AppErrorState(
                title: 'Unable to load register shift',
                error: e,
                onRetry: () => ref.invalidate(activeShiftProvider),
              ),
              data: (shift) {
                if (shift == null) {
                  return AppSectionCard(
                    title: 'Register Closed',
                    subtitle: 'Open a shift with an opening float before accepting cash orders',
                    icon: Icons.lock_clock_outlined,
                    trailing: const AppStatusBadge(
                      label: 'Closed',
                      kind: AppStatusKind.warning,
                    ),
                    child: AppButton(
                      label: 'Open Shift & Cash Drawer',
                      icon: Icons.point_of_sale_outlined,
                      isPosPrimary: true,
                      onPressed: () => context.go('/shifts'),
                    ),
                  );
                }
                return AppMetricCard(
                  title: 'Active Register Shift',
                  value: MoneyUtils.formatNpr(shift.openingFloatPaisa),
                  icon: Icons.point_of_sale_outlined,
                  subtitle: 'Opening float · Started ${shift.openedAt}',
                  badgeLabel: 'Open',
                  badgeKind: AppStatusKind.success,
                  onTap: () => context.go('/shifts'),
                );
              },
            ),
            const SizedBox(height: AppSpacing.lg),
            AppButton(
              label: 'Open POS Terminal',
              icon: Icons.point_of_sale_rounded,
              isPosPrimary: true,
              onPressed: () => context.go('/pos'),
            ),
            const SizedBox(height: AppSpacing.md),
            AppSectionCard(
              title: 'Cashier Shortcuts',
              icon: Icons.bolt_rounded,
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  ListTile(
                    leading: const Icon(Icons.payments_outlined),
                    title: const Text('Payment Recovery & Settlements'),
                    subtitle: const Text('Check pending digital QR & wallet intents'),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => context.go('/payments/operations'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.receipt_long_outlined),
                    title: const Text('Order History & Receipts'),
                    subtitle: const Text('Inspect orders and reprint thermal bills'),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => context.go('/orders'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.account_balance_wallet_outlined),
                    title: const Text('Udharo Credit Repayments'),
                    subtitle: const Text('Record customer credit collections'),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => context.go('/udharo'),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
