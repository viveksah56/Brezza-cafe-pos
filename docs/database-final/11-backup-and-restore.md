# 11 — Encrypted Backup & Isolated Restore Drill

- **Scripts Audited & Hardened:** `infra/backup/backup-postgres.sh` (added `chmod 600` on archive, HMAC, SHA-256, and metadata files) and `infra/backup/restore-drill.sh`.
- **Live Drill Executed (2026-12-14, `cafe_pos_phase1_test` → `cafe_pos_restore_drill_qa`):**
  - **Cipher:** Encrypt-then-MAC (`AES-256-CBC` PBKDF2 `100,000` iterations + keyed `HMAC-SHA256` verified BEFORE decryption).
  - **Archive Size & Permissions:** `485,408 bytes`, mode `0600` (`ARCHIVE_PERMS=600`).
  - **Wrong-Key Rejection:** `PASS_REJECTED` (rejected by HMAC check before decryption).
  - **1-Byte Ciphertext Tampering Rejection:** `PASS_REJECTED` (rejected by HMAC check before decryption).
  - **Isolated Restore:** SHA-256 `OK`, HMAC-SHA256 `OK`, restored in **`1s`**, **`89/89`** `FORCE ROW LEVEL SECURITY` tables preserved; temporary drill DB and archive cleaned up cleanly (`CLEANUP=OK`).
- **Production Note:** Off-host encrypted storage replication (`OFFHOST_SYNC_CMD`) requires configured cloud object storage bucket credentials in staging/production.
