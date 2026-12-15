"use client";

import { memo } from "react";
import { Toaster } from "@/components/ui/sonner";

/** Stable reference, so the Toaster never sees a "new" options object on re-render. */
const TOAST_OPTIONS = {
  unstyled: true,
  className: "w-full max-w-[400px]",
} as const;

/**
 * Responsive without JavaScript: sonner switches to a full-width, bottom-anchored
 * layout on narrow screens by itself and uses `mobileOffset` there. That removes
 * the useIsMobile re-render and the hydration flash it causes on first paint.
 */
function NotificationToasterBase() {
  return (
    <Toaster
      position="bottom-right"
      visibleToasts={3}
      gap={12}
      offset={24}
      mobileOffset={16}
      duration={4000}
      expand
      containerAriaLabel="Notifications"
      toastOptions={TOAST_OPTIONS}
    />
  );
}

export const NotificationToaster = memo(NotificationToasterBase);
