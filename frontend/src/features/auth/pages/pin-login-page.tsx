import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronRight, MonitorSmartphone, Store } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { BrandLogo } from "@/components/shared/brand-logo";
import { OtpField } from "@/components/shared/form/otp-field";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  fetchOutlets,
  fetchStaffList,
  registerDevice,
} from "@/features/setup/api/setup.api";
import { useAuth } from "@/context";
import { getDefaultRouteForRole } from "@/lib/rbac";
import { loginWithPin } from "../api/auth.api";

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function PinLoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, deviceSlug, user, setSession, setDevice } = useAuth();

  const [selectedStaffSlug, setSelectedStaffSlug] = useState("");
  const [selectedOutletSlug, setSelectedOutletSlug] = useState("");
  const [terminalName, setTerminalName] = useState("Front Counter Web POS");
  const [pin, setPin] = useState("");

  const staffQuery = useQuery({
    queryKey: ["tenant-staff"],
    queryFn: fetchStaffList,
    enabled: isAuthenticated,
  });

  const outletsQuery = useQuery({
    queryKey: ["outlets"],
    queryFn: fetchOutlets,
    enabled: isAuthenticated,
  });

  const staffList = (staffQuery.data ?? []).filter((s) => s.hasPin);
  const activeStaffSlug =
    selectedStaffSlug ||
    staffList.find((s) => s.slug === user?.slug)?.slug ||
    staffList[0]?.slug ||
    "";
  const activeStaff = staffList.find((s) => s.slug === activeStaffSlug);

  const outletOptions = (outletsQuery.data ?? []).map((o) => ({
    value: o.slug,
    label: o.name,
  }));
  const activeOutletSlug = selectedOutletSlug || outletOptions[0]?.value || "";
  const activeOutletName =
    outletOptions.find((o) => o.value === activeOutletSlug)?.label ??
    "Select Outlet";

  const registerTerminalMutation = useMutation({
    mutationFn: () => {
      if (!activeOutletSlug) {
        throw new Error("Select an outlet to bind this terminal");
      }
      return registerDevice({
        outletSlug: activeOutletSlug,
        name: terminalName.trim() || "Web POS Terminal",
        platform: "web",
      });
    },
    onSuccess: (data) => {
      setDevice(data.device.slug, data.deviceKey);
      notify.success(`Terminal registered: ${data.device.name}`);
    },
    onError: (err) => {
      notify.error(err.message || "Unable to register terminal");
    },
  });

  const pinMutation = useMutation({
    mutationFn: loginWithPin,
    onSuccess: (data) => {
      setSession(data);
      setPin("");
      notify.success(`Shift unlocked for ${data.user.name}`);
      navigate(
        getDefaultRouteForRole(data.user.canonicalRole ?? data.user.role),
      );
    },
    onError: (err) => {
      setPin("");
      notify.error(err.message || "Invalid PIN");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deviceSlug) {
      notify.error("Register this terminal in Setup first");
      return;
    }
    if (!activeStaffSlug) {
      notify.error("Select a staff profile");
      return;
    }
    if (pin.length !== 4) {
      notify.error("Enter your 4-digit staff PIN");
      return;
    }

    pinMutation.mutate({
      userSlug: activeStaffSlug,
      deviceSlug,
      pin,
    });
  };

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-12">
      {/* Left Staff Switcher List (No Cards, Hairline Dividers) */}
      <aside className="flex flex-col justify-between gap-6 border-b border-border bg-muted p-5 sm:p-8 lg:col-span-5 lg:gap-8 lg:border-r lg:border-b-0 lg:p-12">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-md border border-border bg-card p-1.5">
            <BrandLogo variant="symbol" className="h-7 w-7" />
          </div>
          <div className="flex flex-col">
            <span className="text-title-lg text-foreground">Brezza</span>
            <span className="text-body-sm text-muted-foreground">
              {activeOutletName} · {deviceSlug ?? "Unregistered Terminal"}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-label-md text-muted-foreground">
              On-Duty Staff
            </span>
            <h2 className="text-headline-md text-foreground">
              Select your profile for fast PIN sign-in
            </h2>
          </div>

          <div className="flex max-h-[260px] flex-col divide-y divide-border overflow-y-auto border-y border-border lg:max-h-[380px]">
            {staffList.length === 0 ? (
              <div className="py-6 text-body-md text-muted-foreground">
                {isAuthenticated
                  ? "No staff profiles with PINs found."
                  : "Sign in with email first to load staff profiles."}
              </div>
            ) : (
              staffList.map((staff) => {
                const isSelected = staff.slug === activeStaffSlug;
                return (
                  <button
                    key={staff.slug}
                    type="button"
                    onClick={() => {
                      setSelectedStaffSlug(staff.slug);
                      setPin("");
                    }}
                    className={`flex items-center justify-between gap-3 rounded-sm px-2 py-3.5 text-left transition-colors ${
                      isSelected
                        ? "bg-primary-soft/60"
                        : "hover:bg-background/70"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-label-md text-foreground">
                        {getInitials(staff.name)}
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-title-md text-foreground">
                          {staff.name}
                        </span>
                        <span className="truncate text-body-sm text-muted-foreground">
                          {staff.role.replace(/_/g, " ")}
                          {staff.email ? ` · ${staff.email}` : ""}
                        </span>
                      </div>
                    </div>

                    {isSelected ? (
                      <Badge
                        variant="secondary"
                        className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-label-sm text-primary-soft-foreground"
                      >
                        Selected
                      </Badge>
                    ) : (
                      <ChevronRight
                        className="size-5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 text-body-sm text-muted-foreground">
          <Link
            to="/setup"
            className="text-label-md text-foreground hover:text-primary-ink"
          >
            Manage Terminal Setup
          </Link>
          <span className="tabular-nums">Offline Sync Ready</span>
        </div>
      </aside>

      {/* Right PIN Entry Form (No Card) */}
      <main className="flex flex-col items-center justify-center bg-background p-5 sm:p-8 lg:col-span-7 lg:p-12">
        <div className="flex w-full max-w-[420px] flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-display-lg text-balance text-foreground">
              Enter Staff PIN
            </h1>
            <p className="text-body-lg text-pretty text-muted-foreground">
              Signing in as {activeStaff?.name ?? "Staff"} · {activeOutletName}
            </p>
          </div>

          {!deviceSlug ? (
            <Alert>
              <MonitorSmartphone className="size-4" aria-hidden="true" />
              <AlertTitle>Terminal not registered yet</AlertTitle>
              <AlertDescription className="flex flex-col gap-3">
                {isAuthenticated ? (
                  <>
                    <span>
                      Bind this browser terminal to{" "}
                      <strong>{activeOutletName}</strong> to enable fast staff
                      PIN sign-in.
                    </span>
                    <TextField
                      label="Terminal Name"
                      icon={MonitorSmartphone}
                      value={terminalName}
                      onChange={(e) => setTerminalName(e.target.value)}
                      placeholder="Front Counter Web POS"
                    />
                    <Button
                      type="button"
                      disabled={
                        registerTerminalMutation.isPending || !activeOutletSlug
                      }
                      onClick={() => registerTerminalMutation.mutate()}
                      className="h-10 w-full gap-2 rounded-full bg-primary text-label-md text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
                    >
                      <span>
                        {registerTerminalMutation.isPending
                          ? "Registering terminal..."
                          : "Register This Terminal"}
                      </span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Button>
                  </>
                ) : (
                  <span>
                    Sign in with your manager or owner email first so this
                    browser can be registered as an authorized POS terminal.
                  </span>
                )}
              </AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <SelectField
              label="Outlet"
              icon={Store}
              options={outletOptions}
              value={activeOutletSlug}
              onValueChange={setSelectedOutletSlug}
              placeholder="Select an outlet"
            />

            <OtpField
              label="4-Digit Staff PIN"
              length={4}
              value={pin}
              onChange={setPin}
              helperText="Seeded demo PIN: 1234"
              required
            />

            <Button
              type="submit"
              disabled={pinMutation.isPending || pin.length < 4}
              className="h-11 w-full gap-2 rounded-full bg-primary text-label-lg text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
            >
              <span>
                {pinMutation.isPending
                  ? "Verifying PIN..."
                  : "Clock In & Open Shift"}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Link
              to="/"
              className="text-label-md text-foreground underline underline-offset-2 transition-colors hover:text-primary-ink"
            >
              Sign in with email instead
            </Link>
            <Link
              to="/setup"
              className="text-label-md text-muted-foreground underline underline-offset-2 transition-colors hover:text-primary-ink"
            >
              Terminal Setup
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default PinLoginPage;
