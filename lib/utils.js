import axios from 'axios';
import config from '../config.js';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function formatUptime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (days || hours) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  return parts.join(' ');
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function normalizePhone(input) {
  let phone = String(input || '').replace(/[^0-9]/g, '');
  if (phone.startsWith('00')) phone = phone.slice(2);
  if (phone.startsWith('0') && phone.length === 10) phone = `254${phone.slice(1)}`;
  return phone;
}

export function isValidPhone(phone) {
  return /^[1-9][0-9]{7,14}$/.test(phone);
}

export function maskPhone(phone) {
  const p = String(phone || '');
  if (p.length < 6) return p;
  return `${p.slice(0, 4)}${'*'.repeat(Math.max(0, p.length - 7))}${p.slice(-3)}`;
}

export function jidToNumber(jid) {
  return String(jid || '').split('@')[0].split(':')[0];
}

export function isOwner(jid) {
  return config.ownerNumbers.includes(jidToNumber(jid));
}

export function isGroupJid(jid) {
  return String(jid || '').endsWith('@g.us');
}

export function textOf(message) {
  if (!message) return '';
  return (
    message.conversation ||
    message.extendedTextMessage?.text ||
    message.imageMessage?.caption ||
    message.videoMessage?.caption ||
    message.documentMessage?.caption ||
    message.buttonsResponseMessage?.selectedButtonId ||
    message.listResponseMessage?.singleSelectReply?.selectedRowId ||
    ''
  );
}

export function argsOf(text, prefix) {
  const body = String(text || '').trim();
  const withoutPrefix = body.startsWith(prefix) ? body.slice(prefix.length) : body;
  const parts = withoutPrefix.split(/\s+/).filter(Boolean);
  return { command: (parts[0] || '').toLowerCase(), args: parts.slice(1), query: parts.slice(1).join(' ') };
}

/** Optional third-party API helper. Returns null when the API is not configured. */
export async function apiFetch(path, params = {}) {
  if (!config.apiBase) return null;
  try {
    const { data } = await axios.get(`${config.apiBase.replace(/\/$/, '')}${path}`, {
      params,
      headers: config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {},
      timeout: 25000,
    });
    return data;
  } catch {
    return null;
  }
}

export async function aiComplete(prompt, system) {
  if (!config.aiBase || !config.aiKey) return null;
  try {
    const { data } = await axios.post(
      `${config.aiBase.replace(/\/$/, '')}/chat/completions`,
      {
        model: config.aiModel,
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          { role: 'user', content: prompt },
        ],
      },
      { headers: { Authorization: `Bearer ${config.aiKey}` }, timeout: 45000 },
    );
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

export const NOT_CONFIGURED =
  'This command needs an external API. Set API_BASE / API_KEY in your environment to enable it.';
