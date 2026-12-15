import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class TablesPage extends ConsumerStatefulWidget {
  const TablesPage({super.key});

  @override
  ConsumerState<TablesPage> createState() => _TablesPageState();
}

class _TablesPageState extends ConsumerState<TablesPage> {
  String _statusFilter = 'all';

  AppStatusKind _statusKind(String status) => switch (status.toLowerCase()) {
        'available' => AppStatusKind.success,
        'occupied' => AppStatusKind.warning,
        'reserved' => AppStatusKind.info,
        _ => AppStatusKind.neutral,
      };

  Future<void> _changeStatus(CafeTableRecord table, String nextStatus) async {
    try {
      await ref.read(operationsRepositoryProvider).updateTableStatus(table.tableId, nextStatus);
      ref.invalidate(tablesListProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Table ${table.code} marked ${nextStatus.toUpperCase()}')),
        );
      }
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not update table: $err')),
        );
      }
    }
  }

  void _openTableSheet(CafeTableRecord t) {
    showAppDetailSheet<void>(
      context: context,
      title: 'Table ${t.code}',
      subtitle: '${t.capacity} seats · Floor Service',
      badgeLabel: t.status.toUpperCase(),
      badgeKind: _statusKind(t.status),
      children: [
        AppDetailRow(label: 'Table Code', value: t.code),
        AppDetailRow(label: 'Seating Capacity', value: '${t.capacity} guests'),
        AppDetailRow(label: 'Current Status', value: t.status.toUpperCase()),
        const SizedBox(height: AppSpacing.lg),
        AppButton(
          label: 'Take Order in POS',
          icon: Icons.point_of_sale_outlined,
          isPosPrimary: true,
          onPressed: () {
            Navigator.of(context).pop();
            context.go('/pos');
          },
        ),
        const SizedBox(height: AppSpacing.sm),
        if (t.status != 'occupied')
          AppButton(
            label: 'Seat Guests (Mark Occupied)',
            icon: Icons.people_alt_outlined,
            variant: AppButtonVariant.secondary,
            onPressed: () {
              Navigator.of(context).pop();
              _changeStatus(t, 'occupied');
            },
          ),
        if (t.status != 'available') ...[
          const SizedBox(height: AppSpacing.sm),
          AppButton(
            label: 'Clear & Mark Available',
            icon: Icons.check_circle_outline,
            variant: AppButtonVariant.secondary,
            onPressed: () {
              Navigator.of(context).pop();
              _changeStatus(t, 'available');
            },
          ),
        ],
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final asyncTables = ref.watch(tablesListProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Floor & Tables'),
        actions: [
          IconButton(
            tooltip: 'Refresh floor map',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(tablesListProvider),
          ),
        ],
      ),
      body: asyncTables.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load floor tables',
          error: err,
          onRetry: () => ref.invalidate(tablesListProvider),
        ),
        data: (tables) {
          final availableCount = tables.where((t) => t.status == 'available').length;
          final occupiedCount = tables.where((t) => t.status == 'occupied').length;
          final filtered = _statusFilter == 'all'
              ? tables
              : tables.where((t) => t.status.toLowerCase() == _statusFilter).toList();

          return RefreshIndicator(
            onRefresh: () => ref.refresh(tablesListProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: AppMetricCard(
                        title: 'Available',
                        value: '$availableCount',
                        icon: Icons.event_seat_outlined,
                        badgeLabel: 'Ready',
                        badgeKind: AppStatusKind.success,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: AppMetricCard(
                        title: 'Occupied',
                        value: '$occupiedCount',
                        icon: Icons.restaurant_outlined,
                        badgeLabel: 'Active',
                        badgeKind: AppStatusKind.warning,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                Wrap(
                  spacing: AppSpacing.sm,
                  children: [
                    for (final status in const ['all', 'available', 'occupied', 'reserved'])
                      ChoiceChip(
                        label: Text(status[0].toUpperCase() + status.substring(1)),
                        selected: _statusFilter == status,
                        onSelected: (_) => setState(() => _statusFilter = status),
                      ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                if (filtered.isEmpty)
                  const AppEmptyState(
                    icon: Icons.table_restaurant_outlined,
                    title: 'No tables match this filter',
                    message: 'Switch filters or pull down to refresh the floor plan.',
                  )
                else
                  LayoutBuilder(
                    builder: (ctx, c) {
                      final cols = c.maxWidth >= 900 ? 4 : c.maxWidth >= 600 ? 3 : 2;
                      return GridView.builder(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: cols,
                          crossAxisSpacing: AppSpacing.md,
                          mainAxisSpacing: AppSpacing.md,
                          mainAxisExtent: 126,
                        ),
                        itemCount: filtered.length,
                        itemBuilder: (ctx, i) {
                          final t = filtered[i];
                          return Card(
                            child: InkWell(
                              onTap: () => _openTableSheet(t),
                              borderRadius: BorderRadius.circular(16),
                              child: Padding(
                                padding: const EdgeInsets.all(AppSpacing.md),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Expanded(
                                          child: Text(
                                            'Table ${t.code}',
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: Theme.of(ctx)
                                                .textTheme
                                                .titleMedium
                                                ?.copyWith(fontWeight: FontWeight.w700),
                                          ),
                                        ),
                                        Icon(
                                          Icons.chevron_right_rounded,
                                          size: 18,
                                          color: Theme.of(ctx).colorScheme.onSurfaceVariant,
                                        ),
                                      ],
                                    ),
                                    Text(
                                      '${t.capacity} seats',
                                      style: Theme.of(ctx).textTheme.bodySmall?.copyWith(
                                            color: Theme.of(ctx).colorScheme.onSurfaceVariant,
                                          ),
                                    ),
                                    AppStatusBadge(
                                      label: t.status.toUpperCase(),
                                      kind: _statusKind(t.status),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      );
                    },
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}
