# BLACK SHADOW — WhatsApp Bot

NodeJS + Baileys bot with three ways to link a device:

1. **QR code** — `npm start`, then scan the QR printed in the terminal.
2. **Pairing code on boot** — `PAIR_PHONE=254712345678 npm start`.
3. **Remote pairing** — the web portal or @BlackShadowOfficial_bot, served by the running bot.

## Quick start

```bash
npm install
cp .env.example .env
npm start
```

The terminal prints a QR code. In WhatsApp open **Linked devices → Link a device** and scan it.

### Link with a pairing code instead

```bash
PAIR_PHONE=254712345678 npm start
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

## Pairing queue

The web portal and the Telegram bot both write rows into the `pairing_requests` table of the shared
Supabase project. This worker polls that table, asks WhatsApp for a real pairing code, and writes the
code back so the portal can display it.

Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to enable the worker. Without them the worker logs
`worker disabled` and only the local QR / `PAIR_PHONE` paths work.

## Deploy

| Platform | How |
| --- | --- |
| Heroku | `app.json` + `Procfile` — one click deploy |
| Vercel | `vercel.json` — serverless entry |
| Koyeb | Dockerfile build |
| Render | Dockerfile build |

## Commands

194 commands across 10 categories: GENERAL, AI, ADMIN, OWNER, FUN, DOWNLOAD,
UTILITY, ANIME, TEXTMAKER, TOOLS. Send `.menu` to list them.

No attack, crash, spam or account-ban commands are included.
