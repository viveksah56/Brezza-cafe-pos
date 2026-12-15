import type { SeededRandom } from "./random.js";

/**
 * Generates a realistic café timestamp within the configured history window,
 * weighting today/yesterday/this week/this month and Nepal café peak hours (7am-9pm NPT).
 */
export function generateHistoricalDate(
  rng: SeededRandom,
  referenceDate: Date,
  historyMonths: number,
): Date {
  const bucket = rng.weightedPick([
    { value: "today", weight: 8 },
    { value: "yesterday", weight: 7 },
    { value: "this_week", weight: 12 },
    { value: "last_week", weight: 13 },
    { value: "this_month", weight: 15 },
    { value: "history", weight: 45 },
  ]);

  let daysAgo = 0;
  if (bucket === "today") daysAgo = 0;
  else if (bucket === "yesterday") daysAgo = 1;
  else if (bucket === "this_week") daysAgo = rng.int(2, 6);
  else if (bucket === "last_week") daysAgo = rng.int(7, 13);
  else if (bucket === "this_month") daysAgo = rng.int(14, 29);
  else daysAgo = rng.int(30, Math.max(31, historyMonths * 30));

  const d = new Date(referenceDate.getTime() - daysAgo * 86_400_000);
  // Peak hours in NPT (UTC+5:45): morning coffee, breakfast, lunch, afternoon, evening
  const hourNpt = rng.weightedPick([
    { value: rng.int(7, 10), weight: 28 },
    { value: rng.int(11, 13), weight: 26 },
    { value: rng.int(14, 17), weight: 26 },
    { value: rng.int(18, 21), weight: 20 },
  ]);
  const minute = rng.int(0, 59);
  const utcMinutes = hourNpt * 60 + minute - 345;
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCMinutes(utcMinutes);
  return d;
}
