const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export interface PaymentReferenceOptions {
    prefix?: string;
    digits?: number;
    letters?: number;
    separator?: string;
}

const DEFAULTS = {
    prefix: "PMT",
    digits: 9,
    letters: 3,
    separator: "-",
} satisfies Required<PaymentReferenceOptions>;

const randomInt = (max: number): number => {
    const limit = Math.floor(0x100000000 / max) * max;
    const buffer = new Uint32Array(1);
    let value: number;

    do {
        crypto.getRandomValues(buffer);
        value = buffer[0] ?? 0;
    } while (value >= limit);

    return value % max;
};

const randomDigits = (length: number): string =>
    Array.from({ length }, () => randomInt(10)).join("");

const randomLetters = (length: number): string =>
    Array.from({ length }, () => LETTERS.charAt(randomInt(LETTERS.length))).join("");

export const normalizePrefix = (prefix: string): string => {
    const cleaned = prefix.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (cleaned.length < 2 || cleaned.length > 8) {
        throw new Error("Payment prefix must be 2 to 8 letters or digits");
    }
    return cleaned;
};

export const generatePaymentReference = (options: PaymentReferenceOptions = {}): string => {
    const { prefix, digits, letters, separator } = { ...DEFAULTS, ...options };
    return `${normalizePrefix(prefix)}${separator}${randomDigits(digits)}${randomLetters(letters)}`;
};

export const createPaymentReferenceGenerator = (options: PaymentReferenceOptions = {}) => {
    const config = { ...DEFAULTS, ...options, prefix: normalizePrefix(options.prefix ?? DEFAULTS.prefix) };

    const regex = new RegExp(
        `^${config.prefix}${config.separator}\\d{${config.digits}}[A-Z]{${config.letters}}$`,
    );

    return {
        generate: () => generatePaymentReference(config),
        isValid: (value: string) => regex.test(value),
    };
};