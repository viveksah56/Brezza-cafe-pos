import {
  ArrowRight,
  BarChart3,
  Building2,
  ChefHat,
  CreditCard,
  Layers,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarketingLayout } from "../layouts/marketing-layout";

const OUTCOMES = [
  {
    icon: CreditCard,
    title: "Serve customers faster",
    description:
      "Touch-friendly counter POS with Nepal NPR quick denominations, modifiers, held tickets, split bills, and offline cash resilience.",
    to: "/features/pos",
  },
  {
    icon: ChefHat,
    title: "Keep kitchen & bar in sync",
    description:
      "Live 3-lane Barista & Kitchen Display System with station filters, elapsed timers, overdue alerts, and safe ticket recall.",
    to: "/features/kitchen-display",
  },
  {
    icon: Layers,
    title: "Know the real cost of every cup",
    description:
      "Versioned recipes, weighted-average stock valuation, purchase orders, partial receiving, stock counts, and wastage tracking.",
    to: "/features/inventory",
  },
  {
    icon: Users,
    title: "Track loyalty & digital Udharo",
    description:
      "Immutable loyalty points ledger and credit-limited Udharo receivables with FIFO repayments and marketing consent controls.",
    to: "/features/udharo",
  },
  {
    icon: BarChart3,
    title: "Understand café profitability",
    description:
      "Exact integer-paisa P&L, COGS, operating expenses, shift cash reconciliation, and accountant-ready exports.",
    to: "/features/reporting",
  },
  {
    icon: Building2,
    title: "Manage every branch from one place",
    description:
      "Central base menu with per-outlet price overrides, inter-outlet stock transfers with in-transit tracking, and consolidated metrics.",
    to: "/features/multi-outlet",
  },
] as const;

export default function LandingPage() {
  return (
    <MarketingLayout
      title="Café POS & Operations Platform for Nepal"
      description="Run your café and grow your business with Brezza — orders, payments, recipe costing, Udharo, and multi-outlet control."
    >
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-3xl space-y-6">
          <Badge variant="secondary" className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-soft-foreground">
            Built for cafés, coffee shops &amp; bakeries in Nepal
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Run your café. Grow your business.
          </h1>
          <p className="text-lg leading-relaxed text-muted-foreground sm:text-xl">
            One powerful platform for orders, payments, inventory, customers and every branch of your café.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button size="lg" className="min-h-12 gap-2 px-6" render={<Link to="/register" />}>
              Start free trial
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button size="lg" variant="outline" className="min-h-12 px-6" render={<Link to="/demo" />}>
              Explore live demo
            </Button>
          </div>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-primary-ink" aria-hidden="true" />
            Web-first POS · Integer-paisa accuracy · Tenant-isolated PostgreSQL RLS
          </p>
        </div>
      </section>

      {/* Outcomes Grid */}
      <section className="border-y border-border bg-card/60 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Built for real counter speed and daily control
            </h2>
            <p className="text-base text-muted-foreground">
              Every role — cashier, barista, waiter, branch manager, accountant, and owner — works from one authoritative system.
            </p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {OUTCOMES.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  to={item.to}
                  className="group rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
                >
                  <div className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground group-hover:text-primary-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="rounded-2xl border border-border bg-card p-8 sm:p-12">
          <div className="max-w-2xl space-y-4">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Your café deserves a better way to operate.
            </h2>
            <p className="text-base text-muted-foreground">
              Try the interactive counter demo right in your browser, or create your café workspace in minutes.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button size="lg" className="min-h-12 px-6" render={<Link to="/register" />}>
                Create café account
              </Button>
              <Button size="lg" variant="outline" className="min-h-12 px-6" render={<Link to="/book-demo" />}>
                Book a demo
              </Button>
              <Button size="lg" variant="ghost" className="min-h-12 px-6" render={<Link to="/pricing" />}>
                View pricing
              </Button>
            </div>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
