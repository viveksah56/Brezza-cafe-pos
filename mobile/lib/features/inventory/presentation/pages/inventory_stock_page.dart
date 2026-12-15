import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/enums/app_enums.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_search_field.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class InventoryStockPage extends ConsumerStatefulWidget {
  const InventoryStockPage({super.key});

  @override
  ConsumerState<InventoryStockPage> createState() => _InventoryStockPageState();
}

class _InventoryStockPageState extends ConsumerState<InventoryStockPage> {
  final _searchController = TextEditingController();
  String _query = '';
  InventoryFilter _filter = InventoryFilter.all;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _openIngredientSheet(IngredientRecord item) {
    showAppDetailSheet<void>(
      context: context,
      title: item.name,
      subtitle: 'Ingredient ID: ${item.ingredientId}',
      badgeLabel: item.isLow ? 'Low Stock' : 'Healthy',
      badgeKind: item.isLow ? AppStatusKind.warning : AppStatusKind.success,
      children: [
        AppDetailRow(label: 'Ingredient', value: item.name),
        AppDetailRow(label: 'On-Hand Stock', value: '${item.onHandQty} ${item.unit}'),
        AppDetailRow(label: 'Unit of Measure', value: item.unit),
        const SizedBox(height: AppSpacing.lg),
        AppButton(
          label: 'Create Purchase Order',
          icon: Icons.add_shopping_cart_outlined,
          isPosPrimary: true,
          onPressed: () {
            Navigator.of(context).pop();
            context.go('/purchase-orders');
          },
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final asyncIngredients = ref.watch(ingredientsListProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Inventory & Stock'),
        actions: [
          IconButton(
            tooltip: 'Refresh stock',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(ingredientsListProvider),
          ),
        ],
      ),
      body: asyncIngredients.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load inventory stock',
          error: err,
          onRetry: () => ref.invalidate(ingredientsListProvider),
        ),
        data: (items) {
          final lowCount = items.where((i) => i.isLow).length;
          final list = items.where((i) {
            final matchesFilter = _filter == InventoryFilter.all || i.isLow;
            final matchesQuery =
                _query.isEmpty || i.name.toLowerCase().contains(_query.toLowerCase());
            return matchesFilter && matchesQuery;
          }).toList();

          return RefreshIndicator(
            onRefresh: () => ref.refresh(ingredientsListProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: AppMetricCard(
                        title: 'Tracked SKUs',
                        value: '${items.length}',
                        icon: Icons.inventory_2_outlined,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: AppMetricCard(
                        title: 'Low Stock',
                        value: '$lowCount',
                        icon: Icons.warning_amber_rounded,
                        badgeLabel: lowCount > 0 ? 'Reorder' : 'OK',
                        badgeKind: lowCount > 0 ? AppStatusKind.warning : AppStatusKind.success,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                AppSearchField(
                  controller: _searchController,
                  hintText: 'Search ingredients...',
                  onChanged: (v) => setState(() => _query = v.trim()),
                ),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: AppSpacing.sm,
                  children: [
                    for (final f in InventoryFilter.values)
                      ChoiceChip(
                        label: Text(f.label),
                        selected: _filter == f,
                        onSelected: (_) => setState(() => _filter = f),
                      ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                if (list.isEmpty)
                  const AppEmptyState(
                    icon: Icons.inventory_2_outlined,
                    title: 'No matching ingredients',
                    message: 'Try clearing your filter or create a purchase order.',
                  )
                else
                  for (final item in list) ...[
                    Card(
                      child: ListTile(
                        title: Text(
                          item.name,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text('On hand: ${item.onHandQty} ${item.unit}'),
                        trailing: AppStatusBadge(
                          label: item.isLow ? 'Low Stock' : 'Healthy',
                          kind: item.isLow ? AppStatusKind.warning : AppStatusKind.success,
                        ),
                        onTap: () => _openIngredientSheet(item),
                      ),
                    ),
                    const SizedBox(height: AppSpacing.sm),
                  ],
                const SizedBox(height: AppSpacing.md),
                AppButton(
                  label: 'New Purchase Order',
                  icon: Icons.add_shopping_cart_outlined,
                  isPosPrimary: true,
                  onPressed: () => context.go('/purchase-orders'),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
