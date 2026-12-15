import { useQuery } from "@tanstack/react-query";
import {
  Banknote,
  Calendar,
  CreditCard,
  Info,
  RefreshCw,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SelectField } from "@/components/shared/form/select-field";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import type { DashboardDateRange } from "@/features/pos/api/pos.api";
import { notify } from "@/lib/notifications/notification";
import { fetchFinanceOverview } from "../api/finance.api";

const DATE_RANGE_OPTIONS: Array<{ value: DashboardDateRange; label: string }> = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

export default function FinanceOverviewPage() {
  const { user, tenant } = useAuth();
  const [dateRange, setDateRange] = useState<DashboardDateRange>("30d");
  const [outletSlug, setOutletSlug] = useState("all");

  const financeQuery = useQuery({
    queryKey: ["finance-overview", tenant?.slug, outletSlug, dateRange],
    queryFn: () => fetchFinanceOverview({ outletSlug, dateRange }),
  });

  const d = financeQuery.data;
  const m = d?.metrics;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, tenant?.capabilities)}
      badgeLabel="Finance & P&L"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Operational Financial Management"
          title="Profit, Loss & Collections"
          description="Authoritative integer-paisa summary of net sales, COGS, operating expenses, and collections. Operational management view — not a certified IRD/statutory general ledger."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {financeQuery.dataUpdatedAt > 0 ? (
                <span className="breeze-money inline-flex min-h-9 items-center rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                  Synced{" "}
                  {new Date(financeQuery.dataUpdatedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              ) : null}
              <div className="w-40">
                <SelectField
                  aria-label="Date range"
                  icon={Calendar}
                  options={DATE_RANGE_OPTIONS}
                  value={dateRange}
                  onValueChange={(v) => setDateRange(v as DashboardDateRange)}
                />
              </div>
              {d && d.outlets.length > 1 ? (
                <div className="w-44">
                  <SelectField
                    aria-label="Outlet"
                    icon={Store}
                    options={[
                      { value: "all", label: "All Outlets" },
                      ...d.outlets.map((o) => ({ value: o.slug, label: o.name })),
                    ]}
                    value={outletSlug}
                    onValueChange={setOutletSlug}
                  />
                </div>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  notify.promise(financeQuery.refetch(), {
                    loading: "Refreshing financial summary...",
                    success: "Financial overview updated",
                    error: "Failed to refresh financial overview",
                  })
                }
                disabled={financeQuery.isFetching}
                className="min-h-10 gap-2 rounded-full"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                <span>Refresh</span>
              </Button>
            </div>
          }
        />

        {d && !d.cogsAvailable ? (
          <Alert>
            <Info className="size-4" aria-hidden="true" />
            <AlertTitle>Estimated Operating Profit (COGS Pending)</AlertTitle>
            <AlertDescription>
              No recipe consumption stock movements were posted in this period;
              Gross Profit currently reflects Net Sales ex-tax without recipe
              COGS deductions.
            </AlertDescription>
          </Alert>
        ) : null}

        {financeQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : m ? (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Net Sales (Ex-Tax)"
                value={`NPR ${m.netSalesExTaxNpr.toLocaleString()}`}
                hint={`Tax collected: NPR ${m.collectedTaxNpr.toLocaleString()}`}
                icon={Banknote}
                iconTone="primary"
              />
              <StatCard
                label="Gross Profit"
                value={`NPR ${m.grossProfitNpr.toLocaleString()}`}
                hint={
                  d?.cogsAvailable
                    ? `COGS: NPR ${m.cogsNpr.toLocaleString()}`
                    : "COGS not recorded in period"
                }
                icon={TrendingUp}
                iconTone="tertiary"
              />
              <StatCard
                label="Operating Expenses"
                value={`NPR ${m.operatingExpensesNpr.toLocaleString()}`}
                hint="Approved & paid expenses"
                icon={Wallet}
                iconTone="warning"
              />
              <StatCard
                label="Estimated Operating Profit"
                value={`NPR ${m.estimatedOperatingProfitNpr.toLocaleString()}`}
                hint="Gross profit minus operating expenses"
                icon={CreditCard}
                iconTone="secondary"
              />
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="space-y-3 rounded-xl border border-border bg-card p-5 lg:col-span-6">
                <h2 className="text-title-lg text-foreground">
                  P&amp;L Breakdown
                </h2>
                <ul className="divide-y divide-border rounded-lg border border-border text-body-sm">
                  <li className="flex justify-between px-4 py-3">
                    <span className="text-muted-foreground">Gross Sales</span>
                    <span className="font-medium tabular-nums">
                      NPR {m.grossSalesNpr.toLocaleString()}
                    </span>
                  </li>
                  <li className="flex justify-between px-4 py-3">
                    <span className="text-muted-foreground">Discounts</span>
                    <span className="tabular-nums">
                      − NPR {m.discountsNpr.toLocaleString()}
                    </span>
                  </li>
                  <li className="flex justify-between px-4 py-3">
                    <span className="text-muted-foreground">Refunds / Returns</span>
                    <span className="tabular-nums">
                      − NPR {m.returnsNpr.toLocaleString()}
                    </span>
                  </li>
                  <li className="flex justify-between px-4 py-3 font-medium">
                    <span>Net Sales (Ex-Tax)</span>
                    <span className="tabular-nums">
                      NPR {m.netSalesExTaxNpr.toLocaleString()}
                    </span>
                  </li>
                  <li className="flex justify-between px-4 py-3">
                    <span className="text-muted-foreground">Cost of Goods Sold</span>
                    <span className="tabular-nums">
                      − NPR {m.cogsNpr.toLocaleString()}
                    </span>
                  </li>
                  <li className="flex justify-between px-4 py-3">
                    <span className="text-muted-foreground">Operating Expenses</span>
                    <span className="tabular-nums">
                      − NPR {m.operatingExpensesNpr.toLocaleString()}
                    </span>
                  </li>
                  <li className="flex justify-between bg-muted/40 px-4 py-3 font-semibold">
                    <span>Estimated Operating Profit</span>
                    <span className="tabular-nums">
                      NPR {m.estimatedOperatingProfitNpr.toLocaleString()}
                    </span>
                  </li>
                </ul>
              </section>

              <section className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-title-lg text-foreground">
                    Collections &amp; Expense Categories
                  </h2>
                  <Link
                    to="/expenses"
                    className="text-label-sm text-primary-ink hover:underline"
                  >
                    Manage Expenses
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-border bg-muted/30 p-3">
                    <p className="text-label-sm text-muted-foreground">Cash</p>
                    <p className="text-title-md tabular-nums">
                      NPR {m.cashCollectedNpr.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-3">
                    <p className="text-label-sm text-muted-foreground">Digital</p>
                    <p className="text-title-md tabular-nums">
                      NPR {m.digitalCollectedNpr.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-3">
                    <p className="text-label-sm text-muted-foreground">
                      Udharo Receivables
                    </p>
                    <p className="text-title-md tabular-nums">
                      NPR {m.customerReceivablesNpr.toLocaleString()}
                    </p>
                  </div>
                </div>

                {d.expenseByCategory.length === 0 ? (
                  <p className="rounded-lg border border-border bg-muted/30 p-4 text-body-sm text-muted-foreground">
                    No approved or paid expenses recorded in this period.
                  </p>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border text-body-sm">
                    {d.expenseByCategory.map((cat) => (
                      <li
                        key={cat.categoryName}
                        className="flex justify-between px-4 py-2.5"
                      >
                        <span className="font-medium">{cat.categoryName}</span>
                        <span className="tabular-nums">
                          NPR {cat.amountNpr.toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        ) : null}
      </div>
    </AppSidebarLayout>
  );
}
