import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../data/notifications_repository.dart';

class NotificationsInboxPage extends ConsumerStatefulWidget {
  const NotificationsInboxPage({super.key});

  @override
  ConsumerState<NotificationsInboxPage> createState() => _NotificationsInboxPageState();
}

class _NotificationsInboxPageState extends ConsumerState<NotificationsInboxPage> {
  bool _unreadOnly = false;

  AppStatusKind _priorityKind(String p) => switch (p) {
        'CRITICAL' => AppStatusKind.error,
        'HIGH' => AppStatusKind.warning,
        _ => AppStatusKind.info,
      };

  Future<void> _markAll() async {
    try {
      await ref.read(notificationsRepositoryProvider).markAllRead();
      ref.invalidate(notificationsInboxProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('All notifications marked read')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not update notifications: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final inboxAsync = ref.watch(notificationsInboxProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications & Alerts'),
        actions: [
          IconButton(
            tooltip: 'Mark all read',
            icon: const Icon(Icons.done_all_rounded),
            onPressed: _markAll,
          ),
          IconButton(
            tooltip: 'Refresh inbox',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(notificationsInboxProvider),
          ),
        ],
      ),
      body: inboxAsync.when(
        loading: () => const AppSkeletonList(itemCount: 5),
        error: (err, _) => AppErrorState(
          title: 'Unable to load notifications',
          error: err,
          onRetry: () => ref.invalidate(notificationsInboxProvider),
        ),
        data: (data) {
          final visible = _unreadOnly
              ? data.items.where((i) => i.isUnread).toList()
              : data.items;
          return RefreshIndicator(
            onRefresh: () => ref.refresh(notificationsInboxProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                AppMetricCard(
                  title: 'Unread Alerts',
                  value: '${data.unreadCount}',
                  icon: Icons.notifications_active_outlined,
                  subtitle: '${data.items.length} loaded in inbox',
                  badgeLabel: data.unreadCount > 0 ? 'Action' : 'Clear',
                  badgeKind:
                      data.unreadCount > 0 ? AppStatusKind.warning : AppStatusKind.success,
                ),
                const SizedBox(height: AppSpacing.md),
                Wrap(
                  spacing: AppSpacing.sm,
                  children: [
                    ChoiceChip(
                      label: const Text('All'),
                      selected: !_unreadOnly,
                      onSelected: (_) => setState(() => _unreadOnly = false),
                    ),
                    ChoiceChip(
                      label: const Text('Unread'),
                      selected: _unreadOnly,
                      onSelected: (_) => setState(() => _unreadOnly = true),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                if (visible.isEmpty)
                  const AppEmptyState(
                    icon: Icons.notifications_none_rounded,
                    title: 'All caught up',
                    message: 'Operational alerts for orders, kitchen, payments, and stock will appear here.',
                  )
                else
                  for (final item in visible) ...[
                    Card(
                      child: ListTile(
                        title: Text(
                          item.titleEn,
                          style: TextStyle(
                            fontWeight: item.isUnread ? FontWeight.w700 : FontWeight.w500,
                          ),
                        ),
                        subtitle: Text('${item.bodyEn}\n${item.category}'),
                        isThreeLine: true,
                        trailing: AppStatusBadge(
                          label: item.priority,
                          kind: _priorityKind(item.priority),
                        ),
                        onTap: () async {
                          await ref
                              .read(notificationsRepositoryProvider)
                              .markRead(item.id, item.isUnread);
                          ref.invalidate(notificationsInboxProvider);
                        },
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
