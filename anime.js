import axios from 'axios';
import { apiFetch, NOT_CONFIGURED, pick } from '../lib/utils.js';

const QUOTES = [
  { quote: 'Power comes in response to a need, not a desire.', anime: 'Dragon Ball Z' },
  { quote: 'If you do not take risks, you cannot create a future.', anime: 'One Piece' },
  { quote: 'The world is not beautiful, therefore it is.', anime: 'Kino no Tabi' },
  { quote: 'Whatever you lose, you will find it again.', anime: 'Bleach' },
  { quote: 'A lesson without pain is meaningless.', anime: 'Fullmetal Alchemist' },
];

const FACTS = [
  'Naruto has aired more than 700 episodes across two series.',
  'Studio Ghibli was founded in 1985 by Miyazaki, Takahata and Suzuki.',
  'One Piece holds the Guinness record for most copies published of a comic series.',
  'Anime is typically produced at 24 frames per second, with key frames drawn by hand.',
  'The word anime is a Japanese abbreviation of the English word animation.',
];

const RECOMMEND = [
  'Fullmetal Alchemist: Brotherhood — tight plot, great payoff.',
  'Death Note — a psychological duel from episode one.',
  'Vinland Saga — historical drama with real weight.',
  'Mob Psycho 100 — action with a warm heart.',
  'Steins;Gate — time travel done properly.',
];

async function jikan(path, params = {}) {
  try {
    const { data } = await axios.get(`https://api.jikan.moe/v4${path}`, { params, timeout: 20000 });
    return data;
  } catch {
    return null;
  }
}

const imageCommand = (path, label) => async ({ sock, from, reply }) => {
  const data = await apiFetch(path);
  const url = data?.url || data?.result?.url || data?.data?.url;
  if (!url) return reply(NOT_CONFIGURED);
  await sock.sendMessage(from, { image: { url }, caption: `${label} · BLACK SHADOW` });
};

export default {
  category: 'ANIME-CMD',
  commands: {
    waifu: {
      description: 'Send a random waifu image',
      usage: 'waifu',
      run: imageCommand('/anime/waifu', 'waifu'),
    },
    neko: {
      description: 'Send a random neko image',
      usage: 'neko',
      run: imageCommand('/anime/neko', 'neko'),
    },
    husbando: {
      description: 'Send a random husbando image',
      usage: 'husbando',
      run: imageCommand('/anime/husbando', 'husbando'),
    },
    animequote: {
      description: 'Send an anime quote',
      usage: 'animequote',
      run: async ({ reply }) => {
        const item = pick(QUOTES);
        reply(`"${item.quote}"\n— ${item.anime}`);
      },
    },
    animefact: {
      description: 'Share an anime fact',
      usage: 'animefact',
      run: async ({ reply }) => reply(pick(FACTS)),
    },
    manga: {
      description: 'Search for a manga',
      usage: 'manga <title>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: manga One Piece');
        const data = await jikan('/manga', { q: query, limit: 1 });
        const item = data?.data?.[0];
        if (!item) return reply(`No manga found for ${query}.`);
        reply(
          [
            item.title,
            `Score: ${item.score ?? '—'}`,
            `Chapters: ${item.chapters ?? '—'}`,
            `Status: ${item.status ?? '—'}`,
            item.synopsis?.slice(0, 400) || '',
          ]
            .filter(Boolean)
            .join('\n'),
        );
      },
    },
    anime: {
      description: 'Search for an anime',
      usage: 'anime <title>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: anime Naruto');
        const data = await jikan('/anime', { q: query, limit: 1 });
        const item = data?.data?.[0];
        if (!item) return reply(`No anime found for ${query}.`);
        reply(
          [
            item.title,
            `Episodes: ${item.episodes ?? '—'}`,
            `Score: ${item.score ?? '—'}`,
            `Status: ${item.status ?? '—'}`,
            item.synopsis?.slice(0, 400) || '',
          ]
            .filter(Boolean)
            .join('\n'),
        );
      },
    },
    character: {
      description: 'Search for an anime character',
      usage: 'character <name>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: character Naruto');
        const data = await jikan('/characters', { q: query, limit: 1 });
        const item = data?.data?.[0];
        if (!item) return reply(`No character found for ${query}.`);
        reply(
          [
            item.name,
            `Favourites: ${item.favorites ?? '—'}`,
            item.about?.slice(0, 400) || '',
          ]
            .filter(Boolean)
            .join('\n'),
        );
      },
    },
    top: {
      description: 'Show the top rated anime',
      usage: 'top',
      run: async ({ reply }) => {
        const data = await jikan('/top/anime', { limit: 5 });
        const list = data?.data || [];
        if (!list.length) return reply('Anime rankings are unavailable right now.');
        reply(list.map((a, i) => `${i + 1}. ${a.title} — ${a.score ?? '—'}`).join('\n'));
      },
    },
    seasonal: {
      description: 'Show this season’s anime',
      usage: 'seasonal',
      run: async ({ reply }) => {
        const data = await jikan('/seasons/now', { limit: 5 });
        const list = data?.data || [];
        if (!list.length) return reply('Seasonal list is unavailable right now.');
        reply(list.map((a, i) => `${i + 1}. ${a.title} (${a.episodes ?? '?'} eps)`).join('\n'));
      },
    },
    schedule: {
      description: 'Show today’s anime schedule',
      usage: 'schedule',
      run: async ({ reply }) => {
        const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const today = days[new Date().getDay()];
        const data = await jikan('/schedules', { filter: today, limit: 5 });
        const list = data?.data || [];
        if (!list.length) return reply('Schedule is unavailable right now.');
        reply(`${today.toUpperCase()}\n${list.map((a) => `• ${a.title}`).join('\n')}`);
      },
    },
    animewallpaper: {
      description: 'Send an anime wallpaper',
      usage: 'animewallpaper',
      run: imageCommand('/anime/wallpaper', 'anime wallpaper'),
    },
    animeavatar: {
      description: 'Send an anime avatar',
      usage: 'animeavatar',
      run: imageCommand('/anime/avatar', 'anime avatar'),
    },
    animename: {
      description: 'Generate an anime style name',
      usage: 'animename',
      run: async ({ reply }) => {
        const first = ['Kaze', 'Hikari', 'Yami', 'Sora', 'Rin', 'Akira', 'Nova', 'Kuro'];
        const last = ['hara', 'moto', 'saki', 'gawa', 'yama', 'nami', 'zuki', 'kawa'];
        reply(`Your anime name: ${pick(first)}${pick(last)}`);
      },
    },
    animerecommend: {
      description: 'Get an anime recommendation',
      usage: 'animerecommend',
      run: async ({ reply }) => reply(pick(RECOMMEND)),
    },
  },
};
