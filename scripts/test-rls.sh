#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP_ROOT="${TMPDIR:-/private/var/folders/pd/mq85wss95g5cc9qfypdh8htw0000gn/T/opencode}"
mkdir -p "$TMP_ROOT"
WORK_DIR="$(mktemp -d "$TMP_ROOT/campus-app-rls.XXXXXX")"
PGDATA="$WORK_DIR/data"
PORT="$(python3 - <<'PY'
import socket
s=socket.socket()
s.bind(('127.0.0.1', 0))
print(s.getsockname()[1])
s.close()
PY
)"
DB_NAME="campus_app_rls_test"

cleanup() {
  if [ -d "$PGDATA" ]; then
    pg_ctl -D "$PGDATA" -m fast stop >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT INT TERM

command -v initdb >/dev/null || { echo 'initdb not found (install PostgreSQL 16)'; exit 1; }
command -v psql >/dev/null || { echo 'psql not found'; exit 1; }
command -v pg_ctl >/dev/null || { echo 'pg_ctl not found'; exit 1; }

initdb -D "$PGDATA" --no-locale --encoding=UTF8 >/dev/null
cat >> "$PGDATA/postgresql.conf" <<EOF
listen_addresses = '127.0.0.1'
port = $PORT
EOF
pg_ctl -D "$PGDATA" -l "$WORK_DIR/postgres.log" -w start >/dev/null
createdb -h 127.0.0.1 -p "$PORT" "$DB_NAME"

run_sql() {
  psql -h 127.0.0.1 -p "$PORT" -d "$DB_NAME" -v ON_ERROR_STOP=1 -f "$1"
}

run_sql "$ROOT/supabase/tests/local_setup.sql"
for migration in "$ROOT"/supabase/migrations/*.sql; do
  echo "applying $(basename "$migration")"
  run_sql "$migration"
done
run_sql "$ROOT/supabase/seed.sql"
run_sql "$ROOT/supabase/tests/test_seed.sql"
run_sql "$ROOT/supabase/tests/rls.sql"

echo "RLS/policy checks passed. Test database kept at $WORK_DIR until postgres exits."
