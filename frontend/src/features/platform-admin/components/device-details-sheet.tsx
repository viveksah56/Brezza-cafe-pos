import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Clock, History, RefreshCw, ShieldAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchAdminDeviceDetails } from "../api/admin-devices.api";
import {
  formatTimestamp,
  getSyncStatusBadgeClass,
} from "../utils/device-formatters";

interface DeviceDetailsSheetProps {
  slug: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestRevoke: (device: {
    slug: string;
    name: string;
    tenantName: string;
  }) => void;
}

export function DeviceDetailsSheet({
  slug,
  open,
  onOpenChange,
  onRequestRevoke,
}: DeviceDetailsSheetProps) {
  const detailsQuery = useQuery({
    queryKey: ["admin-device-details", slug],
    queryFn: () => fetchAdminDeviceDetails(slug!),
    enabled: Boolean(slug && open),
  });

  const d = detailsQuery.data;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full max-w-none overscroll-contain flex-col gap-0 p-0 sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
        <SheetHeader className="border-b border-border px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
            <SheetTitle className="text-title-lg">
              {d?.name ?? "Terminal Details"}
            </SheetTitle>
            {d ? (
              <Badge
                variant="secondary"
                className={`rounded-full px-3 py-0.5 text-label-sm capitalize ${getSyncStatusBadgeClass(d.syncStatus)}`}
              >
                {d.syncStatus}
              </Badge>
            ) : null}
          </div>
          <SheetDescription className="pt-1">
            {d
              ? `${d.tenant.name} · ${d.outlet?.name ?? "Unassigned Branch"} · ${d.platform} v${d.appVersion ?? "—"}`
              : "Terminal diagnostics and sync telemetry"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {detailsQuery.isLoading ? (
            <div className="space-y-4" aria-busy="true">
              <Skeleton className="h-24 w-full rounded-lg" />
              <Skeleton className="h-28 w-full rounded-lg" />
              <Skeleton className="h-32 w-full rounded-lg" />
            </div>
          ) : detailsQuery.isError ? (
            <div className="space-y-4">
              <Alert variant="destructive">
                <AlertTitle>Unable to load terminal details</AlertTitle>
                <AlertDescription>
                  {(detailsQuery.error as Error)?.message ||
                    "Please check your connection and try again."}
                </AlertDescription>
              </Alert>
              <Button
                type="button"
                variant="outline"
                onClick={() => detailsQuery.refetch()}
                className="gap-2 rounded-full"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </div>
          ) : d ? (
            <div className="space-y-6">
              {/* Last Reported Summary */}
              <div className="rounded-lg border border-border bg-muted/50 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-label-sm text-muted-foreground">
                      Pending Orders on Device
                    </p>
                    <p className="mt-1 text-display-lg text-foreground tabular-nums">
                      {d.pendingOrdersCount}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-label-sm text-muted-foreground">
                      Last Reported At
                    </p>
                    <p className="mt-1 text-label-md text-foreground tabular-nums">
                      {formatTimestamp(d.lastReportedAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-label-md text-foreground">
                  <Clock
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>Timestamps</span>
                </div>
                <dl className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 text-body-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Last Seen</dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                      {formatTimestamp(d.lastSeenAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">
                      Last Successful Sync
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                      {formatTimestamp(d.lastSyncAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Last Reported</dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                      {formatTimestamp(d.lastReportedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Revoked At</dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                      {formatTimestamp(d.revokedAt)}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Recent Sync Errors */}
              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-label-md text-foreground">
                  <AlertCircle
                    className="size-4 text-destructive"
                    aria-hidden="true"
                  />
                  <span>
                    Recent Sync Errors ({d.recentSyncErrors.length})
                  </span>
                </div>

                {d.recentSyncErrors.length === 0 ? (
                  <div className="rounded-lg border border-border bg-card p-4 text-body-sm text-muted-foreground">
                    No recent sync errors reported.
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {d.recentSyncErrors.map((err, i) => (
                      <li
                        key={`${err.code}-${i}`}
                        className="rounded-lg border border-border bg-destructive-soft/40 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-label-md text-destructive-soft-foreground">
                            {err.code}
                          </span>
                          <span className="text-body-sm text-muted-foreground tabular-nums">
                            {formatTimestamp(err.at)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-body-sm text-foreground">
                          {err.message}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Audit History */}
              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-label-md text-foreground">
                  <History
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>Audit Trail</span>
                </div>

                {d.auditHistory.length === 0 ? (
                  <div className="rounded-lg border border-border bg-card p-4 text-body-sm text-muted-foreground">
                    No audit events recorded for this terminal yet.
                  </div>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                    {d.auditHistory.map((ev) => (
                      <li key={ev.slug} className="p-4 text-body-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-label-md text-foreground">
                            {ev.action}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {formatTimestamp(ev.createdAt)}
                          </span>
                        </div>
                        {ev.actor ? (
                          <p className="mt-0.5 text-muted-foreground">
                            By {ev.actor.name} ({ev.actor.role})
                          </p>
                        ) : null}
                        {ev.reason ? (
                          <p className="mt-1 text-foreground">
                            Reason: {ev.reason}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          ) : null}
        </div>

        {d && !d.revokedAt ? (
          <div className="border-t border-border bg-card px-6 py-4">
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                onOpenChange(false);
                onRequestRevoke({
                  slug: d.slug,
                  name: d.name,
                  tenantName: d.tenant.name,
                });
              }}
              className="w-full gap-2 rounded-full"
            >
              <ShieldAlert className="size-4" aria-hidden="true" />
              <span>Revoke Lost Terminal</span>
            </Button>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
