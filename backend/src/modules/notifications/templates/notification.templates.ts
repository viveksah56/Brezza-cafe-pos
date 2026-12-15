import {
  NotificationCategory,
  type NotificationCategoryValue,
  NotificationPriority,
  type NotificationPriorityValue,
} from "../enums/notification.enums.js";

export interface NotificationTemplateDef {
  version: number;
  category: NotificationCategoryValue;
  defaultPriority: NotificationPriorityValue;
  mandatory?: boolean;
  titleEn: string;
  titleNe: string;
  bodyEn: string;
  bodyNe: string;
}

export const NOTIFICATION_TEMPLATES: Record<string, NotificationTemplateDef> = {
  "order.confirmed": {
    version: 1,
    category: NotificationCategory.ORDERS,
    defaultPriority: NotificationPriority.NORMAL,
    titleEn: "Order {{orderNumber}} Confirmed",
    titleNe: "अर्डर {{orderNumber}} पुष्टि भयो",
    bodyEn: "New order {{orderNumber}} has been confirmed for preparation.",
    bodyNe: "नयाँ अर्डर {{orderNumber}} तयारीको लागि पुष्टि भएको छ।",
  },
  "kitchen.order_ready": {
    version: 1,
    category: NotificationCategory.KITCHEN,
    defaultPriority: NotificationPriority.HIGH,
    titleEn: "Order {{orderNumber}} Ready to Serve",
    titleNe: "अर्डर {{orderNumber}} सर्भ गर्न तयार छ",
    bodyEn: "Kitchen marked {{orderNumber}} ready for pickup.",
    bodyNe: "किचनले अर्डर {{orderNumber}} तयार भएको चिन्ह लगायो।",
  },
  "payment.confirmed": {
    version: 1,
    category: NotificationCategory.PAYMENTS,
    defaultPriority: NotificationPriority.NORMAL,
    titleEn: "Payment Confirmed · {{orderNumber}}",
    titleNe: "भुक्तानी पुष्टि भयो · {{orderNumber}}",
    bodyEn: "Verified {{method}} settlement for {{orderNumber}}.",
    bodyNe: "{{orderNumber}} को लागि {{method}} भुक्तानी प्रमाणित भयो।",
  },
  "payment.unknown_outcome": {
    version: 1,
    category: NotificationCategory.PAYMENTS,
    defaultPriority: NotificationPriority.CRITICAL,
    mandatory: true,
    titleEn: "Uncertain Payment Outcome · {{orderNumber}}",
    titleNe: "भुक्तानी स्थिति अनिश्चित · {{orderNumber}}",
    bodyEn: "Do not collect duplicate payment. Verify {{orderNumber}} in Payment Operations.",
    bodyNe: "दोहोरो भुक्तानी नलिनुहोस्। Payment Operations मा {{orderNumber}} प्रमाणित गर्नुहोस्।",
  },
  "inventory.low_stock": {
    version: 1,
    category: NotificationCategory.INVENTORY,
    defaultPriority: NotificationPriority.HIGH,
    titleEn: "Low Stock Alert · {{itemName}}",
    titleNe: "कम स्टक सूचना · {{itemName}}",
    bodyEn: "{{itemName}} is below reorder threshold ({{remaining}} remaining).",
    bodyNe: "{{itemName}} न्यूनतम स्टकभन्दा कम छ ({{remaining}} बाँकी)।",
  },
  "management.approval_requested": {
    version: 1,
    category: NotificationCategory.MANAGEMENT,
    defaultPriority: NotificationPriority.HIGH,
    mandatory: true,
    titleEn: "Approval Required · {{actionType}}",
    titleNe: "स्वीकृति आवश्यक · {{actionType}}",
    bodyEn: "{{requestedBy}} requested approval for {{actionType}}.",
    bodyNe: "{{requestedBy}} ले {{actionType}} को लागि स्वीकृति अनुरोध गर्नुभयो।",
  },
  "customer.udharo_repayment": {
    version: 1,
    category: NotificationCategory.CUSTOMERS,
    defaultPriority: NotificationPriority.NORMAL,
    titleEn: "Udharo Repayment Recorded",
    titleNe: "उधारो भुक्तानी दर्ता भयो",
    bodyEn: "Received repayment from {{customerName}}.",
    bodyNe: "{{customerName}} बाट उधारो भुक्तानी प्राप्त भयो।",
  },
  "system.security_alert": {
    version: 1,
    category: NotificationCategory.SYSTEM,
    defaultPriority: NotificationPriority.CRITICAL,
    mandatory: true,
    titleEn: "Security Alert · {{eventTitle}}",
    titleNe: "सुरक्षा चेतावनी · {{eventTitle}}",
    bodyEn: "{{summary}}",
    bodyNe: "{{summary}}",
  },
};

function escapeTemplateValue(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function interpolate(pattern: string, vars: Record<string, unknown>): string {
  return pattern.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    escapeTemplateValue(vars[key] ?? ""),
  );
}

export function renderNotificationTemplate(
  templateKey: string,
  vars: Record<string, unknown> = {},
): {
  version: number;
  category: NotificationCategoryValue;
  priority: NotificationPriorityValue;
  mandatory: boolean;
  titleEn: string;
  titleNe: string;
  bodyEn: string;
  bodyNe: string;
} {
  const def = NOTIFICATION_TEMPLATES[templateKey] ?? {
    version: 1,
    category: NotificationCategory.SYSTEM,
    defaultPriority: NotificationPriority.NORMAL,
    mandatory: false,
    titleEn: "{{title}}",
    titleNe: "{{title}}",
    bodyEn: "{{body}}",
    bodyNe: "{{body}}",
  };
  return {
    version: def.version,
    category: def.category,
    priority: def.defaultPriority,
    mandatory: def.mandatory ?? false,
    titleEn: interpolate(def.titleEn, vars),
    titleNe: interpolate(def.titleNe, vars),
    bodyEn: interpolate(def.bodyEn, vars),
    bodyNe: interpolate(def.bodyNe, vars),
  };
}
