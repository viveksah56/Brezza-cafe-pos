/// Canonical 10-state connection & synchronization model shared across Web and Flutter Mobile.
enum SyncStatus {
  connecting,
  connected,
  reconnecting,
  offline,
  staleData,
  syncPending,
  syncProcessing,
  syncFailed,
  conflictDetected,
  syncCompleted,
}

extension SyncStatusLabels on SyncStatus {
  String get labelEn => switch (this) {
        SyncStatus.connecting => 'Connecting…',
        SyncStatus.connected => 'Connected',
        SyncStatus.reconnecting => 'Reconnecting…',
        SyncStatus.offline => 'Offline',
        SyncStatus.staleData => 'Stale Data',
        SyncStatus.syncPending => 'Sync Pending',
        SyncStatus.syncProcessing => 'Syncing…',
        SyncStatus.syncFailed => 'Sync Failed',
        SyncStatus.conflictDetected => 'Conflict Detected',
        SyncStatus.syncCompleted => 'Synced',
      };

  String get labelNe => switch (this) {
        SyncStatus.connecting => 'जडान हुँदैछ…',
        SyncStatus.connected => 'जडान भयो',
        SyncStatus.reconnecting => 'पुनः जडान हुँदैछ…',
        SyncStatus.offline => 'अफलाइन',
        SyncStatus.staleData => 'पुरानो डाटा',
        SyncStatus.syncPending => 'सिंक बाँकी',
        SyncStatus.syncProcessing => 'सिंक हुँदैछ…',
        SyncStatus.syncFailed => 'सिंक असफल',
        SyncStatus.conflictDetected => 'द्वन्द्व फेला पर्यो',
        SyncStatus.syncCompleted => 'सिंक पूरा भयो',
      };
}
