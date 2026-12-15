# FE-INTEGRATION-001 — Role, POS, Payment, Offline & Accessibility Coverage (`10`–`17`)

- **Role-Based Logins (`role-logins.spec.ts`):** `7/7` seeded role scenarios (`ROL-01`, `ROL-02`, `ROL-03`, `ROL-06`, `ROL-07`, `ROL-08`, `ROL-09`) verified with isolated Chromium contexts (`0` overflows, `0` axe violations). `ROL-04` (`barista`) & `ROL-05` (`waiter`) lack seeded accounts in `users.seeder.ts`.
- **Cross-Browser Responsive & Accessibility (`all-routes.spec.ts`):** `233/233` checks passed across Chromium (`157`), Firefox (`38`), WebKit (`38`) with `0` overflows and `0` WCAG 2.2 AA violations.
- **Payment Gateways:** Cash & local ledger verified end-to-end; `PaymentGatewayLogo` (`Khalti`, `eSewa`, `Fonepay`, `NEPALPAY`) verified in `CheckoutPaymentDialog` & `PaymentSettingsPage`; live gateway webhooks remain blocked without merchant credentials.
- **Offline Sync:** Dexie + `/api/v1/sync` verified in `test:phase6`; `offline-vendor` chunk builds cleanly (`46.77 kB` gzip).
