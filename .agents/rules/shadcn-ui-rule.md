# Frontend UI & shadcn/ui Rules

1. **Never modify root `src/components/ui/*` shadcn components directly.** Keep `frontend/src/components/ui/*` untouched as installed by `npx shadcn`.
2. Customize or extend shadcn primitives only via `className` overrides or wrapper components in `frontend/src/components/shared/` and feature modules.
3. Always use the `shadcn-ui` skill when building or updating frontend UI.
4. **Always use actual payment gateway logos** (`Khalti`, `eSewa`, `Fonepay`, `NEPALPAY`) from `frontend/public/brand/gateways/` via `<PaymentGatewayLogo />` instead of generic QR/card icons.
