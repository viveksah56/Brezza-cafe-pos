import type { IconType } from "react-icons";
import {
  LuCheck,
  LuCopy,
  LuDownload,
  LuEye,
  LuFilter,
  LuPencil,
  LuPlus,
  LuPrinter,
  LuRefreshCw,
  LuSearch,
  LuTrash2,
  LuUpload,
  LuX,
  LuCircleX,
} from "react-icons/lu";
import { cn } from "@/lib/utils";

export const ACTION_ICON_MAP = {
  add: LuPlus,
  edit: LuPencil,
  view: LuEye,
  delete: LuTrash2,
  search: LuSearch,
  filter: LuFilter,
  refresh: LuRefreshCw,
  print: LuPrinter,
  download: LuDownload,
  upload: LuUpload,
  copy: LuCopy,
  close: LuX,
  approve: LuCheck,
  reject: LuCircleX,
} as const satisfies Record<string, IconType>;

export type ActionIconName = keyof typeof ACTION_ICON_MAP;

interface ActionIconProps {
  name: ActionIconName;
  className?: string;
  decorative?: boolean;
  label?: string;
}

/**
 * Uniform 16px outline action icon component (react-icons/lu) for operational buttons & tables.
 */
export function ActionIcon({
  name,
  className,
  decorative = true,
  label,
}: ActionIconProps) {
  const Icon = ACTION_ICON_MAP[name];
  return (
    <Icon
      className={cn("size-4 shrink-0", className)}
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : (label ?? name)}
    />
  );
}
