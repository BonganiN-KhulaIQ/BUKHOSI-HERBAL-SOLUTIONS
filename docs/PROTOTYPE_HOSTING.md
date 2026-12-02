# Free prototype hosting (stakeholder demo)

Purpose: show the shop to stakeholders before funding and final decisions. **Not for real customers.** PayFast stays in test mode (free sandbox), emails are logged not sent, and a banner on every page says it is a prototype. The backend refuses to start with `PROTOTYPE_MODE=yes` unless PayFast is in sandbox mode, so real payments cannot happen by accident.

## Which free option (checked 2 December 2026)

| Option | Fits? | Why |
|---|---|---|
| **Oracle Cloud "Always Free" VM (recommended)** | Yes | Ampere A1 allowance is now 2 cores and 12 GB (halved in June 2026 from 4 and 24): enough for the whole stack on one machine. Needs a card for sign-up verification (Oracle says free tier is not charged). Caveats: capacity in a chosen region can be unavailable, and Oracle changes free limits without notice. I did not verify Johannesburg capacity. |
| Render free | No | Web services get 512 MB (Medusa wants 2 GB), sleep after 15 minutes (about a minute to wake), files are lost on restart (product photos), and the free database expires after 30 days. |
| Vercel free (storefront only) | Partly | Free plan is for non-commercial use only: acceptable for a test-payment demo, not for a live shop. Backend would still need a host. |
| Google Cloud free VM | No | About 1 GB RAM, US regions only. |

Cost: R0. A free `sslip.io` address replaces a bought domain and still gets automatic HTTPS.

## Steps (about an hour)
1. Create an Oracle Cloud account; create a VM with Ubuntu and the Ampere A1 shape (2 cores, 12 GB), add your SSH key; open ports 80 and 443 in the VM's network rules.
2. Install Docker and git on the VM; clone the repository.
3. `cd deploy && cp .env.prototype.example .env`; replace `203-0-113-7` with your VM's public IP written with dashes; generate secrets (`openssl rand -hex 32` for JWT_SECRET, COOKIE_SECRET, PAYFAST_RECORD_SECRET; a long random POSTGRES_PASSWORD); enter the PayFast sandbox merchant id, key and passphrase (from sandbox.payfast.co.za, or PayFast's public test account).
4. `docker compose up -d --build postgres redis backend`
5. `./setup-prototype.sh you@example.com 'long-password'` (creates the admin, loads the 12 catalog products, the Collection/Local delivery options, and 1 in stock each).
6. Open `https://api.<ip-dashed>.sslip.io/app`, sign in, copy the publishable key into `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` in `deploy/.env`.
7. `docker compose up -d --build` then open `https://shop.<ip-dashed>.sslip.io`.
8. Run one test purchase with PayFast sandbox buyer details.

Untested parts: Docker images, compose, Caddy certificates and this script have not been run on a real server (no Docker in the build workspace). Budget time for first-run fixes.

## Before showing stakeholders
- Share the shop link only; keep the admin link and password private.
- Products are "Pending review" (allowed only because PayFast is in test mode). Say so when presenting.
- Free VMs can be reclaimed if idle for long, so keep a database backup (`deploy/backup.sh`) and be ready to rebuild from this guide.

## When funding is approved
Follow `docs/DEPLOYMENT.md` and `docs/COST_REPORT.md`: paid server, own domain, own PayFast live account, real email, remove `PROTOTYPE_MODE` and `ALLOW_SANDBOX_IN_PRODUCTION`.

## Alternative with no card and no server: GitHub Codespaces (untested)
For when there is no card or money. GitHub's free personal allowance (about 120 core-hours a month, check current limits) runs the prototype in the cloud, in the browser.
1. On GitHub open the repository, click Code, then Codespaces, then Create codespace on main (use the 2-core machine).
2. Wait 10-15 minutes. The setup runs by itself and prints the shop link and the admin login at the end.
3. If it asks, open the PORTS tab and set ports 8000 and 9000 to Public. Send the shop link to stakeholders.
4. When the Codespace stops, reopen it and run `bash deploy/codespace-start.sh start`. Links stay the same for the same Codespace.
5. Stop the Codespace when not demoing so the free hours last. Test payments only; nothing real is sold.
Written but never run in a real Codespace: expect small fixes on first use.
