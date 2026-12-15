# Receipt & Printer Matrix (`PRINT-001`, `PRINT-002`)

| Capability | Status | Evidence |
|---|---|---|
| Immutable Receipt Snapshot | **VERIFIED** | `receipts` table + `receipt.service.ts` (`Asia/Kathmandu` timestamp, fiscal disclaimer) |
| Reprint Tracking & Audit | **VERIFIED** | `POST /receipts/:id/reprint` increments `reprintCount` + creates `PrintJob` + audit |
| 58mm / 80mm / A4 Browser Print Layout | **VERIFIED** | `ReceiptPrintView` (`receipt-print-view.tsx`) |
| Physical ESC/POS Hardware Qualification | **BLOCKED_EXTERNAL** | Physical USB/Bluetooth/LAN thermal printer hardware not attached in test environment |
