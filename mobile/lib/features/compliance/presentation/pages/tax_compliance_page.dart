import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class TaxCompliancePage extends ConsumerWidget {
  const TaxCompliancePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncSales = ref.watch(salesReportProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Tax & IRD Compliance'),
        actions: [
          IconButton(
            tooltip: 'Refresh tax summary',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(salesReportProvider),
          ),
        ],
      ),
      body: asyncSales.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load tax summary',
          error: err,
          onRetry: () => ref.invalidate(salesReportProvider),
        ),
        data: (report) => RefreshIndicator(
          onRefresh: () => ref.refresh(salesReportProvider.future),
          child: ListView(
            padding: const EdgeInsets.all(AppSpacing.lg),
            children: [
              AppSectionCard(
                title: 'IRD VAT Summary',
                subtitle: 'Nepal Inland Revenue Department compliance posture',
                icon: Icons.account_balance_outlined,
                trailing: const AppStatusBadge(
                  label: '13% VAT',
                  kind: AppStatusKind.info,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'All invoice totals are computed in integer paisa with 13% standard VAT tracking. Live CBMS submission remains deferred per release governance.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: AppSpacing.md),
                    const AppDetailRow(label: 'Tax Jurisdiction', value: 'Nepal (IRD)'),
                    const AppDetailRow(label: 'Standard VAT Rate', value: '13.00%'),
                    AppDetailRow(label: 'Completed Invoices', value: '${report.orderCount}'),
                    AppDetailRow(
                      label: 'Gross Invoiced',
                      value: formatPaisaAsNpr(report.grossSalesPaisa),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              Row(
                children: [
                  Expanded(
                    child: AppMetricCard(
                      title: 'Taxable Sales',
                      value: formatPaisaAsNpr(report.netSalesPaisa),
                      icon: Icons.receipt_long_outlined,
                      subtitle: '${report.orderCount} invoices',
                      onTap: () => context.go('/reports'),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.md),
                  Expanded(
                    child: AppMetricCard(
                      title: 'VAT Collected',
                      value: formatPaisaAsNpr(report.vatTotalPaisa),
                      icon: Icons.verified_outlined,
                      badgeLabel: 'Verified',
                      badgeKind: AppStatusKind.success,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
