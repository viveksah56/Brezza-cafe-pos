import { ShieldAlert, LogOut, KeyRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/context";

export default function AccessUnavailablePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="mb-6">
        <BrandLogo />
      </div>

      <Card className="w-full max-w-md border-border/80 shadow-sm">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl font-semibold tracking-tight">
            Workspace Access Unavailable
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            {user
              ? `Your account (${user.name}${user.role ? ` · ${user.role}` : ""}) does not have an active permitted workspace.`
              : "This account does not have an active permitted workspace."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-2">
          <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            Contact your café owner or platform administrator if you believe
            this role or outlet assignment should be enabled.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="default"
              className="flex-1"
              onClick={handleSignOut}
            >
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              Sign Out
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => navigate("/pin-login")}
            >
              <KeyRound className="mr-2 h-4 w-4" aria-hidden="true" />
              Staff PIN Pad
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
