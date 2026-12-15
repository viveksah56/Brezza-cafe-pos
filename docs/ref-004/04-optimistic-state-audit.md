# REF-004 — Optimistic State Audit

- **Financial & Authoritative Safety:**
  - Cash settlement, digital payments, order completion, refunds, inventory deductions, loyalty redemptions, Udharo repayments, subscriptions, and RBAC permission changes **never** use optimistic confirmation; all require authoritative backend transaction confirmation.
- **Server-State Mutations:**
  - Shared server mutations continue using TanStack React Query `useMutation` + targeted `invalidateQueries` without competing React `useOptimistic` state on the same resource.
