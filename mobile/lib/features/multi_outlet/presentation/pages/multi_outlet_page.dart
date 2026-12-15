import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_search_field.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class MultiOutletPage extends ConsumerStatefulWidget {
  const MultiOutletPage({super.key});

  @override
  ConsumerState<MultiOutletPage> createState() => _MultiOutletPageState();
}

class _MultiOutletPageState extends ConsumerState<MultiOutletPage> {
  final _searchController = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _openOutletSheet(OutletSummaryRecord outlet) {
    showAppDetailSheet<void>(
      context: context,
      title: outlet.name,
      subtitle: outlet.address ?? outlet.slug,
      badgeLabel: 'Online',
      badgeKind: AppStatusKind.success,
      children: [
        AppDetailRow(label: 'Outlet Name', value: outlet.name),
        AppDetailRow(label: 'Slug', value: outlet.slug),
        AppDetailRow(label: 'Address', value: outlet.address ?? 'Not specified'),
        const SizedBox(height: AppSpacing.lg),
        AppButton(
          label: 'Open Branch POS Terminal',
          icon: Icons.point_of_sale_outlined,
          isPosPrimary: true,
          onPressed: () {
            Navigator.of(context).pop();
            context.go('/pos');
          },
        ),
        const SizedBox(height: AppSpacing.sm),
        AppButton(
          label: 'View Branch Inventory',
          icon: Icons.inventory_2_outlined,
          variant: AppButtonVariant.secondary,
          onPressed: () {
            Navigator.of(context).pop();
            context.go('/inventory');
          },
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final asyncOutlets = ref.watch(outletsListProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Multi-Outlet Management'),
        actions: [
          IconButton(
            tooltip: 'Refresh outlets',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(outletsListProvider),
          ),
        ],
      ),
      body: asyncOutlets.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load outlets',
          error: err,
          onRetry: () => ref.invalidate(outletsListProvider),
        ),
        data: (outlets) {
          final filtered = outlets.where((o) {
            if (_query.isEmpty) return true;
            final q = _query.toLowerCase();
            return o.name.toLowerCase().contains(q) ||
                o.slug.toLowerCase().contains(q) ||
                (o.address?.toLowerCase().contains(q) ?? false);
          }).toList();

          return RefreshIndicator(
            onRefresh: () => ref.refresh(outletsListProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                AppMetricCard(
                  title: 'Authorized Outlets',
                  value: '${outlets.length}',
                  icon: Icons.storefront_outlined,
                  subtitle: 'Active café branches under this tenant',
                  badgeLabel: 'Multi-Outlet Live',
                  badgeKind: AppStatusKind.success,
                ),
                const SizedBox(height: AppSpacing.md),
                AppSearchField(
                  controller: _searchController,
                  hintText: 'Search outlets by name or address...',
                  onChanged: (v) => setState(() => _query = v.trim()),
                ),
                const SizedBox(height: AppSpacing.lg),
                Text('Branches', style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: AppSpacing.sm),
                if (filtered.isEmpty)
                  const AppEmptyState(
                    icon: Icons.storefront_outlined,
                    title: 'No matching outlets',
                    message: 'Try clearing your search filter.',
                  )
                else
                  for (final outlet in filtered) ...[
                    Card(
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: Theme.of(context).colorScheme.secondary,
                          child: Icon(
                            Icons.storefront_outlined,
                            size: 18,
                            color: Theme.of(context).colorScheme.onSecondary,
                          ),
                        ),
                        title: Text(
                          outlet.name,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text(outlet.address ?? outlet.slug),
                        trailing: const AppStatusBadge(
                          label: 'Online',
                          kind: AppStatusKind.success,
                        ),
                        onTap: () => _openOutletSheet(outlet),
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
