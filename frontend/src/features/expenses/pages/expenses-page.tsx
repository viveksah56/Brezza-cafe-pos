import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  Check,
  Clock,
  CreditCard,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Tag,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { TableActionButton } from "@/components/shared/data-table/table-action-button";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context";
import { ExpenseStatus } from "@/lib/enums/domain.enum";
import { formatTimestamp } from "@/features/platform-admin/utils/device-formatters";
import { useListQueryState } from "@/hooks/use-list-query-state";
import { parseNprInputToPaisaString } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import {
  createExpense,
  createExpenseCategory,
  type ExpenseItem,
  fetchExpenseCategories,
  fetchExpensesPage,
  transitionExpense,
} from "../api/expenses.api";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "approved", label: "Approved" },
  { value: "paid", label: "Paid" },
  { value: "rejected", label: "Rejected" },
  { value: "reversed", label: "Reversed" },
];

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "esewa", label: "eSewa" },
  { value: "khalti", label: "Khalti" },
  { value: "fonepay", label: "Fonepay" },
  { value: "card", label: "Card" },
];

export default function ExpensesPage() {
  const queryClient = useQueryClient();
  const { user, tenant } = useAuth();
  const list = useListQueryState<
    "expenseDate" | "amountPaisa" | "createdAt" | "status",
    { status: string }
  >({
    defaultPage: 1,
    defaultPageSize: 10,
    defaultSortBy: "expenseDate",
    defaultSortOrder: "desc",
    defaultFilters: { status: "all" },
    debounceMs: 300,
    syncUrl: true,
  });

  const [addOpen, setAddOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);

  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [amountNpr, setAmountNpr] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "cash" | "bank_transfer" | "esewa" | "khalti" | "fonepay" | "card"
  >("cash");
  const [payee, setPayee] = useState("");
  const [newCatName, setNewCatName] = useState("");

  const categoriesQuery = useQuery({
    queryKey: ["expense-categories", tenant?.slug],
    queryFn: fetchExpenseCategories,
  });

  const expensesQuery = useQuery({
    queryKey: ["expenses", tenant?.slug, list.queryParams],
    queryFn: ({ signal }) =>
      fetchExpensesPage(
        {
          page: list.page,
          pageSize: list.pageSize,
          status: list.filters.status,
          q: list.debouncedSearch || undefined,
          sortBy: list.sortBy,
          sortOrder: list.sortOrder,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
  });

  const categories = categoriesQuery.data ?? [];
  const activeCategoryId = categoryId || categories[0]?.categoryId || "";
  const expenses = expensesQuery.data?.items ?? [];
  const totalExpenses = expensesQuery.data?.pagination.totalItems ?? 0;

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["expenses"] });
    void queryClient.invalidateQueries({ queryKey: ["finance-overview"] });
  };

  const createMutation = useMutation({
    mutationFn: () => {
      const amountPaisa = parseNprInputToPaisaString(amountNpr);
      if (BigInt(amountPaisa) <= 0n) {
        throw new Error("Enter a valid positive NPR amount");
      }
      return createExpense({
        categoryId: activeCategoryId,
        description: description.trim(),
        amountPaisa,
        paymentMethod,
        payee: payee.trim() || undefined,
      });
    },
    onSuccess: () => {
      notify.success("Expense recorded as draft");
      setDescription("");
      setAmountNpr("");
      setPayee("");
      setAddOpen(false);
      invalidateAll();
    },
    onError: (err) => {
      notify.error(err.message || "Unable to record expense");
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: () =>
      createExpenseCategory({ name: newCatName.trim() }),
    onSuccess: () => {
      notify.success("Expense category added");
      setNewCatName("");
      setCatOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["expense-categories"] });
    },
    onError: (err) => {
      notify.error(err.message || "Unable to create category");
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({
      slug,
      action,
      reason,
    }: {
      slug: string;
      action: "approve" | "reject" | "pay" | "reverse";
      reason?: string;
    }) => transitionExpense(slug, action, reason),
    onSuccess: (_data, vars) => {
      notify.success(`Expense ${vars.action}d`);
      invalidateAll();
    },
    onError: (err) => {
      notify.error(err.message || "Unable to update expense");
    },
  });

  const totalApprovedPaidNpr = expenses
    .filter((e) => e.status === ExpenseStatus.APPROVED || e.status === ExpenseStatus.PAID)
    .reduce((sum, e) => sum + e.amountNpr, 0);
  const pendingDraftsCount = expenses.filter((e) => e.status === ExpenseStatus.DRAFT).length;

  const columns = useMemo<ColumnDef<ExpenseItem>[]>(
    () => [
      {
        id: "description",
        header: "Description",
        accessorKey: "description",
        cell: ({ row: { original: exp } }) => (
          <div className="flex flex-col">
            <span className="font-medium text-foreground">{exp.description}</span>
            <span className="text-body-sm text-muted-foreground">
              {exp.categoryName}
              {exp.payee ? ` · ${exp.payee}` : ""}
            </span>
          </div>
        ),
      },
      {
        id: "outletName",
        header: "Outlet",
        accessorKey: "outletName",
        cell: ({ row: { original: exp } }) => (
          <span className="text-muted-foreground">{exp.outletName}</span>
        ),
      },
      {
        id: "amountNpr",
        header: "Amount",
        accessorKey: "amountNpr",
        cell: ({ row: { original: exp } }) => (
          <span className="font-medium text-foreground tabular-nums">
            NPR {exp.amountNpr.toLocaleString()}
          </span>
        ),
      },
      {
        id: "paymentMethod",
        header: "Method",
        accessorKey: "paymentMethod",
        cell: ({ row: { original: exp } }) => (
          <span className="capitalize text-muted-foreground">
            {exp.paymentMethod.replace(/_/g, " ")}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        cell: ({ row: { original: exp } }) => (
          <StatusBadge status={exp.status} />
        ),
      },
      {
        id: "expenseDate",
        header: "Date",
        accessorKey: "expenseDate",
        cell: ({ row: { original: exp } }) => (
          <span className="text-body-sm text-muted-foreground tabular-nums">
            {formatTimestamp(exp.expenseDate)}
          </span>
        ),
      },
      {
        id: "actions",
        header: <span className="block text-right">Actions</span>,
        enableSorting: false,
        cell: ({ row: { original: exp } }) => (
          <div className="flex justify-end gap-1">
            {exp.status === ExpenseStatus.DRAFT ? (
              <>
                <TableActionButton
                  icon={Check}
                  label={`Approve ${exp.description}`}
                  onClick={() =>
                    transitionMutation.mutate({ slug: exp.slug, action: "approve" })
                  }
                />
                <TableActionButton
                  icon={X}
                  label={`Reject ${exp.description}`}
                  variant="destructive"
                  onClick={() =>
                    transitionMutation.mutate({ slug: exp.slug, action: "reject" })
                  }
                />
              </>
            ) : null}
            {exp.status === ExpenseStatus.APPROVED ? (
              <TableActionButton
                icon={CreditCard}
                label={`Mark paid ${exp.description}`}
                onClick={() =>
                  transitionMutation.mutate({ slug: exp.slug, action: "pay" })
                }
              />
            ) : null}
            {exp.status === ExpenseStatus.APPROVED || exp.status === ExpenseStatus.PAID ? (
              <TableActionButton
                icon={RotateCcw}
                label={`Reverse ${exp.description}`}
                variant="destructive"
                onClick={() =>
                  transitionMutation.mutate({
                    slug: exp.slug,
                    action: "reverse",
                    reason: "Reversed from Expenses ledger",
                  })
                }
              />
            ) : null}
          </div>
        ),
      },
    ],
    [transitionMutation],
  );

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, tenant?.capabilities)}
      badgeLabel="Expenses"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Finance & Operations"
          title="Expenses & Approvals"
          description="Record operating expenses, manage categories, approve drafts, and maintain an immutable audit trail."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCatOpen(true)}
                className="min-h-10 gap-1.5 rounded-full"
              >
                <Tag className="size-4" aria-hidden="true" />
                <span>Add Category</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setAddOpen(true)}
                className="min-h-10 gap-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Record Expense</span>
              </Button>
            </div>
          }
        />

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Posted Operating Expenses"
            value={`NPR ${totalApprovedPaidNpr.toLocaleString()}`}
            hint="Approved & paid entries"
            icon={Banknote}
            iconTone="primary"
          />
          <StatCard
            label="Pending Approval"
            value={pendingDraftsCount}
            hint="Draft expenses awaiting review"
            icon={Clock}
            iconTone="warning"
          />
          <StatCard
            label="Expense Categories"
            value={categories.length}
            hint="Active tenant categories"
            icon={Receipt}
            iconTone="secondary"
          />
        </section>

        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <TextField
              label="Search expenses"
              icon={Search}
              value={list.search}
              onChange={(e) => list.setSearch(e.target.value)}
              placeholder="Search description or payee..."
            />
          </div>
          <div className="w-48">
            <SelectField
              label="Status"
              options={STATUS_OPTIONS}
              value={list.filters.status ?? "all"}
              onValueChange={(v) => list.setFilter("status", v)}
            />
          </div>
        </div>

        <DataTable
          caption="Operating expenses ledger"
          mode="server"
          data={expenses}
          columns={columns}
          getRowId={(e) => e.expenseId}
          pagination={{ pageIndex: Math.max(0, list.page - 1), pageSize: list.pageSize }}
          onPaginationChange={(next) => {
            if (next.pageSize !== list.pageSize) {
              list.setPageSize(next.pageSize);
            } else {
              list.setPage(next.pageIndex + 1);
            }
          }}
          rowCount={totalExpenses}
          isLoading={expensesQuery.isLoading}
          isFetching={expensesQuery.isFetching}
        />
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Operating Expense</DialogTitle>
            <DialogDescription>
              Create a new draft expense for review and approval.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <SelectField
              label="Category"
              options={categories.map((c) => ({
                value: c.categoryId,
                label: c.name,
              }))}
              value={activeCategoryId}
              onValueChange={setCategoryId}
            />
            <TextField
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Monthly electricity bill"
              required
            />
            <TextField
              label="Amount (NPR)"
              type="number"
              min="1"
              step="0.01"
              value={amountNpr}
              onChange={(e) => setAmountNpr(e.target.value)}
              placeholder="2500"
              required
            />
            <SelectField
              label="Payment Method"
              options={PAYMENT_METHODS}
              value={paymentMethod}
              onValueChange={(v) =>
                setPaymentMethod(
                  v as "cash" | "bank_transfer" | "esewa" | "khalti" | "fonepay" | "card",
                )
              }
            />
            <TextField
              label="Payee / Vendor (optional)"
              value={payee}
              onChange={(e) => setPayee(e.target.value)}
              placeholder="Nepal Electricity Authority"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                createMutation.isPending ||
                !description.trim() ||
                !amountNpr.trim() ||
                !activeCategoryId
              }
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? "Saving..." : "Save Draft Expense"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Expense Category</DialogTitle>
            <DialogDescription>
              Create a custom expense category for your café.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <TextField
              label="Category Name"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Equipment Leasing"
              required
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCatOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={createCategoryMutation.isPending || newCatName.trim().length < 2}
              onClick={() => createCategoryMutation.mutate()}
            >
              {createCategoryMutation.isPending ? "Adding..." : "Add Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppSidebarLayout>
  );
}
