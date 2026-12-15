import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class WaiterWorkspacePage extends ConsumerWidget {
  const WaiterWorkspacePage({super.key});

  Future<void> _markServed(BuildContext context, WidgetRef ref, KdsTicketRecord t) async {
    try {
      await ref.read(operationsRepositoryProvider).advanceKdsTicket(t.ticketId, 'served');
      ref.invalidate(kdsTicketsProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${t.orderNumber} marked served')),
        );
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not mark served: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tablesAsync = ref.watch(tablesListProvider);
    final kdsAsync = ref.watch(kdsTicketsProvider);
    final tt = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Waiter Service'),
        actions: [
          IconButton(
            tooltip: 'Refresh floor',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () {
              ref.invalidate(tablesListProvider);
              ref.invalidate(kdsTicketsProvider);
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(tablesListProvider);
          ref.invalidate(kdsTicketsProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            AppSectionCard(
              title: 'Ready to Serve (Kitchen)',
              subtitle: 'Tap Serve once delivered to the table',
              icon: Icons.room_service_outlined,
              trailing: TextButton(
                onPressed: () => context.go('/kds'),
                child: const Text('Open KDS'),
              ),
              child: kdsAsync.when(
                loading: () => const LinearProgressIndicator(),
                error: (e, _) => AppErrorState(
                  title: 'Kitchen feed unavailable',
                  error: e,
                  onRetry: () => ref.invalidate(kdsTicketsProvider),
                ),
                data: (tickets) {
                  final ready = tickets.where((t) => t.status == 'ready').toList();
                  if (ready.isEmpty) {
                    return const AppEmptyState(
                      icon: Icons.room_service_outlined,
                      title: 'No ready tickets right now',
                      message: 'Kitchen and barista items marked Ready will appear here.',
                    );
                  }
                  return Column(
                    children: [
                      for (final t in ready) ...[
                        Card(
                          child: ListTile(
                            leading: CircleAvatar(
                              backgroundColor: Theme.of(context).colorScheme.secondary,
                              child: Icon(
                                Icons.room_service_outlined,
                                size: 18,
                                color: Theme.of(context).colorScheme.onSecondary,
                              ),
                            ),
                            title: Text(
                              t.orderNumber,
                              style: const TextStyle(fontWeight: FontWeight.w600),
                            ),
                            subtitle: Text(t.itemsSummary),
                            trailing: FilledButton(
                              onPressed: () => _markServed(context, ref, t),
                              child: const Text('Serve'),
                            ),
                          ),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                      ],
                    ],
                  );
                },
              ),
            ),
            const SizedBox(height: AppSpacing.lg),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Floor Tables', style: tt.titleLarge),
                FilledButton.icon(
                  onPressed: () => context.go('/pos'),
                  icon: const Icon(Icons.add_shopping_cart_rounded),
                  label: const Text('Take Order'),
                ),
              ],
            ),
            const SizedBox(height: AppSpacing.md),
            tablesAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => AppErrorState(
                title: 'Unable to load floor tables',
                error: e,
                onRetry: () => ref.invalidate(tablesListProvider),
              ),
              data: (tables) {
                if (tables.isEmpty) {
                  return const AppEmptyState(
                    icon: Icons.table_restaurant_outlined,
                    title: 'No tables configured',
                    message: 'Configure floor tables in outlet settings.',
                  );
                }
                return LayoutBuilder(
                  builder: (ctx, c) {
                    final cols = c.maxWidth >= 900 ? 4 : c.maxWidth >= 600 ? 3 : 2;
                    return GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: cols,
                        mainAxisSpacing: AppSpacing.md,
                        crossAxisSpacing: AppSpacing.md,
                        childAspectRatio: 1.35,
                      ),
                      itemCount: tables.length,
                      itemBuilder: (context, idx) {
                        final tbl = tables[idx];
                        final occupied = tbl.status != 'available';
                        return Card(
                          child: InkWell(
                            onTap: () => context.go('/pos'),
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
                                      Text(
                                        tbl.code,
                                        style: tt.titleMedium
                                            ?.copyWith(fontWeight: FontWeight.w700),
                                      ),
                                      AppStatusBadge(
                                        label: tbl.status.toUpperCase(),
                                        kind: occupied
                                            ? AppStatusKind.warning
                                            : AppStatusKind.success,
                                      ),
                                    ],
                                  ),
                                  Text(
                                    '${tbl.capacity} seats · Tap to order',
                                    style: tt.bodySmall?.copyWith(
                                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      },
                    );
                  },
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
