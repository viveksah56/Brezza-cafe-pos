const FALLBACK = "—";

export interface CurrencyConfig {
    currency: string;
    locale: string;
}

export interface FormatCurrencyOptions extends Partial<CurrencyConfig> {
    minorUnits?: boolean;
    compact?: boolean;
    hideZeroDecimals?: boolean;
}

let defaults: CurrencyConfig = { currency: "USD", locale: "en-US" };

export const setCurrencyDefaults = (next: Partial<CurrencyConfig>): void => {
    defaults = { ...defaults, ...next };
};

const formatterCache = new Map<string, Intl.NumberFormat>();

const getFormatter = (
    locale: string,
    currency: string,
    compact: boolean,
    hideZeroDecimals: boolean,
): Intl.NumberFormat => {
    const key = `${locale}|${currency}|${compact}|${hideZeroDecimals}`;
    let formatter = formatterCache.get(key);

    if (!formatter) {
        formatter = new Intl.NumberFormat(locale, {
            style: "currency",
            currency,
            notation: compact ? "compact" : "standard",
            ...(hideZeroDecimals && { trailingZeroDisplay: "stripIfInteger" }),
        });
        formatterCache.set(key, formatter);
    }

    return formatter;
};

const getFractionDigits = (locale: string, currency: string): number =>
    new Intl.NumberFormat(locale, { style: "currency", currency }).resolvedOptions()
        .maximumFractionDigits ?? 2;

export const formatCurrency = (
    amount: number | string | null | undefined,
    options: FormatCurrencyOptions = {},
): string => {
    if (amount === null || amount === undefined || amount === "") return FALLBACK;

    const value = Number(amount);
    if (!Number.isFinite(value)) return FALLBACK;

    const {
        currency = defaults.currency,
        locale = defaults.locale,
        minorUnits = false,
        compact = false,
        hideZeroDecimals = false,
    } = options;

    const normalized = minorUnits ? value / 10 ** getFractionDigits(locale, currency) : value;

    return getFormatter(locale, currency, compact, hideZeroDecimals).format(normalized);
};

export const createCurrencyFormatter = (config: Partial<CurrencyConfig>) =>
    (amount: number | string | null | undefined, options: FormatCurrencyOptions = {}) =>
        formatCurrency(amount, { ...config, ...options });