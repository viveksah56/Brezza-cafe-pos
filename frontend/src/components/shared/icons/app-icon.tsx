import { cn } from "@/lib/utils";
import {
  APP_ICON_REGISTRY,
  ICON_TONE_STYLES,
  type AppIconName,
  type IconModuleTone,
} from "./icon-registry";

export type AppIconSize = "sm" | "md" | "nav" | "dashboard" | "lg";

const SIZE_MAP: Record<AppIconSize, string> = {
  sm: "size-4", // 16px — standard button & table action icon
  md: "size-4", // 16px
  nav: "size-5", // 20px — sidebar icon
  dashboard: "size-6", // 24px — dashboard metric icon
  lg: "size-7", // 28px — category icon
};

interface AppIconProps {
  name: AppIconName;
  size?: AppIconSize;
  tone?: IconModuleTone;
  tinted?: boolean;
  decorative?: boolean;
  label?: string;
  className?: string;
}

export function AppIcon({
  name,
  size = "sm",
  tone,
  tinted = false,
  decorative = true,
  label,
  className,
}: AppIconProps) {
  const entry = APP_ICON_REGISTRY[name];
  const IconComponent = entry.component;
  const resolvedTone = tone ?? entry.tone;
  const style = tinted ? { color: ICON_TONE_STYLES[resolvedTone].color } : undefined;

  return (
    <IconComponent
      className={cn("shrink-0", SIZE_MAP[size], className)}
      style={style}
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : (label ?? entry.label)}
    />
  );
}
