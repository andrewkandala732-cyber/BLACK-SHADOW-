import { apiFetch, NOT_CONFIGURED } from '../lib/utils.js';

function extractUrl(data) {
  if (!data) return null;
  if (typeof data === 'string') return data;
  return (
    data.url ||
    data.download ||
    data.result?.url ||
    data.result?.download ||
    data.data?.url ||
    data.data?.download ||
    data.medias?.[0]?.url ||
    null
  );
}

const mediaCommand = (path, kind, label) => async ({ reply, query, sock, from }) => {
  if (!query) return reply(`Usage: ${label} <link or search term>`);
  const data = await apiFetch(path, { q: query, url: query, query });
  const url = extractUrl(data);
  if (!url) return reply(NOT_CONFIGURED);

  const payload =
    kind === 'video'
      ? { video: { url }, caption: `${label} · BLACK SHADOW` }
      : kind === 'audio'
        ? { audio: { url }, mimetype: 'audio/mp4' }
        : kind === 'image'
          ? { image: { url }, caption: `${label} · BLACK SHADOW` }
          : { document: { url }, fileName: `${label}-${Date.now()}`, mimetype: 'application/octet-stream' };

  await sock.sendMessage(from, payload);
};

export default {
  category: 'DOWNLOAD-CMD',
  commands: {
    play: {
      description: 'Search and send a song',
      usage: 'play <song name>',
      run: mediaCommand('/download/play', 'audio', 'play'),
    },
    song: {
      description: 'Download a song by name',
      usage: 'song <song name>',
      run: mediaCommand('/download/song', 'audio', 'song'),
    },
    video: {
      description: 'Download a video by name',
      usage: 'video <video name>',
      run: mediaCommand('/download/video', 'video', 'video'),
    },
    ytmp3: {
      description: 'Convert a YouTube link to audio',
      usage: 'ytmp3 <youtube link>',
      run: mediaCommand('/download/ytmp3', 'audio', 'ytmp3'),
    },
    ytmp4: {
      description: 'Download a YouTube video',
      usage: 'ytmp4 <youtube link>',
      run: mediaCommand('/download/ytmp4', 'video', 'ytmp4'),
    },
    instagram: {
      description: 'Download an Instagram post or reel',
      usage: 'instagram <link>',
      aliases: ['ig'],
      run: mediaCommand('/download/instagram', 'video', 'instagram'),
    },
    tiktok: {
      description: 'Download a TikTok video',
      usage: 'tiktok <link>',
      run: mediaCommand('/download/tiktok', 'video', 'tiktok'),
    },
    facebook: {
      description: 'Download a Facebook video',
      usage: 'facebook <link>',
      aliases: ['fb'],
      run: mediaCommand('/download/facebook', 'video', 'facebook'),
    },
    twitter: {
      description: 'Download a video from X',
      usage: 'twitter <link>',
      aliases: ['x'],
      run: mediaCommand('/download/twitter', 'video', 'twitter'),
    },
    pinterest: {
      description: 'Download a Pinterest image',
      usage: 'pinterest <link>',
      run: mediaCommand('/download/pinterest', 'image', 'pinterest'),
    },
    spotify: {
      description: 'Download a Spotify track',
      usage: 'spotify <link>',
      run: mediaCommand('/download/spotify', 'audio', 'spotify'),
    },
    lyrics: {
      description: 'Find the lyrics of a song',
      usage: 'lyrics <song name>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: lyrics <song name>');
        const data = await apiFetch('/lyrics', { q: query });
        const text = data?.lyrics || data?.result?.lyrics;
        reply(text ? text.slice(0, 3500) : NOT_CONFIGURED);
      },
    },
    apk: {
      description: 'Find an Android app package',
      usage: 'apk <app name>',
      run: mediaCommand('/download/apk', 'document', 'apk'),
    },
    wallpaper: {
      description: 'Get a random wallpaper',
      usage: 'wallpaper [topic]',
      run: mediaCommand('/download/wallpaper', 'image', 'wallpaper'),
    },
    sticker: {
      description: 'Turn an image into a sticker',
      usage: 'sticker (reply to an image)',
      run: async ({ sock, from, msg, reply }) => {
        const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const image = quoted?.imageMessage || msg.message?.imageMessage;
        if (!image) return reply('Reply to an image with .sticker');
        const buffer = await sock.downloadMediaMessage({
          message: quoted ? { imageMessage: quoted.imageMessage } : msg.message,
          key: msg.key,
        });
        await sock.sendMessage(from, { sticker: buffer });
      },
    },
  },
};
