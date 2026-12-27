#!/usr/bin/env bash
# ABOUTME: Starts a throwaway PostgreSQL on loopback in a temporary folder, runs the December-migration rehearsal and the
# ABOUTME: activation/rollback rehearsal on two empty databases, then stops and deletes it. Never uses hosted settings.
#
# Usage: scripts/release/rehearse-local.sh [directory holding the PR's two migration files]
# Needs a full PostgreSQL server on PATH (initdb, pg_ctl); where only the client is installed, run it as
#   nix shell nixpkgs#postgresql_16 -c bash scripts/release/rehearse-local.sh [dir]
set -u
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
for v in PGHOST PGHOSTADDR PGPORT PGUSER PGPASSWORD PGDATABASE PGSERVICE PGSERVICEFILE PGPASSFILE; do unset "$v"; done
DATA="$(mktemp -d /tmp/ic-rehearsal-pg.XXXXXX)"; PORT=$((20000 + RANDOM % 20000)); RUN=()
if [ "$(id -u)" = 0 ]; then chown nobody "$DATA"; RUN=(runuser -u nobody --); fi
stop() { "${RUN[@]}" pg_ctl -D "$DATA/db" -m immediate stop >/dev/null 2>&1; rm -rf "$DATA"; }
trap stop EXIT
"${RUN[@]}" initdb -D "$DATA/db" -U rehearsal -A trust >/dev/null || exit 1
"${RUN[@]}" pg_ctl -D "$DATA/db" -w -l "$DATA/log" -o "-c listen_addresses=127.0.0.1 -c port=$PORT -c unix_socket_directories=''" start >/dev/null || { cat "$DATA/log"; exit 1; }
URL="postgresql://rehearsal@127.0.0.1:$PORT"
psql -X "$URL/postgres" -qc 'create database december' -c 'create database activation' || exit 1
rc=0
echo "== December migrations ($(psql -X "$URL/postgres" -Atc 'show server_version'))"
bash "$ROOT/scripts/release/rehearse-december-migrations.sh" "$URL/december" ${1:+"$1"} || rc=1
echo "== Activation and rollback"
bash "$ROOT/scripts/release/rehearse-activation.sh" "$URL/activation" || rc=1
exit $rc
