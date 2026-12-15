# Data Persistence Verification (`27-data-persistence-verification.md`)

Verified real PostgreSQL persistence across full browser reload (`page.reload()`):
1. **Tenant Setup (`fe-integration.spec.ts`):** `PATCH /api/v1/tenant` changes persist after reload.
2. **POS Orders & Checkout (`fe-integration.spec.ts`):** `POST /api/v1/pos/orders` (`201`) and cash settlement persist in order history drawer.
3. **Customer Profile (`deep-dialogs-and-negative.spec.ts`):** `POST /api/v1/customers` (`201`) persists in list and detail view after reload.
4. **Menu Availability `"86"` (`deep-dialogs-and-negative.spec.ts`):** `PATCH` availability state persists across reload.
- **Status:** `COMPLETE_VERIFIED`.
