export enum PrinterType {
  RECEIPT = "RECEIPT",
  KITCHEN = "KITCHEN",
  BARISTA = "BARISTA",
  REPORT = "REPORT",
}

export enum PrinterConnectionType {
  BROWSER_PDF = "BROWSER_PDF",
  ESCPOS_BRIDGE = "ESCPOS_BRIDGE",
}

export enum PrintPaperSize {
  THERMAL_58MM = "58mm",
  THERMAL_80MM = "80mm",
  A4 = "A4",
  A5 = "A5",
}

export enum PrintJobState {
  QUEUED = "QUEUED",
  CLAIMED = "CLAIMED",
  DISPATCHING = "DISPATCHING",
  SUBMITTED = "SUBMITTED",
  ACKNOWLEDGED = "ACKNOWLEDGED",
  FAILED = "FAILED",
  UNKNOWN = "UNKNOWN",
  CANCELLED = "CANCELLED",
}

export interface PrinterCapabilities {
  supportsCut: boolean;
  supportsCashDrawer: boolean;
  supportsQr: boolean;
  maxColumns: number;
  paperSizes: readonly PrintPaperSize[];
}

export interface AuthorizedPrinter {
  printerId: string;
  tenantId: string;
  outletId: string;
  name: string;
  type: PrinterType;
  connectionType: PrinterConnectionType;
  paperSize: PrintPaperSize;
  enabled: boolean;
  isDefault: boolean;
}

export interface PrintPayload {
  documentType: "receipt" | "kot" | "report";
  documentRef: string;
  isReprint: boolean;
  openCashDrawer?: boolean;
  lines: readonly string[];
  totalLine?: string;
}

export interface PrintSubmissionResult {
  status: "submitted" | "unavailable" | "unknown" | "rejected";
  attemptId: string;
  byteLength?: number;
  error?: string;
}

export interface PrinterAdapter {
  getCapabilities(printer: AuthorizedPrinter): Promise<PrinterCapabilities>;
  submit(
    printer: AuthorizedPrinter,
    payload: PrintPayload,
    attemptId: string,
  ): Promise<PrintSubmissionResult>;
}

export interface PrintStationRule {
  stationId: string;
  stationName: string;
  printerId: string | null;
  productIds?: readonly string[];
  categoryIds?: readonly string[];
  isOutletFallback?: boolean;
}

export interface RoutableOrderItem {
  orderItemId: string;
  productId: string;
  categoryId: string;
  name: string;
  quantity: number;
  notes?: string | null;
}

export interface StationRouteResult {
  stationId: string | null;
  stationName: string;
  printerId: string | null;
  isUnassignedException: boolean;
  items: RoutableOrderItem[];
}
