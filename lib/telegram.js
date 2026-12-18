import axios from 'axios';
import { randomBytes } from 'node:crypto';
import config from '../config.js';
import { supabaseAdmin } from './pairing.js';
import { isValidPhone, normalizePhone, maskPhone, sleep } from './utils.js';

const API = (token) => `https://api.telegram.org/bot${token}`;

const HELP = [
  'BLACK SHADOW — device link bot',
  '',
  '/pair <phone>   Get an 8-digit WhatsApp pairing code',
  '/status <id> <token>  Check your pairing request',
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

    const db = supabaseAdmin();
    if (!db) {
      await send(token, chatId, 'Pairing service is not configured on this deployment.');
      return;
    }

    const accessToken = randomBytes(32).toString('hex');
    const { data, error } = await db
      .from('pairing_requests')
      .insert({ phone_number: phone, access_token: accessToken })
      .select('id')
      .single();

    if (error) {
      console.error('[telegram] pairing request insert failed:', error.message);
      await send(token, chatId, 'Could not create the request. Try again shortly.');
      return;
    }

    await send(
      token,
      chatId,
      `Request created for ${maskPhone(phone)}. Waiting for the WhatsApp worker…\n\nRequest ID: ${data.id}\nStatus token: ${accessToken}\nUse /status ${data.id} ${accessToken} if needed.`,
    );
    await sendPairingResult(token, chatId, db, data.id, accessToken);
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
    const db = supabaseAdmin();
    if (!db) {
      await send(token, chatId, 'Pairing service is not configured on this deployment.');
      return;
    }
    const { data, error } = await db
      .from('pairing_requests')
      .select('status, pairing_code, phone_number, error_message')
      .eq('id', id)
      .eq('access_token', accessToken)
      .maybeSingle();

    if (error) {
      console.error('[telegram] pairing status query failed:', error.message);
      await send(token, chatId, 'Could not check the request. Try again shortly.');
      return;
    }

    if (!data) {
      await send(token, chatId, 'Request not found.');
      return;
    }
    await sendPairingStatus(token, chatId, data);
    return;
  }

  await send(token, chatId, HELP);
}

async function sendPairingStatus(token, chatId, request) {
  if (request.status === 'code_ready') {
    await send(
      token,
      chatId,
      [
        'Your pairing code:',
        '',
        request.pairing_code,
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
    await send(token, chatId, request.error_message || 'The pairing request failed or expired. Please try again.');
    return;
  }
  await send(token, chatId, `Request for ${maskPhone(request.phone_number)} is still ${request.status}.`);
}

async function sendPairingResult(token, chatId, db, requestId, accessToken) {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    await sleep(3000);
    const { data, error } = await db
      .from('pairing_requests')
      .select('status, pairing_code, phone_number, error_message')
      .eq('id', requestId)
      .eq('access_token', accessToken)
      .maybeSingle();

    if (error) {
      console.error('[telegram] pairing result query failed:', error.message);
      await send(token, chatId, 'Could not check the request. Use /status with your request ID and token.');
      return;
    }
    if (!data) {
      await send(token, chatId, 'Pairing request not found. Please start a new request.');
      return;
    }
    if (data.status !== 'pending') {
      await sendPairingStatus(token, chatId, data);
      return;
    }
  }
  await send(token, chatId, 'The worker has not responded yet. Use /status with your request ID and token, or try again later.');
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
