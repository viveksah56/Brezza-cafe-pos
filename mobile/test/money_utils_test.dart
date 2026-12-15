import 'package:flutter_test/flutter_test.dart';
import 'package:brezza_pos_mobile/core/utils/money.dart';

void main() {
  group('MoneyUtils integer-paisa NPR formatting', () {
    test('formats zero, whole NPR, fractional paisa, and negative amounts', () {
      expect(MoneyUtils.formatNpr(BigInt.zero), 'NPR 0');
      expect(MoneyUtils.formatNpr(BigInt.from(100)), 'NPR 1');
      expect(MoneyUtils.formatNpr(BigInt.from(21470)), 'NPR 214.70');
      expect(MoneyUtils.formatNpr(BigInt.from(1250000)), 'NPR 12,500');
      expect(MoneyUtils.formatNpr(BigInt.from(-5025)), '-NPR 50.25');
    });

    test('formats large multi-outlet sums without floating-point precision loss', () {
      final large = BigInt.parse('632614452');
      expect(MoneyUtils.formatNpr(large), 'NPR 6,326,144.52');
    });
  });
}
