import { Printer } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { OrderReceiptData } from "@/features/reports/api/reports.api";
import { formatPaisaToNpr } from "@/lib/money/paisa";

export function ReceiptPrintView({
  receipt,
  onReprint,
}: {
  receipt: OrderReceiptData;
  onReprint?: (format: "thermal_58mm" | "thermal_80mm" | "a4_pdf") => void;
}) {
  const [paperWidth, setPaperWidth] = useState<"58mm" | "80mm" | "a4">("80mm");
  const snap = receipt.snapshot;

  const widthClass =
    paperWidth === "58mm"
      ? "max-w-[220px]"
      : paperWidth === "80mm"
        ? "max-w-[300px]"
        : "max-w-2xl";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div className="flex gap-1.5">
          {(["58mm", "80mm", "a4"] as const).map((w) => (
            <Button
              key={w}
              size="sm"
              variant={paperWidth === w ? "default" : "outline"}
              onClick={() => setPaperWidth(w)}
            >
              {w.toUpperCase()}
            </Button>
          ))}
        </div>
        <div className="flex gap-2">
          {onReprint ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                onReprint(
                  paperWidth === "58mm"
                    ? "thermal_58mm"
                    : paperWidth === "80mm"
                      ? "thermal_80mm"
                      : "a4_pdf",
                )
              }
            >
              Log Reprint Copy
            </Button>
          ) : null}
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="mr-1.5 size-4" />
            Print
          </Button>
        </div>
      </div>

      <div
        className={`${widthClass} mx-auto rounded-lg border border-border bg-white p-4 font-mono text-xs text-black print:border-0 print:p-0`}
      >
        <div className="border-b border-dashed border-black/40 pb-2 text-center">
          <p className="text-sm font-bold">{snap.businessName}</p>
          <p>{snap.outletName}</p>
          {snap.outletAddress ? <p>{snap.outletAddress}</p> : null}
          <p className="mt-1 font-semibold">
            {receipt.isPartial ? "PARTIAL PAYMENT SLIP" : "OPERATIONAL RECEIPT"}
          </p>
          {receipt.reprintCount > 0 ? (
            <p className="font-bold">COPY / REPRINT #{receipt.reprintCount}</p>
          ) : null}
        </div>

        <div className="my-2 space-y-0.5 border-b border-dashed border-black/40 pb-2">
          <p>Receipt: {receipt.receiptNumber}</p>
          <p>Order: {snap.orderNumber}</p>
          <p>Date: {snap.issuedAtAd}</p>
        </div>

        <div className="my-2 space-y-1 border-b border-dashed border-black/40 pb-2">
          {snap.items.map((item, idx) => (
            <div key={idx} className="flex justify-between gap-2">
              <span>
                {item.quantity}x {item.name}
                {item.variant ? ` (${item.variant})` : ""}
              </span>
              <span className="tabular-nums">
                {formatPaisaToNpr(item.lineTotalPaisa)}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-0.5 border-b border-dashed border-black/40 pb-2">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatPaisaToNpr(snap.subtotalPaisa)}</span>
          </div>
          {BigInt(snap.discountPaisa) > 0n ? (
            <div className="flex justify-between">
              <span>Discount</span>
              <span>-{formatPaisaToNpr(snap.discountPaisa)}</span>
            </div>
          ) : null}
          <div className="flex justify-between">
            <span>VAT</span>
            <span>{formatPaisaToNpr(snap.vatPaisa)}</span>
          </div>
          <div className="flex justify-between font-bold">
            <span>Total</span>
            <span>{formatPaisaToNpr(snap.totalPaisa)}</span>
          </div>
          <div className="flex justify-between">
            <span>Paid</span>
            <span>{formatPaisaToNpr(snap.paidPaisa)}</span>
          </div>
        </div>

        <p className="mt-2 text-center text-[10px] opacity-80">
          {snap.fiscalDisclaimer}
        </p>
      </div>
    </div>
  );
}
