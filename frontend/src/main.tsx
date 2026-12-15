import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppProvider } from "@/app/providers/app-provider";
import { RouteConfig } from "@/app/router/route-config";
import "@/lib/i18n";
import "./styles/globals.css";

if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProvider>
      <RouteConfig />
    </AppProvider>
  </StrictMode>,
);
