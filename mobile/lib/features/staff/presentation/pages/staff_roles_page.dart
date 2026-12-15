import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_search_field.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class StaffRolesPage extends ConsumerStatefulWidget {
  const StaffRolesPage({super.key});

  @override
  ConsumerState<StaffRolesPage> createState() => _StaffRolesPageState();
}

class _StaffRolesPageState extends ConsumerState<StaffRolesPage> {
  final _searchController = TextEditingController();
  String _query = '';
  String _filter = 'all';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _openStaffSheet(StaffMemberRecord member) {
    showAppDetailSheet<void>(
      context: context,
      title: member.name,
      subtitle: member.email,
      badgeLabel: member.isActive ? 'Active' : 'Inactive',
      badgeKind: member.isActive ? AppStatusKind.success : AppStatusKind.neutral,
      children: [
        AppDetailRow(label: 'Full Name', value: member.name),
        AppDetailRow(label: 'Role', value: member.role),
        AppDetailRow(label: 'Email', value: member.email),
        AppDetailRow(label: 'Quick POS PIN', value: member.hasPin ? 'Configured' : 'Not set'),
        AppDetailRow(label: 'Status', value: member.isActive ? 'Active' : 'Inactive'),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final staffAsync = ref.watch(staffDirectoryProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Staff & Roles'),
        actions: [
          IconButton(
            tooltip: 'Refresh staff',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(staffDirectoryProvider),
          ),
        ],
      ),
      body: staffAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load staff directory',
          error: err,
          onRetry: () => ref.invalidate(staffDirectoryProvider),
        ),
        data: (staff) {
          final activeCount = staff.where((m) => m.isActive).length;
          final pinCount = staff.where((m) => m.hasPin).length;
          final filtered = staff.where((m) {
            final matchesQuery = _query.isEmpty ||
                m.name.toLowerCase().contains(_query.toLowerCase()) ||
                m.role.toLowerCase().contains(_query.toLowerCase()) ||
                m.email.toLowerCase().contains(_query.toLowerCase());
            final matchesFilter = switch (_filter) {
              'active' => m.isActive,
              'pin' => m.hasPin,
              _ => true,
            };
            return matchesQuery && matchesFilter;
          }).toList();

          return RefreshIndicator(
            onRefresh: () => ref.refresh(staffDirectoryProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: AppMetricCard(
                        title: 'Active Staff',
                        value: '$activeCount',
                        icon: Icons.badge_outlined,
                        badgeLabel: '${staff.length} Total',
                        badgeKind: AppStatusKind.success,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: AppMetricCard(
                        title: 'PIN Enabled',
                        value: '$pinCount',
                        icon: Icons.pin_outlined,
                        badgeLabel: 'POS Fast',
                        badgeKind: AppStatusKind.info,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                AppSearchField(
                  controller: _searchController,
                  hintText: 'Search staff by name, role, or email...',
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
                      label: const Text('Active'),
                      selected: _filter == 'active',
                      onSelected: (_) => setState(() => _filter = 'active'),
                    ),
                    ChoiceChip(
                      label: const Text('PIN Ready'),
                      selected: _filter == 'pin',
                      onSelected: (_) => setState(() => _filter = 'pin'),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                if (filtered.isEmpty)
                  const AppEmptyState(
                    icon: Icons.badge_outlined,
                    title: 'No staff members found',
                    message: 'Try clearing your search or filter.',
                  )
                else
                  for (final member in filtered) ...[
                    Card(
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: Theme.of(context).colorScheme.secondary,
                          child: Text(
                            member.name.isNotEmpty ? member.name[0].toUpperCase() : 'S',
                            style: TextStyle(
                              color: Theme.of(context).colorScheme.onSecondary,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        title: Text(
                          member.name,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text('${member.role} · ${member.email}'),
                        trailing: Wrap(
                          spacing: AppSpacing.xs,
                          children: [
                            if (member.hasPin)
                              const AppStatusBadge(label: 'PIN', kind: AppStatusKind.info),
                            AppStatusBadge(
                              label: member.isActive ? 'Active' : 'Inactive',
                              kind: member.isActive
                                  ? AppStatusKind.success
                                  : AppStatusKind.neutral,
                            ),
                          ],
                        ),
                        onTap: () => _openStaffSheet(member),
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
