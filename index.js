import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import config from './config.js';
import { attachMessageHandler } from './lib/handler.js';
import { requestCodeWithRetry, startPairingCleanup } from './lib/pairing.js';
import { startTelegramBot } from './lib/telegram.js';
import { startPortalServer } from './portal/server.js';
import { setSocket } from './lib/store.js';
import { jidToNumber } from './lib/utils.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'silent' });
const wantsPairFlag = process.argv.includes('--pair');
const usePairingCode = Boolean(config.pairPhone);

// FIX 1: codeRequested is OUTSIDE start() so it does not reset to false on every restart
let codeRequested = false;
let isConnected = false;
let reconnectTimer = null;

async function resolveVersion() {
  try {
    const { version } = await fetchLatestBaileysVersion();
    return version;
  } catch {
    return undefined;
  }
}

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState(config.sessionDir);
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
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
  });

  setSocket(sock);
  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    // `qr` fires once the Noise handshake is done and WhatsApp awaits auth.
    // That is the only safe moment to ask for a pairing code.
    if (qr) {
      if (usePairingCode) {
        if (!codeRequested) {
          codeRequested = true;
          try {
            const code = await requestCodeWithRetry(sock, config.pairPhone);
            console.log('');
            console.log('==============================================');
            console.log(` PAIRING CODE for ${config.pairPhone}: ${code}`);
            console.log('==============================================');
            console.log(' WhatsApp > Linked devices > Link with phone number');
            console.log(' Enter the code above within 60 seconds.');
            console.log('');
          } catch (err) {
            console.error('Pairing code request failed:', err?.message);
            console.error('Restart with a fresh session folder, or unset PAIR_PHONE to use the QR code.');
            // If it fails, allow retry after 30 seconds
            setTimeout(() => { codeRequested = false; }, 30000);
          }
        }
      } else {
        console.log('');
        console.log(' Scan this QR in WhatsApp > Linked devices > Link a device');
        console.log('');
        qrcode.generate(qr, { small: true });
      }
    }

    if (connection === 'open') {
      isConnected = true;
      codeRequested = false; // Connected, reset for next time
      console.log(`[${config.botName}] connected as ${jidToNumber(sock.user?.id)}`);
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const loggedOut = statusCode === DisconnectReason.loggedOut;
      console.log(`[${config.botName}] connection closed (${statusCode ?? 'unknown'})`);

      // FIX 2: Do not restart while we are still waiting to link
      // If a code was already requested and we are not connected, wait 1 minute, do not request a new code
      if (loggedOut) {
        console.log('Session logged out. Delete the session folder and pair again.');
        codeRequested = false;
        isConnected = false;
        return;
      }

      if (codeRequested && !isConnected) {
        console.log('Waiting for pairing to finish, NOT restarting socket...');
        // Do not restart, wait for the user to finish entering the code
        // If after 2 minutes there is still no link, then restart and request a new code
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
          console.log('Pairing timeout, resetting to request new code...');
          codeRequested = false;
          start().catch((err) => console.error('Reconnect failed:', err?.message));
        }, 120000); // 2 minutes
        return;
      }

      // If we were already connected and then disconnected, restart after 10 seconds (not 3)
      if (!loggedOut) {
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
          start().catch((err) => console.error('Reconnect failed:', err?.message));
        }, 10000);
      }
    }
  });

  attachMessageHandler(sock);

  sock.ev.on('call', async (calls) => {
    for (const call of calls) {
      if (call.status === 'offer') {
        await sock.rejectCall(call.id, call.from).catch(() => {});
      }
    }
  });

  return sock;
}

if (wantsPairFlag && !config.pairPhone) {
  console.error('Missing PAIR_PHONE.');
  console.error('Usage: PAIR_PHONE=254712345678 npm run pair');
  process.exit(1);
}

console.log(`Starting ${config.botName} ${config.version} on ${config.platform}`);
console.log(
  usePairingCode
    ? `Link method: pairing code for ${config.pairPhone}`
    : 'Link method: QR code (set PAIR_PHONE to use a pairing code instead)',
);

start().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});

startPairingCleanup();
startTelegramBot();
startPortalServer();

process.on('uncaughtException', (err) => console.error('uncaughtException:', err?.message));
process.on('unhandledRejection', (err) => console.error('unhandledRejection:', err?.message));
