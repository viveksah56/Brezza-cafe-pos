import 'package:brezza_pos_mobile/core/realtime/realtime_service.dart';
import 'package:brezza_pos_mobile/core/synchronization/sync_manager.dart';
import 'package:brezza_pos_mobile/core/synchronization/sync_queue.dart';
import 'package:brezza_pos_mobile/core/synchronization/sync_status.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('Cross-Platform SyncManager & RealtimeService', () {
    test('deduplicates repeated events and rejects out-of-order sequences', () {
      final manager = SyncManager(queue: const SyncQueue());
      const e1 = SyncDeltaEvent(
        eventId: 'evt-10',
        sequence: 10,
        entityType: 'order',
        entityId: 'ord-1',
      );
      const dup = SyncDeltaEvent(
        eventId: 'evt-10',
        sequence: 10,
        entityType: 'order',
        entityId: 'ord-1',
      );
      const stale = SyncDeltaEvent(
        eventId: 'evt-9',
        sequence: 9,
        entityType: 'order',
        entityId: 'ord-1',
      );
      const newer = SyncDeltaEvent(
        eventId: 'evt-11',
        sequence: 11,
        entityType: 'kot',
        entityId: 'kot-1',
      );

      expect(manager.acceptEvent(e1), isTrue);
      expect(manager.acceptEvent(dup), isFalse);
      expect(manager.acceptEvent(stale), isFalse);
      expect(manager.acceptEvent(newer), isTrue);
      expect(manager.lastSequence, 11);
    });

    test('computes bounded exponential reconnect backoff and tracks conflict states', () {
      final manager = SyncManager(queue: const SyncQueue(), maxBackoffSeconds: 30);
      expect(manager.nextReconnectDelay(), const Duration(seconds: 1));
      manager.recordFailure();
      expect(manager.status, SyncStatus.syncFailed);
      expect(manager.nextReconnectDelay(), const Duration(seconds: 2));
      manager.recordFailure(conflict: true);
      expect(manager.status, SyncStatus.conflictDetected);
      expect(manager.nextReconnectDelay(), const Duration(seconds: 4));

      for (int i = 0; i < 8; i++) {
        manager.recordFailure();
      }
      expect(manager.nextReconnectDelay(), const Duration(seconds: 30));

      manager.recordSuccess();
      expect(manager.status, SyncStatus.syncCompleted);
      expect(manager.consecutiveFailures, 0);
    });

    test('RealtimeService dispatches deduplicated events and cleans up on dispose', () async {
      final manager = SyncManager(queue: const SyncQueue());
      final service = RealtimeService(
        syncManager: manager,
        pollInterval: const Duration(minutes: 5),
      );
      final received = <String>[];
      service.addListener((ev) => received.add(ev.eventId));

      service.start((afterSeq) async {
        return const [
          SyncDeltaEvent(eventId: 'ev-1', sequence: 1, entityType: 'order', entityId: 'o1'),
          SyncDeltaEvent(eventId: 'ev-1', sequence: 1, entityType: 'order', entityId: 'o1'),
          SyncDeltaEvent(eventId: 'ev-2', sequence: 2, entityType: 'payment', entityId: 'p1'),
        ];
      });

      await Future<void>.delayed(const Duration(milliseconds: 50));
      expect(received, ['ev-1', 'ev-2']);
      expect(service.status, SyncStatus.syncCompleted);
      service.dispose();
    });
  });
}
