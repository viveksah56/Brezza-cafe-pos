/// BREZZA-ENUM-STANDARD-001
/// Canonical Dart domain enums synchronized with Prisma (`backend/prisma/schema/*.prisma`)
/// and Web Frontend (`frontend/src/lib/enums/domain.enum.ts`).
///
/// Verified automatically by `backend/tests/unit/enum-contract-sync.test.ts`.
library;

enum UserRole {
  platformAdmin('platform_admin', 'Platform Admin'),
  admin('admin', 'Admin'),
  owner('owner', 'Owner'),
  branchManager('branch_manager', 'Branch Manager'),
  manager('manager', 'Manager'),
  cashier('cashier', 'Cashier'),
  barista('barista', 'Barista'),
  waiter('waiter', 'Waiter'),
  employee('employee', 'Employee'),
  accountant('accountant', 'Accountant'),
  inventoryManager('inventory_manager', 'Inventory Manager');

  const UserRole(this.value, this.label);
  final String value;
  final String label;

  static UserRole fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => UserRole.employee,
      );
}

enum UserStatus {
  active('active', 'Active'),
  inactive('inactive', 'Inactive'),
  suspended('suspended', 'Suspended');

  const UserStatus(this.value, this.label);
  final String value;
  final String label;

  static UserStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => UserStatus.inactive,
      );
}

enum TenantStatus {
  trial('trial', 'Trial'),
  active('active', 'Active'),
  pastDue('past_due', 'Past Due'),
  suspended('suspended', 'Suspended'),
  cancelled('cancelled', 'Cancelled');

  const TenantStatus(this.value, this.label);
  final String value;
  final String label;

  static TenantStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => TenantStatus.active,
      );
}

enum OrderType {
  dineIn('dine_in', 'Dine-In'),
  takeaway('takeaway', 'Takeaway'),
  delivery('delivery', 'Delivery');

  const OrderType(this.value, this.label);
  final String value;
  final String label;

  static OrderType fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => OrderType.dineIn,
      );
}

enum OrderStatus {
  open('open', 'Open'),
  preparing('preparing', 'Preparing'),
  ready('ready', 'Ready'),
  paid('paid', 'Paid'),
  voided('voided', 'Voided'),
  refunded('refunded', 'Refunded');

  const OrderStatus(this.value, this.label);
  final String value;
  final String label;

  static OrderStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => OrderStatus.open,
      );
}

enum KitchenTicketStatus {
  queued('queued', 'Queued'),
  preparing('preparing', 'Preparing'),
  ready('ready', 'Ready'),
  served('served', 'Served'),
  voided('voided', 'Voided');

  const KitchenTicketStatus(this.value, this.label);
  final String value;
  final String label;

  static KitchenTicketStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => KitchenTicketStatus.queued,
      );
}

enum TableStatus {
  available('available', 'Available'),
  occupied('occupied', 'Occupied'),
  reserved('reserved', 'Reserved');

  const TableStatus(this.value, this.label);
  final String value;
  final String label;

  static TableStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => TableStatus.available,
      );
}

enum PosPaymentMethod {
  cash('cash', 'Cash'),
  fonepay('fonepay', 'Fonepay QR'),
  card('card', 'Card'),
  esewa('esewa', 'eSewa'),
  khalti('khalti', 'Khalti');

  const PosPaymentMethod(this.value, this.label);
  final String value;
  final String label;

  static PosPaymentMethod fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => PosPaymentMethod.cash,
      );
}

enum PaymentProvider {
  cash('cash', 'Cash'),
  manualCard('manual_card', 'Manual Card'),
  fonepay('fonepay', 'Fonepay QR'),
  khalti('khalti', 'Khalti'),
  esewa('esewa', 'eSewa'),
  nepalpay('nepalpay', 'NEPALPAY QR');

  const PaymentProvider(this.value, this.label);
  final String value;
  final String label;

  static PaymentProvider fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => PaymentProvider.cash,
      );
}

enum PaymentIntentStatus {
  created('created', 'Created'),
  initiating('initiating', 'Initiating'),
  pending('pending', 'Pending'),
  succeeded('succeeded', 'Succeeded'),
  failed('failed', 'Failed'),
  expired('expired', 'Expired'),
  cancelled('cancelled', 'Cancelled'),
  unknown('unknown', 'Unknown');

  const PaymentIntentStatus(this.value, this.label);
  final String value;
  final String label;

  static PaymentIntentStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => PaymentIntentStatus.unknown,
      );
}

enum RefundStatus {
  requested('requested', 'Requested'),
  approved('approved', 'Approved'),
  processing('processing', 'Processing'),
  succeeded('succeeded', 'Succeeded'),
  failed('failed', 'Failed'),
  unknown('unknown', 'Unknown'),
  rejected('rejected', 'Rejected');

  const RefundStatus(this.value, this.label);
  final String value;
  final String label;

  static RefundStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => RefundStatus.unknown,
      );
}

enum SubscriptionStatus {
  trialing('trialing', 'Trialing'),
  active('active', 'Active'),
  pastDue('past_due', 'Past Due'),
  suspended('suspended', 'Suspended'),
  cancelled('cancelled', 'Cancelled'),
  expired('expired', 'Expired');

  const SubscriptionStatus(this.value, this.label);
  final String value;
  final String label;

  static SubscriptionStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => SubscriptionStatus.active,
      );
}

enum BillingInterval {
  monthly('monthly', 'Monthly'),
  yearly('yearly', 'Yearly');

  const BillingInterval(this.value, this.label);
  final String value;
  final String label;

  static BillingInterval fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => BillingInterval.monthly,
      );
}

enum ExpenseStatus {
  draft('draft', 'Draft'),
  approved('approved', 'Approved'),
  rejected('rejected', 'Rejected'),
  paid('paid', 'Paid'),
  reversed('reversed', 'Reversed');

  const ExpenseStatus(this.value, this.label);
  final String value;
  final String label;

  static ExpenseStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => ExpenseStatus.draft,
      );
}

enum PurchaseOrderStatus {
  draft('draft', 'Draft'),
  approved('approved', 'Approved'),
  partiallyReceived('partially_received', 'Partially Received'),
  received('received', 'Received'),
  cancelled('cancelled', 'Cancelled');

  const PurchaseOrderStatus(this.value, this.label);
  final String value;
  final String label;

  static PurchaseOrderStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => PurchaseOrderStatus.draft,
      );
}

enum StockTransferStatus {
  draft('draft', 'Draft'),
  approved('approved', 'Approved'),
  dispatched('dispatched', 'Dispatched'),
  partiallyReceived('partially_received', 'Partially Received'),
  received('received', 'Received'),
  cancelled('cancelled', 'Cancelled');

  const StockTransferStatus(this.value, this.label);
  final String value;
  final String label;

  static StockTransferStatus fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => StockTransferStatus.draft,
      );
}

enum LifecycleState {
  active('ACTIVE', 'Active'),
  restricted('RESTRICTED', 'Restricted'),
  suspended('SUSPENDED', 'Suspended'),
  blocked('BLOCKED', 'Blocked'),
  archived('ARCHIVED', 'Archived');

  const LifecycleState(this.value, this.label);
  final String value;
  final String label;

  static LifecycleState fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => LifecycleState.active,
      );
}

enum SuspensionReason {
  nonpayment('NONPAYMENT', 'Nonpayment'),
  securityIncident('SECURITY_INCIDENT', 'Security Incident'),
  suspectedFraud('SUSPECTED_FRAUD', 'Suspected Fraud'),
  merchantClosure('MERCHANT_CLOSURE', 'Merchant Closure'),
  policyViolation('POLICY_VIOLATION', 'Policy Violation'),
  legalRestriction('LEGAL_RESTRICTION', 'Legal Restriction'),
  maintenance('MAINTENANCE', 'Maintenance'),
  branchClosure('BRANCH_CLOSURE', 'Branch Closure');

  const SuspensionReason(this.value, this.label);
  final String value;
  final String label;

  static SuspensionReason? fromValue(String? raw) {
    if (raw == null) return null;
    for (final e in values) {
      if (e.value == raw) return e;
    }
    return null;
  }
}

enum PublicRestrictionCode {
  none('NONE', ''),
  accountSuspended('ACCOUNT_SUSPENDED', 'Workspace Suspended'),
  branchSuspended('BRANCH_SUSPENDED', 'Branch Suspended'),
  subscriptionExpired('SUBSCRIPTION_EXPIRED', 'Subscription Expired'),
  featureRestricted('FEATURE_RESTRICTED', 'Feature Restricted'),
  paymentProviderUnavailable(
    'PAYMENT_PROVIDER_UNAVAILABLE',
    'Payment Provider Unavailable',
  ),
  securityReviewRequired('SECURITY_REVIEW_REQUIRED', 'Security Review Required'),
  accountArchived('ACCOUNT_ARCHIVED', 'Workspace Archived'),
  membershipRestricted('MEMBERSHIP_RESTRICTED', 'Membership Restricted');

  const PublicRestrictionCode(this.value, this.title);
  final String value;
  final String title;

  static PublicRestrictionCode fromValue(String raw) => values.firstWhere(
        (e) => e.value == raw,
        orElse: () => PublicRestrictionCode.accountSuspended,
      );
}
