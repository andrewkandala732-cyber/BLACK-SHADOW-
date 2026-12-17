import axios from 'axios';
import config from '../config.js';
import { supabaseAdmin, requestPairingCode } from './pairing.js';
import { isValidPhone, normalizePhone, maskPhone } from './utils.js';

const API = (token) => `https://api.telegram.org/bot${token}`;

const HELP = [
  'BLACK SHADOW — device link bot',
  '',
  '/pair <phone>   Get an 8-digit WhatsApp pairing code',
  '/status <id>    Check a pairing request',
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

    const { data, error } = await db
      .from('pairing_requests')
      .insert({ phone_number: phone, access_token: 'telegram' })
      .select('id')
      .single();

    if (error) {
      await send(token, chatId, 'Could not create the request. Try again shortly.');
      return;
    }

    await send(token, chatId, `Request created for ${maskPhone(phone)}. Generating code…`);

    try {
      const { code } = await requestPairingCode(phone, data.id);
      await db
        .from('pairing_requests')
        .update({ status: 'code_ready', pairing_code: code })
        .eq('id', data.id);

      await send(
        token,
        chatId,
        [
          'Your pairing code:',
          '',
          code,
          '',
          'Open WhatsApp > Linked devices > Link with phone number',
          'and enter the code above. It expires in 10 minutes.',
        ].join('\n'),
      );
    } catch {
      await db
        .from('pairing_requests')
        .update({ status: 'failed', error_message: 'WhatsApp refused the pairing request.' })
        .eq('id', data.id);
      await send(token, chatId, 'WhatsApp refused the request. Try again in a few minutes.');
    }
    return;
  }

  if (command === '/status') {
    if (message.chat.type !== 'private') {
      await send(token, chatId, 'For privacy, check pairing requests in a private chat with this bot.');
      return;
    }

    const id = rest[0];
    if (!id) {
      await send(token, chatId, 'Usage: /status <request-id>');
      return;
    }
    const db = supabaseAdmin();
    if (!db) {
      await send(token, chatId, 'Pairing service is not configured on this deployment.');
      return;
    }
    const { data } = await db
      .from('pairing_requests')
      .select('status, pairing_code, phone_number')
      .eq('id', id)
      .maybeSingle();

    if (!data) {
      await send(token, chatId, 'Request not found.');
      return;
    }
    await send(
      token,
      chatId,
      `Request ${id}\nPhone: ${maskPhone(data.phone_number)}\nStatus: ${data.status}\nCode: ${data.pairing_code || '—'}`,
    );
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
