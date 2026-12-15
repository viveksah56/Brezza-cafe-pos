export const NotificationType = {
  SUCCESS: "success",
  ERROR: "error",
  WARNING: "warning",
  INFO: "info",
  LOADING: "loading",
} as const;

export type NotificationType =
  (typeof NotificationType)[keyof typeof NotificationType];
