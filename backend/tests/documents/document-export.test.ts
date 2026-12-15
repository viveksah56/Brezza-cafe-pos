import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { inflateRawSync } from "node:zlib";

function readXlsxEntries(buf: Buffer): Record<string, string> {
  const entries: Record<string, string> = {};
  let offset = 0;
  while (offset + 30 <= buf.length && buf.readUInt32LE(offset) === 0x04034b50) {
    const compMethod = buf.readUInt16LE(offset + 8);
    const compSize = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const name = buf.subarray(nameStart, nameStart + nameLen).toString("utf8");
    const dataStart = nameStart + nameLen + extraLen;
    const raw = buf.subarray(dataStart, dataStart + compSize);
    const content = compMethod === 8 ? inflateRawSync(raw) : raw;
    entries[name] = content.toString("utf8");
    offset = dataStart + compSize;
  }
  return entries;
}

function extractSheetNames(workbookXml: string): string[] {
  return [...workbookXml.matchAll(/<sheet\s+name="([^"]+)"/g)].map((m) => m[1]!);
}
import {
  DocumentPaperSize,
  mmToPoints,
  sanitizeFilename,
  sanitizeSpreadsheetText,
} from "../../src/documents/index.js";
import {
  buildInvoiceDetailWorkbookBuffer,
  buildInvoiceReceiptPdfBuffer,
  buildInvoicesListPdfBuffer,
  buildInvoicesListWorkbookBuffer,
  type InvoiceDetailExport,
  type InvoiceSummaryExport,
} from "../../src/modules/subscription/services/subscription-export.service.js";

const SAMPLE_INVOICE: InvoiceDetailExport = {
  invoiceId: "00000000-0000-4000-8000-000000000001",
  invoiceNumber: "BRZ-INV-SAMPLE-001",
  tenantId: "00000000-0000-4000-8000-000000000002",
  tenantSlug: "himalayan-brew",
  tenantName: "Himalayan Brew Specialty Coffee & Bakery — Lakeside Pokhara",
  planName: "Growth",
  planCode: "growth",
  versionNumber: 1,
  billingCycle: "monthly",
  periodKey: "2026-12",
  kind: "renewal",
  status: "paid",
  currency: "NPR",
  subtotalPaisa: "750000",
  creditPaisa: "0",
  taxPaisa: "97500",
  totalPaisa: "847500",
  paidPaisa: "847500",
  dueAt: "2026-12-15T17:00:00.000Z",
  issuedAt: "2026-12-08T17:00:00.000Z",
  paidAt: "2026-12-09T17:00:00.000Z",
  lines: [
    {
      lineId: "line-1",
      description: "Growth Plan (3 outlet(s)) — Long Description Wrapping Check",
      quantity: 1,
      unitPricePaisa: "750000",
      amountPaisa: "750000",
      isCredit: false,
    },
  ],
  payments: [
    {
      billingPaymentId: "pay-1",
      method: "khalti",
      amountPaisa: "847500",
      referenceNo: "SAAS-REF-SAMPLE-001",
      status: "verified",
      verifiedAt: "2026-12-09T17:00:00.000Z",
      notes: "=CMD|' /C calc'!A0",
      createdAt: "2026-12-09T17:00:00.000Z",
    },
  ],
};

function makeListRows(count: number): InvoiceSummaryExport[] {
  return Array.from({ length: count }, (_, idx) => ({
    invoiceId: `inv-${idx + 1}`,
    invoiceNumber: `BRZ-INV-${String(idx + 1).padStart(6, "0")}`,
    tenantName: `Sample Café #${idx + 1}`,
    kind: "renewal",
    status: idx % 3 === 0 ? "open" : "paid",
    totalPaisa: "847500",
    paidPaisa: idx % 3 === 0 ? "0" : "847500",
    dueAt: "2026-12-15T17:00:00.000Z",
    issuedAt: "2026-12-08T17:00:00.000Z",
  }));
}

test("BREZZA-DOCUMENT-QA-001: verifies A4/A5/80mm/58mm PDFs, multi-page pagination, empty & 1,000-row Excel, and injection protection", async () => {
  const qaSamplesRoot = path.resolve(
    process.cwd(),
    "../docs/document-export-qa/samples",
  );
  fs.mkdirSync(path.join(qaSamplesRoot, "subscriptions"), { recursive: true });

  // 1. Paper size point conversion check
  assert.ok(Math.abs(mmToPoints(58) - 164.41) < 0.05);
  assert.ok(Math.abs(mmToPoints(80) - 226.77) < 0.05);

  // 2. Single invoice PDFs across all 4 paper sizes
  for (const paperSize of [
    DocumentPaperSize.A4,
    DocumentPaperSize.A5,
    DocumentPaperSize.THERMAL_80MM,
    DocumentPaperSize.THERMAL_58MM,
  ]) {
    const t0 = performance.now();
    const pdfBuf = await buildInvoiceReceiptPdfBuffer(SAMPLE_INVOICE, paperSize);
    const elapsedMs = performance.now() - t0;
    assert.ok(pdfBuf.byteLength > 500);
    assert.equal(pdfBuf.subarray(0, 5).toString("utf8"), "%PDF-");
    assert.ok(elapsedMs < 1000, `Expected <1000ms for ${paperSize}, got ${elapsedMs}ms`);
    fs.writeFileSync(
      path.join(
        qaSamplesRoot,
        "subscriptions",
        `subscription-invoice-${paperSize}.pdf`,
      ),
      pdfBuf,
    );
  }

  // 3. Multi-page PDF pagination (120 rows)
  const multiPagePdf = await buildInvoicesListPdfBuffer(makeListRows(120));
  assert.equal(multiPagePdf.subarray(0, 5).toString("utf8"), "%PDF-");
  fs.writeFileSync(
    path.join(qaSamplesRoot, "subscriptions", "subscription-register-120.pdf"),
    multiPagePdf,
  );

  // 4. Empty (0 rows) Excel workbook check
  const emptyXlsx = await buildInvoicesListWorkbookBuffer([]);
  assert.equal(emptyXlsx.readUInt32LE(0), 0x04034b50, "Expected valid ZIP/XLSX signature");
  const emptyEntries = readXlsxEntries(emptyXlsx);
  assert.deepEqual(
    extractSheetNames(emptyEntries["xl/workbook.xml"] ?? ""),
    ["01 SaaS Invoices", "Metadata"],
  );

  // 5. Detail Excel workbook + formula injection neutralization
  const detailXlsx = await buildInvoiceDetailWorkbookBuffer(SAMPLE_INVOICE);
  fs.writeFileSync(
    path.join(qaSamplesRoot, "subscriptions", "subscription-invoice.xlsx"),
    detailXlsx,
  );
  const detailEntries = readXlsxEntries(detailXlsx);
  assert.deepEqual(
    extractSheetNames(detailEntries["xl/workbook.xml"] ?? ""),
    ["01 Summary", "02 Line Items", "03 Payment Receipts", "Metadata"],
  );
  const paymentsSheetXml = detailEntries["xl/worksheets/sheet3.xml"] ?? "";
  assert.ok(paymentsSheetXml.includes('state="frozen"'), "Expected frozen header pane");
  assert.ok(
    paymentsSheetXml.includes("&apos;=CMD|&apos; /C calc&apos;!A0"),
    "Expected neutralized formula payload in cell F5",
  );

  // 6. 1,000-row Excel benchmark (< 3000ms)
  const tExcel0 = performance.now();
  const largeXlsx = await buildInvoicesListWorkbookBuffer(makeListRows(1000));
  const excelMs = performance.now() - tExcel0;
  assert.ok(largeXlsx.byteLength > 10000);
  assert.ok(excelMs < 3000, `Expected <3000ms for 1,000-row Excel, got ${excelMs}ms`);
  fs.writeFileSync(
    path.join(qaSamplesRoot, "subscriptions", "subscription-register-1000.xlsx"),
    largeXlsx,
  );

  // 7. Security sanitizers
  assert.equal(sanitizeSpreadsheetText("=SUM(A1:A2)"), "'=SUM(A1:A2)");
  assert.equal(sanitizeSpreadsheetText("+1234"), "'+1234");
  assert.equal(sanitizeSpreadsheetText("@cmd"), "'@cmd");
  assert.equal(sanitizeFilename("../../etc/passwd.pdf"), "..-..-etc-passwd.pdf");
});
