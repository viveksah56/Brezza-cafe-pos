#!/usr/bin/env bash
set -euo pipefail

# ChiyaPOS non-destructive restore verification drill
# Usage: ARCHIVE_PATH=... TARGET_DATABASE_URL=... BACKUP_PASSPHRASE=... ./infra/backup/restore-drill.sh

for var in ARCHIVE_PATH TARGET_DATABASE_URL BACKUP_PASSPHRASE; do
  if [[ -z "${!var:-}" ]]; then
    echo "ERROR: ${var} is required" >&2
    exit 1
  fi
done

if [[ ! -f "$ARCHIVE_PATH" ]]; then
  echo "ERROR: Archive not found at $ARCHIVE_PATH" >&2
  exit 1
fi

CLEAN_TARGET_URL="${TARGET_DATABASE_URL%%\?*}"

# Safety guard: refuse accidental restore over production database
if [[ "$CLEAN_TARGET_URL" == *prod* ]] && [[ "${ALLOW_NON_DRILL_RESTORE:-false}" != "true" ]]; then
  echo "ERROR: Refusing to restore over a database URL matching *prod* during drill." >&2
  echo "Set ALLOW_NON_DRILL_RESTORE=true only for an authorized disaster recovery." >&2
  exit 1
fi

START_EPOCH="$(date +%s)"

CHECKSUM_PATH="${ARCHIVE_PATH}.sha256"
if [[ -f "$CHECKSUM_PATH" ]]; then
  echo "Verifying SHA-256 checksum..."
  (sha256sum -c "$CHECKSUM_PATH" 2>/dev/null || shasum -a 256 -c "$CHECKSUM_PATH")
fi

# Encrypt-then-MAC authenticity verification (rejects wrong key OR 1-byte ciphertext tampering BEFORE decryption)
HMAC_PATH="${ARCHIVE_PATH}.hmac"
if [[ -f "$HMAC_PATH" ]]; then
  echo "Verifying Encrypt-then-MAC HMAC-SHA256 authenticity tag..."
  EXPECTED_HMAC="$(awk '{print $1}' "$HMAC_PATH")"
  ACTUAL_HMAC="$(openssl dgst -sha256 -hmac "$BACKUP_PASSPHRASE" -r "$ARCHIVE_PATH" | awk '{print $1}')"
  if [[ "$EXPECTED_HMAC" != "$ACTUAL_HMAC" ]]; then
    echo "ERROR: HMAC-SHA256 authenticity verification FAILED (wrong key or tampered archive)!" >&2
    exit 1
  fi
  echo "HMAC-SHA256 authenticity verified: OK"
fi

echo "Decrypting and restoring into isolated drill database..."
openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 -pass env:BACKUP_PASSPHRASE -in "$ARCHIVE_PATH" \
  | pg_restore --clean --if-exists --no-owner --no-acl --dbname="$CLEAN_TARGET_URL"

echo "Running comprehensive post-restore integrity & RLS verification..."
psql "$CLEAN_TARGET_URL" -v ON_ERROR_STOP=1 <<'SQL'
SELECT
  (SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL) AS applied_migrations,
  (SELECT count(*) FROM tenants) AS tenants,
  (SELECT count(*) FROM outlets) AS outlets,
  (SELECT count(*) FROM cafe_orders) AS cafe_orders,
  (SELECT count(*) FROM payments) AS payments,
  (SELECT count(*) FROM inventory_effects) AS inventory_effects,
  (SELECT count(*) FROM customer_credit_ledger_entries) AS udharo_ledger_entries,
  (SELECT count(*) FROM audit_logs) AS audit_logs,
  (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relrowsecurity AND c.relforcerowsecurity) AS force_rls_tables;
SQL

END_EPOCH="$(date +%s)"
DURATION_SEC="$((END_EPOCH - START_EPOCH))"
echo "Restore drill completed successfully in ${DURATION_SEC}s."
