import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/theme/app_text_theme.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_search_field.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class ExpenseTrackingPage extends ConsumerStatefulWidget {
  const ExpenseTrackingPage({super.key});

  @override
  ConsumerState<ExpenseTrackingPage> createState() => _ExpenseTrackingPageState();
}

class _ExpenseTrackingPageState extends ConsumerState<ExpenseTrackingPage> {
  final _searchController = TextEditingController();
  String _query = '';
  String _selectedStatus = 'all';

  static const _statuses = ['all', 'draft', 'approved', 'paid'];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _openExpenseSheet(ExpenseRecord item) {
    showAppDetailSheet<void>(
      context: context,
      title: item.description,
      subtitle: '${item.categoryName} · ${item.payee ?? "Cash"}',
      badgeLabel: item.status.toUpperCase(),
      badgeKind: item.status == 'paid' || item.status == 'approved'
          ? AppStatusKind.success
          : AppStatusKind.warning,
      children: [
        AppDetailRow(label: 'Description', value: item.description),
        AppDetailRow(label: 'Category', value: item.categoryName),
        AppDetailRow(label: 'Payee', value: item.payee ?? 'Cash'),
        AppDetailRow(
          label: 'Amount',
          value: 'NPR ${item.amountNpr}',
          valueStyle: AppTextTheme.tabular(
            Theme.of(context).textTheme.titleMedium!.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
        AppDetailRow(label: 'Status', value: item.status.toUpperCase()),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final asyncExpenses = ref.watch(expensesListProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Expense Tracking'),
        actions: [
          IconButton(
            tooltip: 'Refresh expenses',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(expensesListProvider),
          ),
        ],
      ),
      body: asyncExpenses.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load expenses',
          error: err,
          onRetry: () => ref.invalidate(expensesListProvider),
        ),
        data: (page) {
          final filtered = page.items.where((e) {
            final matchesStatus = _selectedStatus == 'all' || e.status == _selectedStatus;
            final matchesQuery = _query.isEmpty ||
                e.description.toLowerCase().contains(_query.toLowerCase()) ||
                e.categoryName.toLowerCase().contains(_query.toLowerCase()) ||
                (e.payee?.toLowerCase().contains(_query.toLowerCase()) ?? false);
            return matchesStatus && matchesQuery;
          }).toList();
          final totalNpr = filtered.fold<int>(0, (sum, e) => sum + e.amountNpr);

          return RefreshIndicator(
            onRefresh: () => ref.refresh(expensesListProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                AppMetricCard(
                  title: 'Filtered Total',
                  value: 'NPR $totalNpr',
                  icon: Icons.receipt_outlined,
                  subtitle: '${filtered.length} entries (${page.meta.totalItems} total)',
                  badgeLabel: _selectedStatus.toUpperCase(),
                  badgeKind: AppStatusKind.info,
                ),
                const SizedBox(height: AppSpacing.md),
                AppSearchField(
                  controller: _searchController,
                  hintText: 'Search expenses by description, category, or payee...',
                  onChanged: (v) => setState(() => _query = v.trim()),
                ),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: AppSpacing.sm,
                  children: [
                    for (final s in _statuses)
                      ChoiceChip(
                        label: Text(s[0].toUpperCase() + s.substring(1)),
                        selected: _selectedStatus == s,
                        onSelected: (_) => setState(() => _selectedStatus = s),
                      ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                if (filtered.isEmpty)
                  const AppEmptyState(
                    icon: Icons.receipt_outlined,
                    title: 'No matching expenses',
                    message: 'Try clearing your search or status filter.',
                  )
                else
                  for (final item in filtered) ...[
                    Card(
                      child: ListTile(
                        title: Text(
                          item.description,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text('${item.categoryName} · ${item.payee ?? "Cash"}'),
                        trailing: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              'NPR ${item.amountNpr}',
                              style: AppTextTheme.tabular(
                                Theme.of(context)
                                    .textTheme
                                    .bodyMedium!
                                    .copyWith(fontWeight: FontWeight.w700),
                              ),
                            ),
                            const SizedBox(height: 4),
                            AppStatusBadge(
                              label: item.status.toUpperCase(),
                              kind: item.status == 'paid' || item.status == 'approved'
                                  ? AppStatusKind.success
                                  : AppStatusKind.warning,
                            ),
                          ],
                        ),
                        onTap: () => _openExpenseSheet(item),
                      ),
                    ),
                    const SizedBox(height: AppSpacing.sm),
                  ],
              ],
            ),
          );
        },
      ),
    );
  }
}
