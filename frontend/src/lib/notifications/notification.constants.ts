import { NotificationType } from "./notification.enums";

export const NOTIFICATION_DURATION = {
  [NotificationType.SUCCESS]: 3000,
  [NotificationType.INFO]: 4000,
  [NotificationType.WARNING]: 6000,
  [NotificationType.ERROR]: 8000,
  [NotificationType.LOADING]: Infinity,
  CRITICAL: Infinity,
} as const;

export const NOTIFICATION_TIMEZONE = "Asia/Kathmandu";
