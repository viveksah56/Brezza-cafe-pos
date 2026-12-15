import type {
  KitchenTicketStatus,
  Locale,
  OrderStatus,
  PaymentIntentStatus,
  PurchaseOrderStatus,
  RefundStatus,
  SubscriptionStatus,
  TableStatus,
  UserRole,
} from "./domain.enum";

export interface LocalizedLabel {
  readonly en: string;
  readonly ne: string;
}

export const USER_ROLE_LABELS: Record<UserRole, LocalizedLabel> = {
  platform_admin: { en: "Platform Admin", ne: "प्लेटफर्म एडमिन" },
  admin: { en: "Administrator", ne: "प्रशासक" },
  owner: { en: "Café Owner", ne: "क्याफे मालिक" },
  branch_manager: { en: "Branch Manager", ne: "शाखा प्रबन्धक" },
  manager: { en: "Manager", ne: "प्रबन्धक" },
  cashier: { en: "Cashier", ne: "क्यासियर" },
  barista: { en: "Barista", ne: "बरिस्ता" },
  waiter: { en: "Waiter", ne: "वेटर" },
  employee: { en: "Staff", ne: "कर्मचारी" },
  accountant: { en: "Accountant", ne: "लेखापाल" },
  inventory_manager: { en: "Inventory Manager", ne: "स्टक प्रबन्धक" },
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, LocalizedLabel> = {
  open: { en: "Open", ne: "खुला" },
  preparing: { en: "Preparing", ne: "तयारी हुँदै" },
  ready: { en: "Ready", ne: "तयार" },
  paid: { en: "Paid", ne: "भुक्तानी भयो" },
  voided: { en: "Voided", ne: "रद्द" },
  refunded: { en: "Refunded", ne: "फिर्ता" },
};

export const KITCHEN_TICKET_STATUS_LABELS: Record<
  KitchenTicketStatus,
  LocalizedLabel
> = {
  queued: { en: "Queued", ne: "लाइनमा" },
  preparing: { en: "Preparing", ne: "पाक्दैछ" },
  ready: { en: "Ready to Serve", ne: "पस्कन तयार" },
  served: { en: "Served", ne: "पस्कियो" },
  voided: { en: "Voided", ne: "रद्द" },
};

export const TABLE_STATUS_LABELS: Record<TableStatus, LocalizedLabel> = {
  available: { en: "Available", ne: "खाली" },
  occupied: { en: "Occupied", ne: "भरिएको" },
  reserved: { en: "Reserved", ne: "आरक्षित" },
};

export const PAYMENT_INTENT_STATUS_LABELS: Record<
  PaymentIntentStatus,
  LocalizedLabel
> = {
  created: { en: "Created", ne: "सिर्जना भयो" },
  initiating: { en: "Initiating", ne: "सुरु हुँदै" },
  pending: { en: "Pending", ne: "प्रतीक्षारत" },
  succeeded: { en: "Confirmed", ne: "पुष्टि भयो" },
  failed: { en: "Failed", ne: "असफल" },
  expired: { en: "Expired", ne: "म्याद सकियो" },
  cancelled: { en: "Cancelled", ne: "रद्द" },
  unknown: { en: "Uncertain · Verify", ne: "अनिश्चित · जाँच गर्नुहोस्" },
};

export const REFUND_STATUS_LABELS: Record<RefundStatus, LocalizedLabel> = {
  requested: { en: "Requested", ne: "अनुरोध गरियो" },
  approved: { en: "Approved", ne: "स्वीकृत" },
  processing: { en: "Processing", ne: "प्रक्रियामा" },
  succeeded: { en: "Refunded", ne: "फिर्ता भयो" },
  failed: { en: "Failed", ne: "असफल" },
  unknown: { en: "Uncertain", ne: "अनिश्चित" },
  rejected: { en: "Rejected", ne: "अस्वीकृत" },
};

export const PURCHASE_ORDER_STATUS_LABELS: Record<
  PurchaseOrderStatus,
  LocalizedLabel
> = {
  draft: { en: "Draft", ne: "मस्यौदा" },
  approved: { en: "Approved", ne: "स्वीकृत" },
  partially_received: { en: "Partially Received", ne: "आंशिक प्राप्त" },
  received: { en: "Received", ne: "प्राप्त भयो" },
  cancelled: { en: "Cancelled", ne: "रद्द" },
};

export const SUBSCRIPTION_STATUS_LABELS: Record<
  SubscriptionStatus,
  LocalizedLabel
> = {
  trialing: { en: "Trial", ne: "परीक्षण" },
  active: { en: "Active", ne: "सक्रिय" },
  past_due: { en: "Past Due", ne: "म्याद नाघेको" },
  suspended: { en: "Suspended", ne: "निलम्बित" },
  cancelled: { en: "Cancelled", ne: "रद्द" },
  expired: { en: "Expired", ne: "म्याद सकियो" },
};

export function enumToSelectOptions<T extends string>(
  labels: Record<T, LocalizedLabel>,
  locale: Locale = "en",
): Array<{ value: T; label: string }> {
  return (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value][locale],
  }));
}
