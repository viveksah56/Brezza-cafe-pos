import 'dart:async';
import '../synchronization/sync_manager.dart';
import '../synchronization/sync_status.dart';

typedef DeltaEventCallback = void Function(SyncDeltaEvent event);
typedef DeltaPullFetcher = Future<List<SyncDeltaEvent>> Function(int afterSequence);

/// Tenant- and outlet-scoped delta realtime client with exponential backoff and safe disposal.
class RealtimeService {
  RealtimeService({
    required this.syncManager,
    this.pollInterval = const Duration(seconds: 15),
  });

  final SyncManager syncManager;
  final Duration pollInterval;

  Timer? _timer;
  bool _disposed = false;
  final List<DeltaEventCallback> _listeners = [];

  SyncStatus get status => syncManager.status;

  void addListener(DeltaEventCallback listener) {
    if (!_listeners.contains(listener)) {
      _listeners.add(listener);
    }
  }

  void removeListener(DeltaEventCallback listener) {
    _listeners.remove(listener);
  }

  void start(DeltaPullFetcher fetcher) {
    if (_disposed) return;
    _timer?.cancel();
    syncManager.status = SyncStatus.connecting;
    _scheduleNext(fetcher, Duration.zero);
  }

  void _scheduleNext(DeltaPullFetcher fetcher, Duration delay) {
    if (_disposed) return;
    _timer?.cancel();
    _timer = Timer(delay, () async {
      if (_disposed) return;
      try {
        syncManager.status = SyncStatus.syncProcessing;
        final events = await fetcher(syncManager.lastSequence);
        if (_disposed) return;
        for (final ev in events) {
          if (syncManager.acceptEvent(ev)) {
            for (final listener in List<DeltaEventCallback>.from(_listeners)) {
              listener(ev);
            }
          }
        }
        syncManager.recordSuccess();
        _scheduleNext(fetcher, pollInterval);
      } catch (_) {
        if (_disposed) return;
        syncManager.recordFailure();
        syncManager.status = SyncStatus.reconnecting;
        _scheduleNext(fetcher, syncManager.nextReconnectDelay());
      }
    });
  }

  void stop() {
    _timer?.cancel();
    _timer = null;
  }

  void dispose() {
    _disposed = true;
    stop();
    _listeners.clear();
  }
}
