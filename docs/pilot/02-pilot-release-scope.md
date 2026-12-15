# Pilot Release Scope (`BREZZA-PILOT-001`)

## Enabled for Initial Controlled Web Pilot (Once `INFRA-001` & `EXT-003` Cleared)
- Web POS (Cash Checkout, Split Bills, Held Orders, Receipts)
- Menu Management (Categories, Products, Variants, Modifiers)
- Kitchen Display (KDS) & Table Management
- Staff Management, PIN Login, & Shift Opening/Closing Reconciliation
- Owner Dashboard & Daily Reports
- Inventory & Recipe Costing
- Dynamic SaaS Subscriptions, Invoicing, PDF Receipts (`pdfkit`), & Excel Reports (`exceljs`)

## Gated / Deferred (Must Remain Disabled in Initial Pilot)
- **Flutter Android & iOS Apps (`EXT-001`):** Gated until `flutter analyze`, `flutter test`, `purchase_order_page.dart` wiring, and device builds are verified.
- **Live Digital Payment Gateways (`EXT-002`):** Gated until sandbox/live eSewa, Khalti, and Fonepay merchant credentials are verified.
- **IRD CBMS (`IRD-CBMS-001`):** Deferred pending official Nepal IRD CBMS credentials.
- **Loyalty & Udharo Plan (`LOYALTY-UDHARO-PLAN-001`):** Preserved as `Coming Soon` in the feature registry until commercial activation.
