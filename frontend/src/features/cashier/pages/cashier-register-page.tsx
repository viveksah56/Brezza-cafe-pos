import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, CreditCard, Lock, RefreshCw, Unlock, Wallet } from "lucide-react";
import { useState } from "react";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/context";
import { formatPaisaToNpr, parseNprInputToPaisaString } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import {
  closeCashierShift,
  fetchCashierRegister,
  openCashierShift,
  recordCashierMovement,
} from "../api/cashier.api";

export default function CashierRegisterPage() {
  const { user, tenant } = useAuth();
  const navGroups = getWorkspaceNavGroups(user?.role, tenant?.capabilities);
  const queryClient = useQueryClient();

  const [openingFloatNpr, setOpeningFloatNpr] = useState("2000");
  const [selectedRegisterId, setSelectedRegisterId] = useState<string>("");
  const [movementType, setMovementType] = useState<"cash_in" | "cash_out">("cash_in");
  const [movementAmountNpr, setMovementAmountNpr] = useState("");
  const [movementReason, setMovementReason] = useState("");
  const [countedCashNpr, setCountedCashNpr] = useState("");

  const registerQuery = useQuery({
    queryKey: ["cashier", "register"],
    queryFn: ({ signal }) => fetchCashierRegister(undefined, signal),
  });

  const refreshCashier = async () => {
    await queryClient.invalidateQueries({ queryKey: ["cashier"] });
  };

  const openMutation = useMutation({
    mutationFn: openCashierShift,
    onSuccess: refreshCashier,
  });

  const movementMutation = useMutation({
    mutationFn: recordCashierMovement,
    onSuccess: async () => {
      setMovementAmountNpr("");
      setMovementReason("");
      await refreshCashier();
    },
  });

  const closeMutation = useMutation({
    mutationFn: closeCashierShift,
    onSuccess: async () => {
      setCountedCashNpr("");
      await refreshCashier();
    },
  });

  const data = registerQuery.data;
  const activeShift = data?.activeShift ?? null;

  const handleOpenShift = () => {
    const floatPaisa = parseNprInputToPaisaString(openingFloatNpr);
    void notify.promise(
      openMutation.mutateAsync({
        ...(data?.outlet?.outletId ? { outletId: data.outlet.outletId } : {}),
        ...(selectedRegisterId ? { registerId: selectedRegisterId } : {}),
        openingFloatPaisa: floatPaisa,
      }),
      {
        loading: "Opening cash shift...",
        success: "Cash shift opened",
        error: (err) =>
          err instanceof Error ? err.message : "Failed to open shift",
      },
    );
  };

  const handleCashMovement = () => {
    if (!activeShift) return;
    const amountPaisa = parseNprInputToPaisaString(movementAmountNpr);
    if (BigInt(amountPaisa) <= 0n || movementReason.trim().length < 2) {
      notify.error("Enter a valid amount and reason (at least 2 characters)");
      return;
    }
    void notify.promise(
      movementMutation.mutateAsync({
        shiftId: activeShift.shiftId,
        type: movementType,
        amountPaisa,
        reason: movementReason.trim(),
      }),
      {
        loading: "Recording cash movement...",
        success: "Cash movement recorded",
        error: (err) =>
          err instanceof Error ? err.message : "Failed to record movement",
      },
    );
  };

  const handleCloseShift = () => {
    if (!activeShift) return;
    const countedCashPaisa = parseNprInputToPaisaString(countedCashNpr);
    void notify.promise(
      closeMutation.mutateAsync({
        shiftId: activeShift.shiftId,
        countedCashPaisa,
      }),
      {
        loading: "Closing cash shift...",
        success: "Cash shift closed and reconciled",
        error: (err) =>
          err instanceof Error ? err.message : "Failed to close shift",
      },
    );
  };

  return (
    <AppSidebarLayout
      navGroups={navGroups}
      badgeLabel={data?.outlet?.name ?? "Cash Register"}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow={
            activeShift
              ? `Active Shift · ${activeShift.slug}`
              : "Cash Register · Closed"
          }
          title="Cash Register & Shift Reconciliation"
          description="Open your shift with an opening float, record authorized cash-in/cash-out movements, and reconcile closing cash."
          actions={
            <Button
              type="button"
              variant="outline"
              onClick={() => void registerQuery.refetch()}
              disabled={registerQuery.isFetching}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          }
        />

        {!activeShift ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Unlock className="h-4 w-4 text-primary" />
                Open New Cash Shift
              </CardTitle>
              <CardDescription>
                Enter your verified opening cash float in NPR to begin counter sales.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <TextField
                label="Opening Float (NPR)"
                value={openingFloatNpr}
                onChange={(e) => setOpeningFloatNpr(e.target.value)}
                placeholder="2000"
              />
              {data && data.registers.length > 0 && (
                <SelectField
                  label="Cash Register"
                  value={selectedRegisterId || data.registers[0]?.registerId || ""}
                  onValueChange={setSelectedRegisterId}
                  options={data.registers.map((r) => ({
                    value: r.registerId,
                    label: r.name,
                  }))}
                />
              )}
              <div className="flex items-end">
                <Button
                  type="button"
                  onClick={handleOpenShift}
                  disabled={openMutation.isPending}
                >
                  Open Shift
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Opening Float"
                value={formatPaisaToNpr(activeShift.openingFloatPaisa)}
                icon={Unlock}
              />
              <StatCard
                label="Cash Sales"
                value={formatPaisaToNpr(activeShift.summary?.cashSalesPaisa ?? "0")}
                icon={CreditCard}
              />
              <StatCard
                label="Cash In / Out"
                value={`+${formatPaisaToNpr(activeShift.summary?.cashInPaisa ?? "0")}`}
                hint={`Out: ${formatPaisaToNpr(activeShift.summary?.cashOutPaisa ?? "0")}`}
                icon={ArrowDownLeft}
              />
              <StatCard
                label="Expected Closing Cash"
                value={formatPaisaToNpr(
                  activeShift.summary?.expectedCashPaisa ??
                    activeShift.openingFloatPaisa,
                )}
                icon={Wallet}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Record Cash In / Cash Out
                  </CardTitle>
                  <CardDescription>
                    Every cash movement updates the register ledger and audit log.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <SelectField
                      label="Movement Type"
                      value={movementType}
                      onValueChange={(v) =>
                        setMovementType(v as "cash_in" | "cash_out")
                      }
                      options={[
                        { value: "cash_in", label: "Cash In (+)" },
                        { value: "cash_out", label: "Cash Out (-)" },
                      ]}
                    />
                    <TextField
                      label="Amount (NPR)"
                      value={movementAmountNpr}
                      onChange={(e) => setMovementAmountNpr(e.target.value)}
                      placeholder="500"
                    />
                  </div>
                  <TextField
                    label="Reason"
                    value={movementReason}
                    onChange={(e) => setMovementReason(e.target.value)}
                    placeholder="Change float or petty cash withdrawal"
                  />
                  <Button
                    type="button"
                    onClick={handleCashMovement}
                    disabled={movementMutation.isPending}
                  >
                    {movementType === "cash_in" ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                    Record {movementType === "cash_in" ? "Cash In" : "Cash Out"}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Lock className="h-4 w-4 text-primary" />
                    Close Shift &amp; Reconcile
                  </CardTitle>
                  <CardDescription>
                    Enter physical counted cash in the drawer to compute variance and close.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <TextField
                    label="Counted Physical Cash (NPR)"
                    value={countedCashNpr}
                    onChange={(e) => setCountedCashNpr(e.target.value)}
                    placeholder="2100"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCloseShift}
                    disabled={closeMutation.isPending}
                  >
                    Close &amp; Reconcile Shift
                  </Button>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Cash Movement Ledger</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data?.movements.map((m) => (
                  <div
                    key={m.movementId}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          status={m.type === "cash_out" ? "warning" : "active"}
                          label={m.type.replace(/_/g, " ")}
                        />
                        <span className="font-medium">{m.reason ?? "—"}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(m.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <span className="font-semibold">
                      {formatPaisaToNpr(m.amountPaisa)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </>
        )}

        {data && data.recentShifts.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Your Closed Shift History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.recentShifts.map((s) => (
                <div
                  key={s.shiftId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm"
                >
                  <div>
                    <div className="font-medium">{s.slug}</div>
                    <div className="text-xs text-muted-foreground">
                      Float {formatPaisaToNpr(s.openingFloatPaisa)} · Expected{" "}
                      {formatPaisaToNpr(s.expectedCashPaisa)} · Counted{" "}
                      {formatPaisaToNpr(s.countedCashPaisa)}
                    </div>
                  </div>
                  <StatusBadge
                    status={s.variancePaisa === "0" ? "active" : "warning"}
                    label={`Variance: ${formatPaisaToNpr(s.variancePaisa)}`}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </AppSidebarLayout>
  );
}
