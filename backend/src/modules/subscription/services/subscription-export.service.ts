import {
  addMetadataSheet,
  addStyledSheet,
  collectPdfBuffer,
  createPdfDocument,
  createWorkbook,
  DocumentPaperSize,
  drawDocumentHeader,
  drawPdfTable,
  PDF_COLORS,
} from "../../../documents/index.js";

export interface InvoiceLineExport {
  lineId: string;
  description: string;
  quantity: number;
  unitPricePaisa: string;
  amountPaisa: string;
  isCredit: boolean;
}

export interface InvoicePaymentExport {
  billingPaymentId: string;
  method: string;
  amountPaisa: string;
  referenceNo: string | null;
  status: string;
  verifiedAt: string | null;
  notes: string | null;
  createdAt: string;
}

export interface InvoiceDetailExport {
  invoiceId: string;
  invoiceNumber: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  planName: string;
  planCode: string;
  versionNumber: number;
  billingCycle: string;
  periodKey: string;
  kind: string;
  status: string;
  currency: string;
  subtotalPaisa: string;
  creditPaisa: string;
  taxPaisa: string;
  totalPaisa: string;
  paidPaisa: string;
  dueAt: string;
  issuedAt: string;
  paidAt: string | null;
  lines: InvoiceLineExport[];
  payments: InvoicePaymentExport[];
}

export interface InvoiceSummaryExport {
  invoiceId: string;
  invoiceNumber: string;
  tenantName: string;
  kind: string;
  status: string;
  totalPaisa: string;
  paidPaisa: string;
  dueAt: string;
  issuedAt: string;
}

function formatNpr(paisaStr: string): string {
  const npr = Number(BigInt(paisaStr)) / 100;
  return `NPR ${npr.toLocaleString("en-NP", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export async function buildInvoiceReceiptPdfBuffer(
  detail: InvoiceDetailExport,
  paperSize: DocumentPaperSize = DocumentPaperSize.A4,
): Promise<Buffer> {
  const doc = createPdfDocument({
    paperSize,
    title: `${detail.invoiceNumber} — SaaS Billing Receipt`,
  });
  const bufferPromise = collectPdfBuffer(doc);
  const balancePaisa = (
    BigInt(detail.totalPaisa) - BigInt(detail.paidPaisa)
  ).toString();

  drawDocumentHeader(doc, {
    brandName: "Brezza Café POS",
    subtitle: "Platform SaaS Billing & Subscription Receipt",
    documentTitle: `Invoice ${detail.invoiceNumber}`,
    documentRef: detail.periodKey,
    status: detail.status,
  });

  doc
    .fontSize(10)
    .fillColor(PDF_COLORS.textPrimary)
    .text(`Café: ${detail.tenantName} (${detail.tenantSlug})`);
  doc.text(
    `Plan: ${detail.planName} (v${detail.versionNumber} · ${detail.billingCycle})`,
  );
  doc.text(
    `Issued: ${formatDate(detail.issuedAt)}   |   Due: ${formatDate(detail.dueAt)}${detail.paidAt ? `   |   Paid: ${formatDate(detail.paidAt)}` : ""}`,
  );
  doc.moveDown(0.8);

  if (detail.lines.length > 0) {
    drawPdfTable(
      doc,
      [
        { header: "Description", width: 255, value: (l) => l.description },
        { header: "Qty", width: 50, align: "right", value: (l) => String(l.quantity) },
        {
          header: "Unit Price",
          width: 105,
          align: "right",
          value: (l) => formatNpr(l.unitPricePaisa),
        },
        {
          header: "Amount",
          width: 105,
          align: "right",
          value: (l) => `${l.isCredit ? "-" : ""}${formatNpr(l.amountPaisa)}`,
        },
      ],
      detail.lines,
    );
  }

  doc.fontSize(11).fillColor(PDF_COLORS.heading).text("Financial Summary");
  doc.moveDown(0.3);
  doc.fontSize(9.5).fillColor(PDF_COLORS.textPrimary);
  doc.text(`Subtotal: ${formatNpr(detail.subtotalPaisa)}`);
  doc.text(`Credit Applied: ${formatNpr(detail.creditPaisa)}`);
  doc.text(`Tax: ${formatNpr(detail.taxPaisa)}`);
  doc.fontSize(10.5).text(`Total: ${formatNpr(detail.totalPaisa)}`);
  doc.text(`Paid: ${formatNpr(detail.paidPaisa)}`);
  doc.text(`Balance Due: ${formatNpr(balancePaisa)}`);
  doc.moveDown(0.8);

  doc.fontSize(11).fillColor(PDF_COLORS.heading).text("Payment Receipts");
  doc.moveDown(0.3);
  if (detail.payments.length === 0) {
    doc
      .fontSize(9.5)
      .fillColor(PDF_COLORS.textSecondary)
      .text("No verified payments recorded yet.");
  } else {
    drawPdfTable(
      doc,
      [
        { header: "Method", width: 95, value: (p) => p.method.toUpperCase() },
        { header: "Reference #", width: 125, value: (p) => p.referenceNo ?? "—" },
        { header: "Status", width: 75, value: (p) => p.status },
        {
          header: "Verified",
          width: 120,
          value: (p) => formatDate(p.verifiedAt ?? p.createdAt),
        },
        {
          header: "Amount",
          width: 100,
          align: "right",
          value: (p) => formatNpr(p.amountPaisa),
        },
      ],
      detail.payments,
    );
  }

  doc.end();
  return bufferPromise;
}

export async function buildInvoiceDetailWorkbookBuffer(
  detail: InvoiceDetailExport,
): Promise<Buffer> {
  const wb = createWorkbook("Brezza Café POS");
  const balancePaisa = (
    BigInt(detail.totalPaisa) - BigInt(detail.paidPaisa)
  ).toString();

  addStyledSheet(wb, {
    name: "01 Summary",
    title: `SaaS Invoice ${detail.invoiceNumber}`,
    subtitle: `${detail.tenantName} · ${detail.planName} (v${detail.versionNumber})`,
    columns: [
      { header: "Field", key: "field", width: 26, value: (r) => r.field },
      { header: "Value", key: "value", width: 44, value: (r) => r.value },
    ],
    rows: [
      { field: "Invoice #", value: detail.invoiceNumber },
      { field: "Café", value: detail.tenantName },
      { field: "Plan", value: `${detail.planName} (v${detail.versionNumber})` },
      { field: "Billing Cycle", value: detail.billingCycle },
      { field: "Period", value: detail.periodKey },
      { field: "Status", value: detail.status },
      { field: "Subtotal", value: formatNpr(detail.subtotalPaisa) },
      { field: "Credit", value: formatNpr(detail.creditPaisa) },
      { field: "Tax", value: formatNpr(detail.taxPaisa) },
      { field: "Total", value: formatNpr(detail.totalPaisa) },
      { field: "Paid", value: formatNpr(detail.paidPaisa) },
      { field: "Balance Due", value: formatNpr(balancePaisa) },
      { field: "Issued At", value: formatDate(detail.issuedAt) },
      { field: "Due At", value: formatDate(detail.dueAt) },
    ],
  });

  addStyledSheet(wb, {
    name: "02 Line Items",
    title: `Invoice Breakdown — ${detail.invoiceNumber}`,
    columns: [
      { header: "Description", key: "desc", width: 42, value: (l) => l.description },
      {
        header: "Qty",
        key: "qty",
        width: 10,
        isNumeric: true,
        value: (l) => l.quantity,
      },
      {
        header: "Unit Price (NPR)",
        key: "unitPrice",
        width: 18,
        isNumeric: true,
        numberFormat: "#,##0.00;[Red](#,##0.00);0.00",
        value: (l) => Number(BigInt(l.unitPricePaisa)) / 100,
      },
      {
        header: "Amount (NPR)",
        key: "amount",
        width: 18,
        isNumeric: true,
        numberFormat: "#,##0.00;[Red](#,##0.00);0.00",
        value: (l) => Number(BigInt(l.amountPaisa)) / 100,
      },
    ],
    rows: detail.lines,
  });

  addStyledSheet(wb, {
    name: "03 Payment Receipts",
    title: `Payment Receipts — ${detail.invoiceNumber}`,
    columns: [
      { header: "Method", key: "method", width: 16, value: (p) => p.method },
      { header: "Reference #", key: "ref", width: 24, value: (p) => p.referenceNo ?? "" },
      { header: "Status", key: "status", width: 14, value: (p) => p.status },
      {
        header: "Amount (NPR)",
        key: "amount",
        width: 18,
        isNumeric: true,
        numberFormat: "#,##0.00;[Red](#,##0.00);0.00",
        value: (p) => Number(BigInt(p.amountPaisa)) / 100,
      },
      {
        header: "Verified At",
        key: "verifiedAt",
        width: 24,
        value: (p) => formatDate(p.verifiedAt ?? p.createdAt),
      },
      { header: "Notes", key: "notes", width: 32, value: (p) => p.notes ?? "" },
    ],
    rows: detail.payments,
  });

  addMetadataSheet(wb, {
    "Report Name": `SaaS Invoice ${detail.invoiceNumber}`,
    "Generated At": new Date().toISOString(),
    Timezone: "Asia/Kathmandu",
    Currency: detail.currency,
    "Line Items": detail.lines.length,
    "Payment Receipts": detail.payments.length,
  });

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function buildInvoicesListWorkbookBuffer(
  invoices: readonly InvoiceSummaryExport[],
): Promise<Buffer> {
  const wb = createWorkbook("Brezza Café POS");

  addStyledSheet(wb, {
    name: "01 SaaS Invoices",
    title: "Brezza SaaS Billing Invoices Report",
    subtitle: `Rows: ${invoices.length} · Currency: NPR · Generated: ${new Date().toISOString()}`,
    columns: [
      { header: "Invoice #", key: "invoiceNumber", width: 18, value: (r) => r.invoiceNumber },
      { header: "Café", key: "tenantName", width: 38, value: (r) => r.tenantName },
      { header: "Type", key: "kind", width: 14, value: (r) => r.kind },
      { header: "Status", key: "status", width: 12, value: (r) => r.status },
      {
        header: "Total (NPR)",
        key: "totalNpr",
        width: 16,
        isNumeric: true,
        numberFormat: "#,##0.00;[Red](#,##0.00);0.00",
        value: (r) => Number(BigInt(r.totalPaisa)) / 100,
      },
      {
        header: "Paid (NPR)",
        key: "paidNpr",
        width: 16,
        isNumeric: true,
        numberFormat: "#,##0.00;[Red](#,##0.00);0.00",
        value: (r) => Number(BigInt(r.paidPaisa)) / 100,
      },
      { header: "Issued At", key: "issuedAt", width: 22, value: (r) => formatDate(r.issuedAt) },
      { header: "Due At", key: "dueAt", width: 22, value: (r) => formatDate(r.dueAt) },
    ],
    rows: invoices,
  });

  addMetadataSheet(wb, {
    "Report Name": "Brezza SaaS Billing Invoices Report",
    "Record Count": invoices.length,
    Currency: "NPR",
    Timezone: "Asia/Kathmandu",
    "Generated At": new Date().toISOString(),
  });

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function buildInvoicesListPdfBuffer(
  invoices: readonly InvoiceSummaryExport[],
): Promise<Buffer> {
  const doc = createPdfDocument({
    paperSize: DocumentPaperSize.A4,
    title: "Brezza SaaS Billing Invoices Report",
  });
  const bufferPromise = collectPdfBuffer(doc);

  drawDocumentHeader(doc, {
    brandName: "Brezza Café POS",
    subtitle: `Generated ${new Date().toLocaleString()} · Rows: ${invoices.length}`,
    documentTitle: "SaaS Billing Invoices Report",
  });

  drawPdfTable(
    doc,
    [
      { header: "Invoice #", width: 95, value: (r) => r.invoiceNumber },
      { header: "Café", width: 185, value: (r) => r.tenantName },
      { header: "Status", width: 60, value: (r) => r.status.toUpperCase() },
      {
        header: "Total",
        width: 85,
        align: "right",
        value: (r) => formatNpr(r.totalPaisa),
      },
      {
        header: "Paid",
        width: 85,
        align: "right",
        value: (r) => formatNpr(r.paidPaisa),
      },
    ],
    invoices,
  );

  doc.end();
  return bufferPromise;
}
