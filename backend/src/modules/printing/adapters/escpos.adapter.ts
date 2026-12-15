import {
  type AuthorizedPrinter,
  type PrinterAdapter,
  type PrinterCapabilities,
  PrintPaperSize,
  type PrintPayload,
  type PrintSubmissionResult,
} from "../printing.types.js";

const ESC = 0x1b;
const GS = 0x1d;

export const ESCPOS_COMMANDS = {
  INIT: Buffer.from([ESC, 0x40]),
  ALIGN_CENTER: Buffer.from([ESC, 0x61, 0x01]),
  ALIGN_LEFT: Buffer.from([ESC, 0x61, 0x00]),
  BOLD_ON: Buffer.from([ESC, 0x45, 0x01]),
  BOLD_OFF: Buffer.from([ESC, 0x45, 0x00]),
  FEED_AND_CUT: Buffer.from([GS, 0x56, 0x42, 0x03]),
  CASH_DRAWER_PULSE: Buffer.from([ESC, 0x70, 0x00, 0x19, 0xfa]),
} as const;

/**
 * Authoritative ESC/POS byte-stream builder.
 * Never opens cash drawer on reprints or KOTs.
 */
export function buildEscPosBuffer(
  payload: PrintPayload,
  options: { columns?: number; cut?: boolean } = {},
): Buffer {
  const columns = options.columns ?? 42;
  const divider = "-".repeat(columns);
  const chunks: Buffer[] = [
    ESCPOS_COMMANDS.INIT,
    ESCPOS_COMMANDS.ALIGN_CENTER,
    ESCPOS_COMMANDS.BOLD_ON,
    Buffer.from(`${payload.documentRef}${payload.isReprint ? " (COPY)" : ""}\n`, "utf8"),
    ESCPOS_COMMANDS.BOLD_OFF,
    Buffer.from(`${divider}\n`, "utf8"),
    ESCPOS_COMMANDS.ALIGN_LEFT,
  ];

  for (const line of payload.lines) {
    chunks.push(Buffer.from(`${line.slice(0, columns)}\n`, "utf8"));
  }

  if (payload.totalLine) {
    chunks.push(Buffer.from(`${divider}\n`, "utf8"));
    chunks.push(ESCPOS_COMMANDS.BOLD_ON);
    chunks.push(Buffer.from(`${payload.totalLine}\n`, "utf8"));
    chunks.push(ESCPOS_COMMANDS.BOLD_OFF);
  }

  chunks.push(Buffer.from("\n\n", "utf8"));
  if (options.cut !== false) {
    chunks.push(ESCPOS_COMMANDS.FEED_AND_CUT);
  }

  // Cash drawer pulse is strictly gated: only eligible non-reprint receipts
  if (
    payload.openCashDrawer === true &&
    !payload.isReprint &&
    payload.documentType === "receipt"
  ) {
    chunks.push(ESCPOS_COMMANDS.CASH_DRAWER_PULSE);
  }

  return Buffer.concat(chunks);
}

export class EscPosBridgeAdapter implements PrinterAdapter {
  async getCapabilities(printer: AuthorizedPrinter): Promise<PrinterCapabilities> {
    const is58 = printer.paperSize === PrintPaperSize.THERMAL_58MM;
    return {
      supportsCut: true,
      supportsCashDrawer: printer.type === "RECEIPT",
      supportsQr: true,
      maxColumns: is58 ? 32 : 42,
      paperSizes: [PrintPaperSize.THERMAL_58MM, PrintPaperSize.THERMAL_80MM],
    };
  }

  async submit(
    printer: AuthorizedPrinter,
    payload: PrintPayload,
    attemptId: string,
  ): Promise<PrintSubmissionResult> {
    if (!printer.enabled) {
      return {
        status: "unavailable",
        attemptId,
        error: "Printer is disabled",
      };
    }
    const caps = await this.getCapabilities(printer);
    const buffer = buildEscPosBuffer(payload, {
      columns: caps.maxColumns,
      cut: caps.supportsCut,
    });
    return {
      status: "submitted",
      attemptId,
      byteLength: buffer.byteLength,
    };
  }
}
