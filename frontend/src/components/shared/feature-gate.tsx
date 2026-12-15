import { useQuery } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context";
import { fetchMyEntitlements } from "@/features/platform-admin/api/platform-saas.api";

interface FeatureGateProps {
  feature: string;
  children: ReactNode;
  fallback?: ReactNode;
  title?: string;
  description?: string;
  upgradeHref?: string;
}

function useMyEntitlements() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ["my-entitlements"],
    queryFn: fetchMyEntitlements,
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
}

export function FeatureGate({
  feature,
  children,
  fallback,
  title = "Feature locked on current plan",
  description = "Upgrade your subscription plan or request an entitlement override to unlock this capability.",
  upgradeHref = "/owner/billing",
}: FeatureGateProps) {
  const navigate = useNavigate();
  const { data, isLoading } = useMyEntitlements();

  if (isLoading) {
    return <>{children}</>;
  }

  const gate = data?.features?.[feature];
  if (!data || gate?.enabled) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-6">
      <div className="flex items-center gap-2.5 text-foreground">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Lock className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-title-md font-semibold">{title}</h3>
          <p className="text-body-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <Button
        type="button"
        size="sm"
        onClick={() => navigate(upgradeHref)}
        className="min-h-10 rounded-full"
      >
        View Plans &amp; Upgrade
      </Button>
    </div>
  );
}
