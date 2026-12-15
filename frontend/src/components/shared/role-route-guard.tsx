import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context";
import { getDefaultRouteForRole } from "@/lib/rbac";

interface RoleRouteGuardProps {
  allowedRoles: string[];
  children: ReactNode;
}

export function RoleRouteGuard({
  allowedRoles,
  children,
}: RoleRouteGuardProps) {
  const { authChecked, isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Checking workspace access...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  const normalizedUserRole = user.role.trim().toLowerCase();
  const isAllowed = allowedRoles.some(
    (role) => role.trim().toLowerCase() === normalizedUserRole,
  );

  if (!isAllowed) {
    const fallbackRoute = getDefaultRouteForRole(user.role);
    const safeTarget =
      fallbackRoute === location.pathname
        ? "/access-unavailable"
        : fallbackRoute;
    return <Navigate to={safeTarget} replace />;
  }

  return <>{children}</>;
}
