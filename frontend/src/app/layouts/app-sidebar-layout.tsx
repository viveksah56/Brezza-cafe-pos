import {
  ChevronsUpDown,
  LogOut,
  Moon,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";
import { type ReactNode, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import type { SidebarNavGroup } from "@/app/config/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { IconContainer } from "@/components/shared/icons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/context";
import { UserRole } from "@/lib/enums/domain.enum";
import { getUserInitials } from "@/utils/user-initials";

interface AppSidebarLayoutProps {
  navGroups: SidebarNavGroup[];
  badgeLabel?: string;
  headerTitle?: string;
  headerActions?: ReactNode;
  children: ReactNode;
}

function AppSidebarInner({
  navGroups,
  badgeLabel,
  headerTitle,
  headerActions,
  children,
}: Required<Pick<AppSidebarLayoutProps, "navGroups" | "badgeLabel" | "children">> &
  Pick<AppSidebarLayoutProps, "headerTitle" | "headerActions">) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, tenant, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const { isMobile, setOpenMobile } = useSidebar();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const isPlatformAdmin =
    user?.canonicalRole === UserRole.PLATFORM_ADMIN ||
    user?.role === UserRole.PLATFORM_ADMIN;

  const effectiveBadgeLabel = isPlatformAdmin ? "Platform Admin" : badgeLabel;

  const workspaceLabel = isPlatformAdmin
    ? "Brezza Control · Platform Admin"
    : `${tenant?.name ?? "Brezza Café"} · ${user?.assignedOutlet?.name ?? "Workspace"}`;

  const userInitials = getUserInitials(user?.name, "U");

  const handleConfirmLogout = async () => {
    await logout();
    notify.success("Signed out successfully");
    navigate("/");
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  const homeRoute = navGroups[0]?.items[0]?.to ?? "/setup";

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[40px] focus:items-center focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      >
        Skip to main content
      </a>
      <Sidebar collapsible="icon" variant="inset">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                tooltip="Brezza"
                render={
                  <Link
                    to={homeRoute}
                    onClick={() => {
                      if (isMobile) setOpenMobile(false);
                    }}
                  />
                }
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft">
                  <BrandLogo variant="symbol" className="size-5 shrink-0" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold text-sidebar-foreground">
                    Brezza
                  </span>
                  <span className="truncate text-xs text-sidebar-foreground">
                    {effectiveBadgeLabel}
                  </span>
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarSeparator className="mx-0" />

        <SidebarContent>
          {navGroups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      location.pathname === item.to ||
                      (item.to !== "/admin" &&
                        item.to !== "/owner" &&
                        location.pathname.startsWith(`${item.to}/`));

                    return (
                      <SidebarMenuItem key={`${item.to}-${item.title}`}>
                        <SidebarMenuButton
                          isActive={isActive}
                          tooltip={item.title}
                          className="data-active:bg-primary-soft data-active:text-primary-ink"
                          render={
                            <Link
                              to={item.to}
                              onClick={() => {
                                if (isMobile) setOpenMobile(false);
                              }}
                            />
                          }
                        >
                          <IconContainer
                            tone={item.tone}
                            size="xs"
                            className="group-data-[collapsible=icon]:size-5"
                          >
                            <Icon className="size-4 shrink-0" aria-hidden="true" />
                          </IconContainer>
                          <span className="truncate">{item.title}</span>
                        </SidebarMenuButton>
                        {item.badge !== undefined ? (
                          <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
                        ) : null}
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarSeparator className="mx-0" />

        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <SidebarMenuButton
                      size="lg"
                      tooltip={user?.name ?? "Account"}
                      className="data-[popup-open]:bg-sidebar-accent data-[popup-open]:text-sidebar-accent-foreground"
                    />
                  }
                >
                  <Avatar size="sm" className="rounded-lg">
                    <AvatarFallback className="rounded-lg bg-primary-soft text-xs font-semibold text-primary-ink">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold text-sidebar-foreground">
                      {user?.name ?? "User"}
                    </span>
                    <span className="truncate text-xs text-sidebar-foreground capitalize">
                      {user?.role?.replaceAll("_", " ") ?? "session"}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side={isMobile ? "bottom" : "right"}
                  align="end"
                  sideOffset={6}
                  className="min-w-56 rounded-2xl"
                >
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="p-2 font-normal">
                      <div className="flex items-center gap-2.5 text-left text-sm">
                        <Avatar size="default">
                          <AvatarFallback className="bg-primary-soft text-xs font-semibold text-primary-ink">
                            {userInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                          <span className="truncate font-semibold text-foreground">
                            {user?.name ?? "Signed-in User"}
                          </span>
                          <span className="truncate text-xs text-muted-foreground">
                            {user?.email ?? "No email on file"}
                          </span>
                        </div>
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={toggleTheme}>
                    {resolvedTheme === "dark" ? (
                      <Sun className="size-4" aria-hidden="true" />
                    ) : (
                      <Moon className="size-4" aria-hidden="true" />
                    )}
                    <span>
                      {resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setLogoutConfirmOpen(true)}
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <SidebarTrigger className="size-9 shrink-0 rounded-md" />
            <Separator orientation="vertical" className="h-4" />
            <span className="truncate text-label-md text-foreground">
              {headerTitle ? `${workspaceLabel} · ${headerTitle}` : workspaceLabel}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {headerActions}
            <Badge
              variant="secondary"
              className="hidden rounded-full bg-muted px-2.5 py-0.5 text-label-sm text-muted-foreground sm:inline-flex"
            >
              Nepal · NPR
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              title={
                resolvedTheme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              className="size-9 shrink-0 rounded-full"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="size-4" aria-hidden="true" />
              ) : (
                <Moon className="size-4" aria-hidden="true" />
              )}
            </Button>
            <HoverCard>
              <HoverCardTrigger
                render={
                  <button
                    type="button"
                    aria-label={
                      user?.name
                        ? `${userInitials} ${user.name} account details`
                        : `${userInitials} Account details`
                    }
                    className="rounded-full outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  />
                }
              >
                <Avatar size="default" aria-hidden="true">
                  <AvatarFallback className="bg-primary-soft text-xs font-semibold text-primary-ink">
                    <span aria-hidden="true">{userInitials}</span>
                  </AvatarFallback>
                </Avatar>
              </HoverCardTrigger>
              <HoverCardContent align="end" sideOffset={8} className="w-64 rounded-2xl p-3.5">
                <div className="flex items-center gap-3">
                  <Avatar size="lg">
                    <AvatarFallback className="bg-primary-soft text-sm font-semibold text-primary-ink">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {user?.name ?? "Signed-in User"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user?.email ?? "No email on file"}
                    </p>
                    {user?.role ? (
                      <Badge
                        variant="secondary"
                        className="mt-1.5 rounded-full px-2 py-0 text-[10px] font-medium capitalize"
                      >
                        {user.role.replace(/_/g, " ")}
                      </Badge>
                    ) : null}
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          </div>
        </header>

        <div
          id="main-content"
          tabIndex={-1}
          className="breeze-page min-w-0 flex-1 py-6 focus:outline-none"
        >
          {children}
        </div>
        <footer className="border-t border-border/60 bg-background/80 px-6 py-3 text-center text-xs text-muted-foreground">
          © 2026 Bibek Sah · Brezza Café POS. All rights reserved.
        </footer>
      </SidebarInset>

      <ConfirmDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        title="Sign out of Brezza?"
        description="Your active session cookie will be cleared and you will return to the sign-in screen."
        confirmLabel="Sign out"
        variant="destructive"
        onConfirm={handleConfirmLogout}
      />
    </>
  );
}

export function AppSidebarLayout({
  navGroups,
  badgeLabel = "Control",
  headerTitle,
  headerActions,
  children,
}: AppSidebarLayoutProps) {
  return (
    <SidebarProvider>
      <AppSidebarInner
        navGroups={navGroups}
        badgeLabel={badgeLabel}
        headerTitle={headerTitle}
        headerActions={headerActions}
      >
        {children}
      </AppSidebarInner>
    </SidebarProvider>
  );
}
