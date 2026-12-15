import crypto from "node:crypto";

/**
 * Exact integer-paisa to Fonepay NPR decimal string ("1000.50") without floating-point drift.
 */
export function paisaToFonepayAmount(amountPaisa: bigint): string {
  if (amountPaisa <= 0n) {
    throw new Error("Fonepay amount must be positive");
  }
  const rupees = amountPaisa / 100n;
  const paisa = amountPaisa % 100n;
  return `${rupees.toString()}.${paisa.toString().padStart(2, "0")}`;
}

/**
 * Generates an alphanumeric, collision-safe PRN (<= 25 chars) from an intent UUID.
 */
export function generateFonepayPrn(intentId: string): string {
  const compact = intentId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `BRZ${compact.slice(0, 20)}`;
}

/**
 * Fonepay Dynamic QR generation HMAC-SHA512 signature:
 * message = `${amount},${prn},${merchantCode},${remarks1},${remarks2}`
 */
export function signFonepayQrRequest(params: {
  amount: string;
  prn: string;
  merchantCode: string;
  remarks1: string;
  remarks2: string;
  secretKey: string;
}): string {
  const payload = [
    params.amount,
    params.prn,
    params.merchantCode,
    params.remarks1,
    params.remarks2,
  ].join(",");
  return crypto
    .createHmac("sha512", params.secretKey)
    .update(payload, "utf8")
    .digest("hex");
}

/**
 * Fonepay Dynamic QR status enquiry HMAC-SHA512 signature:
 * message = `${prn},${merchantCode}`
 */
export function signFonepayStatusRequest(params: {
  prn: string;
  merchantCode: string;
  secretKey: string;
}): string {
  const payload = `${params.prn},${params.merchantCode}`;
  return crypto
    .createHmac("sha512", params.secretKey)
    .update(payload, "utf8")
    .digest("hex");
}

export function verifyFonepayHmac(expectedHex: string, receivedHex: string): boolean {
  const a = Buffer.from(expectedHex.trim().toLowerCase(), "utf8");
  const b = Buffer.from(receivedHex.trim().toLowerCase(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
