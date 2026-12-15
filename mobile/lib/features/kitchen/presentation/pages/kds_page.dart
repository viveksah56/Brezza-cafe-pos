import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class KdsPage extends ConsumerStatefulWidget {
  const KdsPage({super.key});

  @override
  ConsumerState<KdsPage> createState() => _KdsPageState();
}

class _KdsPageState extends ConsumerState<KdsPage> {
  String _filter = 'all';

  Future<void> _advance(KdsTicketRecord ticket, String nextStatus) async {
    try {
      await ref.read(operationsRepositoryProvider).advanceKdsTicket(ticket.ticketId, nextStatus);
      ref.invalidate(kdsTicketsProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${ticket.orderNumber} updated to ${nextStatus.toUpperCase()}')),
        );
      }
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to update ticket: $err')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final asyncTickets = ref.watch(kdsTicketsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Kitchen Display (KDS)'),
        actions: [
          IconButton(
            tooltip: 'Refresh kitchen queue',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(kdsTicketsProvider),
          ),
        ],
      ),
      body: asyncTickets.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Kitchen display unavailable',
          error: err,
          onRetry: () => ref.invalidate(kdsTicketsProvider),
        ),
        data: (tickets) {
          final pendingCount = tickets.where((t) => t.status == 'pending').length;
          final preparingCount = tickets.where((t) => t.status == 'preparing').length;
          final readyCount = tickets.where((t) => t.status == 'ready').length;
          final filtered = _filter == 'all'
              ? tickets
              : tickets.where((t) => t.status.toLowerCase() == _filter).toList();

          return RefreshIndicator(
            onRefresh: () => ref.refresh(kdsTicketsProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: AppMetricCard(
                        title: 'In Queue',
                        value: '${pendingCount + preparingCount}',
                        icon: Icons.local_fire_department_outlined,
                        badgeLabel: '$preparingCount Prep',
                        badgeKind: AppStatusKind.warning,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: AppMetricCard(
                        title: 'Ready',
                        value: '$readyCount',
                        icon: Icons.check_circle_outline,
                        badgeLabel: 'Pickup',
                        badgeKind: AppStatusKind.success,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                Wrap(
                  spacing: AppSpacing.sm,
                  children: [
                    for (final s in const ['all', 'pending', 'preparing', 'ready'])
                      ChoiceChip(
                        label: Text(s[0].toUpperCase() + s.substring(1)),
                        selected: _filter == s,
                        onSelected: (_) => setState(() => _filter = s),
                      ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                if (filtered.isEmpty)
                  const AppEmptyState(
                    icon: Icons.kitchen_outlined,
                    title: 'Kitchen queue is clear',
                    message: 'New barista and kitchen tickets will appear here automatically.',
                  )
                else
                  for (final t in filtered) ...[
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(AppSpacing.lg),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  t.orderNumber,
                                  style: Theme.of(context)
                                      .textTheme
                                      .titleMedium
                                      ?.copyWith(fontWeight: FontWeight.w700),
                                ),
                                AppStatusBadge(
                                  label: t.status.toUpperCase(),
                                  kind: t.status == 'ready'
                                      ? AppStatusKind.success
                                      : t.status == 'preparing'
                                          ? AppStatusKind.info
                                          : AppStatusKind.warning,
                                ),
                              ],
                            ),
                            const SizedBox(height: AppSpacing.sm),
                            Text(t.itemsSummary, style: Theme.of(context).textTheme.bodyMedium),
                            const SizedBox(height: AppSpacing.md),
                            AppButton(
                              label: t.status == 'ready'
                                  ? 'Bump Served'
                                  : t.status == 'preparing'
                                      ? 'Mark Ready'
                                      : 'Start Preparing',
                              icon: t.status == 'ready'
                                  ? Icons.done_all_rounded
                                  : t.status == 'preparing'
                                      ? Icons.check_rounded
                                      : Icons.play_arrow_rounded,
                              isPosPrimary: true,
                              onPressed: () {
                                final next = t.status == 'ready'
                                    ? 'served'
                                    : t.status == 'preparing'
                                        ? 'ready'
                                        : 'preparing';
                                _advance(t, next);
                              },
                            ),
                          ],
                        ),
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
