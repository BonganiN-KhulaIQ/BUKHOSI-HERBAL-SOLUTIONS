#!/usr/bin/env bash
# Nightly backup: database dump + product photos, kept 14 days locally and copied off-server.
# Cron (as the deploy user):  15 2 * * * /opt/bukhosi/deploy/backup.sh >> /var/log/bukhosi-backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")"
STAMP=$(date +%Y%m%d-%H%M%S)
DEST=${BACKUP_DIR:-/var/backups/bukhosi}
mkdir -p "$DEST"
docker compose exec -T postgres pg_dump -U bukhosi -Fc medusa-bukhosi > "$DEST/db-$STAMP.dump"
docker compose run --rm --no-deps -T -v "$DEST":/backup backend sh -c "tar czf /backup/uploads-$STAMP.tgz -C /app static"
find "$DEST" -type f -mtime +14 -delete
# Off-server copy is REQUIRED (a backup on the same disk dies with the server). Example with rclone:
#   rclone copy "$DEST" remote:bukhosi-backups --max-age 2d
echo "backup $STAMP ok"
