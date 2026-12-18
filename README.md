# BLACK SHADOW — WhatsApp Bot

Node.js + Baileys bot with three ways to link a device:

[![Deploy worker to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/andrewkandala732-cyber/BLACK-SHADOW-)
[![Deploy worker to Railway](https://railway.com/button.svg)](https://railway.com/new?repo=andrewkandala732-cyber/BLACK-SHADOW-)
[![Deploy worker to Koyeb](https://www.koyeb.com/static/images/deploy/button.svg)](https://app.koyeb.com/deploy?type=git&repository=github.com/andrewkandala732-cyber/BLACK-SHADOW-&branch=main&name=black-shadow)
[![Deploy worker to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://www.heroku.com/deploy?template=https://github.com/andrewkandala732-cyber/BLACK-SHADOW-)
[![Deploy portal to Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fandrewkandala732-cyber%2FBLACK-SHADOW-&project-name=black-shadow-portal&root-directory=portal)

1. **QR code** — `npm start`, then scan the QR printed in the terminal.
2. **Pairing code on boot** — `PAIR_PHONE=254712345678 npm start`.
3. **Remote pairing** — the Vercel portal or Telegram pairing bot, served by the persistent worker.

## Quick start

```bash
npm install
npm start
```

The terminal prints a QR code. In WhatsApp open **Linked devices → Link a device** and scan it.
The bot reads configuration from environment variables; it does not load values from a `.env` file.

### Link with a pairing code instead

```bash
export PAIR_PHONE=254712345678
npm start
# or
PAIR_PHONE=254712345678 npm run pair
```

The terminal prints an 8-character code. In WhatsApp open **Linked devices → Link with phone number**
and type it within 60 seconds.

## Why a code may not appear

A pairing code is produced by a live WebSocket to WhatsApp, so it can only come from a running Node
process — never from the static web page.

- The bot must be running (`npm start`) or deployed. The portal alone cannot issue a code.
- `PAIR_PHONE` must be the full international number, digits only, no `+`.
- Delete `./session` and retry if the stored session is stale or was logged out.
- The portal shows **Worker not responding** after 45 seconds when nothing is polling the queue.

## Pairing portal and Telegram bot

The `portal/` directory can be deployed as its own Railway service or Vercel project. For Railway,
create a second service from this repository and set its **Root Directory** to `/portal`; it starts
with `npm start`. Railway generates its public URL when you enable a domain in the service's
**Networking** settings. For Vercel, import this repository and set the project's **Root Directory**
to `portal`.

In the portal service, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to the same project used by
the worker, plus a random `PAIRING_RATE_LIMIT_SECRET`. These are server-side variables only; never
expose either secret in browser variables such as `NEXT_PUBLIC_*`.

Run `portal/pairing_requests.sql` in the Supabase SQL Editor to create or update the queue table.
The Vercel API creates pending requests; it does not connect to WhatsApp or generate codes itself.

Deploy the repository root separately as a persistent Node.js worker. Configure `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` to the same Supabase project, plus `TELEGRAM_BOT_TOKEN` from BotFather.
The Telegram bot supports `/pair 254712345678` in a private chat. Pairing codes and request status
are restricted to private chats to avoid exposing codes in groups.

The persistent worker polls the shared `pairing_requests` table, requests a real WhatsApp pairing
code, and writes the result back for both the portal and Telegram bot.

Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on the bot host to enable the queue worker. Without
both values the worker logs `worker disabled` and only the local QR / `PAIR_PHONE` paths work.

## Deploy

This bot needs a persistent Node.js process and writable storage for its WhatsApp session. Use one of
the worker deployment buttons above for Render, Railway, Koyeb, or Heroku. They deploy the bot worker;
the Vercel button deploys only the portal. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and
`TELEGRAM_BOT_TOKEN` in the worker's environment. Set `PAIR_PHONE` only if you want to pair the
worker's own WhatsApp connection at startup.

Persist `/app/session` across restarts. Render's included `render.yaml` provisions a disk; on Railway
and Koyeb, attach a persistent volume at `/app/session`. Heroku has ephemeral storage, so its worker
may need to be paired again after a restart. Hosting plans may incur charges.

Vercel is supported for the portal only. Do not deploy the WhatsApp worker there: serverless functions
can stop between requests, which breaks the WhatsApp connection and pairing worker.

## Public and private command modes

The default `MODE` is `public`: anyone can use regular commands, while owner-only commands remain
restricted. Set `MODE=private` in the worker's environment to limit commands to the configured
`OWNER_NUMBERS`. You can also switch modes while running with `.mode public` or `.mode private`;
runtime changes last until the worker restarts. The linked WhatsApp account can run owner commands
from its own chat without needing to duplicate its number in `OWNER_NUMBERS`.

## Commands

194 commands across 10 categories: GENERAL, AI, ADMIN, OWNER, FUN, DOWNLOAD,
UTILITY, ANIME, TEXTMAKER, TOOLS. Send `.menu` to list them.

No attack, crash, spam or account-ban commands are included.

The `.menu` command sends a styled menu image with the command list as its caption.
