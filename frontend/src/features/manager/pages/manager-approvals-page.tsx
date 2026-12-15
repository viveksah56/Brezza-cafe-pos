import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, RefreshCw, ShieldAlert, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { PageHeader } from "@/components/shared/saas/page-header";
import { AppTabs } from "@/components/shared/saas/app-tabs";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context";
import { ExpenseStatus, PurchaseOrderStatus } from "@/lib/enums/domain.enum";
import { usePagination } from "@/hooks/use-pagination";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import {
  decideManagerApproval,
  fetchManagerApprovals,
  type ManagerApprovalItem,
} from "../api/manager.api";

type ApprovalTab = "pending" | "discrepancies" | "history";

export default function ManagerApprovalsPage() {
  const { user, tenant } = useAuth();
  const navGroups = getWorkspaceNavGroups(user?.role, tenant?.capabilities);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<ApprovalTab>("pending");
  const { pagination, setPagination } = usePagination(20);

  const statusParam = activeTab === "history" ? "history" : "pending";

  const approvalsQuery = useQuery({
    queryKey: ["manager", "approvals", statusParam],
    queryFn: ({ signal }) => fetchManagerApprovals({ status: statusParam }, signal),
  });

  const decisionMutation = useMutation({
    mutationFn: decideManagerApproval,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["manager"] });
    },
  });

  const handleDecision = useCallback(
    (item: ManagerApprovalItem, decision: "approve" | "reject") => {
      void notify.promise(
        decisionMutation.mutateAsync({
          type: item.approvalType,
          id: item.id,
          decision,
          reason: `Manager ${decision} via Approval Centre`,
        }),
        {
          loading: `${decision === "approve" ? "Approving" : "Rejecting"} ${item.reference}...`,
          success: `${item.reference} ${decision}d`,
          error: (err) =>
            err instanceof Error ? err.message : "Approval action failed",
        },
      );
    },
    [decisionMutation],
  );

  const columns = useMemo<ColumnDef<ManagerApprovalItem>[]>(
    () => [
      {
        id: "reference",
        header: "Reference",
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.reference}</div>
            <div className="text-xs text-muted-foreground">{row.original.title}</div>
          </div>
        ),
      },
      {
        id: "type",
        header: "Type",
        cell: ({ row }) => (
          <StatusBadge
            status="info"
            label={row.original.approvalType === "expense" ? "Expense" : "Purchase Order"}
          />
        ),
      },
      {
        id: "outlet",
        header: "Outlet",
        cell: ({ row }) => (
          <div>
            <div className="text-sm">{row.original.outletName}</div>
            <div className="text-xs text-muted-foreground">{row.original.requestedBy}</div>
          </div>
        ),
      },
      {
        id: "amount",
        header: "Amount",
        cell: ({ row }) => (
          <span className="font-semibold">{formatPaisaToNpr(row.original.amountPaisa)}</span>
        ),
      },
      {
        id: "status",
        header: "Status / Policy",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge
              status={
                row.original.status === ExpenseStatus.APPROVED ||
                row.original.status === ExpenseStatus.PAID ||
                row.original.status === PurchaseOrderStatus.RECEIVED
                  ? "accepted"
                  : row.original.status === ExpenseStatus.REJECTED ||
                      row.original.status === PurchaseOrderStatus.CANCELLED
                    ? "cancelled"
                    : "pending"
              }
              label={row.original.status}
            />
            {row.original.requiresOwnerEscalation && (
              <StatusBadge status="critical" label="Exceeds Limit · Escalate" />
            )}
            {row.original.selfCreated && row.original.status === "draft" && (
              <StatusBadge status="warning" label="Self-Created" />
            )}
          </div>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) =>
          row.original.status === "draft" ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                disabled={!row.original.canApprove || decisionMutation.isPending}
                onClick={() => handleDecision(row.original, "approve")}
              >
                <Check className="h-4 w-4" />
                Approve
              </Button>
              {row.original.approvalType === "expense" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={decisionMutation.isPending}
                  onClick={() => handleDecision(row.original, "reject")}
                >
                  <X className="h-4 w-4" />
                  Reject
                </Button>
              )}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">Completed</span>
          ),
      },
    ],
    [decisionMutation.isPending, handleDecision],
  );

  const data = approvalsQuery.data;

  return (
    <AppSidebarLayout
      navGroups={navGroups}
      badgeLabel={tenant?.name ?? "Approval Centre"}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Manager Governance · Approval Centre"
          title="Operational Approval Centre"
          description="Review pending expenses, purchase orders, and shift cash variances within your delegated limits."
          actions={
            <Button
              type="button"
              variant="outline"
              onClick={() => void approvalsQuery.refetch()}
              disabled={approvalsQuery.isFetching}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          }
        />

        {data?.limitsPaisa && (data.limitsPaisa.expense || data.limitsPaisa.purchaseOrder) && (
          <Card>
            <CardContent className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <ShieldAlert className="h-4 w-4 text-primary" />
              <span className="font-medium">Delegated Manager Limits:</span>
              {data.limitsPaisa.expense && (
                <span>
                  Expenses up to {formatPaisaToNpr(data.limitsPaisa.expense)}
                </span>
              )}
              {data.limitsPaisa.purchaseOrder && (
                <span>
                  · Purchase Orders up to{" "}
                  {formatPaisaToNpr(data.limitsPaisa.purchaseOrder)}
                </span>
              )}
              <span className="text-muted-foreground">
                · Self-created or over-limit requests require Owner approval.
              </span>
            </CardContent>
          </Card>
        )}

        <AppTabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as ApprovalTab)}
          items={[
            {
              value: "pending",
              label: "Pending Review",
              content: (
                <DataTable
                  columns={columns}
                  data={data?.items ?? []}
                  getRowId={(row) => `${row.approvalType}-${row.id}`}
                  pagination={pagination}
                  onPaginationChange={setPagination}
                  rowCount={data?.items?.length ?? 0}
                  caption="Pending operational approvals"
                  isLoading={approvalsQuery.isLoading}
                  emptyMessage="No pending expense or purchase approvals."
                />
              ),
            },
            {
              value: "discrepancies",
              label: `Cash Discrepancies (${data?.cashDiscrepancies?.length ?? 0})`,
              content: (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Closed Shift Cash Variances
                    </CardTitle>
                    <CardDescription>
                      Authoritative expected vs counted cash variances from closed shifts.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {!data?.cashDiscrepancies?.length ? (
                      <p className="text-sm text-muted-foreground">
                        No cash variance shifts recorded.
                      </p>
                    ) : (
                      data.cashDiscrepancies.map((shift) => (
                        <div
                          key={shift.shiftId}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                        >
                          <div>
                            <div className="font-medium">
                              {shift.cashierName} · {shift.outletName}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Expected {formatPaisaToNpr(shift.expectedCashPaisa)} ·
                              Counted {formatPaisaToNpr(shift.countedCashPaisa)}
                            </div>
                          </div>
                          <StatusBadge
                            status="warning"
                            label={`Variance: ${formatPaisaToNpr(shift.variancePaisa)}`}
                          />
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              ),
            },
            {
              value: "history",
              label: "History",
              content: (
                <DataTable
                  columns={columns}
                  data={data?.items ?? []}
                  getRowId={(row) => `${row.approvalType}-${row.id}`}
                  pagination={pagination}
                  onPaginationChange={setPagination}
                  rowCount={data?.items?.length ?? 0}
                  caption="Approval history"
                  isLoading={approvalsQuery.isLoading}
                  emptyMessage="No approval history records yet."
                />
              ),
            },
          ]}
        />
      </div>
    </AppSidebarLayout>
  );
}
