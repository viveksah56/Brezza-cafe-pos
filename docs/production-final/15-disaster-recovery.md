# 15 — Disaster Recovery

- Local Encrypt-then-MAC (`AES-256-CBC + HMAC-SHA256`, `0600` perms) backup, wrong-key rejection, 1-byte tamper rejection, and `1s` isolated restore (`89/89` FORCE RLS tables preserved): **PASS**.
- Off-host encrypted storage, continuous WAL archiving PITR (`RPO <= 15m`, `RTO <= 2h`), and hosted rollback drill: **NOT_VERIFIED (`EXT-02`–`EXT-03`)**.
