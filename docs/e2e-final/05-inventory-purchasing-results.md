# 05 — Inventory & Purchasing Results

- **Procurement & Partial Receiving:** `inventory-staff-master.test.ts` (**3/3 PASS**) verifies opening stock idempotency, cross-outlet write blocking, PO creation, owner approval, partial GRN receiving, and GRN PDF/Excel export.
- **Concurrency & Ledger Reconciliation:** `inventory-concurrency.test.ts` (**2/2 PASS**) prevents duplicate opening stock and GRN over-receiving under concurrent submissions while reconciling stock movements.
- **Recipe Consumption & Costing:** `phase5-saas-inventory.test.ts` and `pilot-reconciliation-dry-run.test.ts` verify weighted-average costing, exactly-once order recipe deduction, and opening/GRN/consumption/wastage/closing reconciliation.
