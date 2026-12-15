import { toast } from "sonner";
import { NotificationToast } from "@/components/shared/feedback/notification-toast";
import {
  NOTIFICATION_DURATION,
  NOTIFICATION_TIMEZONE,
} from "./notification.constants";
import { NotificationType } from "./notification.enums";
import type {
  NotificationInput,
  NotificationOptions,
} from "./notification.types";

function getActiveLanguage(): "en" | "ne" {
  if (typeof document !== "undefined" && document.documentElement.lang === "ne") {
    return "ne";
  }
  return "en";
}

function getDateKeyInKathmandu(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: NOTIFICATION_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatNotificationTimestamp(date: Date = new Date()): string {
  const lang = getActiveLanguage();
  const locale = lang === "ne" ? "ne-NP" : "en-US";
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const targetKey = getDateKeyInKathmandu(date);
  const todayKey = getDateKeyInKathmandu(now);
  const yesterdayKey = getDateKeyInKathmandu(yesterday);

  const timeStr = new Intl.DateTimeFormat(locale, {
    timeZone: NOTIFICATION_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  if (targetKey === todayKey) {
    return lang === "ne" ? `आज, ${timeStr}` : `Today, ${timeStr}`;
  }

  if (targetKey === yesterdayKey) {
    return lang === "ne" ? `हिजो, ${timeStr}` : `Yesterday, ${timeStr}`;
  }

  const dateStr = new Intl.DateTimeFormat(locale, {
    timeZone: NOTIFICATION_TIMEZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);

  return `${dateStr}, ${timeStr}`;
}

function normalizeInput(input: NotificationInput): NotificationOptions {
  if (typeof input === "string") {
    return { title: input };
  }
  return input;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  if (typeof error === "string" && error.trim().length > 0) {
    return error;
  }
  return "Please try again.";
}

function showNotification(
  type: NotificationType,
  input: NotificationInput,
): string | number {
  const opts = normalizeInput(input);
  const showTimestamp = opts.showTimestamp ?? true;
  const formattedTimestamp = showTimestamp
    ? formatNotificationTimestamp(opts.timestamp ?? new Date())
    : undefined;
  const dismissLabel =
    getActiveLanguage() === "ne"
      ? "सूचना बन्द गर्नुहोस्"
      : "Dismiss notification";
  const duration =
    opts.duration ??
    (opts.critical
      ? NOTIFICATION_DURATION.CRITICAL
      : NOTIFICATION_DURATION[type]);

  return toast.custom(
    (toastId) => (
      <NotificationToast
        toastId={toastId}
        type={type}
        title={opts.title}
        description={opts.description}
        dismissible={opts.dismissible ?? true}
        dismissLabel={dismissLabel}
        formattedTimestamp={formattedTimestamp}
      />
    ),
    {
      id: opts.id,
      duration,
    },
  );
}

export const notify = {
  success(input: NotificationInput) {
    return showNotification(NotificationType.SUCCESS, input);
  },
  error(input: NotificationInput) {
    return showNotification(NotificationType.ERROR, input);
  },
  warning(input: NotificationInput) {
    return showNotification(NotificationType.WARNING, input);
  },
  info(input: NotificationInput) {
    return showNotification(NotificationType.INFO, input);
  },
  loading(input: NotificationInput) {
    return showNotification(NotificationType.LOADING, input);
  },
  dismiss(id?: string | number) {
    toast.dismiss(id);
  },
  async promise<T>(
    promise: Promise<T> | (() => Promise<T>),
    messages: {
      loading: NotificationInput;
      success: NotificationInput | ((data: T) => NotificationInput);
      error: NotificationInput | ((err: unknown) => NotificationInput);
    },
  ): Promise<T> {
    const id = notify.loading(messages.loading);
    try {
      const result =
        typeof promise === "function" ? await promise() : await promise;
      const successOpts = normalizeInput(
        typeof messages.success === "function"
          ? messages.success(result)
          : messages.success,
      );
      notify.success({ ...successOpts, id });
      return result;
    } catch (err) {
      const errorOpts = normalizeInput(
        typeof messages.error === "function"
          ? messages.error(err)
          : messages.error,
      );
      notify.error({
        description: errorOpts.description ?? getErrorMessage(err),
        ...errorOpts,
        id,
      });
      throw err;
    }
  },
};
