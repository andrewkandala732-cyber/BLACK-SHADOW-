import config from '../config.js';
import { getSettings, setSetting, uptimeSeconds } from '../lib/store.js';
import { formatUptime, jidToNumber } from '../lib/utils.js';

export default {
  category: 'OWNER-CMD',
  commands: {
    mode: {
      description: 'Switch between public and private mode',
      usage: 'mode public|private',
      ownerOnly: true,
      run: async ({ reply, args }) => {
        const next = (args[0] || '').toLowerCase();
        if (!['public', 'private'].includes(next)) return reply('Usage: mode public|private');
        setSetting('mode', next);
        reply(`Mode set to ${next}.`);
      },
    },
    setprefix: {
      description: 'Change the command prefix',
      usage: 'setprefix <symbol>',
      ownerOnly: true,
      run: async ({ reply, args }) => {
        const next = args[0];
        if (!next || next.length > 2) return reply('Usage: setprefix .');
        setSetting('prefix', next);
        reply(`Prefix set to [${next}].`);
      },
    },
    setname: {
      description: 'Change the bot display name',
      usage: 'setname <name>',
      ownerOnly: true,
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: setname BLACK SHADOW');
        config.botName = query;
        reply(`Bot name set to ${query}.`);
      },
    },
    setowner: {
      description: 'Show the configured owner numbers',
      usage: 'setowner',
      ownerOnly: true,
      run: async ({ reply }) => reply(`Owner numbers:\n${config.ownerNumbers.join('\n')}`),
    },
    broadcast: {
      description: 'Send a message to every chat the bot has seen',
      usage: 'broadcast <message>',
      ownerOnly: true,
      run: async ({ sock, reply, query }) => {
        if (!query) return reply('Usage: broadcast <message>');
        const chats = Object.keys(sock.chats || {});
        let sent = 0;
        for (const chat of chats) {
          try {
            await sock.sendMessage(chat, { text: query });
            sent += 1;
          } catch {
            /* skip unreachable chats */
          }
        }
        reply(`Broadcast delivered to ${sent} chats.`);
      },
    },
    restart: {
      description: 'Restart the bot process',
      usage: 'restart',
      ownerOnly: true,
      run: async ({ reply }) => {
        await reply('Restarting…');
        setTimeout(() => process.exit(0), 800);
      },
    },
    shutdown: {
      description: 'Stop the bot process',
      usage: 'shutdown',
      ownerOnly: true,
      run: async ({ reply }) => {
        await reply('Shutting down.');
        setTimeout(() => process.exit(0), 800);
      },
    },
    join: {
      description: 'Join a group from an invite link',
      usage: 'join https://chat.whatsapp.com/...',
      ownerOnly: true,
      run: async ({ sock, reply, args }) => {
        const link = args[0];
        if (!link?.includes('chat.whatsapp.com')) return reply('Send a valid invite link.');
        const code = link.split('/').pop();
        await sock.groupAcceptInvite(code);
        reply('Joined the group.');
      },
    },
    leave: {
      description: 'Leave the current group',
      usage: 'leave',
      ownerOnly: true,
      groupOnly: true,
      run: async ({ sock, from, reply }) => {
        await reply('Leaving this group.');
        await sock.groupLeave(from);
      },
    },
    autoread: {
      description: 'Toggle automatic read receipts',
      usage: 'autoread on|off',
      ownerOnly: true,
      run: async ({ reply, args }) => {
        const on = args[0] !== 'off';
        setSetting('autoRead', on);
        reply(`Auto-read ${on ? 'enabled' : 'disabled'}.`);
      },
    },
    autotyping: {
      description: 'Toggle typing indicator before replies',
      usage: 'autotyping on|off',
      ownerOnly: true,
      run: async ({ reply, args }) => {
        const on = args[0] !== 'off';
        setSetting('autoTyping', on);
        reply(`Auto-typing ${on ? 'enabled' : 'disabled'}.`);
      },
    },
    autostatus: {
      description: 'Toggle automatic status viewing',
      usage: 'autostatus on|off',
      ownerOnly: true,
      run: async ({ reply, args }) => {
        const on = args[0] !== 'off';
        setSetting('autoStatusView', on);
        reply(`Auto status view ${on ? 'enabled' : 'disabled'}.`);
      },
    },
    setbio: {
      description: 'Update the bot profile bio',
      usage: 'setbio <text>',
      ownerOnly: true,
      run: async ({ sock, reply, query }) => {
        if (!query) return reply('Usage: setbio <text>');
        await sock.updateProfileStatus(query);
        reply('Profile bio updated.');
      },
    },
    setstatus: {
      description: 'Post a text status',
      usage: 'setstatus <text>',
      ownerOnly: true,
      run: async ({ sock, reply, query }) => {
        if (!query) return reply('Usage: setstatus <text>');
        await sock.sendMessage('status@broadcast', { text: query });
        reply('Status posted.');
      },
    },
    sessions: {
      description: 'Show session and runtime details',
      usage: 'sessions',
      ownerOnly: true,
      run: async ({ sock, reply }) => {
        const settings = getSettings();
        reply(
          [
            `Account: ${jidToNumber(sock.user?.id) || '—'}`,
            `Uptime: ${formatUptime(uptimeSeconds())}`,
            `Mode: ${settings.mode || config.mode}`,
            `Prefix: ${settings.prefix || config.prefix}`,
            `Platform: ${config.platform}`,
          ].join('\n'),
        );
      },
    },
    logs: {
      description: 'Show recent runtime information',
      usage: 'logs',
      ownerOnly: true,
      run: async ({ reply }) =>
        reply(
          [
            `Node: ${process.version}`,
            `Memory: ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB`,
            `Uptime: ${formatUptime(uptimeSeconds())}`,
            `Platform: ${process.platform}`,
          ].join('\n'),
        ),
    },
    backup: {
      description: 'Show the session backup location',
      usage: 'backup',
      ownerOnly: true,
      run: async ({ reply }) =>
        reply(`Session folder: ${config.sessionDir}\nCopy it to keep the login alive.`),
    },
    clearcache: {
      description: 'Clear the in-memory cache',
      usage: 'clearcache',
      ownerOnly: true,
      run: async ({ reply }) => {
        if (global.gc) global.gc();
        reply('Cache cleared.');
      },
    },
  },
};
