# BREZZA-PRINTING-001 — Executive Summary

Implemented the centralized printing, ESC/POS payload, KOT station routing, and durable print-queue system on top of the existing PostgreSQL `PrintJob` & `Receipt` models and `backend/src/documents/` PDFKit engine:

- **Backend Module (`backend/src/modules/printing/`):**
  - [printing.types.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/modules/printing/printing.types.ts): `PrinterType`, `PrinterConnectionType` (`BROWSER_PDF`, `ESCPOS_BRIDGE`), `PrintPaperSize` (`58mm`, `80mm`, `A4`, `A5`), `PrintJobState`, and `PrinterAdapter`.
  - [escpos.adapter.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/modules/printing/adapters/escpos.adapter.ts): `buildEscPosBuffer` and `EscPosBridgeAdapter` (`INIT`, bold, align, cut, and cash drawer pulse strictly gated off on reprints and KOTs).
  - [station-routing.service.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/modules/printing/routing/station-routing.service.ts): `resolveKitchenStationRouting` deterministic precedence (`product override` -> `category routing` -> `outlet fallback` -> `unassigned exception`).
  - [printing.service.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/modules/printing/printing.service.ts) & [printing.routes.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/modules/printing/printing.routes.ts): Mounted under `/api/v1/printing` (`capabilities`, paginated `jobs`, `jobs/:id/reprint`, `routing/resolve`, `escpos/preview`).
- **Frontend Print Queue UI (`/printing/queue`):**
  - [printing.api.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/features/printing/api/printing.api.ts) & [print-queue-page.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/features/printing/pages/print-queue-page.tsx) using `DataTable mode="server"`, `useListQueryState`, `StatusBadge`, `TableActionButton`, and `80mm` PDF fallback download.
- **Hardware Reality:** No physical thermal ESC/POS printer, USB/Bluetooth bridge, or Flutter SDK (`EXT-001`, `EXT-002`) is attached on this host; physical output remains `HARDWARE_BLOCKED`.
