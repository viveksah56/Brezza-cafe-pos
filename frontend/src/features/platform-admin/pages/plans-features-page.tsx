import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  Check,
  Copy,
  Layers,
  Pencil,
  Plus,
  Rocket,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { TextField } from "@/components/shared/form/text-field";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context";
import {
  createPlatformPlan,
  fetchPlatformPlans,
  updatePlatformPlan,
  type PlatformPlan,
} from "../api/admin-ops.api";
import {
  archivePlatformPlan,
  clonePlatformPlanVersion,
  fetchPlatformRegisteredFeatures,
  fetchPlatformVersionedPlans,
  formatPaisaAsNpr,
  publishPlatformPlanVersion,
} from "../api/platform-saas.api";
import { PlanBuilderWizard } from "../components/plan-builder-wizard";

export function PlansFeaturesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const plansQuery = useQuery({
    queryKey: ["admin-plans"],
    queryFn: fetchPlatformPlans,
    enabled: isAuthenticated,
  });

  const versionedPlansQuery = useQuery({
    queryKey: ["platform-versioned-plans"],
    queryFn: fetchPlatformVersionedPlans,
    enabled: isAuthenticated,
  });

  const featuresQuery = useQuery({
    queryKey: ["platform-features"],
    queryFn: fetchPlatformRegisteredFeatures,
    enabled: isAuthenticated,
  });

  const publishVersionMutation = useMutation({
    mutationFn: publishPlatformPlanVersion,
    onSuccess: () => {
      notify.success("Plan version published");
      queryClient.invalidateQueries({ queryKey: ["platform-versioned-plans"] });
    },
    onError: (err) => notify.error(err.message || "Failed to publish version"),
  });

  const cloneVersionMutation = useMutation({
    mutationFn: clonePlatformPlanVersion,
    onSuccess: () => {
      notify.success("Draft version cloned");
      queryClient.invalidateQueries({ queryKey: ["platform-versioned-plans"] });
    },
    onError: (err) => notify.error(err.message || "Failed to clone plan"),
  });

  const archivePlanMutation = useMutation({
    mutationFn: archivePlatformPlan,
    onSuccess: () => {
      notify.success("Plan archived");
      queryClient.invalidateQueries({ queryKey: ["platform-versioned-plans"] });
    },
    onError: (err) => notify.error(err.message || "Failed to archive plan"),
  });

  // Create new plan state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newPlanId, setNewPlanId] = useState("");
  const [newName, setNewName] = useState("");
  const [newPriceNpr, setNewPriceNpr] = useState("3500");
  const [newMaxBranches, setNewMaxBranches] = useState("5");
  const [newMaxStaff, setNewMaxStaff] = useState("40");
  const [newFeatures, setNewFeatures] = useState(
    "Offline POS Billing, Multi-Branch Sync, Priority Support",
  );

  // Edit plan state
  const [editing, setEditing] = useState<PlatformPlan | null>(null);
  const [priceNpr, setPriceNpr] = useState("1500");
  const [maxBranches, setMaxBranches] = useState("1");
  const [maxStaff, setMaxStaff] = useState("6");

  const createMutation = useMutation({
    mutationFn: createPlatformPlan,
    onSuccess: (created) => {
      notify.success(`Subscription plan "${created.name}" created`);
      setCreateOpen(false);
      setNewPlanId("");
      setNewName("");
      queryClient.invalidateQueries({ queryKey: ["admin-plans"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) => notify.error(err.message || "Failed to create plan"),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: {
      planId: string;
      priceNpr: number;
      maxBranches: number;
      maxStaff: number;
    }) =>
      updatePlatformPlan(payload.planId, {
        priceNpr: payload.priceNpr,
        maxBranches: payload.maxBranches,
        maxStaff: payload.maxStaff,
      }),
    onSuccess: (updated) => {
      notify.success(`${updated.name} plan rules updated`);
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ["admin-plans"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) => notify.error(err.message || "Failed to update plan"),
  });

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Revenue & Plans"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Revenue & Plans"
          title="Plans & Feature Flags"
          description="Configure subscription tiers, NPR pricing, branch and staff limits, and included POS capabilities across cafés."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => setWizardOpen(true)}
                className="min-h-10 gap-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Dynamic Plan Wizard</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setCreateOpen(true)}
                className="min-h-10 gap-1.5 rounded-full"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Quick Tier</span>
              </Button>
            </div>
          }
        />

        <Tabs defaultValue="tiers" className="min-w-0 space-y-4">
          <TabsList className="h-auto w-full max-w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="tiers">
              Subscription Tiers ({plansQuery.data?.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="versions">
              Versioned Catalog ({versionedPlansQuery.data?.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="features">
              Feature Registry ({featuresQuery.data?.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="matrix">
              Comparison Matrix
            </TabsTrigger>
          </TabsList>

          <TabsContent value="tiers" className="space-y-4">
            {plansQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Skeleton className="h-72 rounded-xl" />
                <Skeleton className="h-72 rounded-xl" />
                <Skeleton className="h-72 rounded-xl" />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {(plansQuery.data ?? []).map((plan) => (
                  <section
                    key={plan.planId}
                    className="flex min-w-0 flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary-ink">
                            <Layers className="size-4" aria-hidden="true" />
                          </span>
                          <div>
                            <h2 className="text-title-lg text-foreground">
                              {plan.name}
                            </h2>
                            <span className="text-body-sm text-muted-foreground">
                              ID: {plan.planId}
                            </span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditing(plan);
                            setPriceNpr(String(plan.priceNpr));
                            setMaxBranches(String(plan.maxBranches));
                            setMaxStaff(String(plan.maxStaff));
                          }}
                          className="gap-1.5 rounded-full"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Button>
                      </div>

                      <div className="rounded-lg bg-muted/60 p-4">
                        <p className="text-display-lg tracking-tight text-foreground tabular-nums">
                          NPR {plan.priceNpr.toLocaleString()}
                          <span className="text-body-sm font-normal text-muted-foreground">
                            {" "}
                            / month
                          </span>
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Badge variant="secondary" className="rounded-full">
                            Up to {plan.maxBranches} branch(es)
                          </Badge>
                          <Badge variant="secondary" className="rounded-full">
                            {plan.maxStaff} staff
                          </Badge>
                        </div>
                      </div>

                      <ul className="space-y-2.5 pt-1">
                        {(plan.features ?? []).map((feature) => (
                          <li
                            key={feature}
                            className="flex items-center gap-2.5 text-body-sm text-foreground"
                          >
                            <Check
                              className="size-4 shrink-0 text-success-ink"
                              aria-hidden="true"
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </section>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="versions" className="space-y-4">
            {versionedPlansQuery.isLoading ? (
              <Skeleton className="h-64 w-full rounded-xl" />
            ) : (
              <div className="space-y-4">
                {(versionedPlansQuery.data ?? []).map((vPlan) => (
                  <section
                    key={vPlan.planId}
                    className="rounded-xl bg-card p-6 shadow-xs ring-1 ring-border-subtle space-y-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="type-h3 text-foreground">
                            {vPlan.name}
                          </h2>
                          <Badge variant="secondary" className="font-mono">
                            {vPlan.code}
                          </Badge>
                          <Badge variant="outline" className="capitalize">
                            {vPlan.visibility}
                          </Badge>
                          {vPlan.isArchived ? (
                            <StatusBadge status="archived" />
                          ) : null}
                        </div>
                        {vPlan.description ? (
                          <p className="text-body-sm text-muted-foreground">
                            {vPlan.description}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => cloneVersionMutation.mutate(vPlan.planId)}
                          disabled={cloneVersionMutation.isPending}
                          className="min-h-10 gap-2 rounded-full"
                        >
                          <Copy className="size-4" aria-hidden="true" />
                          <span>Clone Draft</span>
                        </Button>
                        {!vPlan.isArchived ? (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => archivePlanMutation.mutate(vPlan.planId)}
                            disabled={archivePlanMutation.isPending}
                            className="min-h-10 gap-2 rounded-full"
                          >
                            <Archive className="size-4" aria-hidden="true" />
                            <span>Archive</span>
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {vPlan.versions.map((ver) => (
                        <div
                          key={ver.versionId}
                          className="rounded-xl bg-muted/60 p-5 space-y-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-label-lg text-foreground capitalize">
                              v{ver.versionNumber} · {ver.billingInterval}
                            </span>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={ver.status} />
                              {ver.status === "draft" ? (
                                <Button
                                  type="button"
                                  onClick={() =>
                                    publishVersionMutation.mutate(ver.versionId)
                                  }
                                  disabled={publishVersionMutation.isPending}
                                  className="min-h-10 gap-2 rounded-full px-4"
                                >
                                  <Rocket className="size-4" aria-hidden="true" />
                                  <span>Publish</span>
                                </Button>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                            <p className="type-kpi text-foreground money">
                              {formatPaisaAsNpr(ver.basePricePaisa)}
                            </p>
                            <span className="text-body-sm text-muted-foreground money">
                              + {formatPaisaAsNpr(ver.outletUnitPricePaisa)} / extra outlet
                            </span>
                          </div>

                          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-body-sm lg:grid-cols-4">
                            <div>
                              <dt className="text-muted-foreground">Included Outlets</dt>
                              <dd className="font-semibold text-foreground tabular-nums">
                                {ver.includedOutlets}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Max Outlets</dt>
                              <dd className="font-semibold text-foreground tabular-nums">
                                {ver.maxOutlets ?? "Unlimited"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Max Staff</dt>
                              <dd className="font-semibold text-foreground tabular-nums">
                                {ver.maxStaff ?? "Unlimited"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Trial / Grace</dt>
                              <dd className="font-semibold text-foreground tabular-nums">
                                {ver.trialDays}d / {ver.graceDays}d ({ver.features.length} feat)
                              </dd>
                            </div>
                          </dl>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="features" className="space-y-4">
            {featuresQuery.isLoading ? (
              <Skeleton className="h-64 w-full rounded-xl" />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {(featuresQuery.data ?? []).map((feat) => (
                  <div
                    key={feat.featureKey}
                    className="rounded-xl border border-border bg-card p-4 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-foreground">
                        {feat.name}
                      </span>
                      <Badge variant="secondary" className="shrink-0 capitalize">
                        {feat.category || "core"}
                      </Badge>
                    </div>
                    <p className="font-mono text-xs text-primary-ink">
                      {feat.featureKey}
                    </p>
                    <p className="text-body-sm text-muted-foreground">
                      {feat.description || "Registered capability in the dynamic subscription matrix."}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="matrix" className="space-y-4">
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full min-w-[640px] text-left text-body-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr className="h-11">
                    <th className="px-4 font-semibold">Capability / Quota</th>
                    {(versionedPlansQuery.data ?? [])
                      .filter((p) => !p.isArchived)
                      .map((p) => (
                        <th key={p.planId} className="px-4 font-semibold">
                          <div className="flex items-center gap-1.5">
                            <span>{p.name}</span>
                            {p.visibility === "private" ? (
                              <Badge variant="outline" className="text-[10px]">
                                Private
                              </Badge>
                            ) : null}
                          </div>
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr className="h-14">
                    <td className="px-4 font-medium text-foreground">Base Price</td>
                    {(versionedPlansQuery.data ?? [])
                      .filter((p) => !p.isArchived)
                      .map((p) => {
                        const ver = p.versions[0];
                        return (
                          <td key={p.planId} className="px-4 font-semibold money">
                            {ver ? `${formatPaisaAsNpr(ver.basePricePaisa)} / ${ver.billingInterval}` : "—"}
                          </td>
                        );
                      })}
                  </tr>
                  <tr className="h-14">
                    <td className="px-4 font-medium text-foreground">Outlets / Staff</td>
                    {(versionedPlansQuery.data ?? [])
                      .filter((p) => !p.isArchived)
                      .map((p) => {
                        const ver = p.versions[0];
                        return (
                          <td key={p.planId} className="px-4 tabular-nums">
                            {ver
                              ? `${ver.maxOutlets ?? "∞"} outlets · ${ver.maxStaff ?? "∞"} staff`
                              : "—"}
                          </td>
                        );
                      })}
                  </tr>
                  {(featuresQuery.data ?? []).map((feat) => (
                    <tr key={feat.featureKey} className="h-14">
                      <td className="px-4">
                        <span className="font-medium text-foreground">{feat.name}</span>
                        <span className="ml-2 font-mono text-xs text-muted-foreground">
                          {feat.featureKey}
                        </span>
                      </td>
                      {(versionedPlansQuery.data ?? [])
                        .filter((p) => !p.isArchived)
                        .map((p) => {
                          const ver = p.versions[0];
                          const pf = ver?.features.find(
                            (f) => f.featureKey === feat.featureKey,
                          );
                          const enabled = Boolean(pf?.value) || Boolean(pf?.isUnlimited);
                          return (
                            <td key={p.planId} className="px-4">
                              {enabled ? (
                                <span className="inline-flex items-center gap-1 font-medium text-primary">
                                  <Check className="size-4" aria-hidden="true" />
                                  Included
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                          );
                        })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <PlanBuilderWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        features={featuresQuery.data ?? []}
      />

      {/* Create New Subscription Plan Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Subscription Plan</DialogTitle>
            <DialogDescription>
              Add a new SaaS tier with monthly NPR pricing, branch/staff limits,
              and included features.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate({
                planId: newPlanId.trim().toLowerCase(),
                name: newName.trim(),
                priceNpr: Number(newPriceNpr),
                maxBranches: Number(newMaxBranches),
                maxStaff: Number(newMaxStaff),
                features: newFeatures
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              });
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Plan Name"
                value={newName}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewName(val);
                  if (!newPlanId) {
                    setNewPlanId(
                      val
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, ""),
                    );
                  }
                }}
                placeholder="Enterprise"
                required
              />
              <TextField
                label="Plan Slug ID"
                value={newPlanId}
                onChange={(e) => setNewPlanId(e.target.value)}
                placeholder="enterprise"
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <TextField
                label="Price (NPR)"
                type="number"
                value={newPriceNpr}
                onChange={(e) => setNewPriceNpr(e.target.value)}
                required
              />
              <TextField
                label="Max Branches"
                type="number"
                value={newMaxBranches}
                onChange={(e) => setNewMaxBranches(e.target.value)}
                required
              />
              <TextField
                label="Max Staff"
                type="number"
                value={newMaxStaff}
                onChange={(e) => setNewMaxStaff(e.target.value)}
                required
              />
            </div>
            <TextField
              label="Features (comma-separated)"
              value={newFeatures}
              onChange={(e) => setNewFeatures(e.target.value)}
              placeholder="Offline POS Billing, Multi-Branch Sync"
            />
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  newName.trim().length < 2 ||
                  newPlanId.trim().length < 2 ||
                  createMutation.isPending
                }
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                {createMutation.isPending ? "Creating..." : "Create Plan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Plan Dialog */}
      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit {editing?.name} Plan</DialogTitle>
            <DialogDescription>
              Update monthly NPR pricing, branch limits, and staff limits.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editing) return;
              updateMutation.mutate({
                planId: editing.planId,
                priceNpr: Number(priceNpr),
                maxBranches: Number(maxBranches),
                maxStaff: Number(maxStaff),
              });
            }}
            className="space-y-4"
          >
            <TextField
              label="Monthly Price (NPR)"
              type="number"
              value={priceNpr}
              onChange={(e) => setPriceNpr(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label="Max Branches"
                type="number"
                value={maxBranches}
                onChange={(e) => setMaxBranches(e.target.value)}
                required
              />
              <TextField
                label="Max Staff"
                type="number"
                value={maxStaff}
                onChange={(e) => setMaxStaff(e.target.value)}
                required
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateMutation.isPending}
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                {updateMutation.isPending ? "Saving..." : "Save Plan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppSidebarLayout>
  );
}

export default PlansFeaturesPage;
