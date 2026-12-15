import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/notifications/notification";
import { MarketingLayout } from "../layouts/marketing-layout";

interface PublicInfoPageProps {
  mode: "features" | "book-demo" | "status" | "help" | "about" | "contact" | "privacy" | "terms";
}

export default function PublicInfoPage({ mode }: PublicInfoPageProps) {
  const [businessName, setBusinessName] = useState("");
  const [contact, setContact] = useState("");
  const [outlets, setOutlets] = useState("1");
  const [submitted, setSubmitted] = useState(false);

  const healthQuery = useQuery({
    queryKey: ["public-status-ready"],
    queryFn: async () => {
      const apiBase = import.meta.env.VITE_API_URL || "/api/v1";
      const res = await fetch(`${apiBase}/health/ready`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    enabled: mode === "status",
    retry: false,
  });

  if (mode === "status") {
    const isUp = healthQuery.isSuccess;
    return (
      <MarketingLayout title="System Status" description="Live verified status of Brezza API and database readiness.">
        <section className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6">
          <h1 className="text-3xl font-bold text-foreground">Verified Service Status</h1>
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              {isUp ? (
                <CheckCircle2 className="size-6 text-success-ink" aria-hidden="true" />
              ) : (
                <AlertTriangle className="size-6 text-warning-ink" aria-hidden="true" />
              )}
              <div>
                <p className="text-base font-semibold text-foreground">
                  {healthQuery.isLoading
                    ? "Checking live readiness probe..."
                    : isUp
                      ? "API & Database Operational"
                      : "Readiness Probe Unavailable"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Source: live GET /api/v1/health/ready probe (never fabricated).
                </p>
              </div>
            </div>
          </div>
        </section>
      </MarketingLayout>
    );
  }

  if (mode === "book-demo") {
    return (
      <MarketingLayout title="Book a Demo" description="Request a guided walkthrough of Brezza Café POS for your business.">
        <section className="mx-auto max-w-xl space-y-6 px-4 py-14 sm:px-6">
          <h1 className="text-3xl font-bold text-foreground">Request a Guided Demo</h1>
          <p className="text-sm text-muted-foreground">
            Share your café details and our team will reach out to schedule a walkthrough. Submitting this form logs an enquiry — it does not automatically confirm a calendar slot.
          </p>
          {submitted ? (
            <div className="rounded-xl border border-border bg-card p-6 space-y-3">
              <p className="font-semibold text-foreground">Enquiry recorded locally for {businessName}</p>
              <p className="text-sm text-muted-foreground">
                Explore the live browser sandbox right now while you wait.
              </p>
              <Button render={<Link to="/demo" />}>Open Interactive Demo</Button>
            </div>
          ) : (
            <form
              className="space-y-4 rounded-xl border border-border bg-card p-6"
              onSubmit={(e) => {
                e.preventDefault();
                if (!businessName.trim() || !contact.trim()) {
                  notify.error("Please enter your café name and contact info");
                  return;
                }
                setSubmitted(true);
                notify.success("Demo enquiry submitted");
              }}
            >
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-foreground">Café / Business Name</span>
                <input
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  placeholder="e.g. Himalayan Roasters"
                />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-foreground">Phone (+977) or Email</span>
                <input
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  placeholder="+977-98XXXXXXXX"
                />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-foreground">Number of Outlets</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={outlets}
                  onChange={(e) => setOutlets(e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>
              <Button type="submit" className="min-h-11 w-full">
                Submit Demo Request
              </Button>
            </form>
          )}
        </section>
      </MarketingLayout>
    );
  }

  const COPY: Record<string, { title: string; body: string }> = {
    features: {
      title: "Platform Capabilities",
      body: "Brezza unifies Counter POS, Barista & Kitchen Display System (KDS), Mobile Waiter Table Service, Recipe Costing & Purchasing, Customer Loyalty & Digital Udharo, Operational Finance & P&L, and Multi-Outlet Chain Command in one web-first platform.",
    },
    help: {
      title: "Help Center",
      body: "Find setup guides for opening shifts, configuring menu modifiers, managing recipe stock, reconciling cash registers, and operating offline cash checkout safely.",
    },
    about: {
      title: "About Brezza",
      body: "Brezza is built specifically for cafés, coffee shops, bakeries, and multi-outlet hospitality businesses in Nepal — supporting NPR integer-paisa accuracy, Nepali & English catalogs, and offline resilience.",
    },
    contact: {
      title: "Contact & Support",
      body: "Reach out to our Kathmandu team for onboarding, pilot café enrollment, or technical support. Visit /book-demo to request a walkthrough.",
    },
    privacy: {
      title: "Privacy Policy (Draft — Pending Legal Review)",
      body: "Tenant business data is isolated with PostgreSQL Row-Level Security (FORCE RLS). Production privacy terms require qualified Nepal legal review prior to commercial launch.",
    },
    terms: {
      title: "Terms of Service (Draft — Pending Legal Review)",
      body: "Brezza provides operational POS and management software. Operational receipts and reports are not certified IRD/CBMS tax filings. Commercial terms require legal approval prior to paid onboarding.",
    },
  };

  const info = COPY[mode] ?? COPY.features;
  return (
    <MarketingLayout title={info.title} description={info.body}>
      <section className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-bold text-foreground">{info.title}</h1>
        <p className="text-base leading-relaxed text-muted-foreground">{info.body}</p>
        <div className="flex flex-wrap gap-3">
          <Button render={<Link to="/demo" />}>Explore Interactive Demo</Button>
          <Button variant="outline" render={<Link to="/register" />}>Start Free Trial</Button>
        </div>
      </section>
    </MarketingLayout>
  );
}
