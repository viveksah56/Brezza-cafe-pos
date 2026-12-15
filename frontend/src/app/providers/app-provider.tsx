import { type ReactNode } from "react";
import { NotificationToaster } from "@/components/shared/feedback/notification-toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context";
import { QueryProvider } from "./query-provider";
import { ThemeProvider } from "./theme-provider";

export function AppProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <QueryProvider>
        <AuthProvider>
          <TooltipProvider delay={300}>
            {children}
            <NotificationToaster />
          </TooltipProvider>
        </AuthProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
