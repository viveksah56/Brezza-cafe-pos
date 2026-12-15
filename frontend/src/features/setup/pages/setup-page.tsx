import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Laptop, MapPin, Plus, Store, Trash2 } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { z } from "zod";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  createInitialActionState,
  FormActionStatus,
  type FormActionState,
} from "@/components/shared/form/action-state";
import { ActionSubmitButton } from "@/components/shared/form/action-submit-button";
import { FormActionFeedback } from "@/components/shared/form/form-action-feedback";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context";
import { ApiError } from "@/lib/api/api-error";
import { UserRole } from "@/lib/enums/domain.enum";
import {
  createOutlet,
  fetchDevices,
  fetchOutlets,
  fetchTenantProfile,
  registerDevice,
  revokeDevice,
  updateTenantProfile,
} from "../api/setup.api";

const cafeProfileSchema = z.object({
  name: z.string().trim().min(2, "Café name must be at least 2 characters"),
  panVatNo: z.string().trim().max(30, "PAN / VAT number is too long").optional(),
});

export function SetupPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    isAuthenticated,
    authChecked,
    user,
    tenant,
    deviceSlug,
    setDevice,
    clearDevice,
  } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    } else if (
      authChecked &&
      isAuthenticated &&
      (user?.role === UserRole.PLATFORM_ADMIN || user?.role === UserRole.ADMIN)
    ) {
      navigate("/admin", { replace: true });
    }
  }, [authChecked, isAuthenticated, user?.role, navigate]);

  const tenantQuery = useQuery({
    queryKey: ["tenant-profile"],
    queryFn: fetchTenantProfile,
    enabled: isAuthenticated,
  });

  const outletsQuery = useQuery({
    queryKey: ["outlets"],
    queryFn: fetchOutlets,
    enabled: isAuthenticated,
  });

  const devicesQuery = useQuery({
    queryKey: ["devices"],
    queryFn: fetchDevices,
    enabled: isAuthenticated,
  });

  // Café profile form state (derived from query data until edited)
  const [cafeName, setCafeName] = useState<string | null>(null);
  const [panVatNo, setPanVatNo] = useState<string | null>(null);

  const resolvedCafeName = cafeName ?? tenantQuery.data?.name ?? "";
  const resolvedPanVatNo = panVatNo ?? tenantQuery.data?.panVatNo ?? "";

  // New branch form state
  const [branchName, setBranchName] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [vatPercent, setVatPercent] = useState("13");
  const [serviceChargePercent, setServiceChargePercent] = useState("0");

  // Terminal registration form state
  const [terminalName, setTerminalName] = useState("Front Counter Web");
  const [selectedOutletSlug, setSelectedOutletSlug] = useState("");
  const [revokeDeviceTarget, setRevokeDeviceTarget] = useState<{
    slug: string;
    name: string;
  } | null>(null);

  const outletOptions = (outletsQuery.data ?? []).map((o) => ({
    value: o.slug,
    label: o.name,
  }));

  const activeOutletSlug = selectedOutletSlug || outletOptions[0]?.value || "";

  const [profileState, saveProfileAction] = useActionState<
    FormActionState,
    FormData
  >(async (_prev, formData) => {
    const rawName = String(formData.get("name") ?? resolvedCafeName);
    const rawPan = String(formData.get("panVatNo") ?? resolvedPanVatNo);
    const parsed = cafeProfileSchema.safeParse({
      name: rawName,
      panVatNo: rawPan,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      return {
        status: FormActionStatus.ERROR,
        message: parsed.error.issues[0]?.message ?? "Please check your inputs.",
        fieldErrors: flat,
      };
    }
    try {
      await updateTenantProfile({
        name: parsed.data.name,
        panVatNo: parsed.data.panVatNo || null,
      });
      await queryClient.invalidateQueries({ queryKey: ["tenant-profile"] });
      notify.success("Café profile saved");
      return {
        status: FormActionStatus.SUCCESS,
        message: "Café profile updated.",
      };
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to save café profile.";
      notify.error(message);
      return {
        status: FormActionStatus.ERROR,
        message,
      };
    }
  }, createInitialActionState());

  const createBranchMutation = useMutation({
    mutationFn: createOutlet,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["outlets"] });
      setBranchName("");
      setBranchAddress("");
      setSelectedOutletSlug(created.slug);
      notify.success(`Branch "${created.name}" created`);
    },
    onError: (err) => notify.error(err.message),
  });

  const registerDeviceMutation = useMutation({
    mutationFn: registerDevice,
    onSuccess: (res) => {
      setDevice(res.device.slug, res.deviceKey);
      queryClient.invalidateQueries({ queryKey: ["devices"] });
      notify.success(`Terminal "${res.device.name}" registered`);
    },
    onError: (err) => notify.error(err.message),
  });

  const revokeDeviceMutation = useMutation({
    mutationFn: revokeDevice,
    onSuccess: (_data, slug) => {
      if (deviceSlug === slug) clearDevice();
      queryClient.invalidateQueries({ queryKey: ["devices"] });
      notify.success("Terminal revoked");
    },
    onError: (err) => notify.error(err.message),
  });

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, tenant?.capabilities)}
      badgeLabel="Café Setup"
      headerTitle="Café, Branch & Terminal Setup"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-headline-lg text-foreground">
            Café, Branch &amp; Terminal Setup
          </h1>
          <p className="text-body-md text-muted-foreground">
            Configure your café details, add branches, and register this terminal
            for staff PIN sign-in.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
          {/* 1. Café Profile */}
          <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-6">
            <div className="flex items-center gap-2">
              <Building2 className="size-5 text-primary-ink" aria-hidden="true" />
              <h2 className="text-title-lg text-foreground">Café Profile</h2>
            </div>

            <form action={saveProfileAction} className="space-y-4">
              <TextField
                name="name"
                label="Café Name"
                icon={Store}
                value={resolvedCafeName}
                onChange={(e) => setCafeName(e.target.value)}
                error={profileState.fieldErrors?.name?.[0]}
                placeholder="Brezza Café"
                required
              />
              <TextField
                name="panVatNo"
                label="PAN / VAT Number"
                value={resolvedPanVatNo}
                onChange={(e) => setPanVatNo(e.target.value)}
                error={profileState.fieldErrors?.panVatNo?.[0]}
                placeholder="e.g. 601234567"
                helperText="Optional for non-VAT cafés"
              />
              <FormActionFeedback state={profileState} />
              <ActionSubmitButton
                pendingLabel="Saving..."
                disabled={!resolvedCafeName.trim()}
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                Save Café Profile
              </ActionSubmitButton>
            </form>
          </section>

          {/* 2. Terminal Registration */}
          <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Laptop className="size-5 shrink-0 text-secondary-ink" aria-hidden="true" />
                <h2 className="whitespace-nowrap text-title-lg text-foreground">
                  Terminal Registration
                </h2>
              </div>
              {deviceSlug && (
                <Badge
                  variant="secondary"
                  className="max-w-full truncate rounded-full bg-success-soft px-3 py-1 text-label-sm text-success-soft-foreground"
                >
                  Active: {deviceSlug}
                </Badge>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!activeOutletSlug) {
                  notify.error("Create a branch first");
                  return;
                }
                registerDeviceMutation.mutate({
                  outletSlug: activeOutletSlug,
                  name: terminalName,
                  platform: "web",
                });
              }}
              className="space-y-4"
            >
              <SelectField
                label="Branch"
                icon={Store}
                options={outletOptions}
                value={activeOutletSlug}
                onValueChange={setSelectedOutletSlug}
                placeholder="Select a branch"
                required
              />
              <TextField
                label="Terminal Name"
                icon={Laptop}
                value={terminalName}
                onChange={(e) => setTerminalName(e.target.value)}
                placeholder="Front Counter Web"
                required
              />
              <Button
                type="submit"
                disabled={
                  registerDeviceMutation.isPending ||
                  !activeOutletSlug ||
                  !terminalName.trim()
                }
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                {registerDeviceMutation.isPending
                  ? "Registering..."
                  : "Register This Terminal"}
              </Button>
            </form>

            {(devicesQuery.data?.length ?? 0) > 0 && (
              <div className="space-y-2 border-t border-border pt-4">
                <h3 className="text-label-md text-muted-foreground">
                  Registered Terminals
                </h3>
                <ul className="space-y-2">
                  {devicesQuery.data?.map((dev) => (
                    <li
                      key={dev.slug}
                      className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/50 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-label-md text-foreground">
                          {dev.name}
                        </p>
                        <p className="text-body-sm text-muted-foreground">
                          {dev.outlet?.name ?? "Unassigned"} · {dev.platform}
                          {dev.revokedAt ? " · Revoked" : ""}
                        </p>
                      </div>
                      {!dev.revokedAt && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setRevokeDeviceTarget({
                              slug: dev.slug,
                              name: dev.name,
                            })
                          }
                          aria-label={`Revoke ${dev.name}`}
                          className="rounded-full text-destructive-soft-foreground"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* 3. Branch Setup */}
          <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-6 lg:col-span-2">
            <div className="flex items-center gap-2">
              <MapPin className="size-5 text-tertiary-ink" aria-hidden="true" />
              <h2 className="text-title-lg text-foreground">Branches (Outlets)</h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {outletsQuery.data?.map((outlet) => (
                <div
                  key={outlet.slug}
                  className="rounded-md border border-border bg-background p-4"
                >
                  <p className="text-title-md text-foreground">{outlet.name}</p>
                  <p className="text-body-sm text-muted-foreground">
                    {outlet.address || "No address set"}
                  </p>
                  <p className="mt-2 text-label-sm text-muted-foreground tabular-nums">
                    VAT {(outlet.vatRateBp / 100).toFixed(0)}% · Service Charge{" "}
                    {(outlet.serviceChargeBp / 100).toFixed(0)}%
                  </p>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createBranchMutation.mutate({
                  name: branchName,
                  address: branchAddress.trim() || undefined,
                  vatRateBp: Math.round(Number(vatPercent || 0) * 100),
                  serviceChargeBp: Math.round(
                    Number(serviceChargePercent || 0) * 100,
                  ),
                });
              }}
              className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <TextField
                label="New Branch Name"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Jhamsikhel Roastery"
                required
              />
              <TextField
                label="Address"
                value={branchAddress}
                onChange={(e) => setBranchAddress(e.target.value)}
                placeholder="Jhamsikhel, Lalitpur"
              />
              <TextField
                label="VAT (%)"
                type="number"
                value={vatPercent}
                onChange={(e) => setVatPercent(e.target.value)}
              />
              <TextField
                label="Service Charge (%)"
                type="number"
                value={serviceChargePercent}
                onChange={(e) => setServiceChargePercent(e.target.value)}
              />
              <div className="sm:col-span-2 lg:col-span-4">
                <Button
                  type="submit"
                  disabled={createBranchMutation.isPending || !branchName.trim()}
                  className="gap-2 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>
                    {createBranchMutation.isPending
                      ? "Adding Branch..."
                      : "Add Branch"}
                  </span>
                </Button>
              </div>
            </form>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(revokeDeviceTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeDeviceTarget(null);
        }}
        title={`Revoke ${revokeDeviceTarget?.name ?? "terminal"}?`}
        description="This terminal will no longer accept staff PIN sign-ins until re-registered."
        confirmLabel="Revoke Terminal"
        variant="destructive"
        isLoading={revokeDeviceMutation.isPending}
        onConfirm={async () => {
          if (!revokeDeviceTarget) return;
          await revokeDeviceMutation.mutateAsync(revokeDeviceTarget.slug);
        }}
      />
    </AppSidebarLayout>
  );
}

export default SetupPage;
