import '../enums/app_enums.dart';

/// Offline SQLite outbox event contract for Drift synchronization.
class OutboxEventRecord {
  const OutboxEventRecord({
    required this.clientOrderUuid,
    required this.outletId,
    required this.payloadJson,
    required this.totalPaisa,
    required this.createdAtIso,
    this.retryCount = 0,
    this.status = OutboxEventStatus.queued,
  });

  final String clientOrderUuid;
  final String outletId;
  final String payloadJson;
  final BigInt totalPaisa;
  final String createdAtIso;
  final int retryCount;
  final OutboxEventStatus status;
}
