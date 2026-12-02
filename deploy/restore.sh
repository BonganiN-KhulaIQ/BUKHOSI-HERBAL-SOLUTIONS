#!/usr/bin/env bash
# Restore a database dump:  ./restore.sh /var/backups/bukhosi/db-YYYYmmdd-HHMMSS.dump
# Stops the app, replaces the database, restarts. Rehearse this on a spare server before go-live.
set -euo pipefail
cd "$(dirname "$0")"
DUMP=${1:?usage: restore.sh <dump file>}
docker compose stop backend worker storefront
docker compose exec -T postgres dropdb -U bukhosi --if-exists medusa-bukhosi
docker compose exec -T postgres createdb -U bukhosi medusa-bukhosi
docker compose exec -T postgres pg_restore -U bukhosi -d medusa-bukhosi --no-owner < "$DUMP"
docker compose up -d
echo "restored from $DUMP"
