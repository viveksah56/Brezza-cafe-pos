import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class FinanceOverviewPage extends ConsumerWidget {
  const FinanceOverviewPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final financeAsync = ref.watch(financeOverviewProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Finance & P&L'),
        actions: [
          IconButton(
            tooltip: 'Refresh finance',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(financeOverviewProvider),
          ),
        ],
      ),
      body: financeAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load financial summary',
          error: err,
          onRetry: () => ref.invalidate(financeOverviewProvider),
        ),
        data: (fin) {
          return RefreshIndicator(
            onRefresh: () => ref.refresh(financeOverviewProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                AppMetricCard(
                  title: 'Gross Sales',
                  value: MoneyUtils.formatNpr(fin.grossSalesPaisa),
                  icon: Icons.payments_outlined,
                  subtitle: 'Discounts: ${MoneyUtils.formatNpr(fin.discountsPaisa)}',
                  badgeLabel: 'Live',
                  badgeKind: AppStatusKind.info,
                  onTap: () => context.go('/reports'),
                ),
                const SizedBox(height: AppSpacing.md),
                AppMetricCard(
                  title: 'Net Revenue',
                  value: MoneyUtils.formatNpr(fin.netSalesPaisa),
                  icon: Icons.trending_up_rounded,
                  badgeLabel: 'Net',
                  badgeKind: AppStatusKind.success,
                ),
                const SizedBox(height: AppSpacing.md),
                AppMetricCard(
                  title: 'Operating Expenses',
                  value: MoneyUtils.formatNpr(fin.expensesPaisa),
                  icon: Icons.receipt_outlined,
                  subtitle: 'Tap to inspect expense ledger',
                  onTap: () => context.go('/expenses'),
                ),
                const SizedBox(height: AppSpacing.md),
                AppMetricCard(
                  title: 'Operating Profit',
                  value: MoneyUtils.formatNpr(fin.operatingProfitPaisa),
                  icon: Icons.account_balance_outlined,
                  badgeLabel: fin.operatingProfitPaisa >= BigInt.zero ? 'Positive' : 'Deficit',
                  badgeKind: fin.operatingProfitPaisa >= BigInt.zero
                      ? AppStatusKind.success
                      : AppStatusKind.error,
                ),
                const SizedBox(height: AppSpacing.md),
                AppMetricCard(
                  title: 'Outstanding Udharo Receivables',
                  value: MoneyUtils.formatNpr(fin.outstandingUdharoPaisa),
                  icon: Icons.credit_score_outlined,
                  subtitle: 'Tap to open Udharo credit ledger',
                  badgeLabel: 'Receivables',
                  badgeKind: AppStatusKind.warning,
                  onTap: () => context.go('/udharo'),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
