export const NotificationCategory = {
  ORDERS: "ORDERS",
  KITCHEN: "KITCHEN",
  PAYMENTS: "PAYMENTS",
  INVENTORY: "INVENTORY",
  MANAGEMENT: "MANAGEMENT",
  CUSTOMERS: "CUSTOMERS",
  SAAS: "SAAS",
  SYSTEM: "SYSTEM",
} as const;

export type NotificationCategoryValue =
  (typeof NotificationCategory)[keyof typeof NotificationCategory];

export const NotificationChannel = {
  IN_APP: "IN_APP",
  PUSH: "PUSH",
  EMAIL: "EMAIL",
  SMS: "SMS",
} as const;

export type NotificationChannelValue =
  (typeof NotificationChannel)[keyof typeof NotificationChannel];

export const NotificationPriority = {
  LOW: "LOW",
  NORMAL: "NORMAL",
  HIGH: "HIGH",
  CRITICAL: "CRITICAL",
} as const;

export type NotificationPriorityValue =
  (typeof NotificationPriority)[keyof typeof NotificationPriority];

export const NotificationDeliveryStatus = {
  QUEUED: "QUEUED",
  PROCESSING: "PROCESSING",
  ACCEPTED: "ACCEPTED",
  DELIVERED: "DELIVERED",
  FAILED: "FAILED",
  RETRY_SCHEDULED: "RETRY_SCHEDULED",
  UNKNOWN: "UNKNOWN",
  SUPPRESSED: "SUPPRESSED",
  EXPIRED: "EXPIRED",
} as const;

export type NotificationDeliveryStatusValue =
  (typeof NotificationDeliveryStatus)[keyof typeof NotificationDeliveryStatus];

export const DevicePlatform = {
  WEB: "WEB",
  ANDROID: "ANDROID",
  IOS: "IOS",
} as const;

export type DevicePlatformValue =
  (typeof DevicePlatform)[keyof typeof DevicePlatform];
