/* eslint-disable react-refresh/only-export-components */
import type { ReactElement } from "react";

export type FoodIllustrationKey =
  | "espresso"
  | "americano"
  | "cappuccino"
  | "latte"
  | "flat-white"
  | "iced-coffee"
  | "masala-chiya"
  | "lemon-tea"
  | "milkshake"
  | "smoothie"
  | "juice"
  | "croissant"
  | "donut"
  | "cake"
  | "cookie"
  | "sandwich"
  | "burger"
  | "pizza"
  | "fries"
  | "momo"
  | "noodles"
  | "pasta"
  | "rice"
  | "salad"
  | "breakfast"
  | "beverage";

export interface FoodIllustrationMeta {
  key: FoodIllustrationKey;
  label: string;
  bgTint: string;
  render: (className?: string) => ReactElement;
}

function SvgFrame({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/**
 * Original Brezza flat-color / soft-duotone multicolor SVG food & beverage library.
 * Offline-safe, zero external network requests, scalable viewBox 64x64.
 */
export const FOOD_ILLUSTRATIONS: Record<FoodIllustrationKey, FoodIllustrationMeta> = {
  espresso: {
    key: "espresso",
    label: "Espresso",
    bgTint: "#F6EAE0",
    render: (c) => (
      <SvgFrame className={c}>
        <ellipse cx="32" cy="52" rx="20" ry="4" fill="#D4C2B3" />
        <path d="M16 26H44V39C44 45.6 38.6 50 30 50C21.4 50 16 45.6 16 39V26Z" fill="#FDFBF7" stroke="#5C3A21" strokeWidth="2.5" />
        <path d="M44 29H49C51.8 29 54 31.2 54 34C54 36.8 51.8 39 49 39H44" stroke="#5C3A21" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="30" cy="26" rx="14" ry="3.5" fill="#4A2511" />
        <ellipse cx="30" cy="25.5" rx="10" ry="2" fill="#C68642" />
        <path d="M25 18C25 15 27 14 27 11M33 18C33 15 35 14 35 11" stroke="#E06A3B" strokeWidth="2" strokeLinecap="round" />
      </SvgFrame>
    ),
  },
  americano: {
    key: "americano",
    label: "Americano",
    bgTint: "#EFE8E1",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M18 20H46L43 52H21L18 20Z" fill="#FDFBF7" stroke="#3D2618" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M19.5 27H44.5L42.5 48H21.5L19.5 27Z" fill="#4B2814" />
        <rect x="16" y="16" width="32" height="5" rx="2.5" fill="#007A87" />
        <rect x="19" y="33" width="26" height="10" rx="2" fill="#E06A3B" />
        <circle cx="32" cy="38" r="3" fill="#FDFBF7" />
      </SvgFrame>
    ),
  },
  cappuccino: {
    key: "cappuccino",
    label: "Cappuccino",
    bgTint: "#F6EAE0",
    render: (c) => (
      <SvgFrame className={c}>
        <ellipse cx="30" cy="52" rx="21" ry="4" fill="#D7C4B4" />
        <path d="M13 24H45V37C45 45.2 38.4 50 29 50C19.6 50 13 45.2 13 37V24Z" fill="#007A87" />
        <path d="M45 27H50C52.8 27 55 29.2 55 32C55 34.8 52.8 37 50 37H45" stroke="#007A87" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="29" cy="24" rx="16" ry="5" fill="#F5E6D3" stroke="#92552C" strokeWidth="2" />
        <path d="M24 24C26 21.5 32 21.5 34 24C32 26.5 26 26.5 24 24Z" fill="#B56E3B" />
        <path d="M25 14C25 11.5 27 10.5 27 8M33 14C33 11.5 35 10.5 35 8" stroke="#E06A3B" strokeWidth="2" strokeLinecap="round" />
      </SvgFrame>
    ),
  },
  latte: {
    key: "latte",
    label: "Latte",
    bgTint: "#F7EDE2",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M19 18H45L41 53H23L19 18Z" fill="#E9CBA7" stroke="#7A4924" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M21 34H43L41 53H23L21 34Z" fill="#B67B48" />
        <path d="M19 18H45L44 25H20L19 18Z" fill="#FDFBF7" />
        <path d="M28 21.5C28 20 30 19 32 21C34 19 36 20 36 21.5C36 23.5 32 25 32 25C32 25 28 23.5 28 21.5Z" fill="#92552C" />
      </SvgFrame>
    ),
  },
  "flat-white": {
    key: "flat-white",
    label: "Flat White",
    bgTint: "#F4ECE4",
    render: (c) => (
      <SvgFrame className={c}>
        <ellipse cx="30" cy="52" rx="19" ry="3.5" fill="#CFC4BA" />
        <path d="M15 26H43V38C43 45 37.5 50 29 50C20.5 50 15 45 15 38V26Z" fill="#FDFBF7" stroke="#6E4427" strokeWidth="2.5" />
        <path d="M43 29H48C50.5 29 52.5 31 52.5 33.5C52.5 36 50.5 38 48 38H43" stroke="#6E4427" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="29" cy="26" rx="14" ry="4" fill="#C99260" />
        <circle cx="29" cy="26" r="4" fill="#FDFBF7" />
      </SvgFrame>
    ),
  },
  "iced-coffee": {
    key: "iced-coffee",
    label: "Iced Coffee",
    bgTint: "#E3F3F4",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M36 8L32 22" stroke="#007A87" strokeWidth="3" strokeLinecap="round" />
        <path d="M18 22H46L42 54H22L18 22Z" fill="#C88D5A" stroke="#5E381B" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M19.5 32H44.5L42 54H22L19.5 32Z" fill="#7D4822" />
        <rect x="24" y="26" width="7" height="7" rx="1.5" fill="#E3F3F4" opacity="0.9" />
        <rect x="33" y="29" width="7" height="7" rx="1.5" fill="#E3F3F4" opacity="0.85" />
        <path d="M16 22C16 17 23 14 32 14C41 14 48 17 48 22H16Z" fill="#FDFBF7" stroke="#5E381B" strokeWidth="2" />
      </SvgFrame>
    ),
  },
  "masala-chiya": {
    key: "masala-chiya",
    label: "Masala Chiya",
    bgTint: "#FFF0DF",
    render: (c) => (
      <SvgFrame className={c}>
        <ellipse cx="32" cy="54" rx="18" ry="3.5" fill="#D9B38C" />
        <path d="M17 24H47L43 50C42.5 52.5 38 54 32 54C26 54 21.5 52.5 21 50L17 24Z" fill="#C96F3B" stroke="#7D3C19" strokeWidth="2.5" />
        <ellipse cx="32" cy="24" rx="15" ry="4" fill="#D9985A" stroke="#7D3C19" strokeWidth="2" />
        <circle cx="28" cy="24" r="1.5" fill="#4A2511" />
        <circle cx="35" cy="23.5" r="1.5" fill="#2E6B3E" />
        <path d="M26 15C26 12 28 11 28 8M32 14C32 11 34 10 34 7M38 15C38 12 40 11 40 8" stroke="#E06A3B" strokeWidth="2" strokeLinecap="round" />
      </SvgFrame>
    ),
  },
  "lemon-tea": {
    key: "lemon-tea",
    label: "Lemon Tea",
    bgTint: "#FFF3D6",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M16 24H44V42C44 48 39 52 30 52C21 52 16 48 16 42V24Z" fill="#F4C542" stroke="#956100" strokeWidth="2.5" />
        <path d="M44 28H49C51.5 28 53.5 30 53.5 32.5C53.5 35 51.5 37 49 37H44" stroke="#956100" strokeWidth="2.5" />
        <circle cx="42" cy="22" r="8" fill="#FFE169" stroke="#C48B00" strokeWidth="2" />
        <circle cx="42" cy="22" r="4" fill="#FFF7CC" />
        <path d="M26 16C26 13 28 12 28 9" stroke="#E06A3B" strokeWidth="2" strokeLinecap="round" />
      </SvgFrame>
    ),
  },
  milkshake: {
    key: "milkshake",
    label: "Milkshake",
    bgTint: "#FCEAF4",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M38 7L34 22" stroke="#E06A3B" strokeWidth="3" strokeLinecap="round" />
        <path d="M20 26H44L40 53H24L20 26Z" fill="#F6A6C1" stroke="#B43D79" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M18 26C18 19 24 15 32 15C40 15 46 19 46 26H18Z" fill="#FDFBF7" stroke="#B43D79" strokeWidth="2" />
        <circle cx="32" cy="14" r="4" fill="#D9385A" />
      </SvgFrame>
    ),
  },
  smoothie: {
    key: "smoothie",
    label: "Smoothie",
    bgTint: "#F1EAFB",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M36 8L33 21" stroke="#187A4C" strokeWidth="3" strokeLinecap="round" />
        <path d="M19 22H45L41 53H23L19 22Z" fill="#9B6DD7" stroke="#5A3391" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M20 28H44L43 35H21L20 28Z" fill="#D88CE0" />
        <ellipse cx="32" cy="22" rx="13" ry="3.5" fill="#F1EAFB" stroke="#5A3391" strokeWidth="2" />
      </SvgFrame>
    ),
  },
  juice: {
    key: "juice",
    label: "Fresh Juice",
    bgTint: "#FFF0DF",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M20 20H44L41 54H23L20 20Z" fill="#FF9F2E" stroke="#AD5825" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="43" cy="20" r="8" fill="#FFB84D" stroke="#AD5825" strokeWidth="2" />
        <path d="M25 28H39" stroke="#FFF0DF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      </SvgFrame>
    ),
  },
  croissant: {
    key: "croissant",
    label: "Croissant",
    bgTint: "#FFF3D6",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M12 40C12 26 22 18 32 18C42 18 52 26 52 40C52 44 48 46 44 44C40 42 36 40 32 40C28 40 24 42 20 44C16 46 12 44 12 40Z" fill="#E6A14A" stroke="#8C5314" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M24 21L26 40M40 21L38 40M32 18V40" stroke="#8C5314" strokeWidth="2" strokeLinecap="round" />
      </SvgFrame>
    ),
  },
  donut: {
    key: "donut",
    label: "Donut",
    bgTint: "#FCEAF4",
    render: (c) => (
      <SvgFrame className={c}>
        <circle cx="32" cy="34" r="20" fill="#E5A866" stroke="#8C5314" strokeWidth="2.5" />
        <path d="M13 31C14 21 22 14 32 14C42 14 50 21 51 31C48 35 44 33 41 35C38 37 35 34 32 36C29 38 25 34 22 36C18 38 15 35 13 31Z" fill="#E86A92" />
        <circle cx="32" cy="34" r="7" fill="#FDFBF7" stroke="#8C5314" strokeWidth="2.5" />
        <rect x="22" y="21" width="4" height="2" rx="1" fill="#FFE169" />
        <rect x="38" y="22" width="4" height="2" rx="1" fill="#85E0E7" />
        <rect x="30" y="18" width="4" height="2" rx="1" fill="#FDFBF7" />
      </SvgFrame>
    ),
  },
  cake: {
    key: "cake",
    label: "Cake Slice",
    bgTint: "#FCEAF4",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M12 48H52V30L28 18L12 30V48Z" fill="#F6D198" stroke="#7A4924" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M12 38H52" stroke="#E86A92" strokeWidth="4" />
        <path d="M12 30H52L28 18L12 30Z" fill="#FDFBF7" stroke="#7A4924" strokeWidth="2" />
        <circle cx="29" cy="17" r="4.5" fill="#D9385A" />
      </SvgFrame>
    ),
  },
  cookie: {
    key: "cookie",
    label: "Cookie",
    bgTint: "#F6EAE0",
    render: (c) => (
      <SvgFrame className={c}>
        <circle cx="32" cy="33" r="19" fill="#D49556" stroke="#7A4924" strokeWidth="2.5" />
        <circle cx="24" cy="27" r="2.8" fill="#4A2511" />
        <circle cx="37" cy="25" r="2.5" fill="#4A2511" />
        <circle cx="28" cy="39" r="3" fill="#4A2511" />
        <circle cx="40" cy="37" r="2.5" fill="#4A2511" />
        <circle cx="33" cy="32" r="2" fill="#4A2511" />
      </SvgFrame>
    ),
  },
  sandwich: {
    key: "sandwich",
    label: "Sandwich",
    bgTint: "#E4F4E9",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M12 42L32 18L52 42H12Z" fill="#E8B86D" stroke="#7A4924" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M14 42H50V47H14V42Z" fill="#4CAF50" />
        <path d="M14 47H50V51H14V47Z" fill="#E06A3B" />
      </SvgFrame>
    ),
  },
  burger: {
    key: "burger",
    label: "Burger",
    bgTint: "#FFF0DF",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M13 30C13 20 21 15 32 15C43 15 51 20 51 30H13Z" fill="#E59B43" stroke="#7A4924" strokeWidth="2.5" />
        <rect x="11" y="30" width="42" height="5" rx="2.5" fill="#4CAF50" />
        <rect x="12" y="35" width="40" height="7" rx="3" fill="#6E3B1E" />
        <path d="M14 42H50V47C50 49.8 47.8 52 45 52H19C16.2 52 14 49.8 14 47V42Z" fill="#E59B43" stroke="#7A4924" strokeWidth="2.5" />
      </SvgFrame>
    ),
  },
  pizza: {
    key: "pizza",
    label: "Pizza",
    bgTint: "#FCECE3",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M14 18C26 12 38 12 50 18L32 54L14 18Z" fill="#F4C542" stroke="#8C5314" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M13 18C26 11 38 11 51 18" stroke="#D4883A" strokeWidth="5" strokeLinecap="round" />
        <circle cx="28" cy="27" r="3.5" fill="#C93A2B" />
        <circle cx="37" cy="29" r="3" fill="#C93A2B" />
        <circle cx="32" cy="39" r="3.2" fill="#C93A2B" />
      </SvgFrame>
    ),
  },
  fries: {
    key: "fries",
    label: "French Fries",
    bgTint: "#FFF3D6",
    render: (c) => (
      <SvgFrame className={c}>
        <rect x="20" y="13" width="5" height="22" rx="2" fill="#F7C948" stroke="#956100" strokeWidth="1.5" />
        <rect x="27" y="10" width="5" height="25" rx="2" fill="#F7C948" stroke="#956100" strokeWidth="1.5" />
        <rect x="34" y="12" width="5" height="23" rx="2" fill="#F7C948" stroke="#956100" strokeWidth="1.5" />
        <rect x="40" y="16" width="5" height="19" rx="2" fill="#F7C948" stroke="#956100" strokeWidth="1.5" />
        <path d="M16 30H48L44 53H20L16 30Z" fill="#D94436" stroke="#8C1D14" strokeWidth="2.5" strokeLinejoin="round" />
      </SvgFrame>
    ),
  },
  momo: {
    key: "momo",
    label: "Momo",
    bgTint: "#FFF0DF",
    render: (c) => (
      <SvgFrame className={c}>
        <ellipse cx="32" cy="50" rx="22" ry="5" fill="#007A87" />
        <path d="M15 44C15 31 23 22 32 20C41 22 49 31 49 44C49 47 42 49 32 49C22 49 15 47 15 44Z" fill="#FDF6E9" stroke="#8C6D46" strokeWidth="2.5" />
        <path d="M32 20V31M25 24L30 33M39 24L34 33" stroke="#C2A37A" strokeWidth="2" strokeLinecap="round" />
        <circle cx="49" cy="46" r="6" fill="#E06A3B" stroke="#8C3314" strokeWidth="2" />
      </SvgFrame>
    ),
  },
  noodles: {
    key: "noodles",
    label: "Noodles",
    bgTint: "#FCECE3",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M12 34H52C52 45 43 52 32 52C21 52 12 45 12 34Z" fill="#E06A3B" stroke="#7D3314" strokeWidth="2.5" />
        <path d="M18 33C20 26 26 24 32 24C38 24 44 26 46 33" stroke="#F4C542" strokeWidth="4" strokeLinecap="round" />
        <path d="M38 14L48 26M33 14L42 26" stroke="#7A4924" strokeWidth="2.5" strokeLinecap="round" />
      </SvgFrame>
    ),
  },
  pasta: {
    key: "pasta",
    label: "Pasta",
    bgTint: "#FFF0DF",
    render: (c) => (
      <SvgFrame className={c}>
        <ellipse cx="32" cy="46" rx="22" ry="7" fill="#FDFBF7" stroke="#606B78" strokeWidth="2.5" />
        <path d="M16 42C20 32 44 32 48 42" fill="#F4C542" stroke="#AD7A00" strokeWidth="2.5" />
        <circle cx="27" cy="36" r="4" fill="#C93A2B" />
        <circle cx="37" cy="36" r="4" fill="#C93A2B" />
        <path d="M31 28C33 25 37 26 36 30" stroke="#187A4C" strokeWidth="2.5" strokeLinecap="round" />
      </SvgFrame>
    ),
  },
  rice: {
    key: "rice",
    label: "Rice Bowl",
    bgTint: "#E4F4E9",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M16 34C16 23 23 18 32 18C41 18 48 23 48 34H16Z" fill="#FDFBF7" stroke="#8C8C8C" strokeWidth="2" />
        <path d="M12 34H52C52 45 43 52 32 52C21 52 12 45 12 34Z" fill="#007A87" stroke="#004D55" strokeWidth="2.5" />
        <circle cx="27" cy="26" r="1.5" fill="#187A4C" />
        <circle cx="36" cy="25" r="1.5" fill="#E06A3B" />
      </SvgFrame>
    ),
  },
  salad: {
    key: "salad",
    label: "Salad Bowl",
    bgTint: "#E4F4E9",
    render: (c) => (
      <SvgFrame className={c}>
        <circle cx="24" cy="29" r="8" fill="#5CB85C" />
        <circle cx="39" cy="29" r="8" fill="#3D9A4E" />
        <circle cx="32" cy="25" r="7" fill="#7AD168" />
        <circle cx="29" cy="28" r="3" fill="#D94436" />
        <circle cx="38" cy="30" r="2.8" fill="#F4C542" />
        <path d="M12 34H52C52 45 43 52 32 52C21 52 12 45 12 34Z" fill="#FDFBF7" stroke="#187A4C" strokeWidth="2.5" />
      </SvgFrame>
    ),
  },
  breakfast: {
    key: "breakfast",
    label: "Breakfast",
    bgTint: "#FFF3D6",
    render: (c) => (
      <SvgFrame className={c}>
        <circle cx="32" cy="34" r="20" fill="#FDFBF7" stroke="#606B78" strokeWidth="2.5" />
        <path d="M21 32C21 25 27 22 33 24C39 22 44 27 43 34C44 40 38 44 31 43C24 44 20 39 21 32Z" fill="#FFFDF5" stroke="#D9CFC1" strokeWidth="1.5" />
        <circle cx="32" cy="33" r="7" fill="#F7B500" />
      </SvgFrame>
    ),
  },
  beverage: {
    key: "beverage",
    label: "Beverage",
    bgTint: "#E1F3F7",
    render: (c) => (
      <SvgFrame className={c}>
        <path d="M20 18H44V46C44 50 40 53 32 53C24 53 20 50 20 46V18Z" fill="#F4C542" stroke="#8C6200" strokeWidth="2.5" />
        <path d="M44 24H49C51.5 24 53.5 26 53.5 28.5V35.5C53.5 38 51.5 40 49 40H44" stroke="#8C6200" strokeWidth="2.5" />
        <path d="M18 18C18 13 24 11 32 11C40 11 46 13 46 18H18Z" fill="#FDFBF7" stroke="#8C6200" strokeWidth="2" />
      </SvgFrame>
    ),
  },
};

export const FOOD_ILLUSTRATION_OPTIONS = Object.values(FOOD_ILLUSTRATIONS);

/**
 * Matches a menu item name + category to the best-fitting multicolor food SVG illustration.
 */
export function resolveFoodIllustrationKey(
  itemName?: string | null,
  categoryName?: string | null,
): FoodIllustrationKey {
  const haystack = `${itemName ?? ""} ${categoryName ?? ""}`.toLowerCase();

  if (haystack.includes("momo") || haystack.includes("dumpling")) return "momo";
  if (haystack.includes("chiya") || haystack.includes("chai") || haystack.includes("masala tea")) return "masala-chiya";
  if (haystack.includes("lemon tea") || haystack.includes("green tea") || haystack.includes("hibiscus") || haystack.includes("tea")) return "lemon-tea";
  if (haystack.includes("espresso")) return "espresso";
  if (haystack.includes("americano")) return "americano";
  if (haystack.includes("cappuccino")) return "cappuccino";
  if (haystack.includes("flat white")) return "flat-white";
  if (haystack.includes("iced") || haystack.includes("cold brew") || haystack.includes("frappe") || haystack.includes("cold coffee")) return "iced-coffee";
  if (haystack.includes("latte") || haystack.includes("mocha") || haystack.includes("macchiato")) return "latte";
  if (haystack.includes("milkshake") || haystack.includes("shake")) return "milkshake";
  if (haystack.includes("smoothie") || haystack.includes("lassi")) return "smoothie";
  if (haystack.includes("juice") || haystack.includes("lemonade") || haystack.includes("mojito")) return "juice";
  if (haystack.includes("croissant") || haystack.includes("pastry") || haystack.includes("danish")) return "croissant";
  if (haystack.includes("donut") || haystack.includes("doughnut")) return "donut";
  if (haystack.includes("cake") || haystack.includes("brownie") || haystack.includes("cheesecake") || haystack.includes("tiramisu")) return "cake";
  if (haystack.includes("cookie") || haystack.includes("biscuit") || haystack.includes("muffin")) return "cookie";
  if (haystack.includes("sandwich") || haystack.includes("panini") || haystack.includes("toast") || haystack.includes("wrap")) return "sandwich";
  if (haystack.includes("burger")) return "burger";
  if (haystack.includes("pizza")) return "pizza";
  if (haystack.includes("fries") || haystack.includes("wedges")) return "fries";
  if (haystack.includes("noodle") || haystack.includes("chowmein") || haystack.includes("thukpa") || haystack.includes("ramen")) return "noodles";
  if (haystack.includes("pasta") || haystack.includes("spaghetti") || haystack.includes("penne")) return "pasta";
  if (haystack.includes("rice") || haystack.includes("biryani") || haystack.includes("fried rice") || haystack.includes("bowl")) return "rice";
  if (haystack.includes("salad")) return "salad";
  if (haystack.includes("breakfast") || haystack.includes("omelette") || haystack.includes("egg") || haystack.includes("pancake")) return "breakfast";
  if (haystack.includes("beer") || haystack.includes("soda") || haystack.includes("drink") || haystack.includes("beverage") || haystack.includes("water")) return "beverage";
  if (haystack.includes("coffee")) return "cappuccino";
  if (haystack.includes("bakery")) return "croissant";
  return "cappuccino";
}
