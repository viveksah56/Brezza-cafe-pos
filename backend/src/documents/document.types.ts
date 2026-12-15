export enum DocumentFormat {
  PDF = "pdf",
  XLSX = "xlsx",
}

export enum DocumentPaperSize {
  A4 = "A4",
  A5 = "A5",
  THERMAL_58MM = "58mm",
  THERMAL_80MM = "80mm",
}

export enum DocumentType {
  SALES_BILL = "sales_bill",
  RECEIPT = "receipt",
  PAYMENT_RECEIPT = "payment_receipt",
  REFUND_VOUCHER = "refund_voucher",
  KITCHEN_TICKET = "kitchen_ticket",
  PURCHASE_ORDER = "purchase_order",
  GOODS_RECEIPT = "goods_receipt",
  STOCK_TRANSFER = "stock_transfer",
  EXPENSE_VOUCHER = "expense_voucher",
  CUSTOMER_STATEMENT = "customer_statement",
  SUPPLIER_STATEMENT = "supplier_statement",
  UDHARO_STATEMENT = "udharo_statement",
  SHIFT_CLOSING = "shift_closing",
  SUBSCRIPTION_INVOICE = "subscription_invoice",
  SALES_REPORT = "sales_report",
  INVENTORY_REPORT = "inventory_report",
  FINANCIAL_REPORT = "financial_report",
  TAX_REPORT = "tax_report",
  AUDIT_REPORT = "audit_report",
}

export interface DocumentOptions {
  format: DocumentFormat;
  paperSize?: DocumentPaperSize;
  orientation?: "portrait" | "landscape";
  locale?: "en" | "ne";
  dateFormat?: "AD" | "BS";
}

export const mmToPoints = (mm: number): number => (mm * 72) / 25.4;

export function resolvePaperDimensions(
  paperSize: DocumentPaperSize = DocumentPaperSize.A4,
  orientation: "portrait" | "landscape" = "portrait",
): [number, number] | "A4" | "A5" {
  if (paperSize === DocumentPaperSize.THERMAL_80MM) {
    return [mmToPoints(80), mmToPoints(297)];
  }
  if (paperSize === DocumentPaperSize.THERMAL_58MM) {
    return [mmToPoints(58), mmToPoints(297)];
  }
  if (orientation === "landscape" && paperSize === DocumentPaperSize.A4) {
    return [mmToPoints(297), mmToPoints(210)];
  }
  return paperSize;
}
