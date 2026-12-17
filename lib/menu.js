import config from '../config.js';
import { uptimeSeconds } from './store.js';
import { formatUptime } from './utils.js';
import { registry, categoryOrder } from '../commands/index.js';

const BOX_TOP = '┏━━❐✧ 𝗕𝗟𝗔𝗖𝗞 𝗦𝗛𝗔𝗗𝗢𝗪 ✧❐';
const BOX_BOTTOM = '┗❐';

export function buildMenu({ prefix, mode, speed = 130 } = {}) {
  const activePrefix = prefix || config.prefix;
  const activeMode = mode || config.mode;
  const total = Object.keys(registry).length;

  return [
    BOX_TOP,
    `┃✧ Prefix: [${activePrefix}]`,
    `┃✧ Owner: 𝗕𝗟𝗔𝗖𝗞 𝗦𝗛𝗔𝗗𝗢𝗪`,
    `┃✧ Mode: ${activeMode === 'public' ? '🌐 Public' : '🔒 Private'}`,
    `┃✧ Platform: ☁️ ${config.platform}`,
    `┃✧ Speed: ${speed} ms`,
    `┃✧ Uptime: ${formatUptime(uptimeSeconds())}`,
    `┃✧ Version: ${config.version}`,
    `┃✧ Commands: ${total}`,
    BOX_BOTTOM,
    '',
    `Reply with a category number to list its commands,`,
    `or send ${activePrefix}help <command> for usage.`,
    '',
    ...categoryOrder.map((category, index) => {
      const count = Object.values(registry).filter((c) => c.category === category).length;
      return `${index + 1}. ${category} (${count})`;
    }),
  ].join('\n');
}

export function buildCategoryMenu(category, prefix = config.prefix) {
  const entries = Object.entries(registry).filter(([, cmd]) => cmd.category === category);
  if (!entries.length) return `No commands found in ${category}.`;

  const lines = [`┏━━❐✧ ${category} ✧❐`];
  for (const [name, cmd] of entries.sort((a, b) => a[0].localeCompare(b[0]))) {
    lines.push(`┃✧ ${prefix}${name}`);
  }
  lines.push(BOX_BOTTOM);
  lines.push('');
  lines.push(`${entries.length} commands · ${prefix}help <command> for details`);
  return lines.join('\n');
}

export function buildCommandHelp(name, prefix = config.prefix) {
  const cmd = registry[name];
  if (!cmd) return null;
  const lines = [
    `┏━━❐✧ ${name.toUpperCase()} ✧❐`,
    `┃✧ Usage: ${prefix}${cmd.usage || name}`,
    `┃✧ Category: ${cmd.category}`,
    `┃✧ Description: ${cmd.description}`,
  ];
  if (cmd.aliases?.length) lines.push(`┃✧ Aliases: ${cmd.aliases.join(', ')}`);
  if (cmd.ownerOnly) lines.push('┃✧ Access: Owner only');
  else if (cmd.adminOnly) lines.push('┃✧ Access: Group admins');
  lines.push(BOX_BOTTOM);
  return lines.join('\n');
}
