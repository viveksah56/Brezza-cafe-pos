import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/providers/api_provider.dart';

BigInt _parseBigInt(dynamic value) {
  if (value == null) return BigInt.zero;
  if (value is BigInt) return value;
  if (value is int) return BigInt.from(value);
  return BigInt.tryParse(value.toString()) ?? BigInt.zero;
}

class ApprovalRequestRecord {
  const ApprovalRequestRecord({
    required this.id,
    required this.type,
    required this.reason,
    required this.status,
    required this.requestedBy,
    required this.createdAt,
  });

  final String id;
  final String type;
  final String reason;
  final String status;
  final String requestedBy;
  final String createdAt;
}

class StaffMemberRecord {
  const StaffMemberRecord({
    required this.slug,
    required this.name,
    required this.email,
    required this.role,
    required this.hasPin,
    required this.isActive,
  });

  final String slug;
  final String name;
  final String email;
  final String role;
  final bool hasPin;
  final bool isActive;
}

class FinanceOverviewRecord {
  const FinanceOverviewRecord({
    required this.grossSalesPaisa,
    required this.discountsPaisa,
    required this.netSalesPaisa,
    required this.expensesPaisa,
    required this.operatingProfitPaisa,
    required this.outstandingUdharoPaisa,
  });

  final BigInt grossSalesPaisa;
  final BigInt discountsPaisa;
  final BigInt netSalesPaisa;
  final BigInt expensesPaisa;
  final BigInt operatingProfitPaisa;
  final BigInt outstandingUdharoPaisa;
}

class PaymentSummaryRecord {
  const PaymentSummaryRecord({
    required this.confirmedCollectionsPaisa,
    required this.confirmedCount,
    required this.cashCollectionsPaisa,
    required this.providerVerifiedPaisa,
    required this.pendingCount,
    required this.unknownCount,
    required this.refundedPaisa,
    required this.discrepancyCount,
  });

  final BigInt confirmedCollectionsPaisa;
  final int confirmedCount;
  final BigInt cashCollectionsPaisa;
  final BigInt providerVerifiedPaisa;
  final int pendingCount;
  final int unknownCount;
  final BigInt refundedPaisa;
  final int discrepancyCount;
}

class PendingIntentRecord {
  const PendingIntentRecord({
    required this.intentId,
    required this.orderNumber,
    required this.provider,
    required this.environment,
    required this.requestedPaisa,
    required this.status,
    required this.uncertainStatus,
  });

  final String intentId;
  final String orderNumber;
  final String provider;
  final String environment;
  final BigInt requestedPaisa;
  final String status;
  final bool uncertainStatus;
}

class PaymentMethodStatusRecord {
  const PaymentMethodStatusRecord({
    required this.provider,
    required this.configured,
    required this.available,
    required this.environment,
    required this.qualificationStatus,
    required this.circuitState,
  });

  final String provider;
  final bool configured;
  final bool available;
  final String environment;
  final String qualificationStatus;
  final String circuitState;
}

class AuditEventRecord {
  const AuditEventRecord({
    required this.id,
    required this.action,
    required this.severity,
    required this.actorName,
    required this.createdAt,
  });

  final String id;
  final String action;
  final String severity;
  final String actorName;
  final String createdAt;
}

class PlatformTenantRecord {
  const PlatformTenantRecord({
    required this.slug,
    required this.name,
    required this.status,
    required this.planId,
    required this.outletCount,
  });

  final String slug;
  final String name;
  final String status;
  final String planId;
  final int outletCount;
}

class RegisteredDeviceRecord {
  const RegisteredDeviceRecord({
    required this.slug,
    required this.name,
    required this.platform,
    required this.outletName,
    required this.isActive,
  });

  final String slug;
  final String name;
  final String platform;
  final String outletName;
  final bool isActive;
}

class MerchantConfigRecord {
  const MerchantConfigRecord({
    required this.configId,
    required this.provider,
    required this.environment,
    required this.alias,
    required this.outletId,
    required this.isActive,
    required this.qualificationStatus,
    required this.secretVersion,
    required this.maskedIdentifier,
  });

  final String configId;
  final String provider;
  final String environment;
  final String alias;
  final String? outletId;
  final bool isActive;
  final String qualificationStatus;
  final int secretVersion;
  final String? maskedIdentifier;
}

class ActiveShiftRecord {
  const ActiveShiftRecord({
    required this.shiftId,
    required this.slug,
    required this.openingFloatPaisa,
    required this.openedAt,
  });

  final String shiftId;
  final String slug;
  final BigInt openingFloatPaisa;
  final String openedAt;
}

class TenantProfileRecord {
  const TenantProfileRecord({
    required this.slug,
    required this.name,
    required this.panVatNo,
    required this.logoUrl,
    required this.tagline,
    required this.address,
    required this.phone,
    required this.email,
    required this.receiptHeader,
    required this.receiptFooter,
    required this.cloudinaryConfigured,
    required this.platformCopyright,
  });

  final String slug;
  final String name;
  final String? panVatNo;
  final String? logoUrl;
  final String? tagline;
  final String? address;
  final String? phone;
  final String? email;
  final String? receiptHeader;
  final String? receiptFooter;
  final bool cloudinaryConfigured;
  final String platformCopyright;
}

class MobileModulesRepository {
  const MobileModulesRepository(this._client);

  final BrezzaApiClient _client;

  Future<List<ApprovalRequestRecord>> fetchPendingApprovals() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/approvals');
    final raw = res.data?['data'];
    final list = raw is List
        ? raw
        : (raw is Map<String, dynamic> ? (raw['items'] as List<dynamic>? ?? const <dynamic>[]) : const <dynamic>[]);
    return list.whereType<Map<String, dynamic>>().map((e) {
      return ApprovalRequestRecord(
        id: (e['approvalId'] ?? e['id'] ?? '').toString(),
        type: (e['type'] ?? e['actionType'] ?? 'approval').toString(),
        reason: (e['reason'] ?? 'Pending manager review').toString(),
        status: (e['status'] ?? 'pending').toString(),
        requestedBy: (e['requestedBy'] is Map
                ? (e['requestedBy'] as Map)['name']
                : e['requestedByName'] ?? 'Staff')
            .toString(),
        createdAt: (e['createdAt'] ?? '').toString(),
      );
    }).toList();
  }

  Future<void> decideApproval(String approvalId, String decision) async {
    await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/approvals/$approvalId/decision',
      data: {'decision': decision},
    );
  }

  Future<List<StaffMemberRecord>> fetchStaff() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/staff');
    final raw = res.data?['data'];
    final list = raw is List
        ? raw
        : (raw is Map<String, dynamic> ? (raw['items'] as List<dynamic>? ?? const <dynamic>[]) : const <dynamic>[]);
    return list.whereType<Map<String, dynamic>>().map((e) {
      return StaffMemberRecord(
        slug: (e['slug'] ?? '').toString(),
        name: (e['name'] ?? 'Staff').toString(),
        email: (e['email'] ?? '').toString(),
        role: (e['role'] ?? 'staff').toString(),
        hasPin: e['hasPin'] == true,
        isActive: e['isActive'] != false,
      );
    }).toList();
  }

  Future<FinanceOverviewRecord> fetchFinanceOverview() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/finance/overview');
    final d = (res.data?['data'] as Map<String, dynamic>?) ?? const {};
    final pnl = (d['pnl'] as Map<String, dynamic>?) ?? d;
    return FinanceOverviewRecord(
      grossSalesPaisa: _parseBigInt(pnl['grossSalesPaisa'] ?? (pnl['grossSalesNpr'] != null ? (num.tryParse(pnl['grossSalesNpr'].toString()) ?? 0) * 100 : 0)),
      discountsPaisa: _parseBigInt(pnl['discountsPaisa'] ?? 0),
      netSalesPaisa: _parseBigInt(pnl['netSalesPaisa'] ?? (pnl['netSalesNpr'] != null ? (num.tryParse(pnl['netSalesNpr'].toString()) ?? 0) * 100 : 0)),
      expensesPaisa: _parseBigInt(pnl['expensesPaisa'] ?? (pnl['totalExpensesNpr'] != null ? (num.tryParse(pnl['totalExpensesNpr'].toString()) ?? 0) * 100 : 0)),
      operatingProfitPaisa: _parseBigInt(pnl['operatingProfitPaisa'] ?? 0),
      outstandingUdharoPaisa: _parseBigInt(d['outstandingUdharoPaisa'] ?? 0),
    );
  }

  Future<PaymentSummaryRecord> fetchPaymentSummary() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/payments/workspace/summary');
    final d = (res.data?['data'] as Map<String, dynamic>?) ?? const {};
    return PaymentSummaryRecord(
      confirmedCollectionsPaisa: _parseBigInt(d['confirmedCollectionsPaisa']),
      confirmedCount: (d['confirmedCount'] as num?)?.toInt() ?? 0,
      cashCollectionsPaisa: _parseBigInt(d['cashCollectionsPaisa']),
      providerVerifiedPaisa: _parseBigInt(d['providerVerifiedCollectionsPaisa']),
      pendingCount: (d['pendingCount'] as num?)?.toInt() ?? 0,
      unknownCount: (d['unknownCount'] as num?)?.toInt() ?? 0,
      refundedPaisa: _parseBigInt(d['refundedPaisa']),
      discrepancyCount: (d['discrepancyCount'] as num?)?.toInt() ?? 0,
    );
  }

  Future<List<PendingIntentRecord>> fetchPendingIntents() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/payments/pending');
    final list = (res.data?['data'] as List?) ?? const [];
    return list.whereType<Map<String, dynamic>>().map((e) {
      return PendingIntentRecord(
        intentId: (e['intentId'] ?? '').toString(),
        orderNumber: (e['orderNumber'] ?? '').toString(),
        provider: (e['provider'] ?? '').toString(),
        environment: (e['environment'] ?? 'sandbox').toString(),
        requestedPaisa: _parseBigInt(e['requestedPaisa']),
        status: (e['status'] ?? 'pending').toString(),
        uncertainStatus: e['uncertainStatus'] == true,
      );
    }).toList();
  }

  Future<List<PaymentMethodStatusRecord>> fetchPaymentMethods() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/payments/methods');
    final d = (res.data?['data'] as Map<String, dynamic>?) ?? const {};
    final list = (d['methods'] as List?) ?? const [];
    return list.whereType<Map<String, dynamic>>().map((e) {
      return PaymentMethodStatusRecord(
        provider: (e['provider'] ?? '').toString(),
        configured: e['configured'] == true,
        available: e['available'] == true,
        environment: (e['environment'] ?? 'sandbox').toString(),
        qualificationStatus: (e['qualificationStatus'] ?? 'unconfigured').toString(),
        circuitState: (e['circuitState'] ?? 'CLOSED').toString(),
      );
    }).toList();
  }

  Future<void> verifyPaymentIntent(String intentId) async {
    await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/payment-intents/$intentId/verify',
      data: const <String, dynamic>{},
    );
  }

  Future<Map<String, dynamic>> runRecoverySweep() async {
    final res = await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/payments/operations/recovery-sweep',
      data: const <String, dynamic>{},
    );
    return (res.data?['data'] as Map<String, dynamic>?) ?? const {};
  }

  Future<List<AuditEventRecord>> fetchAuditEvents({String query = ''}) async {
    final res = await _client.raw.get<Map<String, dynamic>>(
      '/api/v1/audit/events',
      queryParameters: query.trim().isEmpty ? null : {'q': query.trim()},
    );
    final raw = res.data?['data'];
    final list = raw is List
        ? raw
        : (raw is Map<String, dynamic> ? (raw['items'] as List<dynamic>? ?? const <dynamic>[]) : const <dynamic>[]);
    return list.whereType<Map<String, dynamic>>().map((e) {
      return AuditEventRecord(
        id: (e['auditId'] ?? e['id'] ?? '').toString(),
        action: (e['action'] ?? 'event').toString(),
        severity: (e['severity'] ?? 'info').toString(),
        actorName: (e['actor'] is Map ? (e['actor'] as Map)['name'] : e['actorName'] ?? 'System')
            .toString(),
        createdAt: (e['createdAt'] ?? '').toString(),
      );
    }).toList();
  }

  Future<List<PlatformTenantRecord>> fetchAdminTenants() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/admin/tenants');
    final raw = res.data?['data'];
    final list = raw is List
        ? raw
        : (raw is Map<String, dynamic> ? (raw['items'] as List<dynamic>? ?? const <dynamic>[]) : const <dynamic>[]);
    return list.whereType<Map<String, dynamic>>().map((e) {
      return PlatformTenantRecord(
        slug: (e['slug'] ?? '').toString(),
        name: (e['name'] ?? 'Café Tenant').toString(),
        status: (e['status'] ?? 'active').toString(),
        planId: (e['planId'] ?? 'starter').toString(),
        outletCount: (e['outletCount'] as num?)?.toInt() ?? 1,
      );
    }).toList();
  }

  Future<List<RegisteredDeviceRecord>> fetchDevices() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/devices');
    final raw = res.data?['data'];
    final list = raw is List
        ? raw
        : (raw is Map<String, dynamic> ? (raw['items'] as List<dynamic>? ?? const <dynamic>[]) : const <dynamic>[]);
    return list.whereType<Map<String, dynamic>>().map((e) {
      return RegisteredDeviceRecord(
        slug: (e['slug'] ?? '').toString(),
        name: (e['name'] ?? 'POS Terminal').toString(),
        platform: (e['platform'] ?? 'web').toString(),
        outletName: (e['outlet'] is Map ? (e['outlet'] as Map)['name'] : 'Primary Outlet')
            .toString(),
        isActive: e['isActive'] != false,
      );
    }).toList();
  }

  Future<List<MerchantConfigRecord>> fetchMerchantConfigs() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/payment-configs');
    final list = (res.data?['data'] as List?) ?? const [];
    return list.whereType<Map<String, dynamic>>().map((e) {
      return MerchantConfigRecord(
        configId: (e['configId'] ?? '').toString(),
        provider: (e['provider'] ?? '').toString(),
        environment: (e['environment'] ?? 'sandbox').toString(),
        alias: (e['alias'] ?? '').toString(),
        outletId: e['outletId']?.toString(),
        isActive: e['isActive'] == true,
        qualificationStatus: (e['qualificationStatus'] ?? 'unverified').toString(),
        secretVersion: (e['secretVersion'] as num?)?.toInt() ?? 1,
        maskedIdentifier: e['maskedIdentifier']?.toString(),
      );
    }).toList();
  }

  Future<void> upsertMerchantConfig({
    required String provider,
    required String environment,
    required String alias,
    Map<String, String>? publicMetadata,
    Map<String, String>? secrets,
    String? identifierToMask,
  }) async {
    await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/payment-configs',
      data: {
        'provider': provider,
        'environment': environment,
        'alias': alias,
        if (publicMetadata != null && publicMetadata.isNotEmpty)
          'publicMetadata': publicMetadata,
        if (secrets != null && secrets.isNotEmpty) 'secrets': secrets,
        if (identifierToMask != null && identifierToMask.isNotEmpty)
          'identifierToMask': identifierToMask,
      },
    );
  }

  Future<void> testMerchantConfig(String configId) async {
    await _client.raw.post<Map<String, dynamic>>('/api/v1/payment-configs/$configId/test');
  }

  Future<void> activateMerchantConfig(String configId, bool active) async {
    await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/payment-configs/$configId/activate',
      data: {'active': active},
    );
  }

  Future<void> removeOutletOverride(String configId) async {
    await _client.raw.delete<Map<String, dynamic>>(
      '/api/v1/payment-configs/$configId/override',
    );
  }

  Future<ActiveShiftRecord?> fetchActiveShift() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/shifts/active');
    final d = res.data?['data'];
    if (d is! Map<String, dynamic>) return null;
    return ActiveShiftRecord(
      shiftId: (d['shiftId'] ?? d['id'] ?? '').toString(),
      slug: (d['slug'] ?? '').toString(),
      openingFloatPaisa: _parseBigInt(
        d['openingFloatPaisa'] ??
            (d['openingFloat'] != null ? (num.tryParse(d['openingFloat'].toString()) ?? 0) * 100 : 0),
      ),
      openedAt: (d['openedAt'] ?? '').toString(),
    );
  }

  Future<void> registerTenantAccount({
    required String businessName,
    required String ownerName,
    required String email,
    required String password,
    required String outletName,
  }) async {
    await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/auth/register',
      data: {
        'businessName': businessName,
        'ownerName': ownerName,
        'email': email,
        'password': password,
        'outletName': outletName,
      },
    );
  }

  Future<void> requestPasswordReset(String email) async {
    await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/auth/forgot-password',
      data: {'email': email},
    );
  }

  Future<TenantProfileRecord> fetchTenantProfile() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/tenant');
    final data = (res.data?['data'] as Map<String, dynamic>?) ?? const {};
    final b = (data['branding'] as Map<String, dynamic>?) ?? const {};
    return TenantProfileRecord(
      slug: (data['slug'] ?? '').toString(),
      name: (data['name'] ?? '').toString(),
      panVatNo: data['panVatNo'] as String?,
      logoUrl: b['logoUrl'] as String?,
      tagline: b['tagline'] as String?,
      address: b['address'] as String?,
      phone: b['phone'] as String?,
      email: b['email'] as String?,
      receiptHeader: b['receiptHeader'] as String?,
      receiptFooter: b['receiptFooter'] as String?,
      cloudinaryConfigured: data['cloudinaryConfigured'] == true,
      platformCopyright: (data['platformCopyright'] ??
              '© 2026 Bibek Sah · Brezza Café POS. All rights reserved.')
          .toString(),
    );
  }

  Future<void> updateTenantBranding({
    required String name,
    String? panVatNo,
    String? logoUrl,
    String? tagline,
    String? address,
    String? phone,
    String? email,
    String? receiptHeader,
    String? receiptFooter,
  }) async {
    await _client.raw.patch<Map<String, dynamic>>(
      '/api/v1/tenant',
      data: {
        'name': name,
        'panVatNo': panVatNo?.trim().isEmpty == true ? null : panVatNo?.trim(),
        'branding': {
          'logoUrl': logoUrl?.trim().isEmpty == true ? null : logoUrl?.trim(),
          'tagline': tagline?.trim().isEmpty == true ? null : tagline?.trim(),
          'address': address?.trim().isEmpty == true ? null : address?.trim(),
          'phone': phone?.trim().isEmpty == true ? null : phone?.trim(),
          'email': email?.trim().isEmpty == true ? null : email?.trim(),
          'receiptHeader':
              receiptHeader?.trim().isEmpty == true ? null : receiptHeader?.trim(),
          'receiptFooter':
              receiptFooter?.trim().isEmpty == true ? null : receiptFooter?.trim(),
        },
      },
    );
  }
}

final mobileModulesRepositoryProvider = Provider<MobileModulesRepository>((ref) {
  return MobileModulesRepository(ref.watch(apiClientProvider));
});

final pendingApprovalsProvider = FutureProvider<List<ApprovalRequestRecord>>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchPendingApprovals();
});

final staffDirectoryProvider = FutureProvider<List<StaffMemberRecord>>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchStaff();
});

final financeOverviewProvider = FutureProvider<FinanceOverviewRecord>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchFinanceOverview();
});

final paymentSummaryProvider = FutureProvider<PaymentSummaryRecord>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchPaymentSummary();
});

final pendingIntentsProvider = FutureProvider<List<PendingIntentRecord>>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchPendingIntents();
});

final paymentMethodsStatusProvider = FutureProvider<List<PaymentMethodStatusRecord>>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchPaymentMethods();
});

final adminTenantsProvider = FutureProvider<List<PlatformTenantRecord>>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchAdminTenants();
});

final registeredDevicesProvider = FutureProvider<List<RegisteredDeviceRecord>>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchDevices();
});

final merchantConfigsProvider = FutureProvider<List<MerchantConfigRecord>>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchMerchantConfigs();
});

final activeShiftProvider = FutureProvider<ActiveShiftRecord?>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchActiveShift();
});

final tenantProfileProvider = FutureProvider<TenantProfileRecord>((ref) {
  return ref.watch(mobileModulesRepositoryProvider).fetchTenantProfile();
});
