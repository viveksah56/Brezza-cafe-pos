import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Mail,
  Plus,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TextField } from "@/components/shared/form/text-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context";
import {
  addCafeBranch,
  fetchAdminCafeDetail,
  resendCafeInvite,
} from "../api/admin-ops.api";
import { formatTimestamp } from "../utils/device-formatters";

export function CafeDetailPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const [branchName, setBranchName] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [resendConfirmOpen, setResendConfirmOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ["admin-cafe-detail", slug],
    queryFn: () => fetchAdminCafeDetail(slug),
    enabled: Boolean(isAuthenticated && slug),
  });

  const addBranchMutation = useMutation({
    mutationFn: (payload: { name: string; address?: string }) =>
      addCafeBranch(slug, payload),
    onSuccess: (created) => {
      notify.success(`Branch "${created.name}" added`);
      setBranchName("");
      setBranchAddress("");
      queryClient.invalidateQueries({ queryKey: ["admin-cafe-detail", slug] });
      queryClient.invalidateQueries({ queryKey: ["admin-cafes"] });
    },
    onError: (err) => notify.error(err.message || "Failed to add branch"),
  });

  const resendMutation = useMutation({
    mutationFn: () => resendCafeInvite(slug),
    onSuccess: (res) => {
      notify.success(`Owner invitation resent to ${res.sentTo}`);
      queryClient.invalidateQueries({ queryKey: ["admin-cafe-detail", slug] });
    },
    onError: (err) => notify.error(err.message || "Failed to resend invite"),
  });

  const cafe = detailQuery.data;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Platform Operations"
    >
      <div className="space-y-6">
        {detailQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
        ) : detailQuery.isError || !cafe ? (
          <Alert variant="destructive">
            <AlertTitle>Unable to load café details</AlertTitle>
            <AlertDescription>
              {(detailQuery.error as Error)?.message || "Café not found."}
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-headline-lg text-foreground">
                    {cafe.name}
                  </h1>
                  <Badge
                    variant="secondary"
                    className="rounded-full bg-primary-soft text-primary-ink capitalize"
                  >
                    {cafe.planId} · {cafe.status.replace("_", " ")}
                  </Badge>
                </div>
                <p className="text-body-md text-muted-foreground">
                  {cafe.panVatNo ? `PAN/VAT: ${cafe.panVatNo} · ` : ""}
                  Onboarded {formatTimestamp(cafe.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link to="/admin/cafes">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 rounded-full bg-background"
                  >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    <span>All Cafés</span>
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={resendMutation.isPending}
                  onClick={() => setResendConfirmOpen(true)}
                  className="gap-1.5 rounded-full bg-background"
                >
                  <Mail className="size-4" aria-hidden="true" />
                  <span>Resend Owner Invite</span>
                </Button>
              </div>
            </div>

            <Tabs defaultValue="overview" className="space-y-4">
              <TabsList className="flex flex-wrap">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="branches">
                  Branches ({cafe.outlets.length})
                </TabsTrigger>
                <TabsTrigger value="devices">
                  Devices ({cafe.devices.length})
                </TabsTrigger>
                <TabsTrigger value="billing">
                  Billing ({cafe.payments.length})
                </TabsTrigger>
                <TabsTrigger value="activity">
                  Activity ({cafe.activity.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <section className="space-y-3 rounded-lg border border-border bg-card p-5">
                    <h2 className="text-title-lg text-foreground">
                      Ownership &amp; Subscription
                    </h2>
                    <dl className="grid grid-cols-1 gap-3 text-body-md sm:grid-cols-2">
                      <div>
                        <dt className="text-body-sm text-muted-foreground">
                          Owner
                        </dt>
                        <dd className="text-foreground">
                          {cafe.owner?.name ?? "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-body-sm text-muted-foreground">
                          Invitation Status
                        </dt>
                        <dd>
                          <Badge
                            variant="secondary"
                            className={`rounded-full ${
                              cafe.owner?.invitationStatus === "Accepted"
                                ? "bg-success-soft text-success-soft-foreground"
                                : "bg-warning-soft text-warning-soft-foreground"
                            }`}
                          >
                            {cafe.owner?.invitationStatus ?? "Pending"}
                          </Badge>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-body-sm text-muted-foreground">
                          Owner Email
                        </dt>
                        <dd className="text-foreground">
                          {cafe.owner?.email ?? "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-body-sm text-muted-foreground">
                          Next Renewal / Trial End
                        </dt>
                        <dd className="text-foreground tabular-nums">
                          {formatTimestamp(
                            cafe.subscriptionEndsAt ?? cafe.trialEndsAt,
                          )}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section className="space-y-3 rounded-lg border border-border bg-card p-5">
                    <h2 className="text-title-lg text-foreground">
                      Onboarding Progress
                    </h2>
                    <ul className="space-y-2.5">
                      {[
                        {
                          label: "Café account created",
                          done: cafe.onboarding.accountCreated,
                        },
                        {
                          label: "First authorized branch added",
                          done: cafe.onboarding.branchAdded,
                        },
                        {
                          label: "Owner invitation accepted",
                          done: cafe.onboarding.ownerAccepted,
                        },
                        {
                          label: "POS terminal registered",
                          done: cafe.onboarding.terminalRegistered,
                        },
                      ].map((step) => (
                        <li
                          key={step.label}
                          className="flex items-center gap-2.5 text-body-md"
                        >
                          {step.done ? (
                            <CheckCircle2
                              className="size-4 shrink-0 text-success-ink"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                          <span className="text-foreground">{step.label}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              </TabsContent>

              <TabsContent value="branches" className="space-y-4">
                <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {cafe.outlets.map((o) => (
                    <div
                      key={o.slug}
                      className="rounded-lg border border-border bg-card p-4"
                    >
                      <p className="text-title-md text-foreground">{o.name}</p>
                      <p className="text-body-sm text-muted-foreground">
                        {o.address || "No address"}
                      </p>
                      <p className="mt-2 text-label-sm text-muted-foreground tabular-nums">
                        VAT {(o.vatRateBp / 100).toFixed(0)}% · Service{" "}
                        {(o.serviceChargeBp / 100).toFixed(0)}%
                      </p>
                    </div>
                  ))}
                </section>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addBranchMutation.mutate({
                      name: branchName.trim(),
                      address: branchAddress.trim() || undefined,
                    });
                  }}
                  className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-3"
                >
                  <TextField
                    label="Add Authorized Branch"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    placeholder="Patan Durbar Branch"
                    required
                  />
                  <TextField
                    label="Address"
                    value={branchAddress}
                    onChange={(e) => setBranchAddress(e.target.value)}
                    placeholder="Lalitpur"
                  />
                  <div className="flex items-end">
                    <Button
                      type="submit"
                      disabled={
                        branchName.trim().length < 2 ||
                        addBranchMutation.isPending
                      }
                      className="gap-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Add Branch</span>
                    </Button>
                  </div>
                </form>
              </TabsContent>

              <TabsContent value="devices">
                <section className="rounded-lg border border-border bg-card">
                  {cafe.devices.length === 0 ? (
                    <p className="p-6 text-body-md text-muted-foreground">
                      No terminals registered yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {cafe.devices.map((d) => (
                        <li
                          key={d.slug}
                          className="flex flex-wrap items-center justify-between gap-3 p-4"
                        >
                          <div>
                            <p className="text-title-md text-foreground">
                              {d.name}
                            </p>
                            <p className="text-body-sm text-muted-foreground">
                              {d.outlet?.name ?? "Unassigned"} · {d.platform}{" "}
                              {d.appVersion ? `v${d.appVersion}` : ""}
                            </p>
                          </div>
                          <div className="text-right text-body-sm text-muted-foreground tabular-nums">
                            <p>Pending: {d.pendingOrdersCount}</p>
                            <p>Last sync: {formatTimestamp(d.lastSyncAt)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </TabsContent>

              <TabsContent value="billing">
                <section className="rounded-lg border border-border bg-card">
                  {cafe.payments.length === 0 ? (
                    <p className="p-6 text-body-md text-muted-foreground">
                      No subscription payments recorded yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {cafe.payments.map((p) => (
                        <li
                          key={p.slug}
                          className="flex flex-wrap items-center justify-between gap-3 p-4"
                        >
                          <div>
                            <p className="text-title-md text-foreground tabular-nums">
                              NPR {p.amountNpr.toLocaleString()} ({p.planId})
                            </p>
                            <p className="text-body-sm text-muted-foreground">
                              {p.paymentMethod.replace("_", " ")}
                              {p.referenceNo ? ` · Ref: ${p.referenceNo}` : ""}
                            </p>
                          </div>
                          <span className="text-body-sm text-muted-foreground tabular-nums">
                            Valid until {formatTimestamp(p.periodEnd)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </TabsContent>

              <TabsContent value="activity">
                <section className="rounded-lg border border-border bg-card">
                  <ul className="divide-y divide-border">
                    {cafe.activity.map((a) => (
                      <li
                        key={a.slug}
                        className="flex flex-wrap items-center justify-between gap-3 p-4"
                      >
                        <div>
                          <p className="text-label-md text-foreground">
                            {a.action}
                          </p>
                          <p className="text-body-sm text-muted-foreground">
                            {a.actor ? a.actor.name : "System"}
                            {a.reason ? ` — ${a.reason}` : ""}
                          </p>
                        </div>
                        <span className="text-body-sm text-muted-foreground tabular-nums">
                          {formatTimestamp(a.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>

      <ConfirmDialog
        open={resendConfirmOpen}
        onOpenChange={setResendConfirmOpen}
        title="Resend owner invitation?"
        description={`Send a fresh onboarding invitation to ${cafe?.owner?.email ?? "the café owner"} and log the action in Audit.`}
        confirmLabel="Resend Invite"
        isLoading={resendMutation.isPending}
        onConfirm={async () => {
          await resendMutation.mutateAsync();
        }}
      />
    </AppSidebarLayout>
  );
}

export default CafeDetailPage;
