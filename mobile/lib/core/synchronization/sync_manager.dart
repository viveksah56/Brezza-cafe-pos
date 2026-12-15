import 'sync_queue.dart';
import 'sync_status.dart';

class SyncManager {
  SyncManager({required this.queue});

  final SyncQueue queue;
  SyncStatus status = SyncStatus.idle;
}
