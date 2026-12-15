import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_search_field.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class PlatformAdminPage extends ConsumerStatefulWidget {
  const PlatformAdminPage({super.key});

  @override
  ConsumerState<PlatformAdminPage> createState() => _PlatformAdminPageState();
}

class _PlatformAdminPageState extends ConsumerState<PlatformAdminPage> {
  final _searchController = TextEditingController();
  String _query = '';
  String _statusFilter = 'all';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _openTenantSheet(PlatformTenantRecord t) {
    showAppDetailSheet<void>(
      context: context,
      title: t.name,
      subtitle: 'Tenant slug: ${t.slug}',
      badgeLabel: t.status.toUpperCase(),
      badgeKind: t.status == 'active' ? AppStatusKind.success : AppStatusKind.warning,
      children: [
        AppDetailRow(label: 'Café Tenant', value: t.name),
        AppDetailRow(label: 'Slug', value: t.slug),
        AppDetailRow(label: 'Subscription Plan', value: t.planId),
        AppDetailRow(label: 'Authorized Outlets', value: '${t.outletCount}'),
        AppDetailRow(label: 'Status', value: t.status.toUpperCase()),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final tenantsAsync = ref.watch(adminTenantsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Platform Admin · Cafés'),
        actions: [
          IconButton(
            tooltip: 'Refresh tenants',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(adminTenantsProvider),
          ),
        ],
      ),
      body: tenantsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Platform admin access required',
          error: err,
          onRetry: () => ref.invalidate(adminTenantsProvider),
        ),
        data: (tenants) {
          final totalOutlets = tenants.fold<int>(0, (sum, t) => sum + t.outletCount);
          final filtered = tenants.where((t) {
            final matchesQuery = _query.isEmpty ||
                t.name.toLowerCase().contains(_query.toLowerCase()) ||
                t.slug.toLowerCase().contains(_query.toLowerCase());
            final matchesStatus =
                _statusFilter == 'all' || t.status.toLowerCase() == _statusFilter;
            return matchesQuery && matchesStatus;
          }).toList();

          return RefreshIndicator(
            onRefresh: () => ref.refresh(adminTenantsProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: AppMetricCard(
                        title: 'Café Tenants',
                        value: '${tenants.length}',
                        icon: Icons.admin_panel_settings_outlined,
                        badgeLabel: 'SaaS',
                        badgeKind: AppStatusKind.info,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: AppMetricCard(
                        title: 'Total Outlets',
                        value: '$totalOutlets',
                        icon: Icons.storefront_outlined,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                AppSearchField(
                  controller: _searchController,
                  hintText: 'Search café tenants...',
                  onChanged: (v) => setState(() => _query = v.trim()),
                ),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: AppSpacing.sm,
                  children: [
                    for (final s in const ['all', 'active', 'trial', 'suspended'])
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
                    icon: Icons.storefront_outlined,
                    title: 'No café tenants found',
                    message: 'Try clearing your search or status filter.',
                  )
                else
                  for (final t in filtered) ...[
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
                          t.name,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text('Plan: ${t.planId} · ${t.outletCount} outlet(s)'),
                        trailing: AppStatusBadge(
                          label: t.status,
                          kind: t.status == 'active'
                              ? AppStatusKind.success
                              : AppStatusKind.warning,
                        ),
                        onTap: () => _openTenantSheet(t),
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
