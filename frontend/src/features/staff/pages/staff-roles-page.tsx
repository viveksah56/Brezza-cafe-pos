import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TableActionButton } from "@/components/shared/data-table/table-action-button";
import { OtpField } from "@/components/shared/form/otp-field";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { useListQueryState } from "@/hooks/use-list-query-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context";
import { normalizeClientRole } from "@/lib/rbac";
import { getUserInitials } from "@/utils/user-initials";
import {
  createStaffMember,
  fetchTenantStaffPage,
  resetStaffPin,
  updateStaffStatus,
  type StaffMember,
} from "../api/staff.api";
import { LoginDeviceAccessLog } from "../components/login-device-access-log";
import { RolePermissionsMatrix } from "../components/role-permissions-matrix";

const STAFF_ROLE_OPTIONS = [
  { value: "cashier", label: "Cashier" },
  { value: "barista", label: "Barista" },
  { value: "waiter", label: "Waiter" },
  { value: "branch_manager", label: "Branch Manager" },
  { value: "manager", label: "Manager" },
  { value: "accountant", label: "Accountant" },
  { value: "inventory_manager", label: "Inventory Manager" },
  { value: "employee", label: "Employee" },
];

type RoleFilter = "all" | "owner" | "manager" | "cashier" | "barista" | "waiter" | "other";

function isPinLocked(member: StaffMember): boolean {
  if (!member.pinLockedUntil) return false;
  return new Date(member.pinLockedUntil).getTime() > Date.now();
}

function getRoleSummary(role: string): Array<{ allowed: boolean; text: string }> {
  const canonical = normalizeClientRole(role);
  switch (canonical) {
    case "owner":
      return [
        { allowed: true, text: "Full café, menu, billing & staff management" },
        { allowed: true, text: "Approve discounts, voids, refunds & PIN resets" },
        { allowed: true, text: "Access all outlets & financial reports" },
      ];
    case "manager":
      return [
        { allowed: true, text: "Take orders, accept payments & manage shifts" },
        { allowed: true, text: "Approve discounts > 10%, voids & refunds via PIN" },
        { allowed: true, text: "Edit menu, stock & view branch reports" },
        { allowed: false, text: "Owner-only staff PIN resets restricted" },
      ];
    case "cashier":
      return [
        { allowed: true, text: "Take & edit open orders" },
        { allowed: true, text: "Accept payments & open/close own shift" },
        { allowed: true, text: "Apply discounts up to 10% limit" },
        { allowed: false, text: "Discounts > 10%, voids & refunds require Manager PIN" },
        { allowed: false, text: "Menu, stock & billing settings restricted" },
      ];
    case "barista":
      return [
        { allowed: true, text: "View & update Barista KDS ticket stages" },
        { allowed: false, text: "Cash register & payment collection restricted" },
        { allowed: false, text: "Menu pricing & staff settings restricted" },
      ];
    case "waiter":
      return [
        { allowed: true, text: "Take dine-in orders & manage table occupancy" },
        { allowed: false, text: "Discounts, voids & payment settlement restricted" },
      ];
    default:
      return [
        { allowed: true, text: "Scoped back-office reporting & stock visibility" },
        { allowed: false, text: "POS counter checkout & PIN overrides restricted" },
      ];
  }
}

export function StaffRolesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user, tenant } = useAuth();
  const isOwner = normalizeClientRole(user?.canonicalRole ?? user?.role) === "owner";
  const list = useListQueryState<"name" | "role" | "createdAt" | "isActive">({
    defaultPage: 1,
    defaultPageSize: 15,
    defaultSortBy: "name",
    defaultSortOrder: "asc",
    debounceMs: 300,
  });

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");

  const staffQuery = useQuery({
    queryKey: ["owner-staff-list", tenant?.slug, list.queryParams, roleFilter],
    queryFn: ({ signal }) =>
      fetchTenantStaffPage(
        {
          includeInactive: true,
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch,
          role: roleFilter === "all" || roleFilter === "other" ? undefined : roleFilter,
          sortBy: list.sortBy,
          sortOrder: list.sortOrder,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
    enabled: isAuthenticated,
  });

  const [activeTab, setActiveTab] = useState("directory");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  // Add Staff dialog
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRole, setNewRole] = useState("cashier");
  const [initialPin, setInitialPin] = useState("");

  // Inspector Reset PIN state
  const [resetPinValue, setResetPinValue] = useState("");
  const [resetReason, setResetReason] = useState("");
  const [confirmStatusTarget, setConfirmStatusTarget] = useState<{
    slug: string;
    name: string;
    nextActive: boolean;
  } | null>(null);

  const staff = useMemo(() => staffQuery.data?.items ?? [], [staffQuery.data?.items]);
  const totalStaff = staffQuery.data?.pagination.totalItems ?? 0;

  const roleCounts = useMemo(() => {
    const counts: Record<RoleFilter, number> = {
      all: staff.length,
      owner: 0,
      manager: 0,
      cashier: 0,
      barista: 0,
      waiter: 0,
      other: 0,
    };
    for (const member of staff) {
      const c = normalizeClientRole(member.role);
      if (c === "owner" || c === "manager" || c === "cashier" || c === "barista" || c === "waiter") {
        counts[c]++;
      } else {
        counts.other++;
      }
    }
    return counts;
  }, [staff]);

  const filteredStaff = useMemo(() => {
    if (roleFilter !== "other") return staff;
    return staff.filter(
      (member) =>
        !["owner", "manager", "cashier", "barista", "waiter"].includes(
          normalizeClientRole(member.role),
        ),
    );
  }, [staff, roleFilter]);

  const selectedMember = useMemo(() => {
    if (selectedSlug) {
      const found = staff.find((m) => m.slug === selectedSlug);
      if (found) return found;
    }
    return filteredStaff[0] ?? staff[0] ?? null;
  }, [selectedSlug, staff, filteredStaff]);

  const [inspectorOpen, setInspectorOpen] = useState(false);

  const handleSelectMember = (member: StaffMember) => {
    setSelectedSlug(member.slug);
    setResetPinValue("");
    setResetReason("");
    setInspectorOpen(true);
  };

  const handleGenerateRandomPin = () => {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    setResetPinValue(pin);
    notify.info(`Generated 4-digit PIN: ${pin} (save to apply)`);
  };

  const createMutation = useMutation({
    mutationFn: createStaffMember,
    onSuccess: (created) => {
      notify.success(`Staff account "${created.name}" created`);
      setAddOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPhone("");
      setNewRole("cashier");
      setInitialPin("");
      setSelectedSlug(created.slug);
      queryClient.invalidateQueries({ queryKey: ["owner-staff-list"] });
      queryClient.invalidateQueries({ queryKey: ["tenant-staff"] });
    },
    onError: (err) => notify.error(err.message || "Failed to add staff member"),
  });

  const resetPinMutation = useMutation({
    mutationFn: (payload: { slug: string; pin: string; reason: string }) =>
      resetStaffPin(payload.slug, { pin: payload.pin, reason: payload.reason }),
    onSuccess: (res) => {
      notify.success(`PIN updated for ${res.name} and recorded in Audit`);
      setResetPinValue("");
      setResetReason("");
      queryClient.invalidateQueries({ queryKey: ["owner-staff-list"] });
    },
    onError: (err) => notify.error(err.message || "Failed to reset PIN"),
  });

  const statusMutation = useMutation({
    mutationFn: (payload: { slug: string; isActive: boolean }) =>
      updateStaffStatus(payload.slug, { isActive: payload.isActive }),
    onSuccess: (res) => {
      notify.success(
        `${res.name} is now ${res.isActive ? "active" : "inactive"}`,
      );
      queryClient.invalidateQueries({ queryKey: ["owner-staff-list"] });
      queryClient.invalidateQueries({ queryKey: ["tenant-staff"] });
    },
    onError: (err) => notify.error(err.message || "Failed to update staff status"),
  });

  const planLabel = tenant?.capabilities?.effectivePlan
    ? `${tenant.capabilities.effectivePlan.charAt(0).toUpperCase()}${tenant.capabilities.effectivePlan.slice(1)} Plan`
    : "Growth Plan";
  const maxSeats = tenant?.capabilities?.maxStaff ?? 15;
  const activeSeats = staff.filter((m) => m.isActive).length;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, tenant?.capabilities)}
      badgeLabel="Owner Mode"
      headerTitle="Staff & Roles"
    >
      <div className="space-y-5">
        <PageHeader
          eyebrow="Owner Mode · Security & RBAC"
          title="Staff, Roles & PIN Security"
          description="Manage café staff accounts, set or unlock 4-digit POS PINs, and review server-enforced role capabilities."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="secondary"
                className="rounded-full bg-muted px-3 py-1 text-label-sm text-foreground"
              >
                {planLabel} · {activeSeats} / {maxSeats} Seats
              </Badge>
              <Badge
                variant="secondary"
                className="gap-1.5 rounded-full bg-success-soft px-3 py-1 text-label-sm text-success-soft-foreground"
              >
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                <span>Salted PIN Hashing Active</span>
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => staffQuery.refetch()}
                disabled={staffQuery.isFetching}
                className="gap-2 rounded-full bg-background"
              >
                <span
                  className={staffQuery.isFetching ? "animate-spin" : undefined}
                  aria-hidden="true"
                >
                  <RefreshCw className="size-4" />
                </span>
                <span>Refresh</span>
              </Button>
              {isOwner ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setAddOpen(true)}
                  className="breeze-primary-button gap-1.5 px-4 text-label-md"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Add Staff Member</span>
                </Button>
              ) : null}
            </div>
          }
        />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="h-auto flex-wrap gap-1 rounded-xl bg-muted p-1">
            <TabsTrigger value="directory" className="min-h-9 rounded-lg px-3.5 text-label-md">
              Staff Directory &amp; PINs
            </TabsTrigger>
            <TabsTrigger value="matrix" className="min-h-9 rounded-lg px-3.5 text-label-md">
              Role Permissions Matrix
            </TabsTrigger>
            <TabsTrigger value="access-log" className="min-h-9 rounded-lg px-3.5 text-label-md">
              Login &amp; Device Access Log
            </TabsTrigger>
          </TabsList>

          <TabsContent value="directory" className="space-y-4">
            {!isOwner ? (
              <Alert>
                <ShieldCheck className="size-4" />
                <AlertTitle>Owner permission required for PIN resets</AlertTitle>
                <AlertDescription>
                  Only the café owner can set or reset staff PINs and deactivate
                  staff accounts. Platform Admin does not manage staff PINs.
                </AlertDescription>
              </Alert>
            ) : null}

            <Alert className="border-border bg-primary-soft/40">
              <Lock className="size-4 text-primary-ink" />
              <AlertTitle className="text-foreground">
                Zero-Plaintext PIN Policy
              </AlertTitle>
              <AlertDescription className="text-muted-foreground">
                All staff POS PINs are salted and hashed with Argon2id on the
                server. PIN values are masked during entry and are never stored
                or recorded in the Audit Log.
              </AlertDescription>
            </Alert>

            {/* Filter & Search Bar */}
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={list.search}
                  onChange={(e) => list.setSearch(e.target.value)}
                  placeholder="Search staff by name, email, or phone..."
                  aria-label="Search staff"
                  className="pl-9 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["all", "All"],
                    ["owner", "Owner"],
                    ["manager", "Manager"],
                    ["cashier", "Cashier"],
                    ["barista", "Barista"],
                    ["waiter", "Waiter"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRoleFilter(key)}
                    className={`min-h-8 rounded-full px-3 text-label-sm font-medium transition-colors ${
                      roleFilter === key
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-muted/40 text-foreground hover:bg-muted"
                    }`}
                  >
                    {label} ({roleCounts[key]})
                  </button>
                ))}
              </div>
            </div>

            {staffQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            ) : filteredStaff.length === 0 ? (
              <section className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
                <p className="text-body-md text-muted-foreground">
                  No staff accounts match your current filter.
                </p>
              </section>
            ) : (
              <DataTable
                data={filteredStaff}
                  columns={
                    [
                      {
                        accessorKey: "name",
                        header: "Staff Member",
                        cell: ({ row }) => {
                          const member = row.original;
                          return (
                            <div className="flex items-center gap-2.5">
                              <Avatar size="sm">
                                <AvatarFallback className="bg-primary-soft text-xs font-semibold text-primary-ink">
                                  {getUserInitials(member.name)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <div className="truncate font-semibold text-foreground">
                                  {member.name}
                                </div>
                                <div className="truncate text-xs text-muted-foreground">
                                  {member.email || member.phone || "No contact info"}
                                </div>
                              </div>
                            </div>
                          );
                        },
                      },
                      {
                        accessorKey: "role",
                        header: "Role",
                        cell: ({ row }) => (
                          <Badge
                            variant="secondary"
                            className="rounded-full capitalize"
                          >
                            {row.original.role.replaceAll("_", " ")}
                          </Badge>
                        ),
                      },
                      {
                        id: "pin",
                        header: "POS PIN",
                        cell: ({ row }) => {
                          const member = row.original;
                          const locked = isPinLocked(member);
                          return locked ? (
                            <Badge
                              variant="secondary"
                              className="rounded-full bg-destructive-soft text-destructive-soft-foreground"
                            >
                              PIN Locked
                            </Badge>
                          ) : member.hasPin ? (
                            <Badge
                              variant="secondary"
                              className="rounded-full bg-primary-soft text-primary-ink"
                            >
                              PIN Set ••••
                            </Badge>
                          ) : (
                            <Badge
                              variant="secondary"
                              className="rounded-full bg-warning-soft text-warning-soft-foreground"
                            >
                              PIN Pending
                            </Badge>
                          );
                        },
                      },
                      {
                        id: "status",
                        header: "Status",
                        cell: ({ row }) => {
                          const member = row.original;
                          const locked = isPinLocked(member);
                          return (
                            <StatusBadge
                              status={
                                locked
                                  ? "suspended"
                                  : member.isActive
                                    ? "active"
                                    : "inactive"
                              }
                              label={
                                locked
                                  ? "Locked"
                                  : member.isActive
                                    ? "Active"
                                    : "Inactive"
                              }
                            />
                          );
                        },
                      },
                      {
                        id: "actions",
                        header: "Action",
                        cell: ({ row }) => {
                          const member = row.original;
                          const locked = isPinLocked(member);
                          const actionLabel = locked
                            ? "Unlock & Reset PIN"
                            : member.hasPin
                              ? "Reset PIN"
                              : "Set PIN";
                          return (
                            <div
                              className="flex justify-end"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <TableActionButton
                                icon={KeyRound}
                                label={actionLabel}
                                accessibleLabel={`${actionLabel} for ${member.name}`}
                                onClick={() => handleSelectMember(member)}
                              />
                            </div>
                          );
                        },
                      },
                    ] satisfies ColumnDef<(typeof filteredStaff)[number]>[]
                  }
                  mode="server"
                  getRowId={(member) => member.slug}
                  pagination={{ pageIndex: Math.max(0, list.page - 1), pageSize: list.pageSize }}
                  onPaginationChange={(next) => {
                    if (next.pageSize !== list.pageSize) {
                      list.setPageSize(next.pageSize);
                    } else {
                      list.setPage(next.pageIndex + 1);
                    }
                  }}
                  rowCount={roleFilter === "other" ? filteredStaff.length : totalStaff}
                  isFetching={staffQuery.isFetching}
                  onRowClick={handleSelectMember}
                  getRowClassName={(member) =>
                    selectedMember?.slug === member.slug
                      ? "bg-primary-soft/45"
                      : ""
                  }
                  caption="Staff Directory & POS PIN Status"
                />
            )}

            <Sheet
              open={inspectorOpen && Boolean(selectedMember)}
              onOpenChange={setInspectorOpen}
            >
              <SheetContent side="right" className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
                {selectedMember ? (
                  <>
                    <SheetHeader>
                      <div className="flex items-start justify-between gap-3 pr-6">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar size="lg">
                            <AvatarFallback className="bg-primary-soft text-sm font-semibold text-primary-ink">
                              {getUserInitials(selectedMember.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <SheetTitle className="truncate">
                              {selectedMember.name}
                            </SheetTitle>
                            <SheetDescription className="truncate capitalize">
                              {selectedMember.role.replaceAll("_", " ")} ·{" "}
                              {selectedMember.email ||
                                selectedMember.phone ||
                                "No contact"}
                            </SheetDescription>
                          </div>
                        </div>
                        <StatusBadge
                          status={
                            isPinLocked(selectedMember)
                              ? "suspended"
                              : selectedMember.isActive
                                ? "active"
                                : "inactive"
                          }
                          label={
                            isPinLocked(selectedMember)
                              ? "Locked"
                              : selectedMember.isActive
                                ? "Active"
                                : "Inactive"
                          }
                        />
                      </div>
                    </SheetHeader>

                    <div className="mt-4 space-y-4 px-4 pb-6">

                    {isPinLocked(selectedMember) ? (
                      <Alert variant="destructive">
                        <Lock className="size-4" />
                        <AlertTitle>POS PIN Locked</AlertTitle>
                        <AlertDescription>
                          Locked after repeated incorrect PIN attempts. Setting a
                          new PIN below clears the lockout immediately.
                        </AlertDescription>
                      </Alert>
                    ) : null}

                    {isOwner ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          resetPinMutation.mutate({
                            slug: selectedMember.slug,
                            pin: resetPinValue,
                            reason: resetReason.trim(),
                          });
                        }}
                        className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-label-md font-semibold text-foreground">
                            <KeyRound
                              className="size-4 text-primary-ink"
                              aria-hidden="true"
                            />
                            <span>
                              {selectedMember.hasPin
                                ? "Reset 4-Digit POS PIN"
                                : "Set Initial 4-Digit PIN"}
                            </span>
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={handleGenerateRandomPin}
                            className="gap-1 text-primary-ink"
                          >
                            <Sparkles className="size-3" aria-hidden="true" />
                            <span>Generate</span>
                          </Button>
                        </div>

                        <OtpField
                          label="New 4-Digit POS PIN"
                          length={4}
                          value={resetPinValue}
                          onChange={setResetPinValue}
                          required
                        />

                        <TextField
                          label="Audit Reason"
                          value={resetReason}
                          onChange={(e) => setResetReason(e.target.value)}
                          placeholder="e.g. Staff forgot PIN before morning shift"
                          required
                        />

                        <p className="text-[11px] text-muted-foreground">
                          Audit log records{" "}
                          <code className="rounded bg-muted px-1 py-0.5 font-mono">
                            staff.pin.reset
                          </code>{" "}
                          with actor and timestamp only — the PIN value is never
                          logged.
                        </p>

                        <Button
                          type="submit"
                          disabled={
                            resetPinValue.length < 4 ||
                            resetReason.trim().length < 3 ||
                            resetPinMutation.isPending
                          }
                          className="breeze-primary-button min-h-touch w-full text-label-md"
                        >
                          {resetPinMutation.isPending
                            ? "Saving PIN..."
                            : isPinLocked(selectedMember)
                              ? "Unlock Account & Save New PIN"
                              : "Save New PIN"}
                        </Button>
                      </form>
                    ) : null}

                    {/* Assigned Role Summary */}
                    <div className="space-y-2.5 rounded-xl border border-border p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-label-md font-semibold text-foreground">
                          Assigned Role Capabilities
                        </span>
                        <Badge variant="outline" className="rounded-full capitalize">
                          {selectedMember.role.replaceAll("_", " ")}
                        </Badge>
                      </div>
                      <ul className="space-y-1.5 text-xs">
                        {getRoleSummary(selectedMember.role).map((item) => (
                          <li key={item.text} className="flex items-start gap-2">
                            {item.allowed ? (
                              <Check
                                className="mt-0.5 size-3.5 shrink-0 text-success-ink"
                                aria-hidden="true"
                              />
                            ) : (
                              <X
                                className="mt-0.5 size-3.5 shrink-0 text-destructive-ink"
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className={
                                item.allowed
                                  ? "text-foreground"
                                  : "text-muted-foreground"
                              }
                            >
                              {item.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {isOwner && selectedMember.slug !== user?.slug ? (
                      <Button
                        type="button"
                        variant={selectedMember.isActive ? "destructive" : "outline"}
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          setConfirmStatusTarget({
                            slug: selectedMember.slug,
                            name: selectedMember.name,
                            nextActive: !selectedMember.isActive,
                          })
                        }
                        className="min-h-touch w-full gap-2 rounded-full"
                      >
                        {selectedMember.isActive ? (
                          <>
                            <UserX className="size-4" aria-hidden="true" />
                            <span>Deactivate Staff Account</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="size-4" aria-hidden="true" />
                            <span>Reactivate Staff Account</span>
                          </>
                        )}
                      </Button>
                    ) : null}
                    </div>
                  </>
                ) : null}
              </SheetContent>
            </Sheet>
          </TabsContent>

          <TabsContent value="matrix">
            <RolePermissionsMatrix />
          </TabsContent>

          <TabsContent value="access-log">
            <LoginDeviceAccessLog />
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Staff Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Staff Member</DialogTitle>
            <DialogDescription>
              Create a café staff account and optionally set their initial
              4-digit POS PIN.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate({
                name: newName.trim(),
                email: newEmail.trim() || undefined,
                phone: newPhone.trim() || undefined,
                role: newRole,
                pin: initialPin.length >= 4 ? initialPin : undefined,
              });
            }}
            className="space-y-4"
          >
            <TextField
              label="Full Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Aarav Tamang"
              required
            />
            <SelectField
              label="Role"
              options={STAFF_ROLE_OPTIONS}
              value={newRole}
              onValueChange={setNewRole}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Optional"
              />
              <TextField
                label="Phone"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Optional"
              />
            </div>
            <OtpField
              label="Initial 4-Digit PIN (Optional)"
              length={4}
              value={initialPin}
              onChange={setInitialPin}
              helperText="Stored hashed; never logged"
            />
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={newName.trim().length < 2 || createMutation.isPending}
                className="breeze-primary-button px-5 text-label-md"
              >
                {createMutation.isPending ? "Adding..." : "Add Staff"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmStatusTarget)}
        onOpenChange={(open) => {
          if (!open) setConfirmStatusTarget(null);
        }}
        title={
          confirmStatusTarget?.nextActive
            ? `Activate ${confirmStatusTarget.name}?`
            : `Deactivate ${confirmStatusTarget?.name}?`
        }
        description={
          confirmStatusTarget?.nextActive
            ? "This staff member will be able to sign in on registered POS terminals again."
            : "This staff member will immediately lose POS terminal and PIN sign-in access."
        }
        confirmLabel={
          confirmStatusTarget?.nextActive ? "Activate" : "Deactivate"
        }
        variant={confirmStatusTarget?.nextActive ? "default" : "destructive"}
        isLoading={statusMutation.isPending}
        onConfirm={async () => {
          if (!confirmStatusTarget) return;
          await statusMutation.mutateAsync({
            slug: confirmStatusTarget.slug,
            isActive: confirmStatusTarget.nextActive,
          });
        }}
      />
    </AppSidebarLayout>
  );
}

export default StaffRolesPage;
