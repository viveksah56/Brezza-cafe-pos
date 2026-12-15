import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Lock, Rocket, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { notify } from "@/lib/notifications/notification";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createPlatformPlanDraft,
  formatPaisaAsNpr,
  type PlatformFeatureDefinition,
  publishPlatformPlanVersion,
} from "../api/platform-saas.api";

interface PlanBuilderWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  features: PlatformFeatureDefinition[];
}

const STEPS = [
  "Identity & Visibility",
  "Pricing & Quotas",
  "Feature Entitlements",
  "Review & Publish",
] as const;

export function PlanBuilderWizard({
  open,
  onOpenChange,
  features,
}: PlanBuilderWizardProps) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [billingInterval, setBillingInterval] = useState<"monthly" | "yearly">("monthly");
  const [pricingBasis, setPricingBasis] = useState<"flat_plus_outlet" | "per_outlet">("flat_plus_outlet");
  const [priceNpr, setPriceNpr] = useState("4500");
  const [outletUnitNpr, setOutletUnitNpr] = useState("0");
  const [includedOutlets, setIncludedOutlets] = useState("3");
  const [maxOutlets, setMaxOutlets] = useState("3");
  const [maxStaff, setMaxStaff] = useState("15");
  const [trialDays, setTrialDays] = useState("14");
  const [graceDays, setGraceDays] = useState("7");
  const [auditWindowDays, setAuditWindowDays] = useState("180");
  const [selectedKeys, setSelectedKeys] = useState<Record<string, boolean>>({
    kds: true,
    tableManagement: true,
    inventory: true,
  });

  const basePricePaisa = useMemo(
    () => String(Math.max(0, Math.round((Number(priceNpr) || 0) * 100))),
    [priceNpr],
  );
  const outletUnitPricePaisa = useMemo(
    () => String(Math.max(0, Math.round((Number(outletUnitNpr) || 0) * 100))),
    [outletUnitNpr],
  );

  const toggleFeature = (feat: PlatformFeatureDefinition, checked: boolean) => {
    if (feat.isImplemented === false) return;
    setSelectedKeys((prev) => {
      const next = { ...prev, [feat.featureKey]: checked };
      if (checked && feat.dependsOn?.length) {
        for (const dep of feat.dependsOn) {
          next[dep] = true;
        }
      }
      if (!checked) {
        for (const other of features) {
          if (other.dependsOn?.includes(feat.featureKey)) {
            next[other.featureKey] = false;
          }
        }
      }
      return next;
    });
  };

  const createPlanMutation = useMutation({
    mutationFn: async (publishImmediately: boolean) => {
      const featurePayload = features.map((f) => ({
        featureKey: f.featureKey,
        value: f.isImplemented === false ? false : Boolean(selectedKeys[f.featureKey]),
        isUnlimited: false,
      }));
      const created = (await createPlatformPlanDraft({
        code: code.trim().toLowerCase(),
        name: name.trim(),
        description: description.trim() || undefined,
        visibility,
        displayOrder: visibility === "private" ? 50 : 10,
        billingInterval,
        pricingBasis,
        basePricePaisa,
        outletUnitPricePaisa,
        includedOutlets: Math.max(1, Number(includedOutlets) || 1),
        maxOutlets: maxOutlets.trim() === "" ? null : Math.max(1, Number(maxOutlets) || 1),
        maxStaff: maxStaff.trim() === "" ? null : Math.max(1, Number(maxStaff) || 1),
        trialDays: Math.max(0, Number(trialDays) || 0),
        graceDays: Math.max(0, Number(graceDays) || 0),
        auditWindowDays: Math.max(7, Number(auditWindowDays) || 30),
        features: featurePayload,
      })) as { versionId: string };

      if (publishImmediately && created?.versionId) {
        await publishPlatformPlanVersion(created.versionId);
      }
      return { publishImmediately };
    },
    onSuccess: ({ publishImmediately }) => {
      notify.success(
        publishImmediately
          ? `Plan "${name}" created & published`
          : `Plan "${name}" saved as draft`,
      );
      queryClient.invalidateQueries({ queryKey: ["platform-versioned-plans"] });
      queryClient.invalidateQueries({ queryKey: ["admin-plans"] });
      setStep(0);
      setName("");
      setCode("");
      setDescription("");
      onOpenChange(false);
    },
    onError: (err) => notify.error(err.message || "Failed to create plan"),
  });

  const canAdvance =
    step === 0
      ? name.trim().length >= 2 && /^[a-z0-9_]+$/.test(code.trim().toLowerCase())
      : true;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Dynamic Plan Builder</DialogTitle>
          <DialogDescription>
            Step {step + 1} of {STEPS.length}: {STEPS[step]}
          </DialogDescription>
        </DialogHeader>

        {/* Stepper pills */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => idx <= step && setStep(idx)}
              className={`rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                idx === step
                  ? "border-primary bg-primary/10 font-semibold text-primary"
                  : idx < step
                    ? "border-border bg-muted/60 text-foreground"
                    : "border-border bg-card text-muted-foreground"
              }`}
            >
              <span className="block font-mono text-[10px] opacity-75">
                0{idx + 1}
              </span>
              <span className="line-clamp-1">{label}</span>
            </button>
          ))}
        </div>

        {/* Step 1: Identity */}
        {step === 0 && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Plan Name"
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!code) {
                    setCode(
                      val
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "_")
                        .replace(/^_|_$/g, ""),
                    );
                  }
                }}
                placeholder="Custom Growth"
                required
              />
              <TextField
                label="Plan Code (lowercase_snake_case)"
                value={code}
                onChange={(e) => setCode(e.target.value.toLowerCase())}
                placeholder="custom_growth"
                required
              />
            </div>
            <TextField
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Custom subscription for growing cafés"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SelectField
                label="Visibility"
                value={visibility}
                onValueChange={(v) => setVisibility(v as "public" | "private")}
                options={[
                  { value: "public", label: "Public (Visible in catalog)" },
                  { value: "private", label: "Private (Custom tenant deals)" },
                ]}
              />
              <SelectField
                label="Billing Interval"
                value={billingInterval}
                onValueChange={(v) => setBillingInterval(v as "monthly" | "yearly")}
                options={[
                  { value: "monthly", label: "Monthly" },
                  { value: "yearly", label: "Yearly" },
                ]}
              />
            </div>
          </div>
        )}

        {/* Step 2: Pricing & Quotas */}
        {step === 1 && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <SelectField
                label="Pricing Basis"
                value={pricingBasis}
                onValueChange={(v) =>
                  setPricingBasis(v as "flat_plus_outlet" | "per_outlet")
                }
                options={[
                  { value: "flat_plus_outlet", label: "Flat + Extra Outlet" },
                  { value: "per_outlet", label: "Per Outlet" },
                ]}
              />
              <TextField
                label="Base Price (NPR)"
                type="number"
                value={priceNpr}
                onChange={(e) => setPriceNpr(e.target.value)}
              />
              <TextField
                label="Extra Outlet (NPR)"
                type="number"
                value={outletUnitNpr}
                onChange={(e) => setOutletUnitNpr(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <TextField
                label="Included Outlets"
                type="number"
                value={includedOutlets}
                onChange={(e) => setIncludedOutlets(e.target.value)}
              />
              <TextField
                label="Max Outlets (blank = ∞)"
                type="number"
                value={maxOutlets}
                onChange={(e) => setMaxOutlets(e.target.value)}
              />
              <TextField
                label="Max Staff (blank = ∞)"
                type="number"
                value={maxStaff}
                onChange={(e) => setMaxStaff(e.target.value)}
              />
              <TextField
                label="Trial Days"
                type="number"
                value={trialDays}
                onChange={(e) => setTrialDays(e.target.value)}
              />
              <TextField
                label="Grace Days"
                type="number"
                value={graceDays}
                onChange={(e) => setGraceDays(e.target.value)}
              />
              <TextField
                label="Audit Retention (Days)"
                type="number"
                value={auditWindowDays}
                onChange={(e) => setAuditWindowDays(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Step 3: Features */}
        {step === 2 && (
          <div className="space-y-3 py-2">
            <p className="text-body-sm text-muted-foreground">
              Select capabilities from the database-backed feature registry.
              Dependencies are automatically enabled.
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {features.map((feat) => {
                const disabled = feat.isImplemented === false;
                const checked = !disabled && Boolean(selectedKeys[feat.featureKey]);
                return (
                  <label
                    key={feat.featureKey}
                    className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                      disabled
                        ? "cursor-not-allowed border-border/60 bg-muted/40 opacity-65"
                        : checked
                          ? "cursor-pointer border-primary bg-primary/5"
                          : "cursor-pointer border-border bg-card hover:bg-muted/30"
                    }`}
                  >
                    <Checkbox
                      checked={checked}
                      disabled={disabled}
                      onCheckedChange={(v) => toggleFeature(feat, Boolean(v))}
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-label-md font-medium text-foreground">
                          {feat.name}
                        </span>
                        {disabled ? (
                          <Badge variant="outline" className="gap-1 text-[10px]">
                            <Lock className="size-2.5" aria-hidden="true" />
                            Coming Soon
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {feat.description || `Key: ${feat.featureKey}`}
                      </p>
                      {feat.dependsOn && feat.dependsOn.length > 0 ? (
                        <p className="font-mono text-[11px] text-primary-ink">
                          Requires: {feat.dependsOn.join(", ")}
                        </p>
                      ) : null}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 4: Review */}
        {step === 3 && (
          <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-title-lg font-semibold text-foreground">
                  {name}
                </h3>
                <p className="font-mono text-xs text-muted-foreground">
                  {code} · {visibility} · {billingInterval}
                </p>
              </div>
              <p className="type-kpi text-foreground money">
                {formatPaisaAsNpr(basePricePaisa)}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-body-sm sm:grid-cols-4">
              <div>
                <dt className="text-muted-foreground">Outlets</dt>
                <dd className="font-semibold">
                  {includedOutlets} incl / {maxOutlets || "∞"} max
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Max Staff</dt>
                <dd className="font-semibold">{maxStaff || "∞"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Trial / Grace</dt>
                <dd className="font-semibold">
                  {trialDays}d / {graceDays}d
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Audit Window</dt>
                <dd className="font-semibold">{auditWindowDays} days</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-1.5">
              {features
                .filter((f) => f.isImplemented !== false && selectedKeys[f.featureKey])
                .map((f) => (
                  <Badge key={f.featureKey} variant="secondary" className="gap-1">
                    <Check className="size-3" aria-hidden="true" />
                    {f.name}
                  </Badge>
                ))}
            </div>
          </div>
        )}

        <DialogFooter className="flex-wrap justify-between gap-2 pt-2">
          <div>
            {step > 0 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => s - 1)}
                className="min-h-10 gap-1.5 rounded-full"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                <span>Back</span>
              </Button>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="min-h-10 rounded-full"
            >
              Cancel
            </Button>
            {step < STEPS.length - 1 ? (
              <Button
                type="button"
                disabled={!canAdvance}
                onClick={() => setStep((s) => s + 1)}
                className="min-h-10 gap-1.5 rounded-full"
              >
                <span>Next</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={createPlanMutation.isPending}
                  onClick={() => createPlanMutation.mutate(false)}
                  className="min-h-10 gap-1.5 rounded-full"
                >
                  <Save className="size-4" aria-hidden="true" />
                  <span>Save Draft</span>
                </Button>
                <Button
                  type="button"
                  disabled={createPlanMutation.isPending}
                  onClick={() => createPlanMutation.mutate(true)}
                  className="min-h-10 gap-1.5 rounded-full"
                >
                  <Rocket className="size-4" aria-hidden="true" />
                  <span>Create &amp; Publish</span>
                </Button>
              </>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
