# Module-by-Module Audit Coverage

| Module | Web | Flutter | Backend | DB | Overall Status | Key Gap |
|---|---|---|---|---|---|---|
| Authentication & Staff PIN | COMPLETE_VERIFIED | PARTIAL | COMPLETE_VERIFIED | COMPLETE_VERIFIED | PARTIAL | Flutter `LoginPage`/`PinLoginPage` don't wire `authRepositoryProvider` |
| Tenancy, Outlets & RLS | COMPLETE_VERIFIED | PARTIAL | COMPLETE_VERIFIED | COMPLETE_VERIFIED | COMPLETE_VERIFIED | Flutter `MultiOutletPage` uses static list |
| Platform Admin & Support | COMPLETE_VERIFIED | NOT_APPLICABLE | COMPLETE_VERIFIED | COMPLETE_VERIFIED | COMPLETE_VERIFIED | `AdminUsersPage`/`DevicesSyncPage` list pagination |
| Dynamic Subscriptions & Billing | COMPLETE_VERIFIED | COMPLETE_VERIFIED | COMPLETE_VERIFIED | COMPLETE_VERIFIED | COMPLETE_VERIFIED | `loyaltyUdharo` & `publicApi` deferred (`isImplemented: false`) |
| POS, Orders, KDS & Tables | COMPLETE_VERIFIED | PARTIAL | COMPLETE_VERIFIED | COMPLETE_VERIFIED | PARTIAL | Flutter `PosTerminalPage`, `KdsPage`, `TablesPage`, `OrderHistoryPage` use static lists |
| Payments, Refunds & Shifts | COMPLETE_VERIFIED | PARTIAL | COMPLETE_VERIFIED | COMPLETE_VERIFIED | PARTIAL | Flutter `PaymentTerminalPage` & `ShiftManagementPage` have static data + empty handlers; live gateways external |
| Inventory, Recipes & Purchasing | COMPLETE_VERIFIED | PARTIAL | COMPLETE_VERIFIED | COMPLETE_VERIFIED | PARTIAL | Flutter `InventoryStockPage` & `PurchaseOrderPage` use static lists |
| Customers, Loyalty & Udharo | COMPLETE_VERIFIED | PARTIAL | COMPLETE_VERIFIED | COMPLETE_VERIFIED | PARTIAL | Flutter `CustomersLoyaltyPage` & `UdharoLedgerPage` use static data |
| Expenses & Reports | COMPLETE_VERIFIED | PARTIAL | COMPLETE_VERIFIED | COMPLETE_VERIFIED | PARTIAL | Flutter `ExpenseTrackingPage`, `TaxCompliancePage`, `ReportsAnalyticsPage` use static data |
| Audit, Devices & Sync | COMPLETE_VERIFIED | PARTIAL | COMPLETE_VERIFIED | COMPLETE_VERIFIED | PARTIAL | `phase1-foundation.test.ts` timeout |
| Pagination, Search & Sort | PARTIAL | IMPLEMENTED_UNTESTED | PARTIAL | COMPLETE_VERIFIED | PARTIAL | Core + 4 pages migrated; `AdminUsersPage`, `DevicesSyncPage`, `SaasBillingPage`, `StaffRolesPage` remain |
| Design, Contrast & A11y | COMPLETE_VERIFIED | IMPLEMENTED_UNTESTED | NOT_APPLICABLE | NOT_APPLICABLE | PARTIAL | Flutter widget/a11y tests blocked by missing SDK |
