import { CheckCircle2, ChefHat, Minus, Plus, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { MarketingLayout } from "../layouts/marketing-layout";

interface DemoProduct {
  id: string;
  name: string;
  category: string;
  pricePaisa: bigint;
}

const SAMPLE_CATALOG: readonly DemoProduct[] = [
  { id: "esp", name: "Espresso", category: "Coffee", pricePaisa: 15000n },
  { id: "cap", name: "Cappuccino", category: "Coffee", pricePaisa: 24000n },
  { id: "lat", name: "Café Latte", category: "Coffee", pricePaisa: 26000n },
  { id: "chi", name: "Masala Chiya", category: "Tea", pricePaisa: 9000n },
  { id: "cro", name: "Butter Croissant", category: "Bakery", pricePaisa: 22000n },
  { id: "mom", name: "Chicken Momo", category: "Snacks", pricePaisa: 25000n },
];

interface DemoTicket {
  id: string;
  itemsSummary: string;
  totalPaisa: bigint;
  status: "new" | "preparing" | "ready";
}

export default function DemoPage() {
  const [cart, setCart] = useState<Record<string, number>>({ cap: 2, chi: 1 });
  const [cashTenderedNpr, setCashTenderedNpr] = useState("1000");
  const [tickets, setTickets] = useState<DemoTicket[]>([
    {
      id: "DEMO-101",
      itemsSummary: "2× Cappuccino, 1× Butter Croissant",
      totalPaisa: 70000n,
      status: "preparing",
    },
  ]);

  const totalPaisa = SAMPLE_CATALOG.reduce(
    (sum, item) => sum + item.pricePaisa * BigInt(cart[item.id] ?? 0),
    0n,
  );
  const tenderedPaisa = BigInt(Math.max(0, Math.round((Number(cashTenderedNpr) || 0) * 100)));
  const changePaisa = tenderedPaisa > totalPaisa ? tenderedPaisa - totalPaisa : 0n;

  const adjustQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const submitSimulatedOrder = () => {
    if (totalPaisa <= 0n) return;
    const summary = SAMPLE_CATALOG.filter((p) => (cart[p.id] ?? 0) > 0)
      .map((p) => `${cart[p.id]}× ${p.name}`)
      .join(", ");
    setTickets((prev) => [
      {
        id: `DEMO-${102 + prev.length}`,
        itemsSummary: summary,
        totalPaisa,
        status: "new",
      },
      ...prev,
    ]);
    setCart({});
  };

  const advanceTicket = (id: string) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.id !== id
          ? t
          : { ...t, status: t.status === "new" ? "preparing" : "ready" },
      ),
    );
  };

  const resetDemo = () => {
    setCart({ cap: 2, chi: 1 });
    setCashTenderedNpr("1000");
    setTickets([
      {
        id: "DEMO-101",
        itemsSummary: "2× Cappuccino, 1× Butter Croissant",
        totalPaisa: 70000n,
        status: "preparing",
      },
    ]);
  };

  return (
    <MarketingLayout
      title="Interactive Product Demo"
      description="Explore Brezza's counter POS, exact integer-paisa cash checkout, and live KDS workflow in an isolated browser sandbox."
    >
      <section className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge variant="secondary" className="rounded-full bg-warning-soft text-warning-soft-foreground">
              Isolated Synthetic Preview · Zero Production Data
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Interactive Counter &amp; KDS Sandbox
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="min-h-10 gap-2" onClick={resetDemo}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset Demo Data
            </Button>
            <Button className="min-h-10" render={<Link to="/register" />}>
              Start real workspace
            </Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Synthetic Catalog */}
          <div className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-7">
            <h2 className="text-base font-semibold text-foreground">Sample Café Menu (NPR)</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {SAMPLE_CATALOG.map((item) => {
                const qty = cart[item.id] ?? 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{item.name}</p>
                      <p className="breeze-money text-xs text-muted-foreground">
                        {item.category} · {formatPaisaToNpr(item.pricePaisa.toString())}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-10"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => adjustQty(item.id, -1)}
                      >
                        <Minus className="size-4" />
                      </Button>
                      <span className="breeze-money w-6 text-center text-sm font-semibold">{qty}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-10"
                        aria-label={`Add ${item.name}`}
                        onClick={() => adjustQty(item.id, 1)}
                      >
                        <Plus className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Simulated Checkout & Live KDS */}
          <div className="space-y-4 lg:col-span-5">
            <div className="space-y-4 rounded-xl border border-border bg-card p-5">
              <h2 className="text-base font-semibold text-foreground">Simulated Cash Checkout</h2>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total Due</span>
                <span className="breeze-money text-xl font-bold text-foreground">
                  {formatPaisaToNpr(totalPaisa.toString())}
                </span>
              </div>
              <label className="block space-y-1 text-sm">
                <span className="text-muted-foreground">Cash Received (NPR)</span>
                <input
                  type="number"
                  value={cashTenderedNpr}
                  onChange={(e) => setCashTenderedNpr(e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm tabular-nums"
                />
              </label>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Change Due</span>
                <span className="breeze-money font-semibold text-success-ink">
                  {formatPaisaToNpr(changePaisa.toString())}
                </span>
              </div>
              <Button
                type="button"
                className="min-h-12 w-full"
                disabled={totalPaisa <= 0n || tenderedPaisa < totalPaisa}
                onClick={submitSimulatedOrder}
              >
                Simulate Cash Sale &amp; Send to KDS
              </Button>
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-card p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <ChefHat className="size-4 text-primary-ink" aria-hidden="true" />
                Simulated Barista KDS Queue ({tickets.length})
              </h2>
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {t.id} · <span className="capitalize">{t.status}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{t.itemsSummary}</p>
                  </div>
                  {t.status !== "ready" ? (
                    <Button type="button" size="sm" variant="outline" className="min-h-10" onClick={() => advanceTicket(t.id)}>
                      {t.status === "new" ? "Start Preparing" : "Mark Ready"}
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-success-ink">
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      Ready
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
