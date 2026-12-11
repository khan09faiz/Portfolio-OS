# Hosting Portfolio OS for free

Every user's site is served by this one app (`/u/<name>`), so hosting cost is the cost of
running **one** small server — not one per user. A portfolio page is a few KB of HTML, and most
sites get a handful of visits a day. 1,000 users at ~20 visits/day each is ~20,000 page loads a day,
about one every 4 seconds — light work for a small server with SQLite.

## Recommended free setup

| Piece | Free option | Notes |
| --- | --- | --- |
| Server | Oracle Cloud **Always Free** Arm VM | Currently 2 OCPU / 12 GB total (Oracle halved it in 2026). Plenty for this app. |
| HTTPS, domain routing, DDoS protection | **Cloudflare Tunnel** | Free; no open ports on the server. Set `CLIENT_IP_HEADER=cf-connecting-ip`; country stats start working. |
| Database | SQLite on the VM's disk | Back it up daily (e.g. `sqlite3 prisma/dev.db ".backup backup.db"` to free object storage). |
| Email (verification codes, password reset) | **Resend** free tier | Set `RESEND_API_KEY`. |
| Domain | The one likely cost | About $10/year for a `.com`. A permanent Cloudflare Tunnel needs a domain on Cloudflare; the free "quick tunnel" gives a random temporary address that's only good for testing. |

## Steps (outline)

1. Create an Oracle Cloud account → Compute → create an Ubuntu **VM.Standard.A1.Flex** instance
   within the Always Free limits.
2. On the VM: install Node 22+, clone the repo, `npm ci`, create `.env` (set `AUTH_SECRET`,
   `APP_HOST=yourdomain.com`, `CLIENT_IP_HEADER=cf-connecting-ip`, `RESEND_API_KEY`),
   `npx prisma migrate deploy`, `npm run build`.
3. Run it as a service: `npm start` under systemd (or `pm2`) so it restarts on reboot.
4. Install `cloudflared`, log in, create a tunnel to `http://localhost:3000` and route your domain to it.
5. Schedule a daily database backup.

## Why not Vercel's free plan?

Vercel's Hobby plan is for non-commercial personal use only, and its servers don't keep a SQLite file
between requests — you'd need Vercel Pro plus a hosted database.

## Things to watch

- Free tiers change: Oracle cut its Arm allowance in half in 2026, and instances above the new limit
  were stopped. Keep backups so you can move hosts in an hour.
- If you outgrow one server, the paid step is small: a basic VPS (roughly $5–10/month) handles far more than 1,000 users.
