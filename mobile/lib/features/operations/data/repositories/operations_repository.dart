import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/pagination/paginated_response.dart';
import '../../../../core/pagination/pagination_meta.dart';
import '../../../../core/providers/api_provider.dart';

class CustomerRecord {
  const CustomerRecord({
    required this.customerId,
    required this.name,
    required this.phone,
    required this.outstandingPaisa,
    required this.creditLimitPaisa,
    required this.availablePoints,
  });

  final String customerId;
  final String name;
  final String? phone;
  final BigInt outstandingPaisa;
  final BigInt creditLimitPaisa;
  final String availablePoints;
}

class ExpenseRecord {
  const ExpenseRecord({
    required this.expenseId,
    required this.description,
    required this.categoryName,
    required this.payee,
    required this.amountNpr,
    required this.status,
  });

  final String expenseId;
  final String description;
  final String categoryName;
  final String? payee;
  final int amountNpr;
  final String status;
}

class OutletSummaryRecord {
  const OutletSummaryRecord({
    required this.outletId,
    required this.slug,
    required this.name,
    required this.address,
  });

  final String outletId;
  final String slug;
  final String name;
  final String? address;
}

class KdsTicketRecord {
  const KdsTicketRecord({
    required this.ticketId,
    required this.orderNumber,
    required this.status,
    required this.itemsSummary,
  });

  final String ticketId;
  final String orderNumber;
  final String status;
  final String itemsSummary;
}

class CafeTableRecord {
  const CafeTableRecord({
    required this.tableId,
    required this.code,
    required this.status,
    required this.capacity,
  });

  final String tableId;
  final String code;
  final String status;
  final int capacity;
}

class OrderHistoryRecord {
  const OrderHistoryRecord({
    required this.orderId,
    required this.orderNumber,
    required this.status,
    required this.totalPaisa,
  });

  final String orderId;
  final String orderNumber;
  final String status;
  final BigInt totalPaisa;
}

class IngredientRecord {
  const IngredientRecord({
    required this.ingredientId,
    required this.name,
    required this.unit,
    required this.onHandQty,
    required this.isLow,
  });

  final String ingredientId;
  final String name;
  final String unit;
  final String onHandQty;
  final bool isLow;
}

class SupplierRecord {
  const SupplierRecord({
    required this.supplierId,
    required this.name,
    this.phone,
  });

  final String supplierId;
  final String name;
  final String? phone;
}

class PurchaseOrderRecord {
  const PurchaseOrderRecord({
    required this.poId,
    required this.poNumber,
    required this.supplierName,
    required this.status,
    required this.lineCount,
  });

  final String poId;
  final String poNumber;
  final String supplierName;
  final String status;
  final int lineCount;
}

class SalesReportSummary {
  const SalesReportSummary({
    required this.grossSalesPaisa,
    required this.netSalesPaisa,
    required this.vatTotalPaisa,
    required this.orderCount,
  });

  final BigInt grossSalesPaisa;
  final BigInt netSalesPaisa;
  final BigInt vatTotalPaisa;
  final int orderCount;
}

class OperationsRepository {
  OperationsRepository(this._client);
  final BrezzaApiClient _client;

  Future<PaginatedResponse<CustomerRecord>> fetchCustomers({
    int page = 1,
    int pageSize = 20,
    String search = '',
  }) async {
    final res = await _client.raw.get<Map<String, dynamic>>(
      '/api/v1/customers',
      queryParameters: {
        'page': page,
        'pageSize': pageSize,
        if (search.trim().isNotEmpty) 'q': search.trim(),
      },
    );
    final rawList = (res.data?['data'] as List<dynamic>?) ?? [];
    final metaJson =
        ((res.data?['meta'] as Map<String, dynamic>?)?['pagination'] as Map<String, dynamic>?) ??
            {};
    final items = rawList.map((e) {
      final m = e as Map<String, dynamic>;
      return CustomerRecord(
        customerId: '${m['customerId'] ?? ''}',
        name: '${m['name'] ?? ''}',
        phone: m['phone'] as String?,
        outstandingPaisa: BigInt.tryParse('${m['outstandingPaisa'] ?? 0}') ?? BigInt.zero,
        creditLimitPaisa: BigInt.tryParse('${m['creditLimitPaisa'] ?? 0}') ?? BigInt.zero,
        availablePoints: '${m['availablePoints'] ?? '0'}',
      );
    }).toList();
    return PaginatedResponse(items: items, meta: PaginationMeta.fromJson(metaJson));
  }

  Future<PaginatedResponse<ExpenseRecord>> fetchExpenses({
    int page = 1,
    int pageSize = 20,
    String search = '',
  }) async {
    final res = await _client.raw.get<Map<String, dynamic>>(
      '/api/v1/expenses',
      queryParameters: {
        'page': page,
        'pageSize': pageSize,
        if (search.trim().isNotEmpty) 'q': search.trim(),
      },
    );
    final rawList = (res.data?['data'] as List<dynamic>?) ?? [];
    final metaJson =
        ((res.data?['meta'] as Map<String, dynamic>?)?['pagination'] as Map<String, dynamic>?) ??
            {};
    final items = rawList.map((e) {
      final m = e as Map<String, dynamic>;
      return ExpenseRecord(
        expenseId: '${m['expenseId'] ?? ''}',
        description: '${m['description'] ?? ''}',
        categoryName: '${m['categoryName'] ?? 'General'}',
        payee: m['payee'] as String?,
        amountNpr: (m['amountNpr'] as num?)?.toInt() ?? 0,
        status: '${m['status'] ?? 'draft'}',
      );
    }).toList();
    return PaginatedResponse(items: items, meta: PaginationMeta.fromJson(metaJson));
  }

  Future<List<OutletSummaryRecord>> fetchOutlets() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/outlets');
    final rawList = (res.data?['data'] as List<dynamic>?) ?? [];
    return rawList.map((e) {
      final m = e as Map<String, dynamic>;
      return OutletSummaryRecord(
        outletId: '${m['outletId'] ?? m['id'] ?? m['slug'] ?? ''}',
        slug: '${m['slug'] ?? ''}',
        name: '${m['name'] ?? ''}',
        address: m['address'] as String?,
      );
    }).toList();
  }

  Future<void> recordUdharoRepayment(String customerId, String amountPaisa, String reason) async {
    await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/customers/$customerId/credit/repayment',
      data: {
        'amountPaisa': amountPaisa,
        'paymentMethod': 'cash',
        'reason': reason,
        'operationKey': 'mob-repay-${DateTime.now().millisecondsSinceEpoch}',
      },
    );
  }

  Future<void> closeCurrentShift(String countedCashPaisa) async {
    await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/shifts/close',
      data: {'countedCashPaisa': countedCashPaisa},
    );
  }

  Future<List<KdsTicketRecord>> fetchKdsTickets() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/pos/kds');
    final rawList = (res.data?['data'] as List<dynamic>?) ?? [];
    return rawList.map((e) {
      final m = e as Map<String, dynamic>;
      final lines = (m['lines'] as List<dynamic>?) ?? [];
      final summary = lines
          .map((l) => '${(l as Map<String, dynamic>)['qty'] ?? 1}x ${l['itemName'] ?? ''}')
          .join(', ');
      return KdsTicketRecord(
        ticketId: '${m['ticketId'] ?? m['id'] ?? ''}',
        orderNumber: '${m['orderNumber'] ?? m['ticketId'] ?? 'KOT'}',
        status: '${m['status'] ?? 'pending'}',
        itemsSummary: summary.isEmpty ? 'Order items' : summary,
      );
    }).toList();
  }

  Future<void> advanceKdsTicket(String ticketId, String nextStatus) async {
    await _client.raw.patch<Map<String, dynamic>>(
      '/api/v1/kitchen/tickets/$ticketId/status',
      data: {'status': nextStatus},
    );
  }

  Future<List<CafeTableRecord>> fetchTables() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/pos/tables');
    final rawList = (res.data?['data'] as List<dynamic>?) ?? [];
    return rawList.map((e) {
      final m = e as Map<String, dynamic>;
      return CafeTableRecord(
        tableId: '${m['tableId'] ?? m['id'] ?? ''}',
        code: '${m['code'] ?? m['name'] ?? 'T'}',
        status: '${m['status'] ?? 'available'}',
        capacity: (m['capacity'] as num?)?.toInt() ?? 4,
      );
    }).toList();
  }

  Future<void> updateTableStatus(String tableId, String status) async {
    await _client.raw.patch<Map<String, dynamic>>(
      '/api/v1/pos/tables/$tableId',
      data: {'status': status},
    );
  }

  Future<PaginatedResponse<OrderHistoryRecord>> fetchOrders({int page = 1, int limit = 20}) async {
    final res = await _client.raw.get<Map<String, dynamic>>(
      '/api/v1/pos/orders',
      queryParameters: {'page': page, 'limit': limit},
    );
    final rawList = (res.data?['data'] as List<dynamic>?) ?? [];
    final metaJson =
        ((res.data?['meta'] as Map<String, dynamic>?)?['pagination'] as Map<String, dynamic>?) ??
            {};
    final items = rawList.map((e) {
      final m = e as Map<String, dynamic>;
      return OrderHistoryRecord(
        orderId: '${m['orderId'] ?? m['id'] ?? ''}',
        orderNumber: '${m['orderNumber'] ?? m['orderId'] ?? ''}',
        status: '${m['status'] ?? 'completed'}',
        totalPaisa: BigInt.tryParse('${m['totalPaisa'] ?? 0}') ?? BigInt.zero,
      );
    }).toList();
    return PaginatedResponse(items: items, meta: PaginationMeta.fromJson(metaJson));
  }

  Future<List<IngredientRecord>> fetchIngredients() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/inventory/ingredients');
    final rawList = (res.data?['data'] as List<dynamic>?) ?? [];
    return rawList.map((e) {
      final m = e as Map<String, dynamic>;
      return IngredientRecord(
        ingredientId: '${m['ingredientId'] ?? m['id'] ?? ''}',
        name: '${m['name'] ?? ''}',
        unit: '${m['unit'] ?? 'g'}',
        onHandQty: '${m['onHandQty'] ?? m['currentStock'] ?? 0}',
        isLow: (m['isLowStock'] as bool?) ?? false,
      );
    }).toList();
  }

  Future<SalesReportSummary> fetchSalesReport() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/reports/sales');
    final data = (res.data?['data'] as Map<String, dynamic>?) ?? {};
    return SalesReportSummary(
      grossSalesPaisa: BigInt.tryParse('${data['grossSalesPaisa'] ?? 0}') ?? BigInt.zero,
      netSalesPaisa: BigInt.tryParse('${data['netSalesPaisa'] ?? 0}') ?? BigInt.zero,
      vatTotalPaisa: BigInt.tryParse('${data['vatTotalPaisa'] ?? 0}') ?? BigInt.zero,
      orderCount: (data['orderCount'] as num?)?.toInt() ?? 0,
    );
  }

  Future<List<SupplierRecord>> fetchSuppliers() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/inventory/suppliers');
    final list = (res.data?['data'] as List<dynamic>?) ?? [];
    return list.whereType<Map<String, dynamic>>().map((m) {
      return SupplierRecord(
        supplierId: '${m['supplierId'] ?? ''}',
        name: '${m['name'] ?? ''}',
        phone: m['phone'] as String?,
      );
    }).toList();
  }

  Future<List<PurchaseOrderRecord>> fetchPurchaseOrders() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/inventory/purchase-orders');
    final list = (res.data?['data'] as List<dynamic>?) ?? [];
    return list.whereType<Map<String, dynamic>>().map((m) {
      final lines = (m['lines'] as List<dynamic>?) ?? [];
      return PurchaseOrderRecord(
        poId: '${m['poId'] ?? ''}',
        poNumber: '${m['poNumber'] ?? ''}',
        supplierName: '${m['supplierName'] ?? ''}',
        status: '${m['status'] ?? 'draft'}',
        lineCount: lines.length,
      );
    }).toList();
  }

  Future<void> createPurchaseOrder({
    required String outletId,
    required String supplierId,
    required String ingredientId,
    required String orderedMilli,
    required String unitCostPaisa,
  }) async {
    await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/inventory/purchase-orders',
      data: {
        'outletId': outletId,
        'supplierId': supplierId,
        'lines': [
          {
            'ingredientId': ingredientId,
            'orderedMilli': orderedMilli,
            'unitCostPaisa': unitCostPaisa,
          },
        ],
      },
    );
  }
}

final operationsRepositoryProvider = Provider<OperationsRepository>((ref) {
  return OperationsRepository(ref.watch(apiClientProvider));
});

final customersListProvider = FutureProvider<PaginatedResponse<CustomerRecord>>((ref) {
  return ref.watch(operationsRepositoryProvider).fetchCustomers();
});

final expensesListProvider = FutureProvider<PaginatedResponse<ExpenseRecord>>((ref) {
  return ref.watch(operationsRepositoryProvider).fetchExpenses();
});

final outletsListProvider = FutureProvider<List<OutletSummaryRecord>>((ref) {
  return ref.watch(operationsRepositoryProvider).fetchOutlets();
});

final kdsTicketsProvider = FutureProvider<List<KdsTicketRecord>>((ref) {
  return ref.watch(operationsRepositoryProvider).fetchKdsTickets();
});

final tablesListProvider = FutureProvider<List<CafeTableRecord>>((ref) {
  return ref.watch(operationsRepositoryProvider).fetchTables();
});

final ordersHistoryProvider = FutureProvider<PaginatedResponse<OrderHistoryRecord>>((ref) {
  return ref.watch(operationsRepositoryProvider).fetchOrders();
});

final ingredientsListProvider = FutureProvider<List<IngredientRecord>>((ref) {
  return ref.watch(operationsRepositoryProvider).fetchIngredients();
});

final salesReportProvider = FutureProvider<SalesReportSummary>((ref) {
  return ref.watch(operationsRepositoryProvider).fetchSalesReport();
});

final suppliersListProvider = FutureProvider<List<SupplierRecord>>((ref) {
  return ref.watch(operationsRepositoryProvider).fetchSuppliers();
});

final purchaseOrdersListProvider = FutureProvider<List<PurchaseOrderRecord>>((ref) {
  return ref.watch(operationsRepositoryProvider).fetchPurchaseOrders();
});
