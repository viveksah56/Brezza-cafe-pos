import { Split } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  formatPaisaToNpr,
  parseNprInputToPaisaString,
} from "@/lib/money/paisa";
import type { SplitBillPayload } from "../../api/payments.api";

interface SplitBillPanelProps {
  orderTotalPaisa: string;
  isPending: boolean;
  onApplySplit: (payload: SplitBillPayload) => void;
  onCancel: () => void;
}

export function SplitBillPanel({
  orderTotalPaisa,
  isPending,
  onApplySplit,
  onCancel,
}: SplitBillPanelProps) {
  const [mode, setMode] = useState<"equal" | "custom" | "percentage">("equal");
  const [parts, setParts] = useState("2");
  const totalNpr = Number(orderTotalPaisa) / 100;
  const halfNpr = (totalNpr / 2).toFixed(2);
  const remNpr = (totalNpr - Number(halfNpr)).toFixed(2);

  const [customAmounts, setCustomAmounts] = useState<string[]>([halfNpr, remNpr]);
  const [percentages, setPercentages] = useState<string[]>(["50", "50"]);

  const handleSubmit = () => {
    if (mode === "equal") {
      const count = Math.min(20, Math.max(2, Number(parts) || 2));
      onApplySplit({ splitType: "equal", parts: count });
      return;
    }
    if (mode === "custom") {
      const amountsPaisa = customAmounts.map((val) =>
        parseNprInputToPaisaString(val || "0"),
      );
      onApplySplit({ splitType: "custom", amountsPaisa });
      return;
    }
    const percentagesBps = percentages.map((p) =>
      Math.round((Number(p) || 0) * 100),
    );
    onApplySplit({ splitType: "percentage", percentagesBps });
  };

  const customSumPaisa = (() => {
    try {
      return customAmounts.reduce(
        (acc, val) => acc + BigInt(parseNprInputToPaisaString(val || "0")),
        0n,
      );
    } catch {
      return -1n;
    }
  })();

  const customValid =
    customSumPaisa === BigInt(orderTotalPaisa) &&
    customAmounts.every((v) => Number(v) > 0);

  const pctSum = percentages.reduce((acc, v) => acc + (Number(v) || 0), 0);
  const pctValid =
    Math.round(pctSum * 100) === 10000 &&
    percentages.every((v) => Number(v) > 0);

  const canSubmit =
    mode === "equal" ? true : mode === "custom" ? customValid : pctValid;

  return (
    <div className="space-y-3 rounded-xl border border-border bg-muted/35 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <Split className="size-4 text-primary-ink" aria-hidden="true" />
          Split Order Bill ({formatPaisaToNpr(orderTotalPaisa)})
        </p>
        <div className="inline-flex rounded-lg border border-border bg-background p-0.5 text-xs">
          {(["equal", "custom", "percentage"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-md px-2.5 py-1 font-medium capitalize transition-colors ${
                mode === m
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {mode === "equal" ? (
        <div className="flex items-center gap-2">
          <label htmlFor="split-guest-count" className="text-xs text-muted-foreground">
            Number of guests
          </label>
          <input
            id="split-guest-count"
            type="number"
            min={2}
            max={20}
            value={parts}
            onChange={(e) => setParts(e.target.value)}
            className="h-9 w-20 rounded-md border border-input bg-background px-2.5 text-sm tabular-nums"
          />
        </div>
      ) : null}

      {mode === "custom" ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {customAmounts.map((val, idx) => (
              <div key={idx} className="space-y-1">
                <label className="text-xs text-muted-foreground">
                  Bill {idx + 1} (NPR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={val}
                  onChange={(e) => {
                    const next = [...customAmounts];
                    next[idx] = e.target.value;
                    setCustomAmounts(next);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm tabular-nums"
                />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between text-xs">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setCustomAmounts([...customAmounts, "0"])}
            >
              + Add Bill
            </Button>
            <span
              className={
                customValid
                  ? "font-medium text-success-ink"
                  : "font-medium text-destructive-ink"
              }
            >
              {customValid
                ? "Matches order total"
                : `Sum must equal ${formatPaisaToNpr(orderTotalPaisa)}`}
            </span>
          </div>
        </div>
      ) : null}

      {mode === "percentage" ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {percentages.map((val, idx) => (
              <div key={idx} className="space-y-1">
                <label className="text-xs text-muted-foreground">
                  Bill {idx + 1} (%)
                </label>
                <input
                  type="number"
                  step="1"
                  value={val}
                  onChange={(e) => {
                    const next = [...percentages];
                    next[idx] = e.target.value;
                    setPercentages(next);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm tabular-nums"
                />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between text-xs">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setPercentages([...percentages, "0"])}
            >
              + Add Share
            </Button>
            <span
              className={
                pctValid
                  ? "font-medium text-success-ink"
                  : "font-medium text-destructive-ink"
              }
            >
              Total: {pctSum.toFixed(0)}% (must be 100%)
            </span>
          </div>
        </div>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={isPending || !canSubmit}
          onClick={handleSubmit}
        >
          {isPending ? "Splitting..." : "Apply Split"}
        </Button>
      </div>
    </div>
  );
}
