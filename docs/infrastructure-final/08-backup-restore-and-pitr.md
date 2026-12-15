# 08 — Backup, Restore & PITR Qualification

- **Local Encrypt-then-MAC Drill (VERIFIED — `BREZZA-DATABASE-FINAL-001`):**
  - Scripts: `infra/backup/backup-postgres.sh` (hardened with `chmod 600`) & `infra/backup/restore-drill.sh` (`bash -n` OK).
  - Cipher: `AES-256-CBC` PBKDF2 `100,000` iters + keyed `HMAC-SHA256` verified BEFORE decryption.
  - Archive: `485,408` bytes, mode `0600`.
  - Wrong-key rejection: **PASS_REJECTED**; 1-byte ciphertext tampering rejection: **PASS_REJECTED**.
  - Isolated restore (`cafe_pos_restore_drill_qa`): **`1s`**, **`89/89`** `FORCE ROW LEVEL SECURITY` tables preserved.
- **Off-Host Storage & Continuous WAL PITR:** **NOT_VERIFIED / EXTERNAL_BLOCKER** — ordinary `pg_dump` restore does NOT qualify WAL-based PITR (`RPO <= 15m`, `RTO <= 2h`); requires hosted managed PostgreSQL WAL archiving and off-host encrypted object storage.
