export interface NotificationOptions {
  id?: string | number;
  title: string;
  description?: string;
  timestamp?: Date;
  duration?: number;
  dismissible?: boolean;
  showTimestamp?: boolean;
  critical?: boolean;
}

export type NotificationInput = string | NotificationOptions;
