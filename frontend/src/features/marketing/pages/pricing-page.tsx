import { Check } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarketingLayout } from "../layouts/marketing-layout";

const PREVIEW_PLANS = [
  {
    id: "starter",
    name: "Starter",
    target: "Independent cafés & tea shops",
    monthlyNpr: 1999,
    perOutlet: false,
    features: [
      "1 outlet · up to 5 staff accounts",
      "Counter POS, cash register & shift closing",
      "Offline cash queue & receipt printing",
      "Basic daily sales & payment reports",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    target: "Growing cafés & busy dining rooms",
    monthlyNpr: 4999,
    perOutlet: false,
    popular: true,
    features: [
      "Up to 2 outlets · up to 15 staff accounts",
      "Barista & Kitchen Display System (KDS)",
      "Recipe costing, stock ledger & purchasing",
      "Customer loyalty & Udharo credit ledger",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    target: "Multi-outlet café chains",
    monthlyNpr: 8999,
    perOutlet: true,
    features: [
      "Multi-outlet chain command & menu overrides",
      "Inter-outlet stock transfers & in-transit tracking",
      "Consolidated P&L, COGS & accountant exports",
      "Delegated manager approval workflows & audit logs",
    ],
  },
] as const;

export default function PricingPage() {
  const [annual, setAnnual] = useState(false);
  const [outlets, setOutlets] = useState(1);

  return (
    <MarketingLayout
      title="Pricing"
      description="Transparent NPR subscription plans for independent cafés, growing coffee shops, and multi-outlet chains in Nepal."
    >
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-2xl space-y-3">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Simple, transparent pricing in NPR
          </h1>
          <p className="text-base text-muted-foreground">
            Illustrative preview pricing below. Final checkout totals are always calculated server-side from published plan versions.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <div className="inline-flex rounded-full border border-border bg-card p-1" role="group" aria-label="Billing interval">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`min-h-10 rounded-full px-4 text-sm font-medium ${
                !annual ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`min-h-10 rounded-full px-4 text-sm font-medium ${
                annual ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              Annual (Save 15%)
            </button>
          </div>

          <label className="flex items-center gap-2 text-sm text-foreground">
            <span>Outlets:</span>
            <input
              type="number"
              min={1}
              max={50}
              value={outlets}
              onChange={(e) => setOutlets(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              className="h-10 w-20 rounded-md border border-input bg-background px-3 text-sm tabular-nums"
            />
          </label>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {PREVIEW_PLANS.map((plan) => {
            const base = annual ? Math.round(plan.monthlyNpr * 0.85) : plan.monthlyNpr;
            const total = plan.perOutlet ? base * outlets : base;
            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-2xl border bg-card p-6 ${
                  "popular" in plan && plan.popular ? "border-primary" : "border-border"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-bold text-foreground">{plan.name}</h2>
                    {"popular" in plan && plan.popular ? (
                      <Badge className="rounded-full">Most Popular</Badge>
                    ) : null}
                  </div>
                  <p className="text-sm text-muted-foreground">{plan.target}</p>
                  <div className="pt-2">
                    <span className="breeze-money text-3xl font-bold text-foreground">
                      NPR {total.toLocaleString()}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {" "}
                      / month{plan.perOutlet ? ` (${outlets} outlet${outlets > 1 ? "s" : ""})` : ""}
                    </span>
                  </div>
                  <ul className="space-y-2.5 pt-2 text-sm text-foreground">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-primary-ink" aria-hidden="true" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 flex flex-col gap-2">
                  <Button className="min-h-11 w-full" render={<Link to="/register" />}>
                    Start free trial
                  </Button>
                  <Button variant="outline" className="min-h-11 w-full" render={<Link to="/book-demo" />}>
                    Talk to sales
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </MarketingLayout>
  );
}
