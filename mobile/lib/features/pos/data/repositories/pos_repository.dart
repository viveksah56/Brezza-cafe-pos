import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/providers/api_provider.dart';

class PosMenuItemModel {
  const PosMenuItemModel({
    required this.itemId,
    required this.nameEn,
    required this.basePricePaisa,
    required this.isAvailable,
  });

  final String itemId;
  final String nameEn;
  final BigInt basePricePaisa;
  final bool isAvailable;
}

class PosRepository {
  PosRepository(this._client);
  final BrezzaApiClient _client;

  Future<List<PosMenuItemModel>> fetchMenuItems() async {
    final res = await _client.raw.get<Map<String, dynamic>>(
      '/api/v1/menu/items',
      queryParameters: {'page': 1, 'limit': 50},
    );
    final raw = res.data?['data'];
    final rawItems = raw is List
        ? raw
        : ((raw as Map<String, dynamic>?)?['items'] as List<dynamic>?) ?? [];
    return rawItems.map((e) {
      final m = e as Map<String, dynamic>;
      return PosMenuItemModel(
        itemId: '${m['itemId'] ?? ''}',
        nameEn: '${m['nameEn'] ?? ''}',
        basePricePaisa: BigInt.tryParse('${m['basePricePaisa'] ?? 0}') ?? BigInt.zero,
        isAvailable: m['isAvailable'] as bool? ?? true,
      );
    }).toList();
  }

  Future<void> toggleItemAvailability(String itemId, bool isAvailable) async {
    await _client.raw.patch<Map<String, dynamic>>(
      '/api/v1/menu/items/$itemId',
      data: {'isAvailable': isAvailable},
    );
  }
}

final posRepositoryProvider = Provider<PosRepository>((ref) {
  return PosRepository(ref.watch(apiClientProvider));
});

final posMenuProvider = FutureProvider<List<PosMenuItemModel>>((ref) {
  return ref.watch(posRepositoryProvider).fetchMenuItems();
});
