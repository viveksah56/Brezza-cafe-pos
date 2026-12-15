import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class ManagerWorkspacePage extends ConsumerWidget {
  const ManagerWorkspacePage({super.key});

  Future<void> _decide(
    BuildContext context,
    WidgetRef ref,
    ApprovalRequestRecord req,
    String decision,
  ) async {
    try {
      await ref.read(mobileModulesRepositoryProvider).decideApproval(req.id, decision);
      ref.invalidate(pendingApprovalsProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Request ${decision == "approve" ? "approved" : "rejected"}')),
        );
      }
    } catch (err) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Action failed: $err')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final approvalsAsync = ref.watch(pendingApprovalsProvider);
    final tt = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Manager Operations'),
        actions: [
          IconButton(
            tooltip: 'Refresh approvals',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(pendingApprovalsProvider),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => ref.refresh(pendingApprovalsProvider.future),
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            LayoutBuilder(
              builder: (ctx, c) {
                final cols = c.maxWidth >= 720 ? 3 : 2;
                return GridView.count(
                  crossAxisCount: cols,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  crossAxisSpacing: AppSpacing.md,
                  mainAxisSpacing: AppSpacing.md,
                  childAspectRatio: 1.5,
                  children: [
                    AppMetricCard(
                      title: 'Shifts & Cash',
                      value: 'Open',
                      icon: Icons.point_of_sale_outlined,
                      subtitle: 'Manage register shifts',
                      badgeLabel: 'Live',
                      badgeKind: AppStatusKind.success,
                      onTap: () => context.go('/shifts'),
                    ),
                    AppMetricCard(
                      title: 'Staff & Roles',
                      value: 'Team',
                      icon: Icons.badge_outlined,
                      subtitle: 'Outlet assignments',
                      onTap: () => context.go('/staff'),
                    ),
                    AppMetricCard(
                      title: 'Payments Ops',
                      value: 'Monitor',
                      icon: Icons.payments_outlined,
                      subtitle: 'Recovery & health',
                      onTap: () => context.go('/payments/operations'),
                    ),
                  ],
                );
              },
            ),
            const SizedBox(height: AppSpacing.xl),
            Text('Pending Approval Requests', style: tt.titleLarge),
            const SizedBox(height: AppSpacing.md),
            approvalsAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, _) => AppErrorState(
                title: 'Unable to load approvals',
                error: err,
                onRetry: () => ref.invalidate(pendingApprovalsProvider),
              ),
              data: (items) {
                if (items.isEmpty) {
                  return const AppEmptyState(
                    icon: Icons.verified_user_outlined,
                    title: 'All approvals cleared',
                    message: 'Discount, void, and refund requests needing review will appear here.',
                  );
                }
                return Column(
                  children: items.map((req) {
                    return Card(
                      margin: const EdgeInsets.only(bottom: AppSpacing.md),
                      child: Padding(
                        padding: const EdgeInsets.all(AppSpacing.lg),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(
                                  child: Text(
                                    req.type.toUpperCase(),
                                    style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                                  ),
                                ),
                                AppStatusBadge(
                                  label: req.status.toUpperCase(),
                                  kind: req.status == 'pending'
                                      ? AppStatusKind.warning
                                      : AppStatusKind.neutral,
                                ),
                              ],
                            ),
                            const SizedBox(height: AppSpacing.xs),
                            Text(req.reason, style: tt.bodyMedium),
                            const SizedBox(height: AppSpacing.xs),
                            Text(
                              'Requested by ${req.requestedBy}',
                              style: tt.bodySmall?.copyWith(
                                color: Theme.of(context).colorScheme.onSurfaceVariant,
                              ),
                            ),
                            if (req.status == 'pending') ...[
                              const SizedBox(height: AppSpacing.md),
                              Row(
                                mainAxisAlignment: MainAxisAlignment.end,
                                children: [
                                  OutlinedButton(
                                    onPressed: () => _decide(context, ref, req, 'reject'),
                                    child: const Text('Reject'),
                                  ),
                                  const SizedBox(width: AppSpacing.sm),
                                  FilledButton(
                                    onPressed: () => _decide(context, ref, req, 'approve'),
                                    child: const Text('Approve'),
                                  ),
                                ],
                              ),
                            ],
                          ],
                        ),
                      ),
                    );
                  }).toList(),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
