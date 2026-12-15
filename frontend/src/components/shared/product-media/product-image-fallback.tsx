import { cn } from "@/lib/utils";
import {
  FOOD_ILLUSTRATIONS,
  resolveFoodIllustrationKey,
  type FoodIllustrationKey,
} from "./food-illustrations";

interface ProductImageFallbackProps {
  illustrationKey?: FoodIllustrationKey | null;
  itemName?: string | null;
  categoryName?: string | null;
  className?: string;
}

export function ProductImageFallback({
  illustrationKey,
  itemName,
  categoryName,
  className,
}: ProductImageFallbackProps) {
  const key =
    illustrationKey && illustrationKey in FOOD_ILLUSTRATIONS
      ? illustrationKey
      : resolveFoodIllustrationKey(itemName, categoryName);
  const meta = FOOD_ILLUSTRATIONS[key];

  return (
    <div
      className={cn(
        "flex size-full items-center justify-center rounded-lg p-2",
        className,
      )}
      style={{ backgroundColor: meta.bgTint }}
      aria-hidden="true"
    >
      {meta.render("size-full max-h-16 max-w-16")}
    </div>
  );
}
