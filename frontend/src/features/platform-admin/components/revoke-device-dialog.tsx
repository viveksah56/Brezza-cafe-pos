import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { notify } from "@/lib/notifications/notification";
import { TextField } from "@/components/shared/form/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { revokeAdminDevice } from "../api/admin-devices.api";

interface RevokeDeviceDialogProps {
  device: { slug: string; name: string; tenantName: string } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRevoked?: () => void;
}

export function RevokeDeviceDialog({
  device,
  open,
  onOpenChange,
  onRevoked,
}: RevokeDeviceDialogProps) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);

  const revokeMutation = useMutation({
    mutationFn: revokeAdminDevice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-devices"] });
      if (device) {
        queryClient.invalidateQueries({
          queryKey: ["admin-device-details", device.slug],
        });
      }
      notify.success(`Terminal "${device?.name}" revoked and logged to Audit`);
      setReason("");
      setError(undefined);
      onOpenChange(false);
      onRevoked?.();
    },
    onError: (err) => {
      notify.error(err.message || "Failed to revoke terminal");
    },
  });

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!device) return;
    if (reason.trim().length < 3) {
      setError("Please enter a reason (minimum 3 characters)");
      return;
    }
    setError(undefined);
    revokeMutation.mutate({ slug: device.slug, reason: reason.trim() });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setReason("");
          setError(undefined);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="size-5" aria-hidden="true" />
            <DialogTitle>Revoke Terminal</DialogTitle>
          </div>
          <DialogDescription>
            This will immediately block <strong>{device?.name}</strong> (
            {device?.tenantName}) from syncing or authenticating, and revoke its
            active sessions. This action is recorded in the Audit log.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleConfirm} className="space-y-4">
          <TextField
            label="Reason for revocation"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Lost counter tablet reported by owner"
            error={error}
            required
          />

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={revokeMutation.isPending}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive-hover"
            >
              {revokeMutation.isPending ? "Revoking..." : "Confirm Revoke"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
