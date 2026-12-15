import { useState } from "react";
import { Bell, CreditCard, Lock, Palette, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { ErrorState } from "@/components/shared/saas/error-state";
import { PageHeader } from "@/components/shared/saas/page-header";
import { SectionCard } from "@/components/shared/saas/section-card";
import { TableSkeleton } from "@/components/shared/saas/state-primitives";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context";
import { notify } from "@/lib/notifications/notification";
import {
  type EffectiveSettingItem,
  useResetSetting,
  useTenantSettings,
  useUpdateTenantSetting,
} from "../api/settings.api";

export default function CentralizedSettingsPage() {
  const { user } = useAuth();
  const navGroups = getWorkspaceNavGroups(user?.role);
  const { data: settings = [], isLoading, isError, error, refetch } = useTenantSettings();
  const updateSetting = useUpdateTenantSetting();
  const resetSetting = useResetSetting();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const categories = ["ALL", "POS", "FISCAL", "PRINTING", "LOCALIZATION"];
  const visible = settings.filter((item) => {
    if (item.category === "PLATFORM") return false;
    if (categoryFilter !== "ALL" && item.category !== categoryFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.labelEn.toLowerCase().includes(q) ||
      item.key.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });

  async function handleToggleBoolean(item: EffectiveSettingItem) {
    try {
      await updateSetting.mutateAsync({
        key: item.key,
        value: !item.value,
        expectedRevision: item.revision,
      });
      notify.success(`Updated "${item.labelEn}".`);
    } catch {
      notify.error(`Could not update "${item.labelEn}".`);
    }
  }

  async function handleReset(item: EffectiveSettingItem) {
    try {
      await resetSetting.mutateAsync({ key: item.key, scope: "TENANT" });
      notify.success(`Reset "${item.labelEn}" to inherited default.`);
    } catch {
      notify.error(`Could not reset "${item.labelEn}".`);
    }
  }

  return (
    <AppSidebarLayout navGroups={navGroups} headerTitle="Centralized Settings">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Configuration Registry"
          title="Centralized Café Settings"
          description="Manage POS, Nepal IRD VAT/fiscal policies, thermal printing, and localization with scope inheritance and audit versioning."
          actions={
            <div className="flex flex-wrap gap-2">
              <Link
                to="/settings/branding"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium hover:bg-muted/50"
              >
                <Palette className="size-4" />
                Branding &amp; Logo
              </Link>
              <Link
                to="/settings/payments"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium hover:bg-muted/50"
              >
                <CreditCard className="size-4" />
                Payment Gateways
              </Link>
              <Link
                to="/notifications"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium hover:bg-muted/50"
              >
                <Bell className="size-4" />
                Notifications
              </Link>
            </div>
          }
        />

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/80 bg-card p-3 shadow-xs">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search settings by key or name..."
            className="max-w-xs"
          />
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <Button
                key={cat}
                type="button"
                size="sm"
                variant={categoryFilter === cat ? "default" : "outline"}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat === "ALL" ? "All" : cat}
              </Button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={6} cols={3} />
        ) : isError ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : (
          <SectionCard
            title="Effective Tenant Configuration"
            description="Every setting is validated by the backend registry and recorded in revision history."
          >
            <div className="divide-y divide-border/70">
              {visible.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {item.labelEn}
                      </span>
                      <StatusBadge
                        status={
                          item.state === "LOCKED"
                            ? "pending"
                            : item.state === "OVERRIDE" || item.state === "DISABLED"
                              ? "active"
                              : "inactive"
                        }
                        label={`${item.state} · ${item.sourceScope}`}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    <p className="font-mono text-[11px] text-muted-foreground/80">
                      {item.key} · rev {item.revision}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {!item.editable ? (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Lock className="size-3.5" />
                        Locked by {item.lockedByScope ?? "policy"}
                      </span>
                    ) : typeof item.value === "boolean" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant={item.value ? "default" : "outline"}
                        disabled={updateSetting.isPending}
                        onClick={() => void handleToggleBoolean(item)}
                      >
                        {item.value ? "Enabled" : "Disabled"}
                      </Button>
                    ) : (
                      <span className="rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-sm font-semibold tabular-nums">
                        {String(item.value)}
                      </span>
                    )}
                    {item.sourceScope === "TENANT" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={resetSetting.isPending}
                        onClick={() => void handleReset(item)}
                        title="Reset to inherited default"
                      >
                        <RotateCcw className="size-4" />
                        Reset
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}
      </div>
    </AppSidebarLayout>
  );
}
