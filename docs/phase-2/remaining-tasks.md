# Remaining & Deferred Tasks (Post-Phase 2)

## Phase 3 Scope (Deferred)
- Cash drawer settlement qualification and receipt printing
- Merchant-owned digital payment gateway integrations (eSewa, Khalti, Fonepay, connectIPS) and webhook verification
- Split tenders, partial payments, and post-payment refunds/credit notes

## Optional Enhancements
- CSV bulk menu import/export with formula-injection escaping (`MENU-003` optional)
- Automated headless browser E2E tests for `/menu` and `/pos/terminal` responsive viewports (`P2-T32`–`P2-T34` currently verified via TypeScript + Vite build + ESLint)
- Dropping legacy `*Npr` columns in a future contract migration after Phase 3 cutover
