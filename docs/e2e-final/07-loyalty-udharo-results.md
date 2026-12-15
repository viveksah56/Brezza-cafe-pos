# 07 — Customers, Loyalty & Udharo Results

- **Verified via `phase6-sync-crm-loyalty.test.ts` (**3/3 PASS**), `list-optimization.test.ts` (**2/2 PASS**), and live `POST /api/v1/customers` (`HTTP 201`):**
  - Customer registration, Nepali phone/search normalization, tenant-isolated pagination (`pageSize=20`).
  - Loyalty point earning, redemption, and duplicate-callback protection.
  - Udharo credit-limit enforcement and FIFO repayment allocation, kept strictly separate from cash/digital collections.
