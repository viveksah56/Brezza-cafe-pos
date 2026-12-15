# External Blockers (`FE-INTEGRATION-FINAL-001`)

The following items cannot be completed in a local sandbox and remain `EXTERNAL_BLOCKER`:
1. **Hosted DNS & TLS:** Domain provisioning, reverse proxy TLS certificates, and production CORS origin binding.
2. **Live Payment Gateway Merchant Credentials:** Production Khalti, eSewa, Fonepay, and NEPALPAY merchant keys/webhooks (Phase 3 blocks unverified live digital settlement server-side).
3. **Physical Thermal Printers (58mm/80mm):** Hardware ESC/POS receipt/KOT printer driver pairing in a live café outlet.
4. **Isolated Staging DB Restoration Drill:** Backup/restore verification against an external staging PostgreSQL instance.
5. **Legal & Pilot Café Sign-Off:** Merchant terms, privacy review, and pilot café operational acceptance.
