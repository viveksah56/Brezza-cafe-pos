import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/enums/app_enums.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/theme/app_text_theme.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_search_field.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class UdharoLedgerPage extends ConsumerStatefulWidget {
  const UdharoLedgerPage({super.key});

  @override
  ConsumerState<UdharoLedgerPage> createState() => _UdharoLedgerPageState();
}

class _UdharoLedgerPageState extends ConsumerState<UdharoLedgerPage> {
  final _searchController = TextEditingController();
  String _query = '';
  UdharoTabFilter _tab = UdharoTabFilter.all;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _openRepayDialog(CustomerRecord customer) async {
    final ctrl = TextEditingController();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Repayment · ${customer.name}'),
        content: TextField(
          controller: ctrl,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          decoration: InputDecoration(
            labelText: 'Amount (NPR)',
            helperText: 'Outstanding: ${formatPaisaAsNpr(customer.outstandingPaisa)}',
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Record')),
        ],
      ),
    );
    final rawText = ctrl.text.trim();
    ctrl.dispose();
    if (confirmed != true) return;
    final npr = double.tryParse(rawText) ?? 0;
    if (npr <= 0) return;
    try {
      await ref.read(operationsRepositoryProvider).recordUdharoRepayment(
            customer.customerId,
            (npr * 100).round().toString(),
            'Mobile Udharo repayment',
          );
      ref.invalidate(customersListProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Recorded NPR $npr repayment for ${customer.name}')),
      );
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Repayment failed: $err')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final asyncCustomers = ref.watch(customersListProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Udharo Credit Ledger'),
        actions: [
          IconButton(
            tooltip: 'Refresh ledger',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(customersListProvider),
          ),
        ],
      ),
      body: asyncCustomers.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load Udharo ledger',
          error: err,
          onRetry: () => ref.invalidate(customersListProvider),
        ),
        data: (page) {
          final totalOutstanding = page.items.fold<BigInt>(
            BigInt.zero,
            (sum, c) => sum + c.outstandingPaisa,
          );
          final dueCount = page.items.where((c) => c.outstandingPaisa > BigInt.zero).length;
          final list = page.items.where((c) {
            final matchesTab =
                _tab != UdharoTabFilter.overdue || c.outstandingPaisa > BigInt.zero;
            final matchesQuery = _query.isEmpty ||
                c.name.toLowerCase().contains(_query.toLowerCase()) ||
                (c.phone?.toLowerCase().contains(_query.toLowerCase()) ?? false);
            return matchesTab && matchesQuery;
          }).toList();

          return RefreshIndicator(
            onRefresh: () => ref.refresh(customersListProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                AppMetricCard(
                  title: 'Total Receivables',
                  value: formatPaisaAsNpr(totalOutstanding),
                  icon: Icons.account_balance_wallet_outlined,
                  subtitle: '$dueCount account(s) with open credit balance',
                  badgeLabel: dueCount > 0 ? 'Collect' : 'Settled',
                  badgeKind: dueCount > 0 ? AppStatusKind.warning : AppStatusKind.success,
                ),
                const SizedBox(height: AppSpacing.md),
                AppSearchField(
                  controller: _searchController,
                  hintText: 'Search credit customer by name or phone...',
                  onChanged: (v) => setState(() => _query = v.trim()),
                ),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: AppSpacing.sm,
                  children: [
                    for (final f in UdharoTabFilter.values)
                      ChoiceChip(
                        label: Text(f.label),
                        selected: _tab == f,
                        onSelected: (_) => setState(() => _tab = f),
                      ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                if (list.isEmpty)
                  const AppEmptyState(
                    icon: Icons.credit_score_outlined,
                    title: 'No matching credit accounts',
                    message: 'Try switching filters or clearing your search.',
                  )
                else
                  for (final c in list) ...[
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(AppSpacing.lg),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  c.name,
                                  style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                                ),
                                AppStatusBadge(
                                  label: c.outstandingPaisa > BigInt.zero ? 'Due' : 'Settled',
                                  kind: c.outstandingPaisa > BigInt.zero
                                      ? AppStatusKind.warning
                                      : AppStatusKind.success,
                                ),
                              ],
                            ),
                            const SizedBox(height: AppSpacing.xs),
                            Text(
                              'Outstanding: ${formatPaisaAsNpr(c.outstandingPaisa)} · Limit: ${formatPaisaAsNpr(c.creditLimitPaisa)}',
                              style: AppTextTheme.tabular(tt.bodyMedium!),
                            ),
                            const SizedBox(height: AppSpacing.md),
                            AppButton(
                              label: 'Record Repayment',
                              variant: AppButtonVariant.secondary,
                              icon: Icons.payments_outlined,
                              onPressed: () => _openRepayDialog(c),
                            ),
                          ],
                        ),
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
