# BLACK SHADOW — WhatsApp Bot

Node.js + Baileys bot with its pairing website served by the same persistent process.

[![Deploy bot and pairing site to Railway](https://railway.com/button.svg)](https://railway.com/new?repo=andrewkandala732-cyber/BLACK-SHADOW-)
[![Deploy bot and pairing site to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/andrewkandala732-cyber/BLACK-SHADOW-)
[![Deploy bot to Koyeb](https://www.koyeb.com/static/images/deploy/button.svg)](https://app.koyeb.com/deploy?type=git&repository=github.com/andrewkandala732-cyber/BLACK-SHADOW-&branch=main&name=black-shadow)
[![Deploy bot to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://www.heroku.com/deploy?template=https://github.com/andrewkandala732-cyber/BLACK-SHADOW-)

## Pairing website

The root service serves both the bot and the pairing page. Deploy the repository root to a persistent
host, enable public networking, and use that service's generated URL as your pairing website. The
website creates pairing requests directly in the running process; no Supabase, SQL, database keys,
or separate portal service are needed. Keep one service replica because active pairing requests are
stored in process memory.

On Railway, deploy the repository root, not `/portal`, then enable **Networking → Generate Domain**.
That domain opens the pairing website. The service must stay running and use a persistent volume at
`/app/session` so its linked WhatsApp session survives restarts.

For Telegram pairing, set `TELEGRAM_BOT_TOKEN`. Users send `/pair 254712345678` to the bot in a
private chat.

## Pairing the bot's own number

The terminal shows a QR code by default. To request a pairing code instead:

```bash
PAIR_PHONE=254712345678 npm start
```

Use the full international number, digits only, without `+`.

## Session safety

The WhatsApp session stays in the worker's private persistent storage. The bot does not export a
Base64 session string: Base64 is reversible encoding, and the session credentials grant access to
the linked WhatsApp account. Do not copy them into chat, a website, or logs.

## Public and private command modes

The default `MODE` is `public`: anyone can use regular commands, while owner-only commands remain
restricted. Set `MODE=private` in the worker environment to restrict commands to `OWNER_NUMBERS`.
You can change mode at runtime with `.mode public` or `.mode private`; that change lasts until restart.

The `.menu` command sends a styled menu image with the command list as its caption.
