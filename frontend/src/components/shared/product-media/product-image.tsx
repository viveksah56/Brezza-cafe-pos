import { useState } from "react";
import { cn } from "@/lib/utils";
import type { FoodIllustrationKey } from "./food-illustrations";
import { ProductImageFallback } from "./product-image-fallback";

export interface ProductMediaProps {
  imageUrl?: string | null;
  illustrationKey?: FoodIllustrationKey | null;
  itemName: string;
  categoryName?: string | null;
  alt?: string;
  aspect?: "square" | "4/3" | "16/9";
  size?: "xs" | "sm" | "md" | "lg" | "full";
  className?: string;
}

const ASPECT_CLASSES: Record<NonNullable<ProductMediaProps["aspect"]>, string> = {
  square: "aspect-square",
  "4/3": "aspect-[4/3]",
  "16/9": "aspect-video",
};

const SIZE_CLASSES: Record<NonNullable<ProductMediaProps["size"]>, string> = {
  xs: "size-10",
  sm: "size-12",
  md: "size-16",
  lg: "size-20",
  full: "w-full",
};

/**
 * Canonical Brezza ProductMedia component (BREZZA-ICONS-001 §7).
 * Fallback hierarchy:
 * 1. Tenant-uploaded product photograph (lazy-loaded with error fallback)
 * 2. Product-specific multicolor SVG illustration
 * 3. Category-level SVG illustration
 * 4. Generic café fallback illustration
 */
export function ProductMedia({
  imageUrl,
  illustrationKey,
  itemName,
  categoryName,
  alt,
  aspect = "square",
  size = "md",
  className,
}: ProductMediaProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const validUrl =
    typeof imageUrl === "string" &&
    imageUrl.trim().length > 0 &&
    !imageUrl.trim().toLowerCase().startsWith("javascript:") &&
    !imgFailed;

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-xl border border-border/60 bg-muted/30",
        ASPECT_CLASSES[aspect],
        SIZE_CLASSES[size],
        className,
      )}
    >
      {validUrl ? (
        <img
          src={imageUrl!.trim()}
          alt={alt ?? itemName}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <ProductImageFallback
          illustrationKey={illustrationKey}
          itemName={itemName}
          categoryName={categoryName}
        />
      )}
    </div>
  );
}

export { ProductMedia as ProductImage };
