import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, UserCheck, UserX } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PasswordField } from "@/components/shared/form/password-field";
import { SearchInput } from "@/components/shared/form/search-input";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { AppPagination } from "@/components/shared/pagination";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { useListQueryState } from "@/hooks/use-list-query-state";
import {
  fetchAdminUsersPage,
  inviteAdminUser,
  updateAdminUserStatus,
} from "../api/admin-ops.api";

const ROLE_OPTIONS = [
  { value: "platform_admin", label: "Platform Administrator" },
  { value: "admin", label: "Platform Operator / Admin" },
];

export function AdminUsersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const list = useListQueryState<"name" | "email" | "role" | "createdAt">({
    defaultPage: 1,
    defaultPageSize: 10,
    defaultSortBy: "createdAt",
    defaultSortOrder: "desc",
    debounceMs: 300,
  });

  const usersQuery = useQuery({
    queryKey: ["admin-users", list.queryParams],
    queryFn: ({ signal }) =>
      fetchAdminUsersPage(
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
    enabled: isAuthenticated,
  });

  const adminUsers = usersQuery.data?.items ?? [];
  const totalAdminUsers = usersQuery.data?.pagination.totalItems ?? 0;

  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"platform_admin" | "admin">("admin");
  const [password, setPassword] = useState("");
  const [confirmUser, setConfirmUser] = useState<{
    slug: string;
    name: string;
    nextActive: boolean;
  } | null>(null);

  const inviteMutation = useMutation({
    mutationFn: inviteAdminUser,
    onSuccess: (created) => {
      notify.success(`Internal user "${created.name}" invited`);
      setInviteOpen(false);
      setName("");
      setEmail("");
      setPassword("");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) => notify.error(err.message || "Failed to invite user"),
  });

  const statusMutation = useMutation({
    mutationFn: (payload: { slug: string; isActive: boolean }) =>
      updateAdminUserStatus(payload.slug, payload.isActive),
    onSuccess: () => {
      notify.success("Admin user status updated");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) => notify.error(err.message || "Failed to update status"),
  });

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Governance & System"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Governance & System"
          title="Admin Users"
          description="Manage internal Brezza team accounts, platform roles, and active access."
          actions={
            <Button
              type="button"
              size="sm"
              onClick={() => setInviteOpen(true)}
              className="gap-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Invite Admin</span>
            </Button>
          }
        />

        <SearchInput
          value={list.search}
          onChange={list.setSearch}
          placeholder="Search admin name or email..."
          label="Search admin users"
          isLoading={usersQuery.isFetching}
          className="max-w-sm"
        />

        {usersQuery.isLoading ? (
          <Skeleton className="h-40 w-full rounded-xl" />
        ) : (
          <section className="overflow-hidden rounded-xl border border-border bg-card">
            <ul className="divide-y divide-border">
              {adminUsers.map((u) => {
                const isSelf = u.slug === user?.slug;
                return (
                  <li
                    key={u.slug}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-muted/30"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-title-md text-foreground">
                          {u.name}
                        </span>
                        <Badge
                          variant="secondary"
                          className="rounded-full bg-primary-soft text-primary-ink capitalize"
                        >
                          {u.role.replace("_", " ")}
                        </Badge>
                        <StatusBadge
                          status={u.isActive ? "active" : "inactive"}
                          label={u.isActive ? "Active" : "Disabled"}
                        />
                      </div>
                      <p className="text-body-sm text-muted-foreground">
                        {u.email}
                      </p>
                    </div>
                    {!isSelf ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          setConfirmUser({
                            slug: u.slug,
                            name: u.name,
                            nextActive: !u.isActive,
                          })
                        }
                        className={`gap-1.5 rounded-full ${
                          u.isActive
                            ? "text-destructive-soft-foreground"
                            : "text-success-soft-foreground"
                        }`}
                      >
                        {u.isActive ? (
                          <>
                            <UserX className="size-3.5" aria-hidden="true" />
                            <span>Disable</span>
                          </>
                        ) : (
                          <>
                            <UserCheck
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            <span>Activate</span>
                          </>
                        )}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <AppPagination
              page={list.page}
              pageSize={list.pageSize}
              totalItems={totalAdminUsers}
              isFetching={usersQuery.isFetching}
              onPageChange={list.setPage}
              onPageSizeChange={list.setPageSize}
            />
          </section>
        )}
      </div>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Internal Admin</DialogTitle>
            <DialogDescription>
              Create an internal Brezza platform account.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              inviteMutation.mutate({
                name: name.trim(),
                email: email.trim(),
                role,
                password,
              });
            }}
            className="space-y-4"
          >
            <TextField
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <SelectField
              label="Role"
              options={ROLE_OPTIONS}
              value={role}
              onValueChange={(v) => setRole(v as "platform_admin" | "admin")}
            />
            <PasswordField
              label="Initial Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setInviteOpen(false)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  name.trim().length < 2 ||
                  password.length < 8 ||
                  inviteMutation.isPending
                }
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                {inviteMutation.isPending ? "Inviting..." : "Invite User"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmUser)}
        onOpenChange={(open) => {
          if (!open) setConfirmUser(null);
        }}
        title={
          confirmUser?.nextActive
            ? `Activate ${confirmUser.name}?`
            : `Disable ${confirmUser?.name}?`
        }
        description={
          confirmUser?.nextActive
            ? "This team member will regain access to Brezza Platform Control."
            : "This team member will immediately lose access to Brezza Platform Control."
        }
        confirmLabel={confirmUser?.nextActive ? "Activate" : "Disable"}
        variant={confirmUser?.nextActive ? "default" : "destructive"}
        isLoading={statusMutation.isPending}
        onConfirm={async () => {
          if (!confirmUser) return;
          await statusMutation.mutateAsync({
            slug: confirmUser.slug,
            isActive: confirmUser.nextActive,
          });
        }}
      />
    </AppSidebarLayout>
  );
}

export default AdminUsersPage;
