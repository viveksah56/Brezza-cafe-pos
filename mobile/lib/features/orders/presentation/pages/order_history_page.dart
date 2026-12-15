import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/printing/receipt_printer.dart';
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

class OrderHistoryPage extends ConsumerStatefulWidget {
  const OrderHistoryPage({super.key});

  @override
  ConsumerState<OrderHistoryPage> createState() => _OrderHistoryPageState();
}

class _OrderHistoryPageState extends ConsumerState<OrderHistoryPage> {
  final _searchController = TextEditingController();
  String _query = '';
  String _statusFilter = 'all';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  AppStatusKind _kindFor(String status) {
    final s = status.toLowerCase();
    if (s == 'completed' || s == 'paid') return AppStatusKind.success;
    if (s == 'voided' || s == 'cancelled') return AppStatusKind.error;
    return AppStatusKind.info;
  }

  void _openOrderSheet(OrderHistoryRecord order) {
    showAppDetailSheet<void>(
      context: context,
      title: order.orderNumber,
      subtitle: 'Order ID: ${order.orderId}',
      badgeLabel: order.status.toUpperCase(),
      badgeKind: _kindFor(order.status),
      children: [
        AppDetailRow(label: 'Order Number', value: order.orderNumber),
        AppDetailRow(label: 'Status', value: order.status.toUpperCase()),
        AppDetailRow(
          label: 'Total Amount',
          value: MoneyUtils.formatNpr(order.totalPaisa),
          valueStyle: AppTextTheme.tabular(
            Theme.of(context).textTheme.titleMedium!.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
        const SizedBox(height: AppSpacing.lg),
        AppButton(
          label: 'Reprint Thermal Receipt',
          icon: Icons.print_outlined,
          isPosPrimary: true,
          onPressed: () {
            final escPos = ReceiptPrinter.buildReceipt(
              cafeName: 'Brezza Café',
              orderNumber: order.orderNumber,
              totalNpr: MoneyUtils.formatNpr(order.totalPaisa),
            );
            Navigator.of(context).pop();
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(
                  'Receipt queued for ${order.orderNumber} (${escPos.length} bytes)',
                ),
              ),
            );
          },
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final asyncOrders = ref.watch(ordersHistoryProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Order History & Receipts'),
        actions: [
          IconButton(
            tooltip: 'Refresh orders',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(ordersHistoryProvider),
          ),
        ],
      ),
      body: asyncOrders.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load order history',
          error: err,
          onRetry: () => ref.invalidate(ordersHistoryProvider),
        ),
        data: (page) {
          final totalPaisa = page.items.fold<BigInt>(
            BigInt.zero,
            (sum, o) => sum + o.totalPaisa,
          );
          final filtered = page.items.where((o) {
            final matchesQuery =
                _query.isEmpty || o.orderNumber.toLowerCase().contains(_query.toLowerCase());
            final matchesStatus =
                _statusFilter == 'all' || o.status.toLowerCase() == _statusFilter;
            return matchesQuery && matchesStatus;
          }).toList();

          return RefreshIndicator(
            onRefresh: () => ref.refresh(ordersHistoryProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                AppMetricCard(
                  title: 'Loaded Orders Total',
                  value: MoneyUtils.formatNpr(totalPaisa),
                  icon: Icons.receipt_long_outlined,
                  subtitle: '${page.items.length} orders · Tap any order to inspect or reprint',
                  badgeLabel: 'Live',
                  badgeKind: AppStatusKind.success,
                ),
                const SizedBox(height: AppSpacing.md),
                AppSearchField(
                  controller: _searchController,
                  hintText: 'Search by order number...',
                  onChanged: (v) => setState(() => _query = v.trim()),
                ),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: AppSpacing.sm,
                  children: [
                    for (final s in const ['all', 'open', 'completed', 'paid', 'voided'])
                      ChoiceChip(
                        label: Text(s[0].toUpperCase() + s.substring(1)),
                        selected: _statusFilter == s,
                        onSelected: (_) => setState(() => _statusFilter = s),
                      ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                if (filtered.isEmpty)
                  const AppEmptyState(
                    icon: Icons.receipt_long_outlined,
                    title: 'No matching orders',
                    message: 'Try clearing your search or status filter.',
                  )
                else
                  for (final o in filtered) ...[
                    Card(
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: Theme.of(context).colorScheme.secondary,
                          child: Icon(
                            Icons.receipt_outlined,
                            size: 18,
                            color: Theme.of(context).colorScheme.onSecondary,
                          ),
                        ),
                        title: Text(
                          o.orderNumber,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text(
                          MoneyUtils.formatNpr(o.totalPaisa),
                          style: AppTextTheme.tabular(
                            Theme.of(context).textTheme.bodyMedium!,
                          ),
                        ),
                        trailing: AppStatusBadge(
                          label: o.status.toUpperCase(),
                          kind: _kindFor(o.status),
                        ),
                        onTap: () => _openOrderSheet(o),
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
