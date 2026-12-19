#!/usr/bin/env bash
set -euo pipefail

CONTAINER_NAME="${CAMPUSGROW_PG_CONTAINER:-campusgrow-postgres-dev}"
PG_USER="${CAMPUSGROW_PG_USER:-campusgrow}"
SOURCE_DB="${CAMPUSGROW_PG_DB:-campusgrow_dev}"
RESTORE_DB="${CAMPUSGROW_PG_RESTORE_DB:-campusgrow_restore_verify}"
DUMP_PATH="/tmp/campusgrow_backup_verify.dump"

cleanup() {
  docker exec "$CONTAINER_NAME" rm -f "$DUMP_PATH" >/dev/null 2>&1 || true
  docker exec "$CONTAINER_NAME" psql -U "$PG_USER" -d postgres -c "DROP DATABASE IF EXISTS \"$RESTORE_DB\" WITH (FORCE);" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "[1/4] Taking custom-format backup of $SOURCE_DB inside $CONTAINER_NAME..."
docker exec "$CONTAINER_NAME" pg_dump -U "$PG_USER" -d "$SOURCE_DB" --format=custom --no-owner --no-acl -f "$DUMP_PATH"

echo "[2/4] Creating disposable verification database $RESTORE_DB..."
docker exec "$CONTAINER_NAME" psql -U "$PG_USER" -d postgres -c "DROP DATABASE IF EXISTS \"$RESTORE_DB\" WITH (FORCE);"
docker exec "$CONTAINER_NAME" psql -U "$PG_USER" -d postgres -c "CREATE DATABASE \"$RESTORE_DB\";"

echo "[3/4] Restoring backup into $RESTORE_DB..."
docker exec "$CONTAINER_NAME" pg_restore -U "$PG_USER" -d "$RESTORE_DB" --no-owner --no-acl "$DUMP_PATH"

COUNT_SQL="SELECT
  (SELECT count(*) FROM career_domains) AS domains,
  (SELECT count(*) FROM career_roles) AS roles,
  (SELECT count(*) FROM courses WHERE status = 'published') AS published_courses,
  (SELECT count(*) FROM lessons) AS lessons,
  (SELECT count(*) FROM project_templates) AS projects,
  (SELECT count(*) FROM assessment_definitions) AS assessments;"

echo "[4/4] Comparing source vs restored row counts..."
SRC_COUNTS=$(docker exec "$CONTAINER_NAME" psql -U "$PG_USER" -d "$SOURCE_DB" -t -A -c "$COUNT_SQL")
DST_COUNTS=$(docker exec "$CONTAINER_NAME" psql -U "$PG_USER" -d "$RESTORE_DB" -t -A -c "$COUNT_SQL")

echo "Source counts  : $SRC_COUNTS"
echo "Restored counts: $DST_COUNTS"

if [ "$SRC_COUNTS" != "$DST_COUNTS" ]; then
  echo "ERROR: Restored database row counts do not match source!"
  exit 1
fi

echo "PASS: Backup and restore verification succeeded with matching row counts."
