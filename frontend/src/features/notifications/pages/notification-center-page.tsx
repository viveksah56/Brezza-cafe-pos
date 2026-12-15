import { useState } from "react";
import { Bell, CheckCheck, MailOpen, SlidersHorizontal } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { EmptyState } from "@/components/shared/saas/empty-state";
import { ErrorState } from "@/components/shared/saas/error-state";
import { PageHeader } from "@/components/shared/saas/page-header";
import { SectionCard } from "@/components/shared/saas/section-card";
import { LoadingButton, TableSkeleton } from "@/components/shared/saas/state-primitives";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context";
import { notify } from "@/lib/notifications/notification";
import {
  type NotificationCategory,
  useMarkAllNotificationsRead,
  useNotificationPreferences,
  useNotificationsList,
  useToggleNotificationRead,
  useUpdateNotificationPreferences,
} from "../api/notifications.api";

const CATEGORIES: ReadonlyArray<"ALL" | NotificationCategory> = [
  "ALL",
  "ORDERS",
  "KITCHEN",
  "PAYMENTS",
  "INVENTORY",
  "MANAGEMENT",
  "CUSTOMERS",
  "SYSTEM",
];

export default function NotificationCenterPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const navGroups = getWorkspaceNavGroups(user?.role);

  const [category, setCategory] = useState<string>("ALL");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [showPrefs, setShowPrefs] = useState(false);

  const { data, isLoading, isError, error, refetch } = useNotificationsList({
    category,
    unreadOnly,
    q: search.trim() || undefined,
  });
  const toggleRead = useToggleNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const { data: prefs } = useNotificationPreferences();
  const updatePrefs = useUpdateNotificationPreferences();

  const items = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  async function handleMarkAll() {
    try {
      const res = await markAllRead.mutateAsync();
      notify.success(`Marked ${res.updatedCount} notification(s) as read.`);
    } catch {
      notify.error("Could not mark notifications as read.");
    }
  }

  async function handleTogglePref(
    key: "inAppEnabled" | "pushEnabled" | "emailEnabled" | "smsEnabled" | "soundEnabled",
    value: boolean,
  ) {
    try {
      await updatePrefs.mutateAsync({ [key]: value });
      notify.success("Notification preference updated.");
    } catch {
      notify.error("Could not update notification preferences.");
    }
  }

  return (
    <AppSidebarLayout navGroups={navGroups} headerTitle="Notification Center">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Communications"
          title="Notification Center"
          description="Tenant-scoped operational alerts across Orders, Kitchen KDS, Payments, Inventory, and Approvals."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                status={unreadCount > 0 ? "pending" : "active"}
                label={`${unreadCount} Unread`}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPrefs((v) => !v)}
              >
                <SlidersHorizontal className="size-4" />
                Preferences
              </Button>
              <LoadingButton
                type="button"
                isLoading={markAllRead.isPending}
                disabled={unreadCount === 0}
                onClick={() => void handleMarkAll()}
              >
                <CheckCheck className="size-4" />
                Mark all read
              </LoadingButton>
            </div>
          }
        />

        {showPrefs && prefs ? (
          <SectionCard
            title="Notification Channel Preferences"
            description={`Timezone: ${prefs.timezone} · Critical security & payment alerts are never suppressed by quiet hours.`}
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {(
                [
                  ["inAppEnabled", "In-App Inbox"],
                  ["pushEnabled", "Push Alerts"],
                  ["emailEnabled", "Email Summaries"],
                  ["smsEnabled", "SMS (Opt-In)"],
                  ["soundEnabled", "Sound Chime"],
                ] as const
              ).map(([field, label]) => (
                <button
                  key={field}
                  type="button"
                  onClick={() => void handleTogglePref(field, !prefs[field])}
                  className="flex min-h-11 items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2 text-left text-sm font-medium transition hover:border-primary/50"
                >
                  <span>{label}</span>
                  <StatusBadge
                    status={prefs[field] ? "active" : "inactive"}
                    label={prefs[field] ? "On" : "Off"}
                  />
                </button>
              ))}
            </div>
          </SectionCard>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/80 bg-card p-3 shadow-xs">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notifications..."
            className="max-w-xs"
          />
          <Button
            type="button"
            variant={unreadOnly ? "default" : "outline"}
            onClick={() => setUnreadOnly((v) => !v)}
          >
            Unread only
          </Button>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <Button
                key={cat}
                type="button"
                size="sm"
                variant={category === cat ? "default" : "outline"}
                onClick={() => setCategory(cat)}
              >
                {cat === "ALL" ? "All" : cat}
              </Button>
            ))}
          </div>
          {category !== "ALL" || unreadOnly || search ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setCategory("ALL");
                setUnreadOnly(false);
                setSearch("");
              }}
            >
              Clear
            </Button>
          ) : null}
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={3} />
        ) : isError ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You are all caught up"
            description="No notifications match your current filters."
          />
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => {
              const isUnread = item.readAt === null;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col gap-3 rounded-2xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                    isUnread
                      ? "border-primary/40 bg-primary-soft/20"
                      : "border-border/80 bg-card"
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {item.titleEn}
                      </span>
                      <StatusBadge
                        status={
                          item.priority === "CRITICAL"
                            ? "error"
                            : item.priority === "HIGH"
                              ? "pending"
                              : "active"
                        }
                        label={item.priority}
                      />
                      <span className="text-xs text-muted-foreground">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{item.bodyEn}</p>
                    <p className="text-xs text-muted-foreground/80">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.resourcePath ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(item.resourcePath!)}
                      >
                        Open
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={toggleRead.isPending}
                      onClick={() =>
                        void toggleRead.mutateAsync({ id: item.id, isRead: isUnread })
                      }
                    >
                      <MailOpen className="size-4" />
                      {isUnread ? "Mark read" : "Mark unread"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppSidebarLayout>
  );
}
