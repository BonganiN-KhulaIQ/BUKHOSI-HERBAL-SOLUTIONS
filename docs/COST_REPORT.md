# BUKHOSI cost report (Phase 9)

Prices checked 2 December 2026. USD converted at about R17 per US$1 (the rand traded near R17 in mid-November 2026; it moves daily). **Nothing has been bought. Nothing below is committed until the owner approves.**

## Monthly running costs

| Item | Option A (recommended): one Johannesburg server | Option B: managed platform |
|---|---|---|
| Hosting (backend, worker, database, Redis, storefront) | Vultr Johannesburg, 2 vCPU / 4 GB: US$20 = **about R340** | Railway, server + worker + Postgres + Redis: roughly US$15-30 = **about R255-R510** (usage-based; figure from earlier research, not re-verified) |
| Automatic server backups (Vultr adds 20%) | US$4 = **about R68** | included in database tooling; confirm per plan |
| Off-server backup copy | a few rand (cheap object storage) | same |
| Domain (.co.za) | about R89-R119 **per year** (about R10/month) | same |
| HTTPS certificates | free (Caddy / Let's Encrypt) | included |
| Uptime monitoring | free tier (e.g. UptimeRobot) | same |
| **Subtotal without email** | **about R420/month** | **about R265-R520/month** |

## Email (needs an owner decision)

| Choice | Cost | Notes |
|---|---|---|
| SendGrid (built in, already wired) | free 60-day trial only, then Essentials US$19.95 = **about R340/month** | I earlier called SendGrid "free to start". That was only true of the trial; no permanent free plan. |
| Resend | **R0** up to 3,000 emails/month (max 100/day); Pro US$20 for 50,000 | A small shop sends well under 100/day. Medusa has no built-in Resend provider, so about half a day of work to add one. Not built yet. |

## PayFast transaction fees (paid per sale, not monthly)

Rates from earlier research: cards 3.2% + R2, Instant EFT 2%, refunds R2. **Confirm on the owner's own PayFast account before launch; fees can change.** Example: a R200 card order costs about R8.40 in fees (4.2%); the same by Instant EFT about R4.

## Total picture

| Scenario | Per month |
|---|---|
| Option A + SendGrid (after trial) | about **R760** |
| Option A + Resend free tier | about **R420** |
| Option B + Resend free tier | about R265-R520 |

First-year one-off: domain about R89-R119. There is no software licence cost (Medusa and Next.js are open source). Developer time for maintenance is not included.

## Recommendation

Option A with Resend (or SendGrid if the owner prefers zero extra work). One Johannesburg server keeps the shop fast for South African customers and keeps rand costs predictable. The trade-off: it is one server, so the backup and restore routine in `docs/RUNBOOK.md` matters, and someone must apply security updates. Option B costs a little more attention-free but charges by usage and hosts abroad.

## Free options checked (2 December 2026)
- **Google Cloud free tier:** one e2-micro VM a month, limited to certain US regions (not Johannesburg); about 1 GB RAM against the 2 GB Medusa recommends. The $300 credit lasts only 90 days. Fine for testing, not a free permanent home.
- **Gmail for order emails:** free, but personal accounts are capped at 500 messages a day, sends from a gmail.com address (spam risk), needs an app password, and needs a small custom provider. Workable stop-gap, not recommended.
- **Resend free tier:** 3,000 emails a month (100 a day), best free option when sending from the shop's own domain.

## Free prototype (decided 2 December 2026)
For stakeholder demos only: Oracle Always Free VM, free sslip.io address, PayFast sandbox, emails logged. **R0 per month.** Details and limits in docs/PROTOTYPE_HOSTING.md. The paid figures above apply once funding is approved and the shop goes live.
