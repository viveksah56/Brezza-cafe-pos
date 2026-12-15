# 10 — Load & Endurance Test Results

- **Local Lab Benchmarks Verified (`BREZZA-BACKEND-FINAL-001`):**
  - Internal reads `p95 = 12.95–14.12ms` (`<= 200ms`), internal write `p95 = 24.15ms` (`<= 400ms`), dashboard APIs `p95 = 24.38–24.96ms` (`<= 500ms`), PDF report export `p95 = 56.85ms` (`<= 1,000ms`).
  - Concurrent local burst (`10` workers × `20` reqs = `200` reqs on `/payments/transactions`): `464.9 RPS`, `0%` errors, `p95 = 39.98ms`, `p99 = 44.94ms`.
- **Hosted Sustained Load (5m warm-up + 15m sustained + 60m stability):** **NOT_VERIFIED / EXTERNAL_BLOCKER** — `k6` is not installed locally and short local benchmarks must not be extrapolated to production capacity.
