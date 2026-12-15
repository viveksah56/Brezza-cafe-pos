import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/theme/app_text_theme.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_search_field.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../pos/data/repositories/pos_repository.dart';

class MenuManagementPage extends ConsumerStatefulWidget {
  const MenuManagementPage({super.key});

  @override
  ConsumerState<MenuManagementPage> createState() => _MenuManagementPageState();
}

class _MenuManagementPageState extends ConsumerState<MenuManagementPage> {
  final _searchController = TextEditingController();
  String _query = '';
  String _filter = 'all';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _toggleAvailability(PosMenuItemModel item, bool nextValue) async {
    try {
      await ref.read(posRepositoryProvider).toggleItemAvailability(item.itemId, nextValue);
      ref.invalidate(posMenuProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              '${item.nameEn} marked ${nextValue ? "Available" : "86'd (Unavailable)"}',
            ),
          ),
        );
      }
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not update availability: $err')),
        );
      }
    }
  }

  void _openItemSheet(PosMenuItemModel item) {
    showAppDetailSheet<void>(
      context: context,
      title: item.nameEn,
      subtitle: 'Item ID: ${item.itemId}',
      badgeLabel: item.isAvailable ? 'Available' : '86ed',
      badgeKind: item.isAvailable ? AppStatusKind.success : AppStatusKind.error,
      children: [
        AppDetailRow(label: 'Menu Item', value: item.nameEn),
        AppDetailRow(
          label: 'Base Selling Price',
          value: MoneyUtils.formatNpr(item.basePricePaisa),
          valueStyle: AppTextTheme.tabular(
            Theme.of(context).textTheme.titleMedium!.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
        AppDetailRow(
          label: 'POS Status',
          value: item.isAvailable ? 'Available for ordering' : '86\'d — Hidden from POS',
        ),
        const SizedBox(height: AppSpacing.md),
        SwitchListTile(
          value: item.isAvailable,
          title: const Text('Available at this outlet'),
          subtitle: const Text('Toggle off to 86 item across POS & Waiter terminals'),
          onChanged: (v) {
            Navigator.of(context).pop();
            _toggleAvailability(item, v);
          },
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final asyncMenu = ref.watch(posMenuProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Menu & Availability (86)'),
        actions: [
          IconButton(
            tooltip: 'Refresh menu',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(posMenuProvider),
          ),
        ],
      ),
      body: asyncMenu.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load menu catalog',
          error: err,
          onRetry: () => ref.invalidate(posMenuProvider),
        ),
        data: (items) {
          final availableCount = items.where((i) => i.isAvailable).length;
          final outCount = items.length - availableCount;
          final filtered = items.where((i) {
            final matchesQuery =
                _query.isEmpty || i.nameEn.toLowerCase().contains(_query.toLowerCase());
            final matchesFilter = switch (_filter) {
              'available' => i.isAvailable,
              'out' => !i.isAvailable,
              _ => true,
            };
            return matchesQuery && matchesFilter;
          }).toList();

          return RefreshIndicator(
            onRefresh: () => ref.refresh(posMenuProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: AppMetricCard(
                        title: 'Available',
                        value: '$availableCount',
                        icon: Icons.restaurant_menu_outlined,
                        badgeLabel: 'Active',
                        badgeKind: AppStatusKind.success,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: AppMetricCard(
                        title: '86\'d Items',
                        value: '$outCount',
                        icon: Icons.block_outlined,
                        badgeLabel: outCount > 0 ? 'Out' : 'Clear',
                        badgeKind: outCount > 0 ? AppStatusKind.error : AppStatusKind.neutral,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                AppSearchField(
                  controller: _searchController,
                  hintText: 'Search menu items...',
                  onChanged: (v) => setState(() => _query = v.trim()),
                ),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: AppSpacing.sm,
                  children: [
                    ChoiceChip(
                      label: const Text('All'),
                      selected: _filter == 'all',
                      onSelected: (_) => setState(() => _filter = 'all'),
                    ),
                    ChoiceChip(
                      label: const Text('Available'),
                      selected: _filter == 'available',
                      onSelected: (_) => setState(() => _filter = 'available'),
                    ),
                    ChoiceChip(
                      label: const Text('86\'d'),
                      selected: _filter == 'out',
                      onSelected: (_) => setState(() => _filter = 'out'),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                if (filtered.isEmpty)
                  const AppEmptyState(
                    icon: Icons.restaurant_menu_outlined,
                    title: 'No menu items match',
                    message: 'Adjust your search query or availability filter.',
                  )
                else
                  for (final item in filtered) ...[
                    Card(
                      child: ListTile(
                        title: Text(
                          item.nameEn,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text(
                          MoneyUtils.formatNpr(item.basePricePaisa),
                          style: AppTextTheme.tabular(Theme.of(context).textTheme.bodyMedium!),
                        ),
                        trailing: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            AppStatusBadge(
                              label: item.isAvailable ? 'Available' : '86ed',
                              kind: item.isAvailable
                                  ? AppStatusKind.success
                                  : AppStatusKind.error,
                            ),
                            const SizedBox(width: AppSpacing.xs),
                            Switch(
                              value: item.isAvailable,
                              onChanged: (v) => _toggleAvailability(item, v),
                            ),
                          ],
                        ),
                        onTap: () => _openItemSheet(item),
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
