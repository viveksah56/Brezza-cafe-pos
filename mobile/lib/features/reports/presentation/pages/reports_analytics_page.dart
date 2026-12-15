import 'package:fl_chart/fl_chart.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/theme/app_theme_extension.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class ReportsAnalyticsPage extends ConsumerWidget {
  const ReportsAnalyticsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncSales = ref.watch(salesReportProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Reports & VAT'),
        actions: [
          IconButton(
            tooltip: 'Refresh report',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(salesReportProvider),
          ),
        ],
      ),
      body: asyncSales.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load sales report',
          error: err,
          onRetry: () => ref.invalidate(salesReportProvider),
        ),
        data: (report) {
          final grossNpr = report.grossSalesPaisa.toDouble() / 100.0;
          final netNpr = report.netSalesPaisa.toDouble() / 100.0;
          final vatNpr = report.vatTotalPaisa.toDouble() / 100.0;
          final maxY = [grossNpr, netNpr, vatNpr, 100.0].reduce((a, b) => a > b ? a : b) * 1.2;
          final palette = context.brezza.chartPalette;

          return RefreshIndicator(
            onRefresh: () => ref.refresh(salesReportProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                AppMetricCard(
                  title: 'Gross Sales',
                  value: formatPaisaAsNpr(report.grossSalesPaisa),
                  icon: Icons.trending_up_rounded,
                  subtitle: '${report.orderCount} completed orders',
                  badgeLabel: 'Live',
                  badgeKind: AppStatusKind.success,
                ),
                const SizedBox(height: AppSpacing.md),
                Row(
                  children: [
                    Expanded(
                      child: AppMetricCard(
                        title: 'Net Sales',
                        value: formatPaisaAsNpr(report.netSalesPaisa),
                        icon: Icons.account_balance_wallet_outlined,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: AppMetricCard(
                        title: 'VAT (13%)',
                        value: formatPaisaAsNpr(report.vatTotalPaisa),
                        icon: Icons.receipt_outlined,
                        badgeLabel: 'IRD',
                        badgeKind: AppStatusKind.info,
                        onTap: () => context.go('/tax-compliance'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                AppSectionCard(
                  title: 'Revenue Composition (NPR)',
                  subtitle: 'Gross vs Net vs 13% VAT breakdown',
                  icon: Icons.bar_chart_rounded,
                  child: SizedBox(
                    height: 200,
                    child: BarChart(
                      BarChartData(
                        maxY: maxY,
                        gridData: const FlGridData(show: true, drawVerticalLine: false),
                        borderData: FlBorderData(show: false),
                        titlesData: FlTitlesData(
                          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                          leftTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                          bottomTitles: AxisTitles(
                            sideTitles: SideTitles(
                              showTitles: true,
                              getTitlesWidget: (val, _) {
                                const labels = ['Gross', 'Net', 'VAT 13%'];
                                final idx = val.toInt();
                                if (idx < 0 || idx >= labels.length) return const SizedBox.shrink();
                                return Padding(
                                  padding: const EdgeInsets.only(top: 6),
                                  child: Text(
                                    labels[idx],
                                    style: Theme.of(context).textTheme.labelSmall,
                                  ),
                                );
                              },
                            ),
                          ),
                        ),
                        barGroups: [
                          BarChartGroupData(
                            x: 0,
                            barRods: [
                              BarChartRodData(
                                toY: grossNpr,
                                color: palette[0],
                                width: 32,
                                borderRadius: BorderRadius.circular(8),
                              ),
                            ],
                          ),
                          BarChartGroupData(
                            x: 1,
                            barRods: [
                              BarChartRodData(
                                toY: netNpr,
                                color: palette[2],
                                width: 32,
                                borderRadius: BorderRadius.circular(8),
                              ),
                            ],
                          ),
                          BarChartGroupData(
                            x: 2,
                            barRods: [
                              BarChartRodData(
                                toY: vatNpr,
                                color: palette[1],
                                width: 32,
                                borderRadius: BorderRadius.circular(8),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
