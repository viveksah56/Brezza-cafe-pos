# Stitch Mobile Screen Inventory (`BREZZA-FLUTTER-DESIGN-001`)

- **Stitch Source Project:** `Brezza_Cafe_Pos_System` (`projects/15050429690277731256`, `66` MOBILE screens discovered via Stitch MCP `list_screens`).
- **Palette Adaptation:** Replaced legacy Stitch Breeze coral (`#F44C26`) with the authoritative Brezza Light (`#FDFBF7` / `#00515B` / `#21150F` / `#923611`) and Dark (`#101C1E` / `#19282B` / `#85E0E7` / `#FFB28F`) theme tokens via `AppColors`, `AppColorSchemes`, `BrezzaThemeExtension`, and `AppTheme`.

| Stitch Module | Flutter Page | Route |
|---|---|---|
| Welcome, Business Details, Outlet Info, Choose Plan, Setup | `WelcomeOnboardingPage` | `/welcome` |
| Staff Login, Password Visibility | `LoginPage` | `/login` |
| Staff PIN Unlock | `PinLoginPage` | `/pin-login` |
| Owner Pulse / Overview | `OwnerDashboardPage` | `/owner` |
| Cashier Terminal (Portrait + Tablet Landscape) | `PosTerminalPage` | `/pos` |
| Payment Terminal (Fonepay QR, eSewa, Khalti, Cash, Split) | `PaymentTerminalPage` | `/payments` |
| Kitchen Display / Barista Display | `KdsPage` | `/kds` |
| Table Management / Layout / Details | `TablesPage` | `/tables` |
| Order History & Receipt Details | `OrderHistoryPage` | `/orders` |
| Menu Management & 86 Availability | `MenuManagementPage` | `/menu` |
| Inventory & Stock, Warnings, Purchase Order | `InventoryStockPage` | `/inventory` |
| Customers & Loyalty, Rewards | `CustomersLoyaltyPage` | `/customers` |
| Udharo Ledger | `UdharoLedgerPage` | `/udharo` |
| Shift Management & Reconciliation | `ShiftManagementPage` | `/shifts` |
| Reports, EOD & VAT / CBMS Compliance | `ReportsAnalyticsPage` | `/reports` |
| Settings, Multi-Outlet, Sync, Fiscal Printer, Theme | `SettingsMorePage` | `/settings` |
