import config from '../config.js';
import { registry, resolve } from '../commands/index.js';
import { buildMenu, buildCategoryMenu, buildCommandHelp } from './menu.js';
import { getSettings, bumpCommandCount } from './store.js';
import { argsOf, isGroupJid, isOwner, jidToNumber, textOf } from './utils.js';

async function isSenderAdmin(sock, groupJid, senderJid) {
  try {
    const metadata = await sock.groupMetadata(groupJid);
    const participant = metadata.participants.find(
      (p) => jidToNumber(p.id) === jidToNumber(senderJid),
    );
    return participant?.admin === 'admin' || participant?.admin === 'superadmin';
  } catch {
    return false;
  }
}

export async function handleMessage(sock, msg) {
  const startedAt = Date.now();
  const from = msg.key.remoteJid;
  if (!from || from === 'status@broadcast') return;

  const text = textOf(msg.message);
  if (!text) return;

  const settings = getSettings();
  const prefix = settings.prefix || config.prefix;
  const mode = settings.mode || config.mode;
  const selfChat = !isGroupJid(from) && jidToNumber(from) === jidToNumber(sock.user?.id);
  if (msg.key.fromMe && !text.startsWith(prefix)) return;
  const sender = msg.key.participant || msg.key.remoteJid;
  const isGroup = isGroupJid(from);
  const owner = isOwner(sender) || Boolean(msg.key.fromMe && (selfChat || isGroup));

  const { command, args, query } = argsOf(text, prefix);

  const reply = (body) => sock.sendMessage(from, { text: body }, { quoted: msg });
  const react = (emoji) =>
    sock.sendMessage(from, { react: { text: emoji, key: msg.key } }).catch(() => {});

  // Category number selection from the menu
  if (/^\d{1,2}$/.test(command)) {
    const { categoryOrder } = await import('../commands/index.js');
    const category = categoryOrder[Number(command) - 1];
    if (category) {
      await reply(buildCategoryMenu(category, prefix));
      return;
    }
  }

  if (!command) return;

  if (command === 'menu' || command === 'help') {
    if (args[0]) {
      const help = buildCommandHelp(args[0].toLowerCase(), prefix);
      if (help) {
        await reply(help);
        return;
      }
    }
    await reply(buildMenu({ prefix, mode, speed: Date.now() - startedAt }));
    return;
  }

  const cmd = resolve(command);
  if (!cmd) return;

  if (mode === 'private' && !owner) return;

  if (cmd.ownerOnly && !owner) {
    await reply('This command is restricted to the bot owner.');
    return;
  }

  if (cmd.adminOnly) {
    if (!isGroup) {
      await reply('This command only works inside a group.');
      return;
    }
    const admin = owner || (await isSenderAdmin(sock, from, sender));
    if (!admin) {
      await reply('You need to be a group admin to use this command.');
      return;
    }
  }

  if (cmd.groupOnly && !isGroup) {
    await reply('This command only works inside a group.');
    return;
  }

  const ctx = {
    sock,
    msg,
    from,
    sender,
    isGroup,
    isOwner: owner,
    args,
    query,
    text,
    prefix,
    settings,
    reply,
    react,
    latency: Date.now() - startedAt,
  };

  try {
    await cmd.run(ctx);
    bumpCommandCount();
  } catch (err) {
    console.error(`[command:${command}]`, err?.message);
    await reply(`Command failed: ${err?.message || 'unknown error'}`);
  }
}

export function attachMessageHandler(sock) {
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify' && type !== 'append') return;
    for (const msg of messages) {
      const from = msg.key.remoteJid;
      if (!msg.message || !from) continue;
      if (msg.key.fromMe ? type !== 'append' : type !== 'notify') continue;

      try {
        await handleMessage(sock, msg);
      } catch (err) {
        console.error('Handler error:', err?.message);
      }
    }
  });
}
