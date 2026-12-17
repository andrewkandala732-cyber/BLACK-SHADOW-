/**
 * BLACK SHADOW — central configuration.
 * Every value can be overridden with an environment variable so the same
 * image can be deployed to Heroku, Vercel, Koyeb or Render.
 */
const env = process.env;

const ownerNumbers = (env.OWNER_NUMBERS || '254107418922,254743760083')
  .split(',')
  .map((n) => n.replace(/[^0-9]/g, ''))
  .filter(Boolean);

export default {
  botName: env.BOT_NAME || 'BLACK SHADOW',
  ownerName: env.OWNER_NAME || 'BLACK SHADOW',
  ownerNumbers,
  prefix: env.PREFIX || '.',
  mode: (env.MODE || 'public').toLowerCase(),
  version: env.VERSION || 'v1.0.0',
  platform: env.PLATFORM || 'Heroku',
  timezone: env.TZ || 'Africa/Nairobi',

  // Session storage
  sessionDir: env.SESSION_DIR || './session',
  pairPhone: (env.PAIR_PHONE || '').replace(/[^0-9]/g, ''),

  // Shared pairing queue (same Supabase project as the web portal)
  supabaseUrl: env.SUPABASE_URL || '',
  supabaseServiceKey: env.SUPABASE_SERVICE_ROLE_KEY || '',
  pairingPollMs: Number(env.PAIRING_POLL_MS || 5000),
  pairingTtlMinutes: Number(env.PAIRING_TTL_MINUTES || 10),

  // Telegram device-link bot
  telegramToken: env.TELEGRAM_BOT_TOKEN || '',
  telegramUsername: env.TELEGRAM_BOT_USERNAME || 'BlackShadowOfficial_bot',

  // Optional third-party API used by the download / anime / AI commands
  apiBase: env.API_BASE || '',
  apiKey: env.API_KEY || '',
  aiBase: env.AI_BASE || '',
  aiKey: env.AI_KEY || '',
  aiModel: env.AI_MODEL || 'gemini-2.5-flash',

  // Behaviour switches
  autoRead: env.AUTO_READ !== 'false',
  autoTyping: env.AUTO_TYPING === 'true',
  autoStatusView: env.AUTO_STATUS_VIEW === 'true',
  maxWarn: Number(env.MAX_WARN || 3),

  webPortal: env.WEB_PORTAL || 'https://black-shadow.vercel.app',
  repoUrl: env.REPO_URL || 'https://github.com/black-shadow/black-shadow-bot',
};
