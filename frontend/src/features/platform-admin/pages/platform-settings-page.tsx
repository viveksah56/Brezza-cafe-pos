import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail, Megaphone, Plus, Send, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context";
import {
  fetchPlatformSettings,
  updatePlatformSettings,
} from "../api/admin-ops.api";
import {
  createPlatformAnnouncement,
  fetchPlatformAnnouncements,
  fetchPlatformEmailConfig,
  publishPlatformAnnouncement,
  updatePlatformEmailConfig,
} from "../api/platform-saas.api";

export function PlatformSettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const settingsQuery = useQuery({
    queryKey: ["admin-platform-settings"],
    queryFn: fetchPlatformSettings,
    enabled: isAuthenticated,
  });

  const emailQuery = useQuery({
    queryKey: ["admin-email-config"],
    queryFn: fetchPlatformEmailConfig,
    enabled: isAuthenticated,
  });

  const announcementsQuery = useQuery({
    queryKey: ["admin-announcements"],
    queryFn: fetchPlatformAnnouncements,
    enabled: isAuthenticated,
  });

  // General Settings state
  const [supportEmail, setSupportEmail] = useState<string | null>(null);
  const [supportPhone, setSupportPhone] = useState<string | null>(null);
  const [minVersion, setMinVersion] = useState<string | null>(null);
  const [graceDays, setGraceDays] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const d = settingsQuery.data;
  const resolvedEmail = supportEmail ?? d?.supportEmail ?? "";
  const resolvedPhone = supportPhone ?? d?.supportPhone ?? "";
  const resolvedVersion = minVersion ?? d?.minSupportedAppVersion ?? "1.0.0";
  const resolvedGrace = graceDays ?? String(d?.gracePeriodDays ?? 7);
  const resolvedNotice = notice ?? d?.maintenanceNotice ?? "";

  // Email Provider state
  const [emailProvider, setEmailProvider] = useState<
    "none" | "smtp" | "google_smtp" | "mailtrap" | null
  >(null);
  const [emailHost, setEmailHost] = useState<string | null>(null);
  const [emailPort, setEmailPort] = useState<string | null>(null);
  const [emailFromName, setEmailFromName] = useState<string | null>(null);
  const [emailFromEmail, setEmailFromEmail] = useState<string | null>(null);
  const [emailUsername, setEmailUsername] = useState<string | null>(null);
  const [emailSecret, setEmailSecret] = useState("");

  const ec = emailQuery.data;
  const resolvedProvider = emailProvider ?? ec?.provider ?? "none";
  const resolvedHost = emailHost ?? ec?.host ?? "";
  const resolvedPort = emailPort ?? String(ec?.port ?? 587);
  const resolvedFromName = emailFromName ?? ec?.fromName ?? "Brezza ChiyaPOS";
  const resolvedFromEmail = emailFromEmail ?? ec?.fromEmail ?? "";
  const resolvedUsername = emailUsername ?? ec?.username ?? "";

  // Announcement state
  const [annOpen, setAnnOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annAudience, setAnnAudience] = useState<
    "all" | "trial" | "active" | "past_due"
  >("all");
  const [annSeverity, setAnnSeverity] = useState<
    "info" | "warning" | "maintenance"
  >("info");

  const saveMutation = useMutation({
    mutationFn: updatePlatformSettings,
    onSuccess: () => {
      notify.success("Platform settings saved and audited");
      queryClient.invalidateQueries({ queryKey: ["admin-platform-settings"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) => notify.error(err.message || "Failed to save settings"),
  });

  const saveEmailMutation = useMutation({
    mutationFn: () =>
      updatePlatformEmailConfig({
        provider: resolvedProvider,
        host: resolvedHost.trim(),
        port: Number(resolvedPort) || 587,
        fromName: resolvedFromName.trim(),
        fromEmail: resolvedFromEmail.trim(),
        username: resolvedUsername.trim(),
        secret: emailSecret.trim() || undefined,
      }),
    onSuccess: () => {
      notify.success("Email configuration saved (credentials masked)");
      setEmailSecret("");
      queryClient.invalidateQueries({ queryKey: ["admin-email-config"] });
      queryClient.invalidateQueries({ queryKey: ["admin-monitoring"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) =>
      notify.error(err.message || "Failed to save email configuration"),
  });

  const createAnnMutation = useMutation({
    mutationFn: () =>
      createPlatformAnnouncement({
        title: annTitle.trim(),
        message: annMessage.trim(),
        audience: annAudience,
        severity: annSeverity,
      }),
    onSuccess: () => {
      notify.success("Announcement draft created");
      setAnnOpen(false);
      setAnnTitle("");
      setAnnMessage("");
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) =>
      notify.error(err.message || "Failed to create announcement"),
  });

  const publishAnnMutation = useMutation({
    mutationFn: publishPlatformAnnouncement,
    onSuccess: () => {
      notify.success("Announcement published");
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) =>
      notify.error(err.message || "Failed to publish announcement"),
  });

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Governance & System"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Governance & System"
          title="App Config & Platform Settings"
          description="Configure platform-wide support contacts, email providers, tenant announcements, and terminal policies."
        />

        <Tabs defaultValue="general" className="space-y-4">
          <TabsList className="h-auto max-w-full flex-wrap justify-start">
            <TabsTrigger value="general">General &amp; Terminal</TabsTrigger>
            <TabsTrigger value="email">Email &amp; Templates</TabsTrigger>
            <TabsTrigger value="announcements">
              Announcements ({announcementsQuery.data?.length ?? 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general">
            {settingsQuery.isLoading ? (
              <Skeleton className="h-64 w-full max-w-2xl rounded-xl" />
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveMutation.mutate({
                    supportEmail: resolvedEmail.trim(),
                    supportPhone: resolvedPhone.trim(),
                    minSupportedAppVersion: resolvedVersion.trim(),
                    gracePeriodDays: Number(resolvedGrace),
                    maintenanceNotice: resolvedNotice.trim(),
                  });
                }}
                className="max-w-2xl space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
              >
                <div className="flex items-center gap-2.5 border-b border-border pb-4">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary-ink">
                    <Settings className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-title-lg text-foreground">
                      Global Defaults &amp; Terminal Policy
                    </h2>
                    <p className="text-body-sm text-muted-foreground">
                      Changes apply across all active cafés and POS clients.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField
                    label="Support Email"
                    type="email"
                    value={resolvedEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    required
                  />
                  <TextField
                    label="Support Phone"
                    value={resolvedPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                    required
                  />
                  <TextField
                    label="Min Supported App Version"
                    value={resolvedVersion}
                    onChange={(e) => setMinVersion(e.target.value)}
                    required
                  />
                  <TextField
                    label="Past-Due Grace Period (Days)"
                    type="number"
                    value={resolvedGrace}
                    onChange={(e) => setGraceDays(e.target.value)}
                    required
                  />
                </div>

                <TextField
                  label="Maintenance Notice (All Cafés)"
                  value={resolvedNotice}
                  onChange={(e) => setNotice(e.target.value)}
                  placeholder="Leave empty when no maintenance is scheduled"
                />

                <Button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="min-h-10 gap-2 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover"
                >
                  {saveMutation.isPending ? "Saving..." : "Save Platform Settings"}
                </Button>
              </form>
            )}
          </TabsContent>

          <TabsContent value="email" className="space-y-6">
            {emailQuery.isLoading ? (
              <Skeleton className="h-64 w-full max-w-2xl rounded-xl" />
            ) : (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveEmailMutation.mutate();
                  }}
                  className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary-ink">
                        <Mail className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h2 className="text-title-lg text-foreground">
                          Email Provider Configuration
                        </h2>
                        <p className="text-body-sm text-muted-foreground">
                          SMTP secrets are write-only and never returned to the
                          browser.
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline">
                      {ec?.hasSecret ? "Secret Configured" : "No Secret"}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <SelectField
                      label="Provider Adapter"
                      value={resolvedProvider}
                      onValueChange={(v) =>
                        setEmailProvider(
                          v as "none" | "smtp" | "google_smtp" | "mailtrap",
                        )
                      }
                      options={[
                        { value: "none", label: "Disabled (Not Configured)" },
                        { value: "smtp", label: "Generic SMTP" },
                        { value: "google_smtp", label: "Google Workspace SMTP" },
                        { value: "mailtrap", label: "Mailtrap (Staging/Dev)" },
                      ]}
                    />
                    <TextField
                      label="SMTP Host"
                      value={resolvedHost}
                      onChange={(e) => setEmailHost(e.target.value)}
                      placeholder="smtp.mailtrap.io"
                    />
                    <TextField
                      label="SMTP Port"
                      type="number"
                      value={resolvedPort}
                      onChange={(e) => setEmailPort(e.target.value)}
                    />
                    <TextField
                      label="From Name"
                      value={resolvedFromName}
                      onChange={(e) => setEmailFromName(e.target.value)}
                    />
                    <TextField
                      label="From Email"
                      type="email"
                      value={resolvedFromEmail}
                      onChange={(e) => setEmailFromEmail(e.target.value)}
                      placeholder="no-reply@brezzapos.np"
                    />
                    <TextField
                      label="SMTP Username"
                      value={resolvedUsername}
                      onChange={(e) => setEmailUsername(e.target.value)}
                    />
                  </div>

                  <TextField
                    label="SMTP Password / API Secret (leave blank to keep existing)"
                    type="password"
                    value={emailSecret}
                    onChange={(e) => setEmailSecret(e.target.value)}
                    placeholder={ec?.hasSecret ? "••••••••••••" : "Enter secret"}
                  />

                  <Button
                    type="submit"
                    disabled={saveEmailMutation.isPending}
                    className="min-h-10 gap-2 rounded-full"
                  >
                    {saveEmailMutation.isPending
                      ? "Saving..."
                      : "Save Email Configuration"}
                  </Button>
                </form>

                <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
                  <h2 className="text-title-lg text-foreground">
                    Transactional Templates
                  </h2>
                  <ul className="divide-y divide-border">
                    {(ec?.templates ?? []).map((tpl) => (
                      <li
                        key={tpl.key}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">
                            {tpl.name}
                          </p>
                          <p className="truncate text-body-sm text-muted-foreground">
                            {tpl.subject}
                          </p>
                        </div>
                        <StatusBadge
                          status={tpl.enabled ? "active" : "paused"}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            )}
          </TabsContent>

          <TabsContent value="announcements" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-body-sm text-muted-foreground">
                Broadcast release notes, maintenance alerts, and notices to
                selected café cohorts.
              </p>
              <Button
                type="button"
                onClick={() => setAnnOpen(true)}
                className="min-h-10 gap-2 rounded-full"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>New Announcement</span>
              </Button>
            </div>

            {announcementsQuery.isLoading ? (
              <Skeleton className="h-40 w-full rounded-xl" />
            ) : (announcementsQuery.data ?? []).length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-6 text-center text-body-sm text-muted-foreground">
                No announcements created yet.
              </div>
            ) : (
              <section className="overflow-hidden rounded-xl border border-border bg-card">
                <ul className="divide-y divide-border">
                  {(announcementsQuery.data ?? []).map((ann) => (
                    <li
                      key={ann.id}
                      className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Megaphone
                            className="size-4 text-primary-ink"
                            aria-hidden="true"
                          />
                          <span className="font-medium text-foreground">
                            {ann.title}
                          </span>
                          <Badge variant="outline" className="capitalize">
                            {ann.audience}
                          </Badge>
                          <Badge variant="secondary" className="capitalize">
                            {ann.severity}
                          </Badge>
                          <StatusBadge status={ann.status} />
                        </div>
                        <p className="text-body-sm text-muted-foreground">
                          {ann.message}
                        </p>
                      </div>
                      {ann.status === "draft" ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => publishAnnMutation.mutate(ann.id)}
                          disabled={publishAnnMutation.isPending}
                          className="min-h-10 gap-2 rounded-full shrink-0"
                        >
                          <Send className="size-4" aria-hidden="true" />
                          <span>Publish</span>
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={annOpen} onOpenChange={setAnnOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Platform Announcement</DialogTitle>
            <DialogDescription>
              Draft an announcement for café tenants before publishing.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createAnnMutation.mutate();
            }}
            className="space-y-4"
          >
            <TextField
              label="Title"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              required
            />
            <TextField
              label="Message"
              value={annMessage}
              onChange={(e) => setAnnMessage(e.target.value)}
              required
            />
            <SelectField
              label="Target Audience"
              value={annAudience}
              onValueChange={(v) =>
                setAnnAudience(v as "all" | "trial" | "active" | "past_due")
              }
              options={[
                { value: "all", label: "All Cafés" },
                { value: "trial", label: "Trialing Cafés" },
                { value: "active", label: "Active Paid Cafés" },
                { value: "past_due", label: "Past-Due Cafés" },
              ]}
            />
            <SelectField
              label="Severity"
              value={annSeverity}
              onValueChange={(v) =>
                setAnnSeverity(v as "info" | "warning" | "maintenance")
              }
              options={[
                { value: "info", label: "Information" },
                { value: "warning", label: "Warning" },
                { value: "maintenance", label: "Maintenance" },
              ]}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAnnOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createAnnMutation.isPending}>
                {createAnnMutation.isPending ? "Saving..." : "Save Draft"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppSidebarLayout>
  );
}

export default PlatformSettingsPage;
