# Hardware Compatibility & Remaining Printing Tasks

| Scope | Status | Notes |
|---|---|---|
| Browser PDF (`A4`, `A5`, `80mm`, `58mm`) | **VERIFIED** | Powered by `backend/src/documents/` PDFKit engine |
| ESC/POS Byte-Stream Generation | **VERIFIED** | `printing.test.ts` verified `INIT`, `FEED_AND_CUT`, and cash drawer gating on reprints |
| KOT Station Routing Precedence | **VERIFIED** | `printing.test.ts` verified product -> category -> fallback -> unassigned |
| Durable `PrintJob` Queue & Reprint | **VERIFIED** | PostgreSQL `print_jobs` (`495` seeded rows) + `/api/v1/printing/jobs` + `/printing/queue` |
| Physical Thermal USB/LAN/BT Hardware | **BLOCKED (`EXT-002`)** | No physical printer attached on host; local workstation print bridge not deployed |
| Flutter Mobile Printing (`EXT-001`) | **BLOCKED (`EXT-001`)** | Flutter/Dart SDK unavailable on host |
