import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/providers/api_provider.dart';

class DashboardSummary {
  const DashboardSummary({
    required this.todaySalesPaisa,
    required this.averageBillPaisa,
    required this.expectedCashPaisa,
    required this.pendingApprovals,
  });

  final BigInt todaySalesPaisa;
  final BigInt averageBillPaisa;
  final BigInt expectedCashPaisa;
  final int pendingApprovals;
}

class DashboardRepository {
  DashboardRepository(this._client);
  final BrezzaApiClient _client;

  Future<DashboardSummary> fetchOverview() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/dashboard');
    final data = (res.data?['data'] as Map<String, dynamic>?) ?? {};
    return DashboardSummary(
      todaySalesPaisa: BigInt.tryParse('${data['todaySalesPaisa'] ?? 0}') ?? BigInt.zero,
      averageBillPaisa: BigInt.tryParse('${data['averageBillPaisa'] ?? 0}') ?? BigInt.zero,
      expectedCashPaisa: BigInt.tryParse('${data['expectedCashPaisa'] ?? 0}') ?? BigInt.zero,
      pendingApprovals: (data['pendingApprovals'] as num?)?.toInt() ?? 0,
    );
  }
}

final dashboardRepositoryProvider = Provider<DashboardRepository>((ref) {
  return DashboardRepository(ref.watch(apiClientProvider));
});

final dashboardOverviewProvider = FutureProvider<DashboardSummary>((ref) {
  return ref.watch(dashboardRepositoryProvider).fetchOverview();
});
