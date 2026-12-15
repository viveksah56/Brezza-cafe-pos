import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/providers/api_provider.dart';

class SubscriptionQuota {
  const SubscriptionQuota({required this.used, this.limit});

  final int used;
  final int? limit;
}

class TenantEntitlements {
  const TenantEntitlements({
    required this.subscriptionId,
    required this.status,
    required this.planCode,
    required this.planName,
    required this.periodEnd,
    required this.outletsQuota,
    required this.staffQuota,
    required this.features,
  });

  final String subscriptionId;
  final String status;
  final String planCode;
  final String planName;
  final String periodEnd;
  final SubscriptionQuota outletsQuota;
  final SubscriptionQuota staffQuota;
  final Map<String, bool> features;

  bool isEnabled(String featureKey) => features[featureKey] ?? false;
}

class SubscriptionRepository {
  SubscriptionRepository(this._client);
  final BrezzaApiClient _client;

  Future<TenantEntitlements> fetchEntitlements() async {
    final res = await _client.raw.get<Map<String, dynamic>>(
      '/api/v1/subscription/entitlements',
    );
    final data = (res.data?['data'] as Map<String, dynamic>?) ?? {};
    final quotas = (data['quotas'] as Map<String, dynamic>?) ?? {};
    final outlets = (quotas['outlets'] as Map<String, dynamic>?) ?? {};
    final staff = (quotas['staff'] as Map<String, dynamic>?) ?? {};
    final rawFeatures = (data['features'] as Map<String, dynamic>?) ?? {};

    final featureMap = <String, bool>{};
    rawFeatures.forEach((key, value) {
      if (value is Map<String, dynamic>) {
        featureMap[key] = value['enabled'] == true;
      }
    });

    return TenantEntitlements(
      subscriptionId: '${data['subscriptionId'] ?? ''}',
      status: '${data['status'] ?? 'active'}',
      planCode: '${data['planCode'] ?? 'starter'}',
      planName: '${data['planName'] ?? 'Starter'}',
      periodEnd: '${data['periodEnd'] ?? ''}',
      outletsQuota: SubscriptionQuota(
        used: (outlets['used'] as num?)?.toInt() ?? 0,
        limit: (outlets['limit'] as num?)?.toInt(),
      ),
      staffQuota: SubscriptionQuota(
        used: (staff['used'] as num?)?.toInt() ?? 0,
        limit: (staff['limit'] as num?)?.toInt(),
      ),
      features: featureMap,
    );
  }
}

final subscriptionRepositoryProvider = Provider<SubscriptionRepository>((ref) {
  return SubscriptionRepository(ref.watch(apiClientProvider));
});

final tenantEntitlementsProvider = FutureProvider<TenantEntitlements>((ref) {
  return ref.watch(subscriptionRepositoryProvider).fetchEntitlements();
});
