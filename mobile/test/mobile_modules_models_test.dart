import 'package:flutter_test/flutter_test.dart';
import 'package:brezza_pos_mobile/features/operations/data/repositories/mobile_modules_repository.dart';

void main() {
  group('MobileModulesRepository domain record models', () {
    test('PaymentSummaryRecord stores authoritative BigInt paisa values', () {
      final summary = PaymentSummaryRecord(
        confirmedCollectionsPaisa: BigInt.from(632614452),
        confirmedCount: 4487,
        cashCollectionsPaisa: BigInt.from(342240447),
        providerVerifiedPaisa: BigInt.from(225762091),
        pendingCount: 1,
        unknownCount: 0,
        refundedPaisa: BigInt.from(6892435),
        discrepancyCount: 2,
      );
      expect(summary.confirmedCount, 4487);
      expect(summary.confirmedCollectionsPaisa, BigInt.from(632614452));
      expect(summary.discrepancyCount, 2);
    });

    test('MerchantConfigRecord distinguishes outlet override from tenant default', () {
      const tenantDefault = MerchantConfigRecord(
        configId: 'cfg-1',
        provider: 'khalti',
        environment: 'sandbox',
        alias: 'Khalti Sandbox',
        outletId: null,
        isActive: false,
        qualificationStatus: 'unverified',
        secretVersion: 1,
        maskedIdentifier: '****1234',
      );
      const outletOverride = MerchantConfigRecord(
        configId: 'cfg-2',
        provider: 'fonepay',
        environment: 'sandbox',
        alias: 'Thamel Fonepay',
        outletId: 'outlet-1',
        isActive: true,
        qualificationStatus: 'sandbox_qualified',
        secretVersion: 2,
        maskedIdentifier: '****5678',
      );
      expect(tenantDefault.outletId, isNull);
      expect(outletOverride.outletId, 'outlet-1');
    });
  });
}
