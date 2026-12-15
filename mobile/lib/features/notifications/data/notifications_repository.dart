import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../../../core/providers/api_provider.dart';

class MobileNotificationItem {
  const MobileNotificationItem({
    required this.id,
    required this.category,
    required this.priority,
    required this.titleEn,
    required this.bodyEn,
    required this.readAt,
    required this.createdAt,
    this.resourcePath,
  });

  final String id;
  final String category;
  final String priority;
  final String titleEn;
  final String bodyEn;
  final String? readAt;
  final String createdAt;
  final String? resourcePath;

  bool get isUnread => readAt == null;
}

class MobileNotificationsPageData {
  const MobileNotificationsPageData({
    required this.items,
    required this.unreadCount,
  });

  final List<MobileNotificationItem> items;
  final int unreadCount;
}

class NotificationsRepository {
  const NotificationsRepository(this._client);

  final BrezzaApiClient _client;

  Future<MobileNotificationsPageData> fetchNotifications({
    int page = 1,
    int pageSize = 20,
    bool unreadOnly = false,
  }) async {
    final res = await _client.raw.get<Map<String, dynamic>>(
      '/api/v1/notifications',
      queryParameters: {
        'page': page,
        'pageSize': pageSize,
        if (unreadOnly) 'unreadOnly': 'true',
      },
    );
    final raw = (res.data?['data'] as List<dynamic>?) ?? const <dynamic>[];
    final meta = (res.data?['meta'] as Map<String, dynamic>?) ?? const {};
    final items = raw.whereType<Map<String, dynamic>>().map((e) {
      return MobileNotificationItem(
        id: (e['id'] ?? '').toString(),
        category: (e['category'] ?? 'SYSTEM').toString(),
        priority: (e['priority'] ?? 'NORMAL').toString(),
        titleEn: (e['titleEn'] ?? '').toString(),
        bodyEn: (e['bodyEn'] ?? '').toString(),
        readAt: e['readAt'] as String?,
        createdAt: (e['createdAt'] ?? '').toString(),
        resourcePath: e['resourcePath'] as String?,
      );
    }).toList();
    return MobileNotificationsPageData(
      items: items,
      unreadCount: (meta['unreadCount'] as num?)?.toInt() ?? 0,
    );
  }

  Future<void> markRead(String id, bool isRead) async {
    await _client.raw.patch<Map<String, dynamic>>(
      '/api/v1/notifications/$id/${isRead ? 'read' : 'unread'}',
    );
  }

  Future<void> markAllRead() async {
    await _client.raw.patch<Map<String, dynamic>>(
      '/api/v1/notifications/read-all',
      data: {'cutoff': DateTime.now().toUtc().toIso8601String()},
    );
  }
}

final notificationsRepositoryProvider = Provider<NotificationsRepository>((ref) {
  return NotificationsRepository(ref.watch(apiClientProvider));
});

final notificationsInboxProvider = FutureProvider<MobileNotificationsPageData>((ref) {
  return ref.watch(notificationsRepositoryProvider).fetchNotifications();
});
