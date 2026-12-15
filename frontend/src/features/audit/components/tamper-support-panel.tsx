import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { notify } from "@/lib/notifications/notification";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TextField } from "@/components/shared/form/text-field";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { ApiError } from "@/lib/api/api-error";
import {
  createTenantSupportGrant,
  fetchTenantSupportGrants,
  revokeTenantSupportGrant,
  verifyAuditChain,
  type TenantSupportGrant,
} from "../api/audit.api";

const DURATION_OPTIONS = [
  { minutes: 15, label: "15 Min" },
  { minutes: 30, label: "30 Min" },
  { minutes: 120, label: "2 Hours" },
] as const;

function shortenHash(hash: string | null | undefined) {
  if (!hash) return "—";
  if (hash.length <= 16) return hash;
  return `${hash.slice(0, 8)}...${hash.slice(-8)}`;
}

function formatCheckpointHour(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function formatCountdown(expiresAtIso: string, nowMs: number) {
  const diffSec = Math.max(
    0,
    Math.floor((new Date(expiresAtIso).getTime() - nowMs) / 1000),
  );
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getGrantStatus(grant: TenantSupportGrant, nowMs: number) {
  if (grant.revokedAt) {
    return { status: "revoked", label: "Revoked Early" };
  }
  if (new Date(grant.expiresAt).getTime() <= nowMs) {
    return { status: "expired", label: "Expired" };
  }
  return { status: "active", label: "Active" };
}

export function TamperSupportPanel() {
  const queryClient = useQueryClient();
  const { user, tenant } = useAuth();
  const capabilities = tenant?.capabilities;
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [scope, setScope] = useState<"read_only" | "diagnostics">("read_only");
  const [maskPii, setMaskPii] = useState(true);
  const [reason, setReason] = useState("");
  const [ticketRef, setTicketRef] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<TenantSupportGrant | null>(
    null,
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  const tamperAllowed = capabilities?.features.tamperVerify ?? true;

  const verifyQuery = useQuery({
    queryKey: ["audit", "verify", tenant?.slug],
    queryFn: verifyAuditChain,
    enabled: tamperAllowed,
    retry: false,
  });

  const grantsQuery = useQuery({
    queryKey: ["subscriptions", "support-grants", tenant?.slug],
    queryFn: fetchTenantSupportGrants,
  });

  const activeGrant = useMemo(() => {
    const list = grantsQuery.data ?? [];
    return (
      list.find(
        (g) => !g.revokedAt && new Date(g.expiresAt).getTime() > nowMs,
      ) ?? null
    );
  }, [grantsQuery.data, nowMs]);

  useEffect(() => {
    if (!activeGrant) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeGrant]);

  const verifyMutation = useMutation({
    mutationFn: verifyAuditChain,
    onSuccess: (data) => {
      queryClient.setQueryData(["audit", "verify", tenant?.slug], data);
      if (data.valid) {
        notify.success(
          `Hash chain verified across ${data.checkedCount.toLocaleString()} sealed events.`,
        );
      } else {
        notify.error(
          `Broken link detected at event ${data.firstBrokenSlug ?? "unknown"}.`,
        );
      }
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Unable to run hash-chain verification.";
      notify.error(msg);
    },
  });

  const createGrantMutation = useMutation({
    mutationFn: () =>
      createTenantSupportGrant({
        scope,
        durationMinutes,
        reason: reason.trim(),
        ticketRef: ticketRef.trim() || undefined,
      }),
    onSuccess: () => {
      notify.success(
        `Temporary ${durationMinutes}-minute support token granted.`,
      );
      setReason("");
      setTicketRef("");
      setNowMs(Date.now());
      void queryClient.invalidateQueries({
        queryKey: ["subscriptions", "support-grants"],
      });
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Failed to grant temporary support access.";
      notify.error(msg);
    },
  });

  const revokeGrantMutation = useMutation({
    mutationFn: (grantId: string) => revokeTenantSupportGrant(grantId),
    onSuccess: () => {
      notify.success("Support access revoked immediately.");
      setRevokeTarget(null);
      setNowMs(Date.now());
      void queryClient.invalidateQueries({
        queryKey: ["subscriptions", "support-grants"],
      });
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError ? err.message : "Failed to revoke support access.";
      notify.error(msg);
    },
  });

  const handleCopyRootHash = async () => {
    const hash = verifyQuery.data?.latestHash;
    if (!hash) {
      notify.info("No sealed hash available yet.");
      return;
    }
    try {
      await navigator.clipboard.writeText(hash);
      notify.success("Root SHA-256 hash copied to clipboard.");
    } catch {
      notify.error("Clipboard access denied.");
    }
  };

  const handleDownloadProof = () => {
    if (!verifyQuery.data) {
      notify.info("Run hash-chain verification first to generate a proof.");
      return;
    }
    const payload = {
      tenantSlug: tenant?.slug ?? null,
      tenantName: tenant?.name ?? null,
      exportedBy: user?.email ?? user?.name ?? null,
      ...verifyQuery.data,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tamper-proof-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify.success("Tamper verification proof downloaded.");
  };

  const verifyData = verifyQuery.data;
  const recentGrants = (grantsQuery.data ?? []).slice(0, 6);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Hash-Chain Tamper Verification */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-6 lg:col-span-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Hash-Chain Tamper Verification
            </h2>
            <p className="text-sm text-muted-foreground">
              Every audit event links to the previous SHA-256 hash.
            </p>
          </div>
          {verifyQuery.isLoading ? (
            <Skeleton className="h-6 w-24 rounded-full" />
          ) : verifyData?.valid ? (
            <Badge className="border border-success-soft-foreground/25 bg-success-soft text-success-soft-foreground">
              <CheckCircle2 className="mr-1 size-3.5" aria-hidden="true" />
              Verified
            </Badge>
          ) : verifyData && !verifyData.valid ? (
            <Badge className="border border-destructive-soft-foreground/25 bg-destructive-soft text-destructive-soft-foreground">
              <XCircle className="mr-1 size-3.5" aria-hidden="true" />
              Broken Link
            </Badge>
          ) : (
            <Badge variant="outline">Not Verified</Badge>
          )}
        </div>

        {!tamperAllowed ? (
          <Alert>
            <Lock className="size-4" />
            <AlertTitle>Plan upgrade required</AlertTitle>
            <AlertDescription>
              Cryptographic hash-chain verification is available on the Pro /
              Enterprise plan.
            </AlertDescription>
          </Alert>
        ) : verifyQuery.error ? (
          <Alert variant="destructive">
            <ShieldAlert className="size-4" />
            <AlertTitle>Verification unavailable</AlertTitle>
            <AlertDescription>
              {verifyQuery.error instanceof ApiError
                ? verifyQuery.error.message
                : "Could not verify the audit hash chain."}
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <div className="divide-y divide-border rounded-lg border border-border bg-muted/20">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span className="text-sm text-muted-foreground">
                  Current Root Hash
                </span>
                <div className="flex min-w-0 max-w-full items-center gap-2">
                  <code className="break-all font-mono text-xs font-semibold text-foreground">
                    {shortenHash(verifyData?.latestHash)}
                  </code>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs"
                    onClick={handleCopyRootHash}
                    disabled={!verifyData?.latestHash}
                  >
                    <Copy className="mr-1 size-3.5" aria-hidden="true" />
                    Copy
                  </Button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm text-muted-foreground">
                  Sealed Event Range
                </span>
                <span className="font-mono text-xs font-semibold text-foreground">
                  {verifyData?.checkedCount
                    ? `#${verifyData.firstAuditId ?? "1"} — #${verifyData.lastAuditId ?? verifyData.checkedCount} (${verifyData.checkedCount.toLocaleString()} events)`
                    : "0 events"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm text-muted-foreground">
                  Last Verification Run
                </span>
                <span className="text-xs font-medium text-foreground">
                  {verifyData?.verifiedAt
                    ? formatCheckpointHour(verifyData.verifiedAt)
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm text-muted-foreground">
                  Broken Links Detected
                </span>
                <span
                  className={
                    verifyData?.firstBrokenSlug
                      ? "font-mono text-xs font-semibold text-destructive-soft-foreground"
                      : "font-mono text-xs font-semibold text-success-soft-foreground"
                  }
                >
                  {verifyData?.firstBrokenSlug ? `1 (${verifyData.firstBrokenSlug})` : "0"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                className="h-auto min-h-[44px] flex-1 whitespace-normal px-4 py-2.5 text-center"
                onClick={() => verifyMutation.mutate()}
                disabled={verifyMutation.isPending}
              >
                <ShieldCheck className="mr-2 size-4" aria-hidden="true" />
                {verifyMutation.isPending
                  ? "Verifying Chain..."
                  : "Run Full Chain Verification Now"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px]"
                onClick={handleDownloadProof}
                disabled={!verifyData}
              >
                <Download className="mr-2 size-4" aria-hidden="true" />
                Download Proof (.JSON)
              </Button>
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">
                  Recent Sealed Checkpoints
                </h3>
                <span className="text-xs text-muted-foreground">
                  Auto-sealed hourly
                </span>
              </div>
              {verifyQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-14 w-full rounded-lg" />
                  <Skeleton className="h-14 w-full rounded-lg" />
                </div>
              ) : (verifyData?.checkpoints?.length ?? 0) === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  No sealed checkpoints recorded yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {verifyData?.checkpoints.map((cp) => (
                    <div
                      key={cp.label}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">
                          {formatCheckpointHour(cp.label)} · #{cp.firstId}–#
                          {cp.lastId}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {cp.count} events · Hash {shortenHash(cp.tailHash)}
                        </p>
                      </div>
                      <Badge className="shrink-0 border border-success-soft-foreground/25 bg-success-soft text-success-soft-foreground">
                        Sealed
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      {/* Right Column: Platform Support Access */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-6 lg:col-span-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Platform Support Access
            </h2>
            <p className="text-sm text-muted-foreground">
              Time-boxed, owner-approved troubleshooting sessions.
            </p>
          </div>
          {activeGrant ? (
            <StatusBadge status="active" label="Session Active" />
          ) : (
            <Badge variant="outline">No Active Session</Badge>
          )}
        </div>

        {activeGrant ? (
          <div className="space-y-3 rounded-xl border border-warning-soft-foreground/25 bg-warning-soft/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound
                  className="size-4 text-warning-soft-foreground"
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold text-foreground">
                  Temporary Support Token Active
                </span>
              </div>
              <span className="font-mono text-sm font-bold text-warning-soft-foreground">
                Expires in {formatCountdown(activeGrant.expiresAt, nowMs)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <code className="rounded bg-background px-2 py-0.5 font-mono font-semibold text-foreground">
                {activeGrant.ticketRef || activeGrant.grantId.slice(0, 12).toUpperCase()}
              </code>
              <span>·</span>
              <span>
                {activeGrant.scope === "read_only"
                  ? "Read-Only"
                  : "Diagnostics"}
              </span>
              <span>·</span>
              <span>{activeGrant.reason}</span>
            </div>
            <Button
              type="button"
              variant="destructive"
              className="h-auto min-h-[44px] w-full whitespace-normal px-4 py-2.5 text-center"
              onClick={() => setRevokeTarget(activeGrant)}
              disabled={revokeGrantMutation.isPending}
            >
              <XCircle className="mr-2 size-4" aria-hidden="true" />
              Revoke Support Access Immediately
            </Button>
          </div>
        ) : (
          <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Access Duration
              </span>
              <div className="grid grid-cols-3 gap-2">
                {DURATION_OPTIONS.map((opt) => {
                  const selected = durationMinutes === opt.minutes;
                  return (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => setDurationMinutes(opt.minutes)}
                      className={`min-h-[44px] rounded-lg border text-sm font-medium transition-colors ${
                        selected
                          ? "border-primary-ink/35 bg-primary-soft text-primary-ink"
                          : "border-border bg-background text-foreground hover:bg-muted"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Permitted Scope
              </span>
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 text-sm">
                  <input
                    type="radio"
                    name="support-scope"
                    checked={scope === "read_only"}
                    onChange={() => setScope("read_only")}
                    className="size-4 accent-primary"
                  />
                  <span className="text-foreground">
                    Read-only diagnostics, sync logs & printer status
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 text-sm">
                  <input
                    type="radio"
                    name="support-scope"
                    checked={scope === "diagnostics"}
                    onChange={() => setScope("diagnostics")}
                    className="size-4 accent-primary"
                  />
                  <span className="text-foreground">
                    Extended diagnostics & gateway webhook inspection
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={maskPii}
                    onChange={(e) => setMaskPii(e.target.checked)}
                    className="size-4 accent-primary"
                  />
                  <span className="text-foreground">
                    Mask customer phone numbers & Udharo balances (PII)
                  </span>
                </label>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Support Ticket Ref (optional)"
                value={ticketRef}
                onChange={(e) => setTicketRef(e.target.value)}
                placeholder="SUP-8492-KTM"
              />
              <TextField
                label="Support Reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Thermal printer setup on Counter 1"
              />
            </div>

            <Button
              type="button"
              className="h-auto min-h-[44px] w-full whitespace-normal px-4 py-2.5 text-center"
              disabled={
                reason.trim().length < 5 || createGrantMutation.isPending
              }
              onClick={() => createGrantMutation.mutate()}
            >
              <KeyRound className="mr-2 size-4" aria-hidden="true" />
              {createGrantMutation.isPending
                ? "Granting Support Token..."
                : `Grant Temporary ${
                    DURATION_OPTIONS.find((d) => d.minutes === durationMinutes)
                      ?.label ?? `${durationMinutes}m`
                  } Support Token`}
            </Button>
          </div>
        )}

        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              Recent Support Sessions
            </h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-xs"
              onClick={() =>
                void queryClient.invalidateQueries({
                  queryKey: ["subscriptions", "support-grants"],
                })
              }
            >
              <RefreshCw className="mr-1 size-3.5" aria-hidden="true" />
              Refresh
            </Button>
          </div>

          {grantsQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          ) : recentGrants.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
              No temporary support sessions have been granted for this café.
            </div>
          ) : (
            <div className="space-y-2">
              {recentGrants.map((grant) => {
                const badge = getGrantStatus(grant, nowMs);
                return (
                  <div
                    key={grant.grantId}
                    className="rounded-lg border border-border bg-background px-3.5 py-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {grant.ticketRef
                          ? `Ticket ${grant.ticketRef}`
                          : `Grant ${grant.grantId.slice(0, 8)}`}
                        {" · "}
                        {grant.scope === "read_only"
                          ? "Read-Only"
                          : "Diagnostics"}
                      </span>
                      <StatusBadge
                        status={badge.status}
                        label={badge.label}
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatCheckpointHour(grant.createdAt)} · Reason: “
                      {grant.reason}”
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title="Revoke Support Access Immediately?"
        description="The active platform support token will be invalidated at once and recorded in the immutable audit log."
        confirmLabel="Revoke Access"
        variant="destructive"
        isLoading={revokeGrantMutation.isPending}
        onConfirm={() => {
          if (revokeTarget) {
            revokeGrantMutation.mutate(revokeTarget.grantId);
          }
        }}
      />
    </div>
  );
}
