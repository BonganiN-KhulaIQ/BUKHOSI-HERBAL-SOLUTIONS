# BUKHOSI deployment plan (Phase 9)

Status: **prepared, not deployed.** No servers, domains or paid accounts exist. Going live needs the owner's explicit written approval (see section 9).

## 1. Architecture

```
Customer -> Caddy (HTTPS) -> storefront (Next.js, :8000)
                          -> backend API + admin (Medusa "server" mode, :9000)
backend + worker (Medusa "worker" mode: jobs, order emails) -> PostgreSQL, Redis
PayFast -> https://api.<domain>/hooks/payfast (payment confirmations)
```

Matches Medusa's production guidance (separate server and worker, Postgres, Redis, at least 2 GB RAM). Product photos live in a persistent volume (`uploads`); they are included in backups.

## 2. Hosting recommendation

**Option A (recommended): one Vultr Johannesburg VPS, 2 vCPU / 4 GB, Docker Compose** (`deploy/docker-compose.yml`). Cheapest predictable rand cost, local latency. You maintain the server (updates, backups). **Option B: Railway** managed template; less server care, usage-based billing, hosted abroad. Costs in `docs/COST_REPORT.md`.

## 3. What was verified here

| Check | Result |
|---|---|
| `medusa build` in production mode | passes (0 errors; 14 existing lint warnings) |
| Production start with Redis (event bus, cache, locking) | boots; `/health` 200, admin `/app` 200 |
| Production start with placeholder/missing secrets | refuses with a clear list (verified) |
| Compose file syntax | valid YAML |
| Production guard against bad settings (wildcard/http CORS, reused secrets, sandbox in production, shared sandbox merchant in live) | refuses each (verified in Phase 8) |
| Docker images, compose stack, Caddy, backup/restore scripts | **not run**: no Docker engine in this workspace. First run happens on the new server and must be rehearsed (see runbook) |
| Worker-only mode (`MEDUSA_WORKER_MODE=worker`) | **not tested**; first test on the server |

## 4. Secrets

Generate each with `openssl rand -hex 32`; different per environment. Held only in `deploy/.env` on the server (permissions 600), never in git (CI secret scan guards this). PayFast live merchant ID/key/passphrase belong to the owner's own PayFast account. The backend refuses to start in production without strong secrets, Redis, real CORS origins, email settings, and (in live mode) `PAYFAST_LIVE_APPROVED=yes` and a passphrase.

## 5. Domain and DNS

Register a .co.za (about R89-R119/year). Point `@`, `www` and `api` A records at the server IP. Caddy then gets HTTPS certificates automatically. Create the PayFast return/notify URLs from `BACKEND_PUBLIC_URL`/`STOREFRONT_URL`.

## 6. Backups

`deploy/backup.sh` nightly: database dump plus uploads, 14 days retained, plus Vultr automatic backups (+20%). An off-server copy is **required** (rclone to cheap storage). `deploy/restore.sh` restores a dump. Rehearse a restore before go-live and quarterly after.

## 7. Monitoring

Free uptime check on `https://api.<domain>/health` and the storefront home page, alerting the owner by email/WhatsApp. Watch disk space and `docker compose logs backend` for lines containing `Manual refund required` (a customer paid for something that could not be fulfilled; refund by hand in PayFast).

## 8. First-time setup on the server

1. Provision server, install Docker, create a non-root user, enable the firewall (22, 80, 443 only), SSH keys only.
2. Copy `deploy/`; create `deploy/.env` from `.env.production.example`.
3. `docker compose up -d --build backend postgres redis`; create the admin user (`docker compose exec backend npx medusa user -e <email> -p <password>`); create the publishable key; run the configure scripts (region, shipping, stock) once.
4. Put the publishable key in `.env`; `docker compose up -d --build`.
5. Import products and photos; set stock; leave products `pending_review` until the owner approves them.
6. Run a full sandbox purchase on the live domain.

## 9. Go-live gate (owner approval required for each)

- [x] Phase 8 done: no critical or high issue open (docs/PHASE8_REPORT.md)
- [ ] Rate limiting on logins in place (Cloudflare free plan in front, or Caddy rate-limit build); consider limiting `/app` and `/admin` to the owner's IP (SEC-02)
- [ ] Customer password minimum length added (SEC-07)
- [ ] "All products" page layout shift fixed
- [ ] Owner approves hosting option and the monthly spend
- [ ] Own PayFast account verified (ID, address, bank proof), live merchant ID/key/passphrase supplied
- [ ] Email provider decided and sender verified; test order emails received
- [ ] Return policy text and company registration number supplied; terms/privacy legally reviewed
- [ ] Ingredients, product names, real stock; products moved from `pending_review` to `approved`
- [ ] Restore rehearsal passed; uptime monitoring live
- [ ] Written approval to set `PAYFAST_MODE=live` and `PAYFAST_LIVE_APPROVED=yes`; one small real purchase and refund tested

## 10. Pre-launch testing in production mode
The backend refuses `PAYFAST_MODE=sandbox` in production unless `ALLOW_SANDBOX_IN_PRODUCTION=yes` is set. Use it only while testing on the real server, and remove it at go-live.

## 11. Known gaps

Refunds are manual. Rate limiting and PayFast source-IP checks deferred. Admin login page still says "Welcome to Medusa". No staging environment (a second small server would be needed).
