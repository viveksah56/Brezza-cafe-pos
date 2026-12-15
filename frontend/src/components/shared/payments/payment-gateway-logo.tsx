import {
  FaBuildingColumns,
  FaCreditCard,
  FaHandHoldingDollar,
  FaMoneyBillWave,
  FaQrcode,
} from "react-icons/fa6";
import { PiArrowsSplitDuotone } from "react-icons/pi";
import { cn } from "@/lib/utils";

const GATEWAY_LOGOS: Record<string, { src: string; label: string }> = {
  khalti: { src: "/brand/gateways/khalti.svg", label: "Khalti" },
  esewa: { src: "/brand/gateways/esewa.svg", label: "eSewa" },
  fonepay: { src: "/brand/gateways/fonepay.svg", label: "Fonepay" },
  nepalpay: { src: "/brand/gateways/nepalpay.svg", label: "NEPALPAY QR" },
  nepalpay_qr: { src: "/brand/gateways/nepalpay.svg", label: "NEPALPAY QR" },
};

interface PaymentGatewayLogoProps {
  provider: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PaymentGatewayLogoProps["size"]>, string> = {
  sm: "size-5",
  md: "size-6",
  lg: "size-8",
};

/**
 * Renders approved local provider SVGs for Khalti, eSewa, Fonepay & NEPALPAY QR,
 * and semantic React Icons for Cash, Udharo, Bank Transfer, Card, and Split Payment.
 */
export function PaymentGatewayLogo({
  provider,
  size = "sm",
  className,
}: PaymentGatewayLogoProps) {
  const key = provider.trim().toLowerCase();
  const entry = GATEWAY_LOGOS[key];
  const sizeClass = SIZE_CLASSES[size];

  if (entry) {
    return (
      <img
        src={entry.src}
        alt={entry.label}
        loading="lazy"
        decoding="async"
        className={cn(sizeClass, "shrink-0 rounded-md object-contain", className)}
      />
    );
  }

  if (key === "cash") {
    return (
      <span
        className={cn(
          sizeClass,
          "inline-flex shrink-0 items-center justify-center rounded-md",
          className,
        )}
        style={{
          color: "var(--icon-finance-fg)",
          backgroundColor: "var(--icon-finance-bg)",
        }}
        role="img"
        aria-label="Cash"
      >
        <FaMoneyBillWave className="size-3.5 shrink-0" aria-hidden="true" />
      </span>
    );
  }

  if (key === "udharo" || key === "credit") {
    return (
      <span
        className={cn(
          sizeClass,
          "inline-flex shrink-0 items-center justify-center rounded-md",
          className,
        )}
        style={{
          color: "var(--icon-udharo-fg)",
          backgroundColor: "var(--icon-udharo-bg)",
        }}
        role="img"
        aria-label="Udharo Credit"
      >
        <FaHandHoldingDollar className="size-3.5 shrink-0" aria-hidden="true" />
      </span>
    );
  }

  if (key === "bank" || key === "bank_transfer") {
    return (
      <span
        className={cn(
          sizeClass,
          "inline-flex shrink-0 items-center justify-center rounded-md",
          className,
        )}
        style={{
          color: "var(--icon-purchasing-fg)",
          backgroundColor: "var(--icon-purchasing-bg)",
        }}
        role="img"
        aria-label="Bank Transfer"
      >
        <FaBuildingColumns className="size-3.5 shrink-0" aria-hidden="true" />
      </span>
    );
  }

  if (key === "split" || key === "split_payment") {
    return (
      <span
        className={cn(
          sizeClass,
          "inline-flex shrink-0 items-center justify-center rounded-md",
          className,
        )}
        style={{
          color: "var(--icon-tables-fg)",
          backgroundColor: "var(--icon-tables-bg)",
        }}
        role="img"
        aria-label="Split Payment"
      >
        <PiArrowsSplitDuotone className="size-3.5 shrink-0" aria-hidden="true" />
      </span>
    );
  }

  if (key === "card" || key === "visa" || key === "mastercard") {
    return (
      <span
        className={cn(
          sizeClass,
          "inline-flex shrink-0 items-center justify-center rounded-md",
          className,
        )}
        style={{
          color: "var(--icon-pos-fg)",
          backgroundColor: "var(--icon-pos-bg)",
        }}
        role="img"
        aria-label="Card Payment"
      >
        <FaCreditCard className="size-3.5 shrink-0" aria-hidden="true" />
      </span>
    );
  }

  return (
    <span
      className={cn(
        sizeClass,
        "inline-flex shrink-0 items-center justify-center rounded-md",
        className,
      )}
      style={{
        color: "var(--icon-pos-fg)",
        backgroundColor: "var(--icon-pos-bg)",
      }}
      aria-hidden="true"
    >
      <FaQrcode className="size-3.5 shrink-0" aria-hidden="true" />
    </span>
  );
}
