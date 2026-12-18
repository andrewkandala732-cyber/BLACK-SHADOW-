import axios from 'axios';
import config from '../config.js';
import { createPairingRequest, getPairingRequest } from './pairing.js';
import { isValidPhone, normalizePhone, maskPhone, sleep } from './utils.js';

const API = (token) => `https://api.telegram.org/bot${token}`;

const HELP = [
  'BLACK SHADOW — device link bot',
  '',
  '/pair <phone>   Get an 8-digit WhatsApp pairing code',
  '/status <id> <token>  Check a pairing request',
  '/help           Show this message',
  '',
  'Example: /pair 254712345678',
  'Then open WhatsApp > Linked devices > Link with phone number.',
].join('\n');

async function send(token, chatId, text) {
  await axios.post(`${API(token)}/sendMessage`, {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
  });
}

async function sendPairingStatus(token, chatId, request) {
  if (request.status === 'code_ready') {
    await send(
      token,
      chatId,
      [
        'Your pairing code:',
        '',
        request.code,
        '',
        'Open WhatsApp > Linked devices > Link with phone number',
        'and enter the code above before it expires.',
      ].join('\n'),
    );
    return;
  }
  if (request.status === 'paired') {
    await send(token, chatId, 'WhatsApp linked successfully.');
    return;
  }
  if (request.status === 'failed' || request.status === 'expired') {
    await send(token, chatId, request.error || 'The pairing request failed. Please try again.');
    return;
  }
  await send(token, chatId, `Request for ${maskPhone(request.phone)} is still ${request.status}.`);
}

async function sendPairingResult(token, chatId, requestId, accessToken) {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    await sleep(3000);
    const request = getPairingRequest(requestId, accessToken);
    if (!request) {
      await send(token, chatId, 'Pairing request not found. Please start a new request.');
      return;
    }
    if (request.status !== 'pending') {
      await sendPairingStatus(token, chatId, request);
      return;
    }
  }
  await send(token, chatId, 'The pairing request is still processing. Use /status with your request ID and token.');
}

async function handleUpdate(token, update) {
  const message = update.message || update.edited_message;
  if (!message?.text) return;

  const chatId = message.chat.id;
  const text = message.text.trim();
  const [rawCommand, ...rest] = text.split(/\s+/);
  const command = rawCommand.replace(new RegExp(`@${config.telegramUsername}$`, 'i'), '').toLowerCase();

  if (command === '/start' || command === '/help') {
    await send(token, chatId, HELP);
    return;
  }

  if (command === '/pair') {
    if (message.chat.type !== 'private') {
      await send(token, chatId, 'For privacy, request pairing codes in a private chat with this bot.');
      return;
    }

    const phone = normalizePhone(rest[0]);
    if (!isValidPhone(phone)) {
      await send(token, chatId, 'Send a valid international number, e.g. /pair 254712345678');
      return;
    }

    try {
      const request = createPairingRequest(phone, `telegram:${chatId}`);
      await send(
        token,
        chatId,
        `Request created for ${maskPhone(phone)}. Generating code…\n\nRequest ID: ${request.id}\nStatus token: ${request.token}\nUse /status ${request.id} ${request.token} if needed.`,
      );
      await sendPairingResult(token, chatId, request.id, request.token);
    } catch (error) {
      if (error?.message === 'PHONE_RATE_LIMIT' || error?.message === 'IP_RATE_LIMIT') {
        await send(token, chatId, 'Too many pairing requests. Please wait 15 minutes and try again.');
      } else {
        console.error('[telegram] pairing request creation failed:', error?.message);
        await send(token, chatId, 'Could not create the request. Check the phone number and try again.');
      }
    }
    return;
  }

  if (command === '/status') {
    if (message.chat.type !== 'private') {
      await send(token, chatId, 'For privacy, check pairing requests in a private chat with this bot.');
      return;
    }

    const [id, accessToken] = rest;
    if (!id || !accessToken) {
      await send(token, chatId, 'Usage: /status <request-id> <status-token>');
      return;
    }
    const request = getPairingRequest(id, accessToken);
    if (!request) {
      await send(token, chatId, 'Request not found or the worker restarted. Please create a new request.');
      return;
    }
    await sendPairingStatus(token, chatId, request);
    return;
  }

  await send(token, chatId, HELP);
}

/** Long-polling Telegram worker — no webhook or public URL required. */
export function startTelegramBot() {
  const token = config.telegramToken;
  if (!token) {
    console.log('[telegram] TELEGRAM_BOT_TOKEN not set — link bot disabled.');
    return;
  }

  let offset = 0;
  let running = true;

  const loop = async () => {
    while (running) {
      try {
        const { data } = await axios.get(`${API(token)}/getUpdates`, {
          params: { offset, timeout: 30, allowed_updates: ['message'] },
          timeout: 40000,
        });
        for (const update of data?.result || []) {
          offset = update.update_id + 1;
          handleUpdate(token, update).catch((err) => {
            console.error('[telegram] update handler failed:', err?.message);
          });
        }
      } catch (err) {
        console.error('[telegram] polling failed:', err?.message);
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }
  };

  loop();
  console.log(`[telegram] @${config.telegramUsername} link bot started`);
}
