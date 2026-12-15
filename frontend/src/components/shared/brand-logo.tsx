import { cn } from "@/lib/utils";

export type BrandLogoVariant =
  | "logo"
  | "symbol"
  | "with-tagline"
  | "horizontal-with-tagline"
  | "inverse"
  | "horizontal-light"
  | "horizontal-dark"
  | "vertical-light"
  | "vertical-dark"
  | "wordmark-light"
  | "wordmark-dark"
  | "monochrome-black"
  | "monochrome-white"
  | "app-icon-cream"
  | "app-icon-teal"
  | "app-icon-dark";

const VARIANT_SRC: Record<BrandLogoVariant, string> = {
  logo: "/brand/logo-horizontal-light.svg",
  symbol: "/brand/icon-only.svg",
  "with-tagline": "/brand/logo-vertical-light.svg",
  "horizontal-with-tagline": "/brand/logo-horizontal-light.svg",
  inverse: "/brand/logo-horizontal-dark.svg",
  "horizontal-light": "/brand/logo-horizontal-light.svg",
  "horizontal-dark": "/brand/logo-horizontal-dark.svg",
  "vertical-light": "/brand/logo-vertical-light.svg",
  "vertical-dark": "/brand/logo-vertical-dark.svg",
  "wordmark-light": "/brand/wordmark-light.svg",
  "wordmark-dark": "/brand/wordmark-dark.svg",
  "monochrome-black": "/brand/logo-monochrome-black.svg",
  "monochrome-white": "/brand/logo-monochrome-white.svg",
  "app-icon-cream": "/brand/app-icon-cream.svg",
  "app-icon-teal": "/brand/app-icon-teal.svg",
  "app-icon-dark": "/brand/app-icon-dark.svg",
};

const DARK_PAIRED_SRC: Partial<Record<BrandLogoVariant, string>> = {
  logo: "/brand/logo-horizontal-dark.svg",
  "horizontal-with-tagline": "/brand/logo-horizontal-dark.svg",
  "with-tagline": "/brand/logo-vertical-dark.svg",
};

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  className?: string;
  alt?: string;
}

export function BrandLogo({
  variant = "logo",
  className,
  alt = "Brezza Café POS",
}: BrandLogoProps) {
  const darkSrc = DARK_PAIRED_SRC[variant];

  if (darkSrc) {
    return (
      <>
        <img
          src={VARIANT_SRC[variant]}
          alt={alt}
          className={cn("h-8 w-auto select-none dark:hidden", className)}
          draggable={false}
        />
        <img
          src={darkSrc}
          alt={alt}
          className={cn("hidden h-8 w-auto select-none dark:block", className)}
          draggable={false}
        />
      </>
    );
  }

  return (
    <img
      src={VARIANT_SRC[variant]}
      alt={alt}
      className={cn("h-8 w-auto select-none", className)}
      draggable={false}
    />
  );
}
