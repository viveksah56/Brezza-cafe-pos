import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../data/repositories/subscription_repository.dart';

class SubscriptionPage extends ConsumerWidget {
  const SubscriptionPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncEnt = ref.watch(tenantEntitlementsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Subscription & Entitlements'),
        actions: [
          IconButton(
            tooltip: 'Refresh subscription',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(tenantEntitlementsProvider),
          ),
        ],
      ),
      body: asyncEnt.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load subscription',
          error: err,
          onRetry: () => ref.invalidate(tenantEntitlementsProvider),
        ),
        data: (ent) => RefreshIndicator(
          onRefresh: () => ref.refresh(tenantEntitlementsProvider.future),
          child: ListView(
            padding: const EdgeInsets.all(AppSpacing.lg),
            children: [
              AppSectionCard(
                title: ent.planName,
                subtitle: 'Plan Code: ${ent.planCode}',
                icon: Icons.workspace_premium_outlined,
                trailing: AppStatusBadge(
                  label: ent.status.toUpperCase(),
                  kind: ent.status == 'active' || ent.status == 'trialing'
                      ? AppStatusKind.success
                      : AppStatusKind.warning,
                ),
                child: Text(
                  ent.periodEnd.isNotEmpty
                      ? 'Current Billing Period Ends: ${ent.periodEnd.split('T').first}'
                      : 'Active subscription entitlements synced from Brezza platform.',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              AppSectionCard(
                title: 'Resource Quotas',
                subtitle: 'Usage against plan limits',
                icon: Icons.donut_large_outlined,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _QuotaRow(label: 'Outlets', quota: ent.outletsQuota),
                    const SizedBox(height: AppSpacing.md),
                    _QuotaRow(label: 'Active Staff', quota: ent.staffQuota),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              AppSectionCard(
                title: 'Enabled Capabilities',
                subtitle: 'Module access granted by your active plan',
                icon: Icons.verified_outlined,
                padding: EdgeInsets.zero,
                child: Column(
                  children: [
                    for (final entry in ent.features.entries) ...[
                      ListTile(
                        leading: Icon(
                          entry.value ? Icons.check_circle_outline : Icons.lock_outline,
                        ),
                        title: Text(entry.key),
                        trailing: AppStatusBadge(
                          label: entry.value ? 'Enabled' : 'Locked',
                          kind: entry.value ? AppStatusKind.success : AppStatusKind.neutral,
                        ),
                      ),
                      const Divider(height: 1),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuotaRow extends StatelessWidget {
  const _QuotaRow({required this.label, required this.quota});

  final String label;
  final SubscriptionQuota quota;

  @override
  Widget build(BuildContext context) {
    final limitText = quota.limit == null ? 'Unlimited' : '${quota.limit}';
    final progress = quota.limit == null || quota.limit == 0
        ? 0.0
        : (quota.used / quota.limit!).clamp(0.0, 1.0);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(label, style: Theme.of(context).textTheme.bodyMedium),
            Text(
              '${quota.used} / $limitText',
              style: Theme.of(context)
                  .textTheme
                  .bodyMedium
                  ?.copyWith(fontWeight: FontWeight.w600),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.xs),
        ClipRRect(
          borderRadius: BorderRadius.circular(999),
          child: LinearProgressIndicator(
            minHeight: 8,
            value: quota.limit == null ? null : progress,
          ),
        ),
      ],
    );
  }
}
