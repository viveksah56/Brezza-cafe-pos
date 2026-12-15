import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Laptop, ShieldCheck, Smartphone, Tablet, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { notify } from "@/lib/notifications/notification";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { usePagination } from "@/hooks/use-pagination";
import { normalizeClientRole } from "@/lib/rbac";
import {
  exportAccessAuditCsv,
  fetchAccessAuditEvents,
  fetchTenantDevices,
  revokeTenantDevice,
  type TenantDeviceItem,
} from "../api/staff.api";

function getDeviceStatus(device: TenantDeviceItem): {
  status: string;
  label: string;
} {
  if (device.revokedAt) {
    return { status: "revoked", label: "Revoked" };
  }
  if (!device.lastSeenAt) {
    return { status: "offline", label: "Pending Sync" };
  }
  const ageMs = Date.now() - new Date(device.lastSeenAt).getTime();
  if (ageMs <= 15 * 60 * 1000) {
    return { status: "online", label: "Online" };
  }
  return { status: "offline", label: "Offline" };
}

function PlatformIcon({ platform }: { platform: TenantDeviceItem["platform"] }) {
  if (platform === "ios") {
    return <Tablet className="size-4 text-primary-ink" aria-hidden="true" />;
  }
  if (platform === "android") {
    return <Smartphone className="size-4 text-primary-ink" aria-hidden="true" />;
  }
  return <Laptop className="size-4 text-primary-ink" aria-hidden="true" />;
}

export function LoginDeviceAccessLog() {
  const queryClient = useQueryClient();
  const { user, tenant } = useAuth();
  const isOwner = normalizeClientRole(user?.canonicalRole ?? user?.role) === "owner";
  const canViewAudit = tenant?.capabilities?.features?.auditViewer ?? true;
  const canExportAudit = tenant?.capabilities?.features?.auditExport ?? false;

  const [authOnly, setAuthOnly] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<TenantDeviceItem | null>(null);
  const logPagination = usePagination(15);

  const devicesQuery = useQuery({
    queryKey: ["staff-tenant-devices"],
    queryFn: fetchTenantDevices,
  });

  const auditQuery = useQuery({
    queryKey: ["staff-access-audit-events"],
    queryFn: () => fetchAccessAuditEvents(50),
    enabled: canViewAudit,
  });

  const revokeMutation = useMutation({
    mutationFn: revokeTenantDevice,
    onSuccess: () => {
      notify.success("Device access revoked");
      setRevokeTarget(null);
      queryClient.invalidateQueries({ queryKey: ["staff-tenant-devices"] });
      queryClient.invalidateQueries({ queryKey: ["staff-access-audit-events"] });
    },
    onError: (err) => notify.error(err.message || "Failed to revoke device"),
  });

  const exportMutation = useMutation({
    mutationFn: exportAccessAuditCsv,
    onSuccess: (csvText) => {
      const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `brezza-security-audit-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      notify.success("Audit CSV exported");
    },
    onError: (err) => notify.error(err.message || "Failed to export audit CSV"),
  });

  const devices = devicesQuery.data ?? [];
  const allEvents = useMemo(
    () => auditQuery.data?.items ?? [],
    [auditQuery.data?.items],
  );

  const visibleEvents = useMemo(() => {
    if (!authOnly) return allEvents;
    return allEvents.filter(
      (ev) =>
        ev.action.startsWith("auth.") ||
        ev.action.startsWith("staff.") ||
        ev.action.startsWith("device.") ||
        ev.action.includes("pin"),
    );
  }, [allEvents, authOnly]);

  return (
    <div className="space-y-5">
      {/* Paired POS Terminals */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-title-lg text-foreground">
            {devices.length} Paired POS Terminals
          </h2>
          <Badge variant="outline" className="rounded-full">
            Device Lifecycle &amp; Revocation
          </Badge>
        </div>

        {devicesQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
        ) : devices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
            No POS terminals registered yet. Register devices from Café &amp; Branch Setup.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {devices.map((device) => {
              const st = getDeviceStatus(device);
              return (
                <div
                  key={device.slug}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft">
                        <PlatformIcon platform={device.platform} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {device.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground capitalize">
                          {device.platform} · {device.outlet?.name ?? "All Outlets"}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={st.status} label={st.label} />
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                    <span className="text-muted-foreground">
                      {device.lastSeenAt
                        ? `Synced ${new Date(device.lastSeenAt).toLocaleString()}`
                        : "Never synced"}
                    </span>
                    {isOwner && !device.revokedAt ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setRevokeTarget(device)}
                        className="gap-1 text-destructive-ink hover:bg-destructive-soft"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        <span>Revoke Device</span>
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Immutable Access & PIN Security Log */}
      <section className="space-y-3">
        <Alert className="border-border bg-card">
          <ShieldCheck className="size-4 text-primary-ink" />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <AlertTitle className="text-foreground">
                Immutable Access &amp; PIN Security Log
              </AlertTitle>
              <AlertDescription className="text-muted-foreground">
                PIN values are never recorded in security logs — only actor,
                terminal, event type, and timestamp.
              </AlertDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAuthOnly((v) => !v)}
                className={`min-h-8 rounded-full px-3 text-label-sm font-medium transition-colors ${
                  authOnly
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-muted/50 text-foreground hover:bg-muted"
                }`}
              >
                Auth &amp; PIN Events Only
              </button>
              {canExportAudit ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={exportMutation.isPending}
                  onClick={() => exportMutation.mutate()}
                  className="gap-1.5 rounded-full"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>
                    {exportMutation.isPending ? "Exporting..." : "Export Audit CSV"}
                  </span>
                </Button>
              ) : null}
            </div>
          </div>
        </Alert>

        {!canViewAudit ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Full Audit Log Viewer is available on Growth and Pro plans.
          </div>
        ) : (
          <DataTable
            data={visibleEvents}
            columns={
              [
                {
                  accessorKey: "createdAt",
                  header: "Timestamp",
                  cell: ({ row }) => (
                    <span className="whitespace-nowrap text-xs text-muted-foreground">
                      {new Date(row.original.createdAt).toLocaleString()}
                    </span>
                  ),
                },
                {
                  id: "actor",
                  header: "Staff Member",
                  cell: ({ row }) => (
                    <div>
                      <div className="font-medium text-foreground">
                        {row.original.actor?.name ?? "System"}
                      </div>
                      {row.original.actor?.role ? (
                        <div className="text-xs text-muted-foreground capitalize">
                          ({row.original.actor.role.replaceAll("_", " ")})
                        </div>
                      ) : null}
                    </div>
                  ),
                },
                {
                  accessorKey: "action",
                  header: "Event Type",
                  cell: ({ row }) => (
                    <code className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
                      {row.original.action}
                    </code>
                  ),
                },
                {
                  accessorKey: "severity",
                  header: "Severity",
                  cell: ({ row }) => (
                    <StatusBadge
                      status={row.original.severity}
                      label={row.original.severity}
                    />
                  ),
                },
                {
                  id: "reason",
                  header: "Notes / Reason",
                  cell: ({ row }) => (
                    <span className="text-xs text-muted-foreground">
                      {row.original.reason ??
                        (row.original.entitySlug
                          ? `${row.original.entity}: ${row.original.entitySlug}`
                          : row.original.entity)}
                    </span>
                  ),
                },
              ] satisfies ColumnDef<(typeof visibleEvents)[number]>[]
            }
            getRowId={(ev) => ev.slug}
            pagination={logPagination.pagination}
            onPaginationChange={logPagination.setPagination}
            rowCount={visibleEvents.length}
            isLoading={auditQuery.isLoading}
            emptyMessage="No matching security or access events recorded yet."
            caption="Login & Device Access Log"
          />
        )}
      </section>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title={`Revoke ${revokeTarget?.name ?? "device"}?`}
        description="This terminal will immediately lose POS PIN login and sync access until re-enrolled."
        confirmLabel="Revoke Device"
        variant="destructive"
        isLoading={revokeMutation.isPending}
        onConfirm={async () => {
          if (!revokeTarget) return;
          await revokeMutation.mutateAsync(revokeTarget.slug);
        }}
      />
    </div>
  );
}
