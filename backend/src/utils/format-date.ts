import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";
import { tz } from "@date-fns/tz";
import type { Locale } from "date-fns";
import { enUS } from "date-fns/locale";

type DateInput = Date | string | number | null | undefined;

const FALLBACK = "—";

export const DATE_FORMATS = {
    date: "PP",
    dateLong: "PPPP",
    time: "p",
    dateTime: "PPp",
    dateTimeFull: "PPpp",
    iso: "yyyy-MM-dd",
    numeric: "dd/MM/yyyy",
} as const;

export type DateFormatKey = keyof typeof DATE_FORMATS;

export interface DateFormatConfig {
    locale?: Locale;
    timeZone?: string;
}

const config: Required<Pick<DateFormatConfig, "locale">> & Pick<DateFormatConfig, "timeZone"> = {
    locale: enUS,
};

export const setDateFormatDefaults = (next: DateFormatConfig): void => {
    if (next.locale) config.locale = next.locale;
    if ("timeZone" in next) config.timeZone = next.timeZone;
};

const toDate = (input: DateInput): Date | null => {
    if (input === null || input === undefined || input === "") return null;
    const date = typeof input === "string" ? parseISO(input) : new Date(input);
    return isValid(date) ? date : null;
};

export const formatDate = (
    input: DateInput,
    pattern: DateFormatKey | (string & {}) = "date",
    options: DateFormatConfig = {},
): string => {
    const date = toDate(input);
    if (!date) return FALLBACK;

    const timeZone = options.timeZone ?? config.timeZone;

    return format(date, pattern in DATE_FORMATS ? DATE_FORMATS[pattern as DateFormatKey] : pattern, {
        locale: options.locale ?? config.locale,
        ...(timeZone && { in: tz(timeZone) }),
    });
};

export const formatRelativeTime = (input: DateInput, options: DateFormatConfig = {}): string => {
    const date = toDate(input);
    if (!date) return FALLBACK;

    return formatDistanceToNow(date, {
        addSuffix: true,
        locale: options.locale ?? config.locale,
    });
};