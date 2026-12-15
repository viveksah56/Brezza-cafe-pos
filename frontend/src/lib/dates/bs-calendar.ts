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

const BS_MONTH_DAYS: Record<number, readonly number[]> = {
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

const ANCHOR_AD_UTC_MS = Date.UTC(2013, 3, 14);
const MS_PER_DAY = 86_400_000;

export function adToBs(adDate: Date | string) {
  const d =
    typeof adDate === "string"
      ? new Date(`${adDate.slice(0, 10)}T00:00:00.000Z`)
      : new Date(Date.UTC(adDate.getUTCFullYear(), adDate.getUTCMonth(), adDate.getUTCDate()));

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

export function formatKathmanduDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-NP", {
    timeZone: "Asia/Kathmandu",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}
