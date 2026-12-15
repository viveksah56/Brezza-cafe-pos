# Frontend Route & Role Coverage

- `/pos/terminal`: `CheckoutPaymentDialog` (split bills, cash tender + change, manual card, Khalti/eSewa/Fonepay/NEPALPAY status & verify).
- `/settings/payments` (`owner`, `admin`): `PaymentSettingsPage` (write-only encrypted gateway config, test/activate, reconciliation runs).
- `/reports` (`owner`, `admin`, `manager`, `branch_manager`, `accountant`): `ReportsPage` (sales, payment methods, shift summaries).
- `ReceiptPrintView` (`58mm`, `80mm`, `a4` thermal/PDF print layout with Devanagari support).
