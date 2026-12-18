import config from '../config.js';
import { buildMenu } from '../lib/menu.js';
import { buildMenuImage } from '../lib/menu-image.js';
import { uptimeSeconds } from '../lib/store.js';
import { formatUptime } from '../lib/utils.js';

const RULES = [
  'BLACK SHADOW — group rules',
  '',
  '1. No spam, no flooding, no repeated stickers.',
  '2. Respect every member. No insults or harassment.',
  '3. No links or forwards without admin approval.',
  '4. Keep conversations in the group language.',
  '5. Follow admin instructions at all times.',
  '',
  'Breaking a rule earns a warning. Three warnings and an admin will review your access.',
].join('\n');

export default {
  category: 'GENERAL-CMD',
  commands: {
    menu: {
      description: 'Show the full BLACK SHADOW menu',
      usage: 'menu',
      aliases: ['start', 'm'],
      run: async ({ sock, from, prefix, settings, latency }) => {
        const caption = buildMenu({ prefix, mode: settings.mode, speed: latency });
        await sock.sendMessage(from, {
          image: buildMenuImage({ prefix, mode: settings.mode }),
          caption,
        });
      },
    },
    help: {
      description: 'Show help for a command',
      usage: 'help <command>',
      aliases: ['h'],
      run: async ({ reply, args, prefix }) => {
        const { buildCommandHelp } = await import('../lib/menu.js');
        const help = args[0] ? buildCommandHelp(args[0].toLowerCase(), prefix) : null;
        reply(help || `Send ${prefix}menu to see every category.`);
      },
    },
    ping: {
      description: 'Check bot response time',
      usage: 'ping',
      run: async ({ reply, latency }) => reply(`Pong! ${latency} ms`),
    },
    alive: {
      description: 'Confirm the bot is online',
      usage: 'alive',
      run: async ({ reply }) =>
        reply(`${config.botName} is alive.\nUptime: ${formatUptime(uptimeSeconds())}`),
    },
    info: {
      description: 'Show bot information',
      usage: 'info',
      run: async ({ reply }) =>
        reply(
          [
            `Name: ${config.botName}`,
            `Owner: ${config.ownerName}`,
            `Version: ${config.version}`,
            `Prefix: ${config.prefix}`,
            `Mode: ${config.mode}`,
            `Platform: ${config.platform}`,
            `Portal: ${config.webPortal || 'Use the bot service public URL'}`,
          ].join('\n'),
        ),
    },
    owner: {
      description: 'Show the owner contact',
      usage: 'owner',
      run: async ({ reply }) =>
        reply(
          [
            `Owner: ${config.ownerName}`,
            ...config.ownerNumbers.map((n) => `wa.me/${n}`),
          ].join('\n'),
        ),
    },
    rules: {
      description: 'Show the group rules',
      usage: 'rules',
      run: async ({ reply }) => reply(RULES),
    },
    about: {
      description: 'About this bot',
      usage: 'about',
      run: async ({ reply }) =>
        reply(
          `${config.botName} ${config.version} is a NodeJS + Baileys WhatsApp bot.\n` +
            `It links devices through a web portal or the Telegram bot @BlackShadowOfficial_bot.`,
        ),
    },
    version: {
      description: 'Show the bot version',
      usage: 'version',
      run: async ({ reply }) => reply(`${config.botName} ${config.version}`),
    },
    uptime: {
      description: 'Show how long the bot has been running',
      usage: 'uptime',
      run: async ({ reply }) => reply(`Uptime: ${formatUptime(uptimeSeconds())}`),
    },
    speed: {
      description: 'Measure command latency',
      usage: 'speed',
      run: async ({ reply, latency }) => reply(`Latency: ${latency} ms`),
    },
    report: {
      description: 'Report a problem to the owner',
      usage: 'report <message>',
      run: async ({ reply, query, sock, sender }) => {
        if (!query) return reply('Usage: report <what went wrong>');
        for (const number of config.ownerNumbers) {
          await sock.sendMessage(`${number}@s.whatsapp.net`, {
            text: `Report from ${sender}\n\n${query}`,
          });
        }
        reply('Report sent to the owner. Thank you.');
      },
    },
    feedback: {
      description: 'Send feedback to the owner',
      usage: 'feedback <message>',
      run: async ({ reply, query, sock }) => {
        if (!query) return reply('Usage: feedback <your message>');
        for (const number of config.ownerNumbers) {
          await sock.sendMessage(`${number}@s.whatsapp.net`, {
            text: `Feedback\n\n${query}`,
          });
        }
        reply('Feedback delivered. Thank you.');
      },
    },
    donate: {
      description: 'Support the bot',
      usage: 'donate',
      run: async ({ reply }) =>
        reply('Support keeps the servers running. Contact the owner for details.'),
    },
    support: {
      description: 'Get support links',
      usage: 'support',
      run: async ({ reply }) =>
        reply(`Portal: ${config.webPortal}\nTelegram: @${config.telegramUsername}`),
    },
    changelog: {
      description: 'Show recent changes',
      usage: 'changelog',
      run: async ({ reply }) =>
        reply(
          [
            `${config.version}`,
            '- Web portal pairing with 8-digit codes',
            '- Telegram device link bot',
            '- 194 commands across 10 categories',
            '- Group moderation and text tools',
          ].join('\n'),
        ),
    },
    credits: {
      description: 'Show credits',
      usage: 'credits',
      run: async ({ reply }) =>
        reply(`Built by ${config.ownerName}\nRuntime: NodeJS + Baileys`),
    },
    status: {
      description: 'Show runtime status',
      usage: 'status',
      run: async ({ reply, sock }) =>
        reply(
          [
            `Connected: ${sock.user ? 'yes' : 'no'}`,
            `Account: ${sock.user?.id?.split(':')[0] || '—'}`,
            `Uptime: ${formatUptime(uptimeSeconds())}`,
            `Mode: ${config.mode}`,
          ].join('\n'),
        ),
    },
    id: {
      description: 'Show the current chat id',
      usage: 'id',
      run: async ({ reply, from }) => reply(`Chat id: ${from}`),
    },
    myid: {
      description: 'Show your own WhatsApp id',
      usage: 'myid',
      run: async ({ reply, sender }) => reply(`Your id: ${sender}`),
    },
  },
};
