import { Delete, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatPaisaToNpr,
  parseNprInputToPaisaString,
} from "@/lib/money/paisa";

interface NumericKeypadProps {
  value: string;
  onChange: (next: string) => void;
  amountDuePaisa: string;
}

const QUICK_DENOMINATIONS_NPR = [100, 500, 1000, 2000] as const;
const DIGITS = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "00", "0", "."] as const;

function paisaToInputNpr(paisaStr: string): string {
  const p = BigInt(paisaStr || "0");
  const whole = p / 100n;
  const rem = p % 100n;
  return rem === 0n ? whole.toString() : `${whole}.${rem.toString().padStart(2, "0")}`;
}

export function NumericKeypad({
  value,
  onChange,
  amountDuePaisa,
}: NumericKeypadProps) {
  const duePaisa = BigInt(amountDuePaisa || "0");
  let tenderedPaisa = 0n;
  if (value.trim()) {
    try {
      tenderedPaisa = BigInt(parseNprInputToPaisaString(value));
    } catch {
      tenderedPaisa = 0n;
    }
  }

  const hasInput = value.trim().length > 0;
  const isInsufficient = hasInput && tenderedPaisa < duePaisa;
  const changePaisa = hasInput && tenderedPaisa > duePaisa ? tenderedPaisa - duePaisa : 0n;
  const shortfallPaisa = isInsufficient ? duePaisa - tenderedPaisa : 0n;

  const appendKey = (key: string) => {
    if (key === "." && value.includes(".")) return;
    if (value.includes(".")) {
      const [, dec] = value.split(".");
      if ((dec?.length ?? 0) >= 2) return;
    }
    const next = value === "0" && key !== "." ? key : `${value}${key}`;
    onChange(next);
  };

  const handleBackspace = () => {
    onChange(value.slice(0, -1));
  };

  const handleClear = () => {
    onChange("");
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3">
      {/* Live Change / Shortfall Summary */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm"
        aria-live="polite"
      >
        <span className="text-muted-foreground">
          {isInsufficient ? "Remaining Balance" : "Change Due"}
        </span>
        <span
          className={`breeze-money text-base font-bold ${
            isInsufficient ? "text-destructive-ink" : "text-success-ink"
          }`}
        >
          {isInsufficient
            ? formatPaisaToNpr(shortfallPaisa.toString())
            : formatPaisaToNpr(changePaisa.toString())}
        </span>
      </div>

      {/* Quick Nepal NPR Denomination Buttons */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick cash denominations">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="min-h-[44px] flex-1 px-2.5 text-xs font-semibold"
          onClick={() => onChange(paisaToInputNpr(amountDuePaisa))}
        >
          Exact
        </Button>
        {QUICK_DENOMINATIONS_NPR.map((amt) => (
          <Button
            key={amt}
            type="button"
            size="sm"
            variant="outline"
            className="min-h-[44px] flex-1 px-2 text-xs font-semibold tabular-nums"
            onClick={() => onChange(String(amt))}
          >
            {amt}
          </Button>
        ))}
      </div>

      {/* Touch-Friendly 44px Numeric Grid */}
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Cash numeric keypad">
        {DIGITS.map((digit) => (
          <Button
            key={digit}
            type="button"
            variant="outline"
            className="min-h-[44px] bg-card text-base font-semibold tabular-nums"
            onClick={() => appendKey(digit)}
          >
            {digit}
          </Button>
        ))}
        <Button
          type="button"
          variant="outline"
          className="min-h-[44px] col-span-2 gap-1.5 text-sm"
          onClick={handleBackspace}
          aria-label="Backspace"
        >
          <Delete className="size-4" aria-hidden="true" />
          Backspace
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-[44px] gap-1 text-sm"
          onClick={handleClear}
          aria-label="Clear amount"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Clear
        </Button>
      </div>
    </div>
  );
}
