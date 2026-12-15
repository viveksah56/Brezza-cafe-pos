"use client";

import {
  CircleAlert,
  CircleCheck,
  CircleX,
  Info,
  LoaderCircle,
  X,
  type LucideIcon,
} from "lucide-react";
import { memo, useCallback } from "react";
import { toast } from "sonner";
import { NotificationType } from "@/lib/notifications/notification.enums";
import type { NotificationOptions } from "@/lib/notifications/notification.types";
import { cn } from "@/lib/utils";

/**
 * One config object per variant. Defined at module scope so it is created once,
 * and class names stay static strings so Tailwind can detect them.
 */
const VARIANTS: Record<
  NotificationType,
  { icon: LucideIcon; surface: string; role: "alert" | "status" }
> = {
  [NotificationType.SUCCESS]: {
    icon: CircleCheck,
    surface: "bg-(--toast-success)",
    role: "status",
  },
  [NotificationType.ERROR]: {
    icon: CircleX,
    surface: "bg-(--toast-error)",
    role: "alert",
  },
  [NotificationType.WARNING]: {
    icon: CircleAlert,
    surface: "bg-(--toast-warning)",
    role: "alert",
  },
  [NotificationType.INFO]: {
    icon: Info,
    surface: "bg-(--toast-info)",
    role: "status",
  },
  [NotificationType.LOADING]: {
    icon: LoaderCircle,
    surface: "bg-(--toast-loading)",
    role: "status",
  },
};

export interface NotificationAction {
  label: string;
  onClick: () => void;
}

export interface NotificationToastProps extends NotificationOptions {
  toastId: string | number;
  type: NotificationType;
  dismissLabel: string;
  formattedTimestamp?: string;
  /** Optional single action, such as "Undo" or "Retry". Dismisses the toast after it runs. */
  action?: NotificationAction;
}

function NotificationToastBase({
  toastId,
  type,
  title,
  description,
  dismissible = true,
  dismissLabel,
  formattedTimestamp,
  action,
}: NotificationToastProps) {
  const { icon: Icon, surface, role } = VARIANTS[type];

  const handleDismiss = useCallback(() => toast.dismiss(toastId), [toastId]);
  const handleAction = useCallback(() => {
    action?.onClick();
    toast.dismiss(toastId);
  }, [action, toastId]);

  return (
    <div
      data-type={type}
      role={role}
      aria-atomic="true"
      className={cn(
        "notification-toast pointer-events-auto flex w-[min(var(--toast-width,400px),calc(100vw_-_2rem))] items-start gap-3",
        "rounded-(--toast-radius,14px) border border-white/15 px-4 py-3.5 text-(--toast-foreground) shadow-lg sm:px-4.5 sm:py-4",
        surface,
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-5.5 shrink-0",
          type === NotificationType.LOADING &&
            "animate-spin motion-reduce:animate-none",
        )}
        aria-hidden="true"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="m-0 wrap-anywhere text-[0.9375rem] leading-snug font-semibold">
          {title}
        </p>

        {description ? (
          <p className="m-0 wrap-anywhere text-[0.8125rem] leading-snug text-(--toast-description)">
            {description}
          </p>
        ) : null}

        {formattedTimestamp ? (
          <p className="notification-toast__time m-0 mt-0.5 text-xs leading-tight text-(--toast-muted) tabular-nums">
            {formattedTimestamp}
          </p>
        ) : null}

        {action ? (
          <button
            type="button"
            onClick={handleAction}
            className="mt-2 inline-flex h-8 w-fit cursor-pointer items-center rounded-full border border-white/30 px-3.5 text-xs font-semibold transition-colors duration-150 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--toast-foreground) motion-reduce:transition-none"
          >
            {action.label}
          </button>
        ) : null}
      </div>

      {dismissible ? (
        <button
          type="button"
          aria-label={dismissLabel}
          onClick={handleDismiss}
          // after:-inset-1 grows the tap area past the visible 32px circle.
          className="relative -mt-1 -mr-1.5 -mb-1 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-(--toast-muted) transition-colors duration-150 after:absolute after:-inset-1 after:content-[''] hover:bg-white/10 hover:text-(--toast-foreground) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--toast-foreground) motion-reduce:transition-none"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

/** Memoized: sonner re-renders the stack when toasts shift, but a toast's props rarely change. */
export const NotificationToast = memo(NotificationToastBase);
