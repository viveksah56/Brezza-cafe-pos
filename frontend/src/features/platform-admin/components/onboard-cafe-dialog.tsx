import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, Lock, Mail, MapPin, Phone, Store, User } from "lucide-react";
import { useState } from "react";
import { notify } from "@/lib/notifications/notification";
import { PasswordField } from "@/components/shared/form/password-field";
import { SelectField } from "@/components/shared/form/select-field";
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
import { onboardCafe, type PlanId } from "../api/admin-cafes.api";

const PLAN_OPTIONS = [
  { value: "starter", label: "Starter (14-day trial)" },
  { value: "pro", label: "Pro (14-day trial)" },
  { value: "enterprise", label: "Enterprise (14-day trial)" },
];

interface OnboardCafeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OnboardCafeDialog({
  open,
  onOpenChange,
}: OnboardCafeDialogProps) {
  const queryClient = useQueryClient();

  const [businessName, setBusinessName] = useState("");
  const [panVatNo, setPanVatNo] = useState("");
  const [planId, setPlanId] = useState<PlanId>("starter");
  const [branchName, setBranchName] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");

  const resetForm = () => {
    setBusinessName("");
    setPanVatNo("");
    setPlanId("starter");
    setBranchName("");
    setBranchAddress("");
    setOwnerName("");
    setOwnerEmail("");
    setOwnerPhone("");
    setOwnerPassword("");
  };

  const mutation = useMutation({
    mutationFn: onboardCafe,
    onSuccess: (created) => {
      notify.success(`Café "${created.name}" onboarded with 14-day trial`);
      queryClient.invalidateQueries({ queryKey: ["admin-cafes"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
      resetForm();
      onOpenChange(false);
    },
    onError: (err) => {
      notify.error(err.message || "Failed to onboard café");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      businessName: businessName.trim(),
      panVatNo: panVatNo.trim() || undefined,
      planId,
      branchName: branchName.trim(),
      branchAddress: branchAddress.trim() || undefined,
      ownerName: ownerName.trim(),
      ownerEmail: ownerEmail.trim(),
      ownerPhone: ownerPhone.trim() || undefined,
      ownerPassword,
    });
  };

  const canSubmit =
    businessName.trim().length >= 2 &&
    branchName.trim().length >= 2 &&
    ownerName.trim().length >= 2 &&
    ownerEmail.trim().length >= 3 &&
    ownerPassword.length >= 8;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Onboard New Café</DialogTitle>
          <DialogDescription>
            Create the café account, add its first branch, and invite the owner
            with an initial sign-in password.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label="Café Name"
              icon={Building2}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Himalayan Java Thamel"
              required
            />
            <SelectField
              label="Initial Plan"
              options={PLAN_OPTIONS}
              value={planId}
              onValueChange={(v) => setPlanId(v as PlanId)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label="First Branch Name"
              icon={Store}
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder="Thamel Flagship"
              required
            />
            <TextField
              label="Branch Address"
              icon={MapPin}
              value={branchAddress}
              onChange={(e) => setBranchAddress(e.target.value)}
              placeholder="Thamel Marg, Kathmandu"
            />
          </div>

          <TextField
            label="PAN / VAT Number"
            value={panVatNo}
            onChange={(e) => setPanVatNo(e.target.value)}
            placeholder="Optional (e.g. 601234567)"
          />

          <div className="border-t border-border pt-4">
            <p className="mb-3 text-label-md text-foreground">Owner Invite</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                label="Owner Name"
                icon={User}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Sita Gurung"
                required
              />
              <TextField
                label="Owner Email"
                type="email"
                icon={Mail}
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="owner@cafe.np"
                required
              />
              <TextField
                label="Owner Phone"
                icon={Phone}
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                placeholder="9841000000"
              />
              <PasswordField
                label="Initial Password"
                icon={Lock}
                value={ownerPassword}
                onChange={(e) => setOwnerPassword(e.target.value)}
                placeholder="Min 8 characters"
                required
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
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
              disabled={!canSubmit || mutation.isPending}
              className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
            >
              {mutation.isPending ? "Onboarding..." : "Create Café & Invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
