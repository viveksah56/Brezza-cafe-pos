/// Integer-paisa money utilities (100 paisa = 1 NPR).
abstract final class MoneyUtils {
  static String formatNpr(BigInt paisa) {
    final isNeg = paisa < BigInt.zero;
    final abs = isNeg ? -paisa : paisa;
    final whole = abs ~/ BigInt.from(100);
    final frac = (abs % BigInt.from(100)).toInt();
    final wholeStr = _withCommas(whole.toString());
    final fracStr = frac == 0 ? '' : '.${frac.toString().padLeft(2, '0')}';
    return '${isNeg ? '-' : ''}NPR $wholeStr$fracStr';
  }

  static String _withCommas(String digits) {
    if (digits.length <= 3) return digits;
    final buf = StringBuffer();
    int count = 0;
    for (int i = digits.length - 1; i >= 0; i--) {
      buf.write(digits[i]);
      count++;
      if (count % 3 == 0 && i != 0) buf.write(',');
    }
    return buf.toString().split('').reversed.join();
  }
}

/// Top-level convenience formatter for integer paisa -> `NPR X,XXX.XX`.
String formatPaisaAsNpr(BigInt paisa) => MoneyUtils.formatNpr(paisa);
