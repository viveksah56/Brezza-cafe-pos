import 'dart:convert';
import 'printer_service.dart';

class ReceiptPrinter {
  const ReceiptPrinter(this._printerService);

  final PrinterService _printerService;

  Future<void> printReceipt(List<int> bytes) => _printerService.printBytes(bytes);

  /// Builds a thermal ESC/POS receipt payload for 58mm/80mm printers.
  static List<int> buildReceipt({
    required String cafeName,
    required String orderNumber,
    required String totalNpr,
  }) {
    final text = [
      cafeName,
      '--------------------------------',
      'Order: $orderNumber',
      'Total: $totalNpr',
      '--------------------------------',
      'Thank you for visiting!',
      '© 2026 Bibek Sah · Brezza Cafe POS',
      '\n\n\n',
    ].join('\n');
    return utf8.encode(text);
  }
}
