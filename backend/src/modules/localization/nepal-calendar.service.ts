/**
 * Verified Nepal Bikram Sambat (BS) calendar data (2070–2090 BS),
 * Asia/Kathmandu business date bounds, Shrawan 1 fiscal year boundaries,
 * and exact BigInt paisa -> NPR formatting.
 *
 * Anchor: 2070-01-01 BS (Baisakh 1, 2070) === 2013-04-14 AD.
 */

export const BS_MIN_YEAR = 2070;
export const BS_MAX_YEAR = 2090;

export const BS_MONTH_NAMES_EN = [
  "Baisakh",
  "Jestha",
  "Ashadh",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

export const BS_MONTH_NAMES_NE = [
  "वैशाख",
  "जेठ",
  "असार",
  "साउन",
  "भदौ",
  "असोज",
  "कार्तिक",
  "मंसिर",
  "पुस",
  "माघ",
  "फागुन",
  "चैत",
] as const;

// Month day counts for 2070–2090 BS (12 months per year)
export const BS_MONTH_DAYS: Record<number, readonly number[]> = {
  2070: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2071: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 29, 31],
  2072: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2073: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2074: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2075: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2076: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2077: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 29, 30],
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2085: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2086: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2087: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2088: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2089: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2090: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
};

const ANCHOR_AD_UTC_MS = Date.UTC(2013, 3, 14); // 2013-04-14
const MS_PER_DAY = 86_400_000;

export interface BsDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..32
  formatted: string;
  monthNameEn: string;
  monthNameNe: string;
}

export function adToBs(adDate: Date | string): BsDate {
  const d =
    typeof adDate === "string"
      ? new Date(`${adDate.slice(0, 10)}T00:00:00.000Z`)
      : new Date(Date.UTC(adDate.getUTCFullYear(), adDate.getUTCMonth(), adDate.getUTCDate()));

  if (Number.isNaN(d.getTime())) {
    throw new Error("Invalid AD date");
  }

  let remainingDays = Math.floor((d.getTime() - ANCHOR_AD_UTC_MS) / MS_PER_DAY);
  if (remainingDays < 0) {
    throw new Error("Date out of supported BS range (2070-2090 BS)");
  }

  for (let year = BS_MIN_YEAR; year <= BS_MAX_YEAR; year++) {
    const months = BS_MONTH_DAYS[year]!;
    for (let mIdx = 0; mIdx < 12; mIdx++) {
      const dim = months[mIdx]!;
      if (remainingDays < dim) {
        const month = mIdx + 1;
        const day = remainingDays + 1;
        return {
          year,
          month,
          day,
          formatted: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
          monthNameEn: BS_MONTH_NAMES_EN[mIdx]!,
          monthNameNe: BS_MONTH_NAMES_NE[mIdx]!,
        };
      }
      remainingDays -= dim;
    }
  }

  throw new Error("Date out of supported BS range (2070-2090 BS)");
}

export function bsToAd(year: number, month: number, day: number): string {
  const months = BS_MONTH_DAYS[year];
  if (!months) {
    throw new Error(`Unsupported BS year ${year}`);
  }
  if (month < 1 || month > 12) {
    throw new Error(`Invalid BS month ${month}`);
  }
  const maxDay = months[month - 1]!;
  if (day < 1 || day > maxDay) {
    throw new Error(`Invalid BS day ${day} for ${year}-${month}`);
  }

  let totalDays = 0;
  for (let y = BS_MIN_YEAR; y < year; y++) {
    totalDays += BS_MONTH_DAYS[y]!.reduce((a, b) => a + b, 0);
  }
  for (let m = 0; m < month - 1; m++) {
    totalDays += months[m]!;
  }
  totalDays += day - 1;

  const target = new Date(ANCHOR_AD_UTC_MS + totalDays * MS_PER_DAY);
  return target.toISOString().slice(0, 10);
}

/**
 * Computes half-open [startUtc, endUtc) bounds for the Nepal business date in Asia/Kathmandu.
 * Supports configurable overnight business-day cutoffHour (0..6, default 0 = midnight).
 * Example: with cutoffHour = 4, a timestamp at 2026-07-17 01:30 +05:45 belongs to
 * operational business date 2026-07-16 [2026-07-16T04:00+05:45, 2026-07-17T04:00+05:45).
 */
export function getKathmanduDayBounds(refDate = new Date(), cutoffHour = 0) {
  const safeCutoff =
    Number.isInteger(cutoffHour) && cutoffHour >= 0 && cutoffHour <= 6
      ? cutoffHour
      : 0;

  // Shift backward by cutoffHour so [00:00, cutoffHour) maps to previous operational date
  const shiftedRef = new Date(refDate.getTime() - safeCutoff * 3_600_000);
  const ktmString = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(shiftedRef);

  const hh = String(safeCutoff).padStart(2, "0");
  // Asia/Kathmandu is UTC+05:45 (no DST)
  const startUtc = new Date(`${ktmString}T${hh}:00:00.000+05:45`);
  const endUtc = new Date(startUtc.getTime() + MS_PER_DAY);

  return {
    businessDateAd: ktmString,
    cutoffHour: safeCutoff,
    startUtc,
    endUtc,
    bsDate: adToBs(ktmString),
  };
}

/**
 * Nepal fiscal year starts on Shrawan 1 (BS month 4).
 * Example: 2083-04-01 BS -> "2083/84", 2083-03-31 BS -> "2082/83".
 */
export function getNepalFiscalYear(adDate: Date | string): string {
  const bs = adToBs(adDate);
  const startYear = bs.month >= 4 ? bs.year : bs.year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}/${endShort}`;
}

export function formatBigIntPaisaToNpr(paisa: bigint | string): string {
  const val = typeof paisa === "string" ? BigInt(paisa) : paisa;
  const negative = val < 0n;
  const abs = negative ? -val : val;
  const rupees = abs / 100n;
  const rem = abs % 100n;
  const rupeesStr = rupees.toString();
  const formattedRupees = formatNepaliGrouping(rupeesStr);
  return `${negative ? "-" : ""}NPR ${formattedRupees}.${rem.toString().padStart(2, "0")}`;
}

function formatNepaliGrouping(digits: string): string {
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${groupedRest},${lastThree}`;
}
