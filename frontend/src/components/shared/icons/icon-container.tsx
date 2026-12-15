import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ICON_TONE_STYLES, type IconModuleTone } from "./icon-registry";

export type IconContainerSize = "xs" | "sidebar" | "sm" | "md" | "dashboard" | "lg";

const SIZE_CLASSES: Record<IconContainerSize, string> = {
  xs: "size-6 rounded-md",
  sidebar: "size-8 rounded-lg",
  sm: "size-8 rounded-lg",
  md: "size-9 rounded-lg",
  dashboard: "size-11 rounded-xl",
  lg: "size-12 rounded-xl",
};

interface IconContainerProps {
  tone: IconModuleTone;
  size?: IconContainerSize;
  className?: string;
  children: ReactNode;
}

export function IconContainer({
  tone,
  size = "md",
  className,
  children,
}: IconContainerProps) {
  const palette = ICON_TONE_STYLES[tone];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center transition-colors",
        SIZE_CLASSES[size],
        className,
      )}
      style={{
        color: palette.color,
        backgroundColor: palette.backgroundColor,
      }}
    >
      {children}
    </span>
  );
}
