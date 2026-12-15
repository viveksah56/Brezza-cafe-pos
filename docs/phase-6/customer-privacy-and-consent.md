# Phase 6 — Customer Privacy & Consent

- **Profiles (`Customer`):** Tenant-scoped UUID, `name`, `nameNe`, normalized Nepal phone (`+977...` via `normalizeNepalPhone`), `email`, `status` (`active`, `archived`, `pseudonymized`).
- **Consent (`CustomerConsent`):** Tracks purpose-specific consent (`transactional`, `marketing_sms`, `marketing_email`, `loyalty_program`) with `granted`, `noticeVersion`, `source`, `actorUserId`, and `revokedAt`.
- **Feedback (`CustomerFeedback`):** Tenant/customer/outlet-scoped 1–5 rating and comment.
- **Note:** Legal compliance sign-off under Nepal privacy statutes remains an external qualification item.
