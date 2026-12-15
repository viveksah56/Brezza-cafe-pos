# BREZZA-FRONTEND-FUNCTIONAL-001 — Export & Printing Verification

## Live Binary Export Verification
- **PDF Export (`GET /api/v1/manager/export/operations.pdf`):** `HTTP 200`, `2,747` bytes, `Content-Type: application/pdf`, valid `%PDF-` header.
- **Excel Export (`GET /api/v1/manager/export/operations.xlsx`):** `HTTP 200`, `4,614` bytes, `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, valid `PK` (`504b0304`) OOXML archive header.
- **Security:** Exports respect authenticated tenant/outlet scope and never include merchant secrets or raw credentials.

## Receipt & KOT Printing Verification
- **Browser Receipt Preview & Print:** Verified full-page itemized Café Receipt `<Sheet>` (`CheckoutCompletion`) displaying order number, itemized amounts, VAT, tendered cash, and change due; printing failures never reverse or repeat a confirmed payment.
- **Hardware Qualification Scope (External Blocker):** Browser printing and ESC/POS generation are verified in software; physical 58mm/80mm thermal printer testing (`EXT-08`) requires physical hardware on-site and is NOT claimed as hardware-qualified.
