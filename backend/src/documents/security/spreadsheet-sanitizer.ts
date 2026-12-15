const FORMULA_TRIGGER_RE = /^[=+\-@\t\r]/;

/**
 * Neutralize spreadsheet formula injection by prefixing untrusted strings
 * that begin with =, +, -, @, tab, or CR with a leading apostrophe.
 */
export function sanitizeSpreadsheetText(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  return FORMULA_TRIGGER_RE.test(str) ? `'${str}` : str;
}

export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 140);
}
