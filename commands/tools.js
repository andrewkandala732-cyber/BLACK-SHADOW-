import crypto from 'node:crypto';
import { apiFetch, NOT_CONFIGURED, pick, randInt } from '../lib/utils.js';

const EMOJIS = ['🔥', '⚡', '🌙', '🚀', '💎', '🎯', '🦁', '🌊', '🎧', '🧠', '🛡️', '✨'];

function randomHex() {
  return `#${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function hashWith(algorithm, text) {
  return crypto.createHash(algorithm).update(text).digest('hex');
}

const apiTool = (path, label) => async ({ reply, query, sock, from }) => {
  if (!query) return reply(`Usage: ${label} <input>`);
  const data = await apiFetch(path, { q: query, url: query, text: query });
  const url = data?.url || data?.result?.url || data?.data?.url;
  if (!url) return reply(NOT_CONFIGURED);
  await sock.sendMessage(from, { image: { url }, caption: `${label} · BLACK SHADOW` });
};

export default {
  category: 'TOOLS-CMD',
  commands: {
    password: {
      description: 'Generate a strong password',
      usage: 'password [length]',
      run: async ({ reply, args }) => {
        const length = Math.min(64, Math.max(8, Number(args[0]) || 16));
        const chars = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*';
        const bytes = crypto.randomBytes(length);
        const password = [...bytes].map((b) => chars[b % chars.length]).join('');
        reply(`Password (${length} chars):\n${password}`);
      },
    },
    uuid: {
      description: 'Generate a UUID v4',
      usage: 'uuid',
      run: async ({ reply }) => reply(crypto.randomUUID()),
    },
    hash: {
      description: 'Hash text with sha256',
      usage: 'hash <text>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: hash <text>');
        reply(hashWith('sha256', query));
      },
    },
    md5: {
      description: 'Hash text with md5',
      usage: 'md5 <text>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: md5 <text>');
        reply(hashWith('md5', query));
      },
    },
    sha256: {
      description: 'Hash text with sha256',
      usage: 'sha256 <text>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: sha256 <text>');
        reply(hashWith('sha256', query));
      },
    },
    random: {
      description: 'Pick a random item from a list',
      usage: 'random a, b, c',
      run: async ({ reply, query }) => {
        const items = query.split(',').map((s) => s.trim()).filter(Boolean);
        if (items.length < 2) return reply('Usage: random a, b, c');
        reply(pick(items));
      },
    },
    randomnumber: {
      description: 'Generate a random number in a range',
      usage: 'randomnumber <min> <max>',
      run: async ({ reply, args }) => {
        const min = Number(args[0]) || 1;
        const max = Number(args[1]) || 100;
        reply(String(randInt(Math.min(min, max), Math.max(min, max))));
      },
    },
    color: {
      description: 'Show a random colour',
      usage: 'color',
      run: async ({ reply }) => {
        const hex = randomHex();
        reply(`Colour: ${hex}\nRGB: ${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}`);
      },
    },
    palette: {
      description: 'Generate a five colour palette',
      usage: 'palette',
      run: async ({ reply }) => {
        const colors = Array.from({ length: 5 }, randomHex);
        reply(`Palette:\n${colors.join('\n')}`);
      },
    },
    gradient: {
      description: 'Generate a two colour gradient',
      usage: 'gradient',
      run: async ({ reply }) => reply(`Gradient: ${randomHex()} → ${randomHex()}`),
    },
    emoji: {
      description: 'Send a random emoji',
      usage: 'emoji',
      run: async ({ reply }) => reply(pick(EMOJIS)),
    },
    font: {
      description: 'List the available text styles',
      usage: 'font',
      run: async ({ reply, prefix }) =>
        reply(
          [
            'Available text styles:',
            `${prefix}fancy, ${prefix}bold, ${prefix}italic, ${prefix}monospace`,
            `${prefix}cursive, ${prefix}double, ${prefix}bubble, ${prefix}square`,
            `${prefix}wide, ${prefix}smallcaps, ${prefix}zalgo, ${prefix}vaporwave`,
          ].join('\n'),
        ),
    },
    image: {
      description: 'Search for an image',
      usage: 'image <query>',
      run: apiTool('/tools/image', 'image'),
    },
    resize: {
      description: 'Resize an image',
      usage: 'resize <image link>',
      run: apiTool('/tools/resize', 'resize'),
    },
    compress: {
      description: 'Compress an image',
      usage: 'compress <image link>',
      run: apiTool('/tools/compress', 'compress'),
    },
    pdf: {
      description: 'Convert text to a PDF',
      usage: 'pdf <text>',
      run: async ({ reply, query, sock, from }) => {
        if (!query) return reply('Usage: pdf <text>');
        const data = await apiFetch('/tools/pdf', { text: query });
        const url = data?.url || data?.result?.url;
        if (!url) return reply(NOT_CONFIGURED);
        await sock.sendMessage(from, {
          document: { url },
          fileName: 'black-shadow.pdf',
          mimetype: 'application/pdf',
        });
      },
    },
    ocr: {
      description: 'Extract text from an image',
      usage: 'ocr <image link>',
      run: async ({ reply, args }) => {
        const url = args[0];
        if (!url) return reply('Usage: ocr <image link>');
        const data = await apiFetch('/tools/ocr', { url });
        const text = data?.text || data?.result?.text;
        reply(text ? text.slice(0, 3500) : NOT_CONFIGURED);
      },
    },
    tts: {
      description: 'Convert text to speech',
      usage: 'tts <text>',
      run: async ({ reply, query, sock, from }) => {
        if (!query) return reply('Usage: tts <text>');
        const data = await apiFetch('/tools/tts', { text: query });
        const url = data?.url || data?.result?.url;
        if (!url) return reply(NOT_CONFIGURED);
        await sock.sendMessage(from, { audio: { url }, mimetype: 'audio/mp4' });
      },
    },
    stt: {
      description: 'Transcribe a voice note',
      usage: 'stt <audio link>',
      run: async ({ reply, args }) => {
        const url = args[0];
        if (!url) return reply('Usage: stt <audio link>');
        const data = await apiFetch('/tools/stt', { url });
        const text = data?.text || data?.result?.text;
        reply(text ? text.slice(0, 3500) : NOT_CONFIGURED);
      },
    },
    screenshot: {
      description: 'Take a screenshot of a website',
      usage: 'screenshot <link>',
      run: async ({ reply, args, sock, from }) => {
        const url = args[0];
        if (!url?.startsWith('http')) return reply('Usage: screenshot https://example.com');
        const data = await apiFetch('/tools/screenshot', { url });
        const image = data?.url || data?.result?.url;
        if (!image) return reply(NOT_CONFIGURED);
        await sock.sendMessage(from, { image: { url: image }, caption: url });
      },
    },
  },
};
