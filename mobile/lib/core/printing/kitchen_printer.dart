import 'printer_service.dart';

class KitchenPrinter {
  const KitchenPrinter(this._printerService);

  final PrinterService _printerService;

  Future<void> printTicket(List<int> bytes) => _printerService.printBytes(bytes);
}
