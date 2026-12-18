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

function isSelfChat(sock, jid) {
  const selfNumbers = [sock.user?.id, sock.user?.lid]
    .map(jidToNumber)
    .filter(Boolean);
  return !isGroupJid(jid) && selfNumbers.includes(jidToNumber(jid));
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
  const selfChat = isSelfChat(sock, from);
  if (msg.key.fromMe && !text.startsWith(prefix)) return;
  const sender = msg.key.participant || msg.key.remoteJid;
  const isGroup = isGroupJid(from);
  const owner = isOwner(sender) || selfChat || Boolean(msg.key.fromMe && isGroup);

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
  const handledMessageIds = new Set();
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify' && type !== 'append') return;
    for (const msg of messages) {
      const from = msg.key.remoteJid;
      if (!msg.message || !from) continue;
      const selfChat = isSelfChat(sock, from);
      if (msg.key.fromMe) {
        if (type !== 'notify' && type !== 'append') continue;
        if (!selfChat && !isGroupJid(from)) continue;
        if (type === 'append') {
          const timestamp = Number(msg.messageTimestamp?.toNumber?.() ?? msg.messageTimestamp ?? 0);
          const ageSeconds = Date.now() / 1000 - timestamp;
          if (!timestamp || ageSeconds > 120 || ageSeconds < -120) continue;
        }
      } else if (type !== 'notify') {
        continue;
      }

      const messageId = msg.key.id ? `${from}:${msg.key.id}` : null;
      if (messageId && handledMessageIds.has(messageId)) continue;
      if (messageId) {
        handledMessageIds.add(messageId);
        if (handledMessageIds.size > 1000) {
          handledMessageIds.delete(handledMessageIds.values().next().value);
        }
      }

      try {
        await handleMessage(sock, msg);
      } catch (err) {
        console.error('Handler error:', err?.message);
      }
    }
  });
}
