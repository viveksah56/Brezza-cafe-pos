import { Keyboard } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface PosShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SHORTCUTS = [
  { keys: "F2 or Ctrl/Cmd + K", action: "Focus product search" },
  { keys: "F3", action: "Start / clear current ticket" },
  { keys: "F4", action: "Hold current order" },
  { keys: "F6", action: "Open order history & held orders" },
  { keys: "F8", action: "Open checkout on latest unpaid order" },
  { keys: "Escape", action: "Close active dialog or drawer" },
] as const;

export function PosShortcutsDialog({
  open,
  onOpenChange,
}: PosShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="size-4 text-primary-ink" aria-hidden="true" />
            POS Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Rapid counter controls. Shortcuts are disabled automatically while typing in text fields.
          </DialogDescription>
        </DialogHeader>
        <ul className="divide-y divide-border rounded-lg border border-border">
          {SHORTCUTS.map((s) => (
            <li
              key={s.keys}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
            >
              <span className="text-foreground">{s.action}</span>
              <kbd className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                {s.keys}
              </kbd>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
