import 'dart:collection';
import 'dart:math';
import 'sync_queue.dart';
import 'sync_status.dart';

class SyncDeltaEvent {
  const SyncDeltaEvent({
    required this.eventId,
    required this.sequence,
    required this.entityType,
    required this.entityId,
    this.tenantId,
    this.outletId,
  });

  final String eventId;
  final int sequence;
  final String entityType;
  final String entityId;
  final String? tenantId;
  final String? outletId;
}

class SyncManager {
  SyncManager({
    required this.queue,
    this.maxDedupWindow = 1000,
    this.maxBackoffSeconds = 30,
  });

  final SyncQueue queue;
  final int maxDedupWindow;
  final int maxBackoffSeconds;

  final LinkedHashSet<String> _processedEventIds = LinkedHashSet<String>();
  int _lastSequence = 0;
  int _consecutiveFailures = 0;
  SyncStatus status = SyncStatus.connected;

  int get lastSequence => _lastSequence;
  int get consecutiveFailures => _consecutiveFailures;

  /// Returns true if the event is new and monotonic; false if duplicate or out-of-order.
  bool acceptEvent(SyncDeltaEvent event) {
    if (_processedEventIds.contains(event.eventId)) {
      return false;
    }
    if (event.sequence > 0 && event.sequence < _lastSequence) {
      return false;
    }
    _processedEventIds.add(event.eventId);
    while (_processedEventIds.length > maxDedupWindow) {
      _processedEventIds.remove(_processedEventIds.first);
    }
    if (event.sequence > _lastSequence) {
      _lastSequence = event.sequence;
    }
    return true;
  }

  /// Exponential reconnect backoff capped at [maxBackoffSeconds] (1s, 2s, 4s, 8s, 16s, 30s).
  Duration nextReconnectDelay() {
    final seconds = min(maxBackoffSeconds, pow(2, _consecutiveFailures).toInt());
    return Duration(seconds: seconds);
  }

  void recordFailure({bool conflict = false}) {
    _consecutiveFailures++;
    status = conflict ? SyncStatus.conflictDetected : SyncStatus.syncFailed;
  }

  void recordSuccess() {
    _consecutiveFailures = 0;
    status = SyncStatus.syncCompleted;
  }

  void markOffline() {
    status = SyncStatus.offline;
  }

  void resetSessionCache() {
    _processedEventIds.clear();
    _lastSequence = 0;
    _consecutiveFailures = 0;
    // Never clear committed offline outbox queue during session reset!
    status = SyncStatus.connecting;
  }
}
