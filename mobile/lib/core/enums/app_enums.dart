export 'domain_enums.dart';

enum OutboxEventStatus {
  queued('queued'),
  sending('sending'),
  synced('synced'),
  failed('failed');

  const OutboxEventStatus(this.value);
  final String value;
}

enum SubscriptionPlanTier {
  starter('Starter', 'NPR 2,000/mo'),
  growth('Growth', 'NPR 4,500/mo'),
  pro('Pro', 'NPR 8,500/mo');

  const SubscriptionPlanTier(this.label, this.priceLabel);
  final String label;
  final String priceLabel;
}

enum PaymentMethodOption {
  cash('Cash'),
  fonepayQr('Fonepay QR'),
  esewa('eSewa'),
  khalti('Khalti'),
  card('Card'),
  split('Split');

  const PaymentMethodOption(this.label);
  final String label;
}

enum KdsTicketStatus {
  queued('QUEUED'),
  preparing('PREPARING'),
  ready('READY');

  const KdsTicketStatus(this.label);
  final String label;
}

enum TableOccupancyStatus {
  available('Available'),
  occupied('Occupied'),
  reserved('Reserved');

  const TableOccupancyStatus(this.label);
  final String label;
}

enum TableFilter {
  all('All'),
  available('Available'),
  occupied('Occupied'),
  reserved('Reserved');

  const TableFilter(this.label);
  final String label;
}

enum InventoryFilter {
  all('All'),
  alerts('Alerts Only');

  const InventoryFilter(this.label);
  final String label;
}

enum StockHealthStatus {
  healthy('Healthy'),
  lowStock('Low Stock'),
  outOfStock('Out of Stock');

  const StockHealthStatus(this.label);
  final String label;
}

enum UdharoTabFilter {
  all('All tabs'),
  overdue('Overdue'),
  activeLimit('Active limit');

  const UdharoTabFilter(this.label);
  final String label;
}
