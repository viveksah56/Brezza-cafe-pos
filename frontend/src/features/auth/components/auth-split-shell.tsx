import { QrCode, Store, Zap } from "lucide-react";
import type { ReactNode } from "react";
import cafeShowcaseImg from "@/assets/cafe-showcase.jpg";
import { BrandLogo } from "@/components/shared/brand-logo";

const HIGHLIGHTS = [
  {
    icon: Zap,
    iconClassName: "text-primary-ink",
    title: "Offline-First",
    description: "Queues orders without Wi-Fi",
  },
  {
    icon: QrCode,
    iconClassName: "text-secondary-ink",
    title: "Fonepay & eSewa",
    description: "Instant QR reconciliation",
  },
  {
    icon: Store,
    iconClassName: "text-tertiary-ink",
    title: "Multi-Outlet",
    description: "Thamel, Jhamsikhel & Pokhara",
  },
] as const;

export function AuthSplitShell({
  title,
  subtitle,
  children,
  footerLeft,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footerLeft: ReactNode;
}) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-2">
      {/* Left Full-Bleed Photography Panel */}
      <aside className="relative flex min-h-[260px] flex-col justify-between gap-6 overflow-hidden bg-inverse p-5 sm:p-8 lg:min-h-dvh lg:gap-8 lg:p-12">
        <img
          src={cafeShowcaseImg}
          alt="Brezza Thamel Flagship café counter"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-inverse/90 via-inverse/75 to-inverse/65"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <BrandLogo variant="inverse" className="h-8" />
        </div>

        <div className="relative z-10 flex max-w-xl flex-col gap-5 lg:gap-6">
          <div className="flex flex-col gap-3">
            <span className="text-label-md text-inverse-foreground/90">
              Thamel Flagship · Kathmandu
            </span>
            <h2 className="text-display-lg text-balance text-inverse-foreground">
              Brew faster, bill cleanly, and stay synced across every outlet.
            </h2>
            <p className="text-body-lg text-pretty text-inverse-foreground/95">
              Offline-first NPR billing, Fonepay QR reconciliation, and
              automated VAT compliance in one terminal.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-inverse-foreground/25 pt-4 sm:grid-cols-3">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex flex-col gap-1">
                  <Icon
                    className={`size-5 ${item.iconClassName}`}
                    aria-hidden="true"
                  />
                  <span className="text-label-md text-inverse-foreground">
                    {item.title}
                  </span>
                  <span className="text-body-sm text-inverse-foreground/90">
                    {item.description}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Right Open Form (No Card) */}
      <main className="flex flex-col justify-between gap-8 bg-background p-5 sm:p-8 lg:p-12">
        <div aria-hidden="true" />

        <div className="mx-auto flex w-full max-w-[440px] flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-headline-lg text-balance text-foreground">
              {title}
            </h1>
            <p className="text-body-md text-pretty text-muted-foreground">
              {subtitle}
            </p>
          </div>

          {children}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          {footerLeft}
          <span className="text-body-sm text-muted-foreground tabular-nums">
            Support · +977 1-555-0192
          </span>
        </div>
      </main>
    </div>
  );
}
