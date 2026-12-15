import { cn } from "@/lib/utils";
import {
  FOOD_ILLUSTRATIONS,
  resolveFoodIllustrationKey,
  type FoodIllustrationKey,
} from "./food-illustrations";

export type ProductIllustrationSize = "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<ProductIllustrationSize, string> = {
  sm: "size-10",
  md: "size-14",
  lg: "size-16",
  xl: "size-20",
};

interface ProductIllustrationProps {
  illustrationKey?: FoodIllustrationKey | null;
  itemName?: string | null;
  categoryName?: string | null;
  size?: ProductIllustrationSize;
  className?: string;
}

export function ProductIllustration({
  illustrationKey,
  itemName,
  categoryName,
  size = "md",
  className,
}: ProductIllustrationProps) {
  const key =
    illustrationKey && illustrationKey in FOOD_ILLUSTRATIONS
      ? illustrationKey
      : resolveFoodIllustrationKey(itemName, categoryName);
  const meta = FOOD_ILLUSTRATIONS[key];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl p-1.5",
        SIZE_CLASSES[size],
        className,
      )}
      style={{ backgroundColor: meta.bgTint }}
      aria-hidden="true"
    >
      {meta.render("size-full")}
    </span>
  );
}
