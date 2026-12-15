import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  CreditCard,
  Plus,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { AppPagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/form/search-input";
import { SelectField } from "@/components/shared/form/select-field";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { useListQueryState } from "@/hooks/use-list-query-state";
import { ApiError } from "@/lib/api/api-error";
import { formatPaisaToNpr, parseNprInputToPaisaString } from "@/lib/money/paisa";
import {
  createCustomer,
  fetchCustomerDetail,
  fetchCustomersPage,
  recordCreditRepayment,
  updateCreditPolicy,
  updateCustomerConsent,
} from "../api/customers.api";

export default function CustomersUdharoPage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const { user, tenant } = useAuth();
  const capabilities = tenant?.capabilities;
  const initialSegment = ((): "all" | "loyalty" | "udharo" => {
    const s = searchParams.get("segment");
    if (s === "loyalty" || s === "udharo") return s;
    return "all";
  })();
  const [segmentFilter, setSegmentFilter] = useState<"all" | "loyalty" | "udharo">(
    initialSegment,
  );

  const list = useListQueryState<"name" | "createdAt" | "status">({
    defaultPage: 1,
    defaultPageSize: 10,
    defaultSortBy: "createdAt",
    defaultSortOrder: "desc",
    debounceMs: 250,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);

  // Add Customer Dialog
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [nameNe, setNameNe] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  // Udharo Repayment Dialog
  const [repayOpen, setRepayOpen] = useState(false);
  const [repayAmountNpr, setRepayAmountNpr] = useState("");
  const [repayMethod, setRepayMethod] = useState("cash");
  const [repayReason, setRepayReason] = useState("");

  // Credit Limit Dialog
  const [limitOpen, setLimitOpen] = useState(false);
  const [limitNpr, setLimitNpr] = useState("5000.00");
  const [limitReason, setLimitReason] = useState("Approved regular credit limit");

  const listQuery = useQuery({
    queryKey: ["customers", "list", tenant?.slug, list.queryParams],
    queryFn: ({ signal }) =>
      fetchCustomersPage(
        {
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch,
          sortBy: list.sortBy,
          sortOrder: list.sortOrder,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
  });

  const customers = useMemo(() => {
    const items = listQuery.data?.items ?? [];
    if (segmentFilter === "loyalty") {
      return items.filter((c) => Number(c.availablePoints) > 0);
    }
    if (segmentFilter === "udharo") {
      return items.filter((c) => BigInt(c.outstandingPaisa || "0") > 0n);
    }
    return items;
  }, [listQuery.data?.items, segmentFilter]);
  const totalCustomers = listQuery.data?.pagination.totalItems ?? 0;

  const activeCustomerId = useMemo(
    () => selectedId ?? customers[0]?.customerId ?? null,
    [selectedId, customers],
  );

  const detailQuery = useQuery({
    queryKey: ["customers", "detail", activeCustomerId],
    queryFn: () => fetchCustomerDetail(activeCustomerId!),
    enabled: Boolean(activeCustomerId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createCustomer({
        name: name.trim(),
        nameNe: nameNe.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
      }),
    onSuccess: () => {
      notify.success("Customer profile created.");
      setAddOpen(false);
      setName("");
      setNameNe("");
      setPhone("");
      setEmail("");
      void queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (err) => {
      notify.error(err instanceof ApiError ? err.message : "Failed to create customer.");
    },
  });

  const repayMutation = useMutation({
    mutationFn: () =>
      recordCreditRepayment(activeCustomerId!, {
        amountPaisa: parseNprInputToPaisaString(repayAmountNpr),
        operationKey: `repay-${crypto.randomUUID()}`,
        paymentMethod: repayMethod,
        reason: repayReason.trim() || undefined,
      }),
    onSuccess: () => {
      notify.success("Udharo repayment recorded.");
      setRepayOpen(false);
      setRepayAmountNpr("");
      setRepayReason("");
      void queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (err) => {
      notify.error(err instanceof ApiError ? err.message : "Failed to record repayment.");
    },
  });

  const limitMutation = useMutation({
    mutationFn: () =>
      updateCreditPolicy(activeCustomerId!, {
        creditLimitPaisa: parseNprInputToPaisaString(limitNpr),
        reason: limitReason.trim(),
      }),
    onSuccess: () => {
      notify.success("Udharo credit limit updated.");
      setLimitOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (err) => {
      notify.error(err instanceof ApiError ? err.message : "Failed to update limit.");
    },
  });

  const consentMutation = useMutation({
    mutationFn: (payload: { purpose: string; granted: boolean }) =>
      updateCustomerConsent(activeCustomerId!, payload),
    onSuccess: () => {
      notify.success("Customer consent updated.");
      void queryClient.invalidateQueries({ queryKey: ["customers", "detail"] });
    },
    onError: (err) => {
      notify.error(err instanceof ApiError ? err.message : "Failed to update consent.");
    },
  });

  const detail = detailQuery.data;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, capabilities)}
      badgeLabel="CRM & Udharo"
      headerTitle="Customers & Udharo"
    >
      <div className="mx-auto min-w-0 max-w-7xl space-y-6">
        <PageHeader
          eyebrow="CRM · Loyalty · Udharo"
          title="Customers, Loyalty & Udharo"
          description="Manage Nepal customer profiles, immutable loyalty points, and Udharo credit settlements."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {listQuery.dataUpdatedAt > 0 ? (
                <span className="breeze-money inline-flex min-h-9 items-center rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                  Synced{" "}
                  {new Date(listQuery.dataUpdatedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              ) : null}
              <Button
                type="button"
                className="min-h-[44px]"
                onClick={() => setAddOpen(true)}
              >
                <UserPlus className="mr-2 size-4" aria-hidden="true" />
                Add Customer
              </Button>
            </div>
          }
        />

        <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchInput
              value={list.search}
              onChange={list.setSearch}
              placeholder="Search name, +977 phone, or email..."
              label="Search customers"
              isLoading={listQuery.isFetching}
              className="w-full sm:max-w-md"
            />
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Customer segments">
              {(
                [
                  { id: "all", label: `All (${totalCustomers})` },
                  { id: "loyalty", label: "Loyalty Members" },
                  { id: "udharo", label: "Outstanding Udharo" },
                ] as const
              ).map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSegmentFilter(seg.id)}
                  className={`min-h-[40px] rounded-full px-3.5 text-xs font-medium transition-colors ${
                    segmentFilter === seg.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {seg.label}
                </button>
              ))}
            </div>
          </div>

          {listQuery.isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : customers.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              <Users className="mx-auto mb-2 size-6 opacity-60" />
              No customers found. Add your first customer profile.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {customers.map((c) => {
                  const selected = c.customerId === activeCustomerId && detailSheetOpen;
                  return (
                    <button
                      key={c.customerId}
                      type="button"
                      onClick={() => {
                        setSelectedId(c.customerId);
                        setDetailSheetOpen(true);
                      }}
                      className={`min-h-[76px] w-full rounded-xl border p-3.5 text-left transition-colors ${
                        selected
                          ? "border-primary-ink/35 bg-primary-soft/30"
                          : "border-border bg-background hover:bg-muted/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          {c.name}
                        </span>
                        <Badge variant="outline" className="font-mono text-xs">
                          {c.availablePoints} pts
                        </Badge>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>{c.phone || c.email || "No contact"}</span>
                        <span className="font-mono font-medium text-foreground">
                          Udharo: {formatPaisaToNpr(c.outstandingPaisa)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <AppPagination
                page={list.page}
                pageSize={list.pageSize}
                totalItems={totalCustomers}
                isFetching={listQuery.isFetching}
                showPageSize
                onPageChange={list.setPage}
                onPageSizeChange={list.setPageSize}
                className="px-0 pt-2"
              />
            </div>
          )}
        </section>
      </div>

      {/* Customer Detail Sheet */}
      <Sheet open={detailSheetOpen} onOpenChange={setDetailSheetOpen}>
        <SheetContent className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
          <SheetHeader className="pb-2">
            <SheetTitle>Customer Profile &amp; Udharo Ledger</SheetTitle>
            <SheetDescription>
              Inspect loyalty points, approved credit limit, and Udharo settlements.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-5 px-4 pb-6">
            {!activeCustomerId ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Select a customer from the directory to inspect Udharo ledger and
                loyalty points.
              </div>
            ) : detailQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-40 w-full" />
              </div>
            ) : detail ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-foreground">
                      {detail.name}
                      {detail.nameNe ? (
                        <span className="ml-2 font-devanagari text-base font-normal text-muted-foreground">
                          ({detail.nameNe})
                        </span>
                      ) : null}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {detail.phone || "No phone"} · {detail.email || "No email"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-[40px]"
                      onClick={() => {
                        setLimitNpr(
                          (Number(detail.credit.creditLimitPaisa) / 100).toFixed(2),
                        );
                        setLimitOpen(true);
                      }}
                    >
                      Set Credit Limit
                    </Button>
                    <Button
                      type="button"
                      className="min-h-[40px]"
                      disabled={BigInt(detail.credit.outstandingPaisa) <= 0n}
                      onClick={() => {
                        setRepayAmountNpr(
                          (Number(detail.credit.outstandingPaisa) / 100).toFixed(2),
                        );
                        setRepayOpen(true);
                      }}
                    >
                      <CreditCard className="mr-1.5 size-4" aria-hidden="true" />
                      Record Udharo Settlement
                    </Button>
                  </div>
                </div>

                {/* KPI Row */}
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-border bg-muted/20 p-3.5">
                    <p className="text-xs text-muted-foreground">
                      Udharo Outstanding
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-foreground">
                      {formatPaisaToNpr(detail.credit.outstandingPaisa)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/20 p-3.5">
                    <p className="text-xs text-muted-foreground">
                      Approved Credit Limit
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-foreground">
                      {formatPaisaToNpr(detail.credit.creditLimitPaisa)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/20 p-3.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">
                        Loyalty Points
                      </p>
                      <Award className="size-4 text-primary-ink" />
                    </div>
                    <p className="mt-1 font-mono text-lg font-bold text-foreground">
                      {detail.loyalty.availablePoints} pts
                    </p>
                  </div>
                </div>

                {/* Udharo Ledger Entries */}
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Udharo Credit Ledger
                  </h3>
                  {detail.credit.entries.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                      No Udharo charges or repayments yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {detail.credit.entries.slice(0, 6).map((e) => (
                        <div
                          key={e.entryId}
                          className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold capitalize text-foreground">
                              {e.entryType.replace("_", " ")}
                            </span>
                            <span className="ml-2 text-muted-foreground">
                              {e.reason || e.sourceRef || ""}
                            </span>
                          </div>
                          <span className="font-mono font-semibold text-foreground">
                            {e.entryType === "charge" ? "+" : "-"}
                            {formatPaisaToNpr(e.amountPaisa)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Privacy & Marketing Consent */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 p-3.5">
                  <div className="flex items-center gap-2 text-xs">
                    <ShieldCheck className="size-4 text-primary-ink" />
                    <span className="font-medium text-foreground">
                      SMS / Marketing Consent
                    </span>
                    <StatusBadge
                      status={
                        detail.consents.find((c) => c.purpose === "marketing_sms")
                          ?.granted
                          ? "active"
                          : "inactive"
                      }
                      label={
                        detail.consents.find((c) => c.purpose === "marketing_sms")
                          ?.granted
                          ? "Granted"
                          : "Not Granted"
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={consentMutation.isPending}
                    onClick={() => {
                      const current = Boolean(
                        detail.consents.find((c) => c.purpose === "marketing_sms")
                          ?.granted,
                      );
                      consentMutation.mutate({
                        purpose: "marketing_sms",
                        granted: !current,
                      });
                    }}
                  >
                    Toggle Marketing Consent
                  </Button>
                </div>
              </>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      {/* Add Customer Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Customer Profile</DialogTitle>
            <DialogDescription>
              Nepal contact numbers are normalized to +977 format.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <TextField
              label="Customer Name (English)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sita Gurung"
            />
            <TextField
              label="Customer Name (Nepali, optional)"
              value={nameNe}
              onChange={(e) => setNameNe(e.target.value)}
              placeholder="सीता गुरुङ"
            />
            <TextField
              label="Phone Number (optional)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9841000000"
            />
            <TextField
              label="Email (optional)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sita@example.com"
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
              disabled={name.trim().length < 2 || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              <Plus className="mr-1.5 size-4" />
              Save Customer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Udharo Repayment Dialog */}
      <Dialog open={repayOpen} onOpenChange={setRepayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Udharo Settlement</DialogTitle>
            <DialogDescription>
              Allocated FIFO against open receivables without counting as new
              product sales.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <TextField
              label="Repayment Amount (NPR)"
              value={repayAmountNpr}
              onChange={(e) => setRepayAmountNpr(e.target.value)}
              placeholder="500.00"
            />
            <SelectField
              label="Tender Method"
              value={repayMethod}
              onValueChange={setRepayMethod}
              triggerClassName="min-h-[44px]"
              options={[
                { value: "cash", label: "Cash" },
                { value: "khalti", label: "Khalti" },
                { value: "esewa", label: "eSewa" },
                { value: "fonepay", label: "Fonepay" },
              ]}
            />
            <TextField
              label="Note (optional)"
              value={repayReason}
              onChange={(e) => setRepayReason(e.target.value)}
              placeholder="Counter cash settlement"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRepayOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={repayMutation.isPending}
              onClick={() => repayMutation.mutate()}
            >
              Confirm Settlement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credit Limit Dialog */}
      <Dialog open={limitOpen} onOpenChange={setLimitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Udharo Credit Limit</DialogTitle>
            <DialogDescription>
              Requires manager/owner authorization and audit reason.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <TextField
              label="Credit Limit (NPR)"
              value={limitNpr}
              onChange={(e) => setLimitNpr(e.target.value)}
            />
            <TextField
              label="Reason"
              value={limitReason}
              onChange={(e) => setLimitReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setLimitOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={limitReason.trim().length < 3 || limitMutation.isPending}
              onClick={() => limitMutation.mutate()}
            >
              Save Credit Limit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppSidebarLayout>
  );
}
