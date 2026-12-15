import PDFDocument from "pdfkit";
import { PDF_COLORS } from "../branding/document-colors.js";
import {
  DocumentPaperSize,
  resolvePaperDimensions,
} from "../document.types.js";

export interface PdfCreateOptions {
  paperSize?: DocumentPaperSize;
  orientation?: "portrait" | "landscape";
  title?: string;
  author?: string;
}

export function createPdfDocument(options: PdfCreateOptions = {}) {
  const paperSize = options.paperSize ?? DocumentPaperSize.A4;
  const isThermal =
    paperSize === DocumentPaperSize.THERMAL_58MM ||
    paperSize === DocumentPaperSize.THERMAL_80MM;

  return new PDFDocument({
    size: resolvePaperDimensions(paperSize, options.orientation),
    margin: isThermal ? 12 : 40,
    info: {
      Title: options.title ?? "Brezza POS Document",
      Author: options.author ?? "Brezza Café POS",
      Creator: "Brezza Document Engine",
    },
  });
}

export function collectPdfBuffer(
  doc: InstanceType<typeof PDFDocument>,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
}

export function drawDocumentHeader(
  doc: InstanceType<typeof PDFDocument>,
  opts: {
    brandName: string;
    subtitle?: string;
    documentTitle: string;
    documentRef?: string;
    status?: string;
  },
) {
  doc
    .fontSize(18)
    .fillColor(PDF_COLORS.heading)
    .text(opts.brandName, { align: "left" });
  if (opts.subtitle) {
    doc.fontSize(9.5).fillColor(PDF_COLORS.textSecondary).text(opts.subtitle);
  }
  doc.moveDown(0.35);
  doc
    .fontSize(13)
    .fillColor(PDF_COLORS.textPrimary)
    .text(opts.documentTitle);
  const metaParts: string[] = [];
  if (opts.documentRef) metaParts.push(`Ref: ${opts.documentRef}`);
  if (opts.status) metaParts.push(`Status: ${opts.status.toUpperCase()}`);
  if (metaParts.length > 0) {
    doc
      .fontSize(9.5)
      .fillColor(PDF_COLORS.textSecondary)
      .text(metaParts.join("   |   "));
  }
  doc.moveDown(0.6);
  const y = doc.y;
  doc
    .strokeColor(PDF_COLORS.border)
    .lineWidth(1)
    .moveTo(doc.page.margins.left, y)
    .lineTo(doc.page.width - doc.page.margins.right, y)
    .stroke();
  doc.moveDown(0.75);
}

export interface PdfTableColumn<T> {
  header: string;
  width: number;
  align?: "left" | "right" | "center";
  value: (row: T, index: number) => string;
}

export function drawPdfTable<T>(
  doc: InstanceType<typeof PDFDocument>,
  columns: readonly PdfTableColumn<T>[],
  rows: readonly T[],
) {
  const startX = doc.page.margins.left;
  const totalWidth = columns.reduce((sum, c) => sum + c.width, 0);
  const rowHeight = 20;
  const maxY = doc.page.height - doc.page.margins.bottom - 36;

  const renderHeader = () => {
    const headerY = doc.y;
    doc
      .rect(startX, headerY, totalWidth, rowHeight)
      .fill(PDF_COLORS.heading);
    let x = startX;
    for (const col of columns) {
      doc
        .fontSize(9)
        .fillColor(PDF_COLORS.white)
        .text(col.header, x + 5, headerY + 5, {
          width: col.width - 10,
          align: col.align ?? "left",
          ellipsis: true,
        });
      x += col.width;
    }
    doc.y = headerY + rowHeight;
  };

  renderHeader();

  rows.forEach((row, idx) => {
    if (doc.y + rowHeight > maxY) {
      doc.addPage();
      renderHeader();
    }
    const rowY = doc.y;
    if (idx % 2 === 1) {
      doc.rect(startX, rowY, totalWidth, rowHeight).fill(PDF_COLORS.altRow);
    }
    let x = startX;
    for (const col of columns) {
      doc
        .fontSize(9)
        .fillColor(PDF_COLORS.textPrimary)
        .text(col.value(row, idx), x + 5, rowY + 5, {
          width: col.width - 10,
          align: col.align ?? "left",
          ellipsis: true,
        });
      x += col.width;
    }
    doc
      .strokeColor(PDF_COLORS.border)
      .lineWidth(0.5)
      .moveTo(startX, rowY + rowHeight)
      .lineTo(startX + totalWidth, rowY + rowHeight)
      .stroke();
    doc.y = rowY + rowHeight;
  });

  doc.moveDown(0.6);
}
