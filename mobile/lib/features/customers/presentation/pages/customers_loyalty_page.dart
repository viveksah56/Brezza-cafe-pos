import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/theme/app_text_theme.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_search_field.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class CustomersLoyaltyPage extends ConsumerStatefulWidget {
  const CustomersLoyaltyPage({super.key});

  @override
  ConsumerState<CustomersLoyaltyPage> createState() => _CustomersLoyaltyPageState();
}

class _CustomersLoyaltyPageState extends ConsumerState<CustomersLoyaltyPage> {
  final _searchController = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _openCustomerSheet(CustomerRecord c) {
    showAppDetailSheet<void>(
      context: context,
      title: c.name,
      subtitle: c.phone ?? 'No phone on file',
      badgeLabel: '${c.availablePoints} pts',
      badgeKind: AppStatusKind.info,
      children: [
        AppDetailRow(label: 'Customer', value: c.name),
        AppDetailRow(label: 'Phone', value: c.phone ?? '—'),
        AppDetailRow(label: 'Loyalty Points', value: '${c.availablePoints} pts'),
        AppDetailRow(
          label: 'Outstanding Udharo',
          value: formatPaisaAsNpr(c.outstandingPaisa),
          valueStyle: AppTextTheme.tabular(
            Theme.of(context).textTheme.bodyMedium!.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
        AppDetailRow(
          label: 'Credit Limit',
          value: formatPaisaAsNpr(c.creditLimitPaisa),
        ),
        const SizedBox(height: AppSpacing.lg),
        AppButton(
          label: 'Open Udharo Credit Ledger',
          icon: Icons.account_balance_wallet_outlined,
          isPosPrimary: true,
          onPressed: () {
            Navigator.of(context).pop();
            context.go('/udharo');
          },
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final asyncCustomers = ref.watch(customersListProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Customers & Loyalty'),
        actions: [
          IconButton(
            tooltip: 'Refresh customers',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(customersListProvider),
          ),
        ],
      ),
      body: asyncCustomers.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load customers',
          error: err,
          onRetry: () => ref.invalidate(customersListProvider),
        ),
        data: (page) {
          final totalUdharo = page.items.fold<BigInt>(
            BigInt.zero,
            (sum, c) => sum + c.outstandingPaisa,
          );
          final filtered = page.items.where((c) {
            if (_query.isEmpty) return true;
            final q = _query.toLowerCase();
            return c.name.toLowerCase().contains(q) ||
                (c.phone?.toLowerCase().contains(q) ?? false);
          }).toList();

          return RefreshIndicator(
            onRefresh: () => ref.refresh(customersListProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: AppMetricCard(
                        title: 'Members',
                        value: '${page.items.length}',
                        icon: Icons.people_outline,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: AppMetricCard(
                        title: 'Udharo Due',
                        value: formatPaisaAsNpr(totalUdharo),
                        icon: Icons.credit_card_outlined,
                        badgeLabel: totalUdharo > BigInt.zero ? 'Open' : 'Clear',
                        badgeKind: totalUdharo > BigInt.zero
                            ? AppStatusKind.warning
                            : AppStatusKind.success,
                        onTap: () => context.go('/udharo'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                AppSearchField(
                  controller: _searchController,
                  hintText: 'Search by customer name or phone...',
                  onChanged: (v) => setState(() => _query = v.trim()),
                ),
                const SizedBox(height: AppSpacing.lg),
                if (filtered.isEmpty)
                  const AppEmptyState(
                    icon: Icons.people_outline,
                    title: 'No matching customers',
                    message: 'Try a different name or phone number.',
                  )
                else
                  for (final c in filtered) ...[
                    Card(
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: Theme.of(context).colorScheme.secondary,
                          child: Text(
                            c.name.isNotEmpty ? c.name[0].toUpperCase() : 'C',
                            style: TextStyle(
                              color: Theme.of(context).colorScheme.onSecondary,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        title: Text(
                          c.name,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text(
                          '${c.phone ?? "No phone"} · Udharo: ${formatPaisaAsNpr(c.outstandingPaisa)}',
                        ),
                        trailing: AppStatusBadge(
                          label: '${c.availablePoints} pts',
                          kind: AppStatusKind.info,
                        ),
                        onTap: () => _openCustomerSheet(c),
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
