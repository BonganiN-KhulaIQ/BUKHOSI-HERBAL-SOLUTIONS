# BUKHOSI runbook (operations)

All commands run in `/opt/bukhosi/deploy` on the server.

| Situation | Action |
|---|---|
| Site down | `docker compose ps`; `docker compose logs --tail=100 backend storefront`; `docker compose up -d` |
| Backend refuses to start | the log lists exactly which setting is wrong ("Refusing to start in production") |
| Update the shop | `git pull`, backup first (`./backup.sh`), `docker compose up -d --build` (migrations run automatically on backend start) |
| Restore after disaster | `./restore.sh <dump>`; copy the uploads archive back into the `uploads` volume; confirm a test order |
| Customer paid but order failed | log line `Manual refund required` -> refund in the PayFast dashboard and email the customer |
| PayFast payments not completing | check `https://api.<domain>/hooks/payfast` reachable from the internet, passphrase matches, mode matches account |
| Emails not arriving | check provider dashboard; sender must be verified; `docker compose logs worker` |
| Rotate a secret | edit `.env`, `docker compose up -d`; rotating JWT/COOKIE logs everyone out |
| Disk filling | `docker system df`; prune old images `docker image prune -a` (never `volume prune`) |
| Monthly | apply OS updates (`apt update && apt upgrade`), confirm last backup exists off-server |
