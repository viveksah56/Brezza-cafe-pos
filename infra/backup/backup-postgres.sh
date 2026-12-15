#!/usr/bin/env bash
set -euo pipefail

# ChiyaPOS encrypted PostgreSQL backup script
# Usage: DATABASE_URL=... BACKUP_PASSPHRASE=... ./infra/backup/backup-postgres.sh [output_dir]
# Optional: OFFHOST_SYNC_CMD="aws s3 cp {ARCHIVE} s3://bucket/path/"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL is required" >&2
  exit 1
fi

if [[ -z "${BACKUP_PASSPHRASE:-}" ]]; then
  echo "ERROR: BACKUP_PASSPHRASE is required for AES-256 encryption" >&2
  exit 1
fi

# Strip Prisma query parameters (e.g., ?schema=public) that pg_dump rejects
CLEAN_DB_URL="${DATABASE_URL%%\?*}"

OUTPUT_DIR="${1:-./backups}"
mkdir -p "$OUTPUT_DIR"

TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
ARCHIVE_PATH="${OUTPUT_DIR}/chiyapos_${TIMESTAMP}.dump.enc"
CHECKSUM_PATH="${ARCHIVE_PATH}.sha256"
HMAC_PATH="${ARCHIVE_PATH}.hmac"
META_PATH="${ARCHIVE_PATH}.meta.json"
START_EPOCH="$(date +%s)"

echo "Starting Encrypt-then-MAC PostgreSQL backup to ${ARCHIVE_PATH}..."
pg_dump --format=custom --no-owner --no-acl "$CLEAN_DB_URL" \
  | openssl enc -aes-256-cbc -pbkdf2 -iter 100000 -salt -pass env:BACKUP_PASSPHRASE -out "$ARCHIVE_PATH"

# Encrypt-then-MAC: compute keyed HMAC-SHA256 over the complete ciphertext archive
HMAC_VAL="$(openssl dgst -sha256 -hmac "$BACKUP_PASSPHRASE" -r "$ARCHIVE_PATH" | awk '{print $1}')"
echo "${HMAC_VAL}  $(basename "$ARCHIVE_PATH")" > "$HMAC_PATH"

if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$ARCHIVE_PATH" > "$CHECKSUM_PATH"
  SHA256_VAL="$(awk '{print $1}' "$CHECKSUM_PATH")"
else
  shasum -a 256 "$ARCHIVE_PATH" > "$CHECKSUM_PATH"
  SHA256_VAL="$(awk '{print $1}' "$CHECKSUM_PATH")"
fi

END_EPOCH="$(date +%s)"
DURATION_SEC="$((END_EPOCH - START_EPOCH))"
SIZE_BYTES="$(wc -c < "$ARCHIVE_PATH" | tr -d ' ')"

cat > "$META_PATH" <<EOF
{
  "timestampUtc": "${TIMESTAMP}",
  "archiveFile": "$(basename "$ARCHIVE_PATH")",
  "sizeBytes": ${SIZE_BYTES},
  "sha256": "${SHA256_VAL}",
  "hmacSha256": "${HMAC_VAL}",
  "cipher": "aes-256-cbc-pbkdf2-100000+hmac-sha256-etm",
  "durationSeconds": ${DURATION_SEC}
}
EOF

chmod 600 "$ARCHIVE_PATH" "$HMAC_PATH" "$CHECKSUM_PATH" "$META_PATH"

echo "Backup complete: ${ARCHIVE_PATH} (${SIZE_BYTES} bytes in ${DURATION_SEC}s)"
echo "Checksum written: ${CHECKSUM_PATH}"
echo "Metadata written: ${META_PATH}"

if [[ -n "${OFFHOST_SYNC_CMD:-}" ]]; then
  echo "Running off-host backup replication hook..."
  CMD="${OFFHOST_SYNC_CMD//\{ARCHIVE\}/$ARCHIVE_PATH}"
  eval "$CMD"
fi
