# BREZZA-DOCUMENT-EXPORT-001 — Executive Summary

Implemented a centralized backend document generation engine (`backend/src/documents/`) powered by **PDFKit** (`pdfkit`) and **ExcelJS** (`exceljs`), plus shared frontend download/action components and live integrations.

- **Dependencies Installed (Backend Only):** `exceljs`, `pdfkit`, and `@types/pdfkit`.
- **Centralized Engine (`backend/src/documents/`):** `DocumentFormat`, `DocumentPaperSize` (`A4`, `A5`, `58mm`, `80mm`), `DocumentType`, `PDF_COLORS` & `EXCEL_COLORS` (Brezza OKLCH/hex tokens), `createPdfDocument`, `drawDocumentHeader`, `drawPdfTable`, `createWorkbook`, `addStyledSheet`, `addMetadataSheet`, `sanitizeSpreadsheetText` (formula-injection protection), and `sanitizeFilename`.
- **Integrated Endpoints & Pages:**
  - Platform SaaS Invoices & Receipts: `GET /api/v1/platform/billing/invoices/:id`, `receipt.pdf`, `report.xlsx`, `export.xlsx`, `export.pdf` -> wired into [saas-billing-page.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/features/platform-admin/pages/saas-billing-page.tsx) and [saas-invoice-detail-page.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/features/platform-admin/pages/saas-invoice-detail-page.tsx).
  - Operations Orders & Reports: `GET /api/v1/orders/:id/document?paperSize=A4|A5|80mm|58mm` and `GET /api/v1/reports/export?format=pdf|xlsx` -> wired into [reports-page.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/features/reports/pages/reports-page.tsx) via shared `DocumentActions` and `downloadBlobResponse`.
