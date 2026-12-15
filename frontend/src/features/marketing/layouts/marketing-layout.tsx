import { Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "next-themes";
import { type ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";

interface MarketingLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
}

const NAV_LINKS = [
  { label: "Features", to: "/features" },
  { label: "Pricing", to: "/pricing" },
  { label: "Live Demo", to: "/demo" },
  { label: "Help", to: "/help" },
  { label: "Status", to: "/status" },
] as const;

export function MarketingLayout({
  title,
  description,
  children,
}: MarketingLayoutProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.title = `${title} · Brezza`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content", description);
    }
  }, [title, description]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#marketing-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/home"
            className="flex items-center gap-2.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft">
              <BrandLogo variant="symbol" className="size-5" />
            </span>
            <span className="text-base font-bold tracking-tight">Brezza</span>
          </Link>

          <nav aria-label="Primary marketing navigation" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex min-h-10 items-center rounded-md px-3 text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary-soft text-primary-soft-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-10"
              aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            >
              {resolvedTheme === "dark" ? (
                <Sun className="size-4" aria-hidden="true" />
              ) : (
                <Moon className="size-4" aria-hidden="true" />
              )}
            </Button>
            <Button variant="ghost" className="min-h-10" render={<Link to="/login" />}>
              Log in
            </Button>
            <Button className="min-h-10" render={<Link to="/register" />}>
              Start free trial
            </Button>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 md:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>

        {mobileOpen ? (
          <div className="border-t border-border bg-card px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile marketing navigation">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-foreground hover:bg-muted"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                <Button variant="outline" className="min-h-11 w-full" render={<Link to="/login" onClick={() => setMobileOpen(false)} />}>
                  Log in
                </Button>
                <Button className="min-h-11 w-full" render={<Link to="/register" onClick={() => setMobileOpen(false)} />}>
                  Start free trial
                </Button>
              </div>
            </nav>
          </div>
        ) : null}
      </header>

      <main id="marketing-main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <p className="text-sm font-bold text-foreground">Brezza Café POS</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Multi-tenant café &amp; restaurant operations platform built for Nepal. Web-first POS, KDS, recipe costing, Udharo, and multi-outlet control.
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Product</p>
              <ul className="space-y-1.5 text-sm">
                <li><Link to="/features" className="text-foreground hover:underline">Features</Link></li>
                <li><Link to="/pricing" className="text-foreground hover:underline">Pricing</Link></li>
                <li><Link to="/demo" className="text-foreground hover:underline">Interactive Demo</Link></li>
                <li><Link to="/book-demo" className="text-foreground hover:underline">Book a Demo</Link></li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Resources</p>
              <ul className="space-y-1.5 text-sm">
                <li><Link to="/help" className="text-foreground hover:underline">Help Center</Link></li>
                <li><Link to="/status" className="text-foreground hover:underline">System Status</Link></li>
                <li><Link to="/about" className="text-foreground hover:underline">About</Link></li>
                <li><Link to="/contact" className="text-foreground hover:underline">Contact</Link></li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Legal</p>
              <ul className="space-y-1.5 text-sm">
                <li><Link to="/privacy" className="text-foreground hover:underline">Privacy Policy</Link></li>
                <li><Link to="/terms" className="text-foreground hover:underline">Terms of Service</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-border pt-6 text-xs text-muted-foreground">
            © {new Date().getFullYear()} Brezza. Web-first SaaS platform for cafés in Nepal. Operational reports are not certified IRD/CBMS fiscal filings.
          </div>
        </div>
      </footer>
    </div>
  );
}
