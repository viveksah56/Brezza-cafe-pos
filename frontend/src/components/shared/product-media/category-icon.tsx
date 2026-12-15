import {
  FaBowlFood,
  FaBurger,
  FaCakeCandles,
  FaMugSaucer,
  FaGlassWater,
  FaIceCream,
  FaMugHot,
  FaPizzaSlice,
  FaUtensils,
} from "react-icons/fa6";
import { cn } from "@/lib/utils";

interface CategoryIconProps {
  categoryName?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "size-4",
  md: "size-5",
  lg: "size-6",
};

export function CategoryIcon({
  categoryName,
  size = "md",
  className,
}: CategoryIconProps) {
  const lower = (categoryName ?? "").toLowerCase();
  const sz = cn("shrink-0", SIZE_MAP[size], className);

  if (lower.includes("chiya") || lower.includes("tea")) {
    return <FaMugHot className={cn(sz, "text-[#AD5825] dark:text-[#FFB28F]")} aria-hidden="true" />;
  }
  if (lower.includes("coffee") || lower.includes("espresso") || lower.includes("barista")) {
    return <FaMugSaucer className={cn(sz, "text-[#92552C] dark:text-[#E8B88A]")} aria-hidden="true" />;
  }
  if (lower.includes("bakery") || lower.includes("cake") || lower.includes("dessert") || lower.includes("pastry")) {
    return <FaCakeCandles className={cn(sz, "text-[#B43D79] dark:text-[#F6A6C1]")} aria-hidden="true" />;
  }
  if (lower.includes("cold") || lower.includes("shake") || lower.includes("smoothie") || lower.includes("ice")) {
    return <FaIceCream className={cn(sz, "text-[#087D92] dark:text-[#85E0E7]")} aria-hidden="true" />;
  }
  if (lower.includes("juice") || lower.includes("drink") || lower.includes("beverage")) {
    return <FaGlassWater className={cn(sz, "text-[#245EB8] dark:text-[#93C5FD]")} aria-hidden="true" />;
  }
  if (lower.includes("pizza")) {
    return <FaPizzaSlice className={cn(sz, "text-[#B14525] dark:text-[#FFA485]")} aria-hidden="true" />;
  }
  if (lower.includes("burger") || lower.includes("sandwich") || lower.includes("snack")) {
    return <FaBurger className={cn(sz, "text-[#956100] dark:text-[#FFE0A0]")} aria-hidden="true" />;
  }
  if (lower.includes("momo") || lower.includes("noodle") || lower.includes("food") || lower.includes("kitchen")) {
    return <FaBowlFood className={cn(sz, "text-[#187A4C] dark:text-[#A7F3C1]")} aria-hidden="true" />;
  }
  return <FaUtensils className={cn(sz, "text-primary")} aria-hidden="true" />;
}
