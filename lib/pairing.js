import fs from 'node:fs';
import path from 'node:path';
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import { createClient } from '@supabase/supabase-js';
import config from '../config.js';
import { attachMessageHandler } from './handler.js';
import { isValidPhone, normalizePhone, sleep } from './utils.js';

const logger = pino({ level: 'silent' });
const sessions = new Map();

export function supabaseAdmin() {
  if (!config.supabaseUrl || !config.supabaseServiceKey) return null;
  return createClient(config.supabaseUrl, config.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * The `qr` event is the only reliable "socket is ready" signal: it fires after
 * the Noise handshake finishes and WhatsApp is waiting for authentication.
 * Calling requestPairingCode() before that closes the socket with 401.
 */
export function waitForQr(sock, timeoutMs = 30000) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    sock.ev.on('connection.update', (update) => {
      if (update.qr) finish(update.qr);
      else if (update.connection === 'open') finish('open');
      else if (update.connection === 'close') finish(null);
    });
  });
}

/** Kept for callers that only need to know the socket is usable. */
export async function waitForSocketReady(sock, timeoutMs = 30000) {
  const signal = await waitForQr(sock, timeoutMs);
  return Boolean(signal);
}

/** Retries the code request — WhatsApp occasionally drops the first attempt. */
export async function requestCodeWithRetry(sock, phone, attempts = 3, gapMs = 2000) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const code = await sock.requestPairingCode(phone);
      if (code) return code;
    } catch (err) {
      lastError = err;
    }
    if (attempt < attempts) await sleep(gapMs);
  }
  throw lastError ?? new Error('PAIRING_CODE_UNAVAILABLE');
}

function closeSocket(sock) {
  try {
    sock?.end?.(undefined);
  } catch {
    try {
      sock?.ws?.close();
    } catch {
      /* already closed */
    }
  }
}

function readSessionId(dir) {
  const credsPath = path.join(dir, 'creds.json');
  if (!fs.existsSync(credsPath)) return null;
  return Buffer.from(fs.readFileSync(credsPath)).toString('base64');
}

async function resolveVersion() {
  try {
    const { version } = await fetchLatestBaileysVersion();
    return version;
  } catch {
    return undefined;
  }
}

/** One socket, one code. Throws so the caller can retry with a clean session. */
async function openAndRequest(phone, requestId) {
  const dir = path.join(config.sessionDir, 'pair', requestId);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  const { state, saveCreds } = await useMultiFileAuthState(dir);
  const version = await resolveVersion();

  const sock = makeWASocket({
    ...(version ? { version } : {}),
    logger,
    printQRInTerminal: false,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    browser: Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: false,
  });

  attachMessageHandler(sock);
  sock.ev.on('creds.update', saveCreds);

  let closed = false;

  // Registered BEFORE the code request so a fast link is never missed.
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'open') {
      try {
        await markPaired(requestId, readSessionId(dir));
      } catch {
        await markFailed(requestId, 'Linked, but the session could not be saved.');
      }
      sessions.delete(requestId);
    }

    if (connection === 'close') {
      closed = true;
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      if (statusCode === DisconnectReason.loggedOut) {
        await markFailed(requestId, 'Device was logged out before linking finished.');
        sessions.delete(requestId);
      }
    }
  });

  try {
    const signal = await waitForQr(sock);
    if (!signal) throw new Error('SOCKET_NOT_READY');

    const code = await requestCodeWithRetry(sock, phone);
    if (closed) throw new Error('SOCKET_CLOSED');

    sessions.set(requestId, { sock, phone, dir, code, createdAt: Date.now() });
    return { code, phone };
  } catch (err) {
    closeSocket(sock);
    fs.rmSync(dir, { recursive: true, force: true });
    throw err;
  }
}

/**
 * Opens a dedicated Baileys socket for one phone number and asks WhatsApp for
 * an 8-digit pairing code. The socket stays alive so the link can complete.
 */
export async function requestPairingCode(rawPhone, requestId, { attempts = 3 } = {}) {
  const phone = normalizePhone(rawPhone);
  if (!isValidPhone(phone)) {
    throw new Error('INVALID_PHONE');
  }

  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await openAndRequest(phone, requestId);
    } catch (err) {
      lastError = err;
      if (attempt < attempts) await sleep(3000);
    }
  }
  throw lastError ?? new Error('PAIRING_CODE_UNAVAILABLE');
}

async function markPaired(requestId, sessionId) {
  const db = supabaseAdmin();
  if (!db) return;
  await db
    .from('pairing_requests')
    .update({ status: 'paired', session_id: sessionId })
    .eq('id', requestId);
}

async function markFailed(requestId, message) {
  const db = supabaseAdmin();
  if (!db) return;
  await db
    .from('pairing_requests')
    .update({ status: 'failed', error_message: message })
    .eq('id', requestId);
}

/** Closes sockets whose code was never used, so the process does not leak. */
function sweepSessions() {
  const ttlMs = config.pairingTtlMinutes * 60 * 1000;
  const now = Date.now();
  for (const [requestId, entry] of sessions) {
    if (now - entry.createdAt < ttlMs) continue;
    closeSocket(entry.sock);
    fs.rmSync(entry.dir, { recursive: true, force: true });
    sessions.delete(requestId);
    markFailed(requestId, 'The pairing code expired before it was used.').catch(() => {});
  }
}

/**
 * Polls the shared pairing queue. Every pending row created by the web portal
 * or the Telegram bot is turned into a real WhatsApp pairing code.
 */
export function startPairingWorker() {
  const db = supabaseAdmin();
  if (!db) {
    console.log('[pairing] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — worker disabled.');
    return;
  }

  let running = false;

  const tick = async () => {
    if (running) return;
    running = true;
    try {
      sweepSessions();

      const nowIso = new Date().toISOString();

      await db
        .from('pairing_requests')
        .update({ status: 'expired' })
        .eq('status', 'pending')
        .lt('expires_at', nowIso);

      const { data, error } = await db
        .from('pairing_requests')
        .select('id, phone_number, created_at')
        .eq('status', 'pending')
        .gt('expires_at', nowIso)
        .order('created_at', { ascending: true })
        .limit(5);

      if (error) throw error;

      for (const row of data || []) {
        if (sessions.has(row.id)) continue;
        try {
          const { code } = await requestPairingCode(row.phone_number, row.id, { attempts: 2 });
          await db
            .from('pairing_requests')
            .update({ status: 'code_ready', pairing_code: code })
            .eq('id', row.id);
          console.log(`[pairing] code issued for ${row.phone_number}`);
        } catch (err) {
          const message =
            err?.message === 'INVALID_PHONE'
              ? 'That phone number is not valid. Use the full international format.'
              : 'WhatsApp refused the pairing request. Try again in a few minutes.';
          await markFailed(row.id, message);
          console.log(`[pairing] failed for ${row.phone_number}: ${err?.message}`);
        }
      }
    } catch (err) {
      console.log(`[pairing] poll error: ${err?.message}`);
    } finally {
      running = false;
    }
  };

  tick();
  setInterval(tick, config.pairingPollMs);
  console.log('[pairing] worker started');
}

export async function waitForSession(requestId, timeoutMs = 120000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const entry = sessions.get(requestId);
    if (!entry) return null;
    if (entry.sock?.authState?.creds?.registered) return entry;
    await sleep(2000);
  }
  return null;
}
