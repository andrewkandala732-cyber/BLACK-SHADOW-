import axios from 'axios';
import config from '../config.js';
import { apiFetch, NOT_CONFIGURED } from '../lib/utils.js';
import state from '../lib/store.js';

/** Safe arithmetic evaluator — no eval, supports + - * / % ^ and parentheses. */
function evaluate(expression) {
  const tokens = String(expression).replace(/\s+/g, '').match(/(\d+\.?\d*|[+\-*/%^()])/g);
  if (!tokens) throw new Error('Invalid expression');

  let index = 0;
  const peek = () => tokens[index];
  const next = () => tokens[index++];

  const parsePrimary = () => {
    const token = next();
    if (token === '(') {
      const value = parseExpression();
      if (next() !== ')') throw new Error('Missing closing bracket');
      return value;
    }
    if (token === '-') return -parsePrimary();
    const num = Number(token);
    if (Number.isNaN(num)) throw new Error('Invalid number');
    return num;
  };

  const parsePower = () => {
    const base = parsePrimary();
    if (peek() === '^') {
      next();
      return base ** parsePower();
    }
    return base;
  };

  const parseTerm = () => {
    let value = parsePower();
    while (['*', '/', '%'].includes(peek())) {
      const op = next();
      const rhs = parsePower();
      if (op === '*') value *= rhs;
      if (op === '/') value /= rhs;
      if (op === '%') value %= rhs;
    }
    return value;
  };

  const parseExpression = () => {
    let value = parseTerm();
    while (['+', '-'].includes(peek())) {
      const op = next();
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  };

  const result = parseExpression();
  if (index !== tokens.length) throw new Error('Unexpected token');
  return result;
}

export default {
  category: 'UTILITY-CMD',
  commands: {
    weather: {
      description: 'Show the weather for a city',
      usage: 'weather <city>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: weather Nairobi');
        try {
          const geo = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
            params: { name: query, count: 1 },
            timeout: 15000,
          });
          const place = geo.data?.results?.[0];
          if (!place) return reply(`No location found for ${query}.`);
          const { data } = await axios.get('https://api.open-meteo.com/v1/forecast', {
            params: {
              latitude: place.latitude,
              longitude: place.longitude,
              current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',
            },
            timeout: 15000,
          });
          const current = data.current;
          reply(
            [
              `Weather in ${place.name}, ${place.country}`,
              `Temperature: ${current.temperature_2m}°C`,
              `Humidity: ${current.relative_humidity_2m}%`,
              `Wind: ${current.wind_speed_10m} km/h`,
            ].join('\n'),
          );
        } catch {
          reply('Weather service is unavailable right now.');
        }
      },
    },
    time: {
      description: 'Show the current time',
      usage: 'time',
      run: async ({ reply }) =>
        reply(new Date().toLocaleTimeString('en-GB', { timeZone: config.timezone })),
    },
    date: {
      description: 'Show today’s date',
      usage: 'date',
      run: async ({ reply }) =>
        reply(new Date().toLocaleDateString('en-GB', { timeZone: config.timezone, dateStyle: 'full' })),
    },
    calc: {
      description: 'Evaluate a maths expression',
      usage: 'calc 12*(4+3)',
      aliases: ['math'],
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: calc 12*(4+3)');
        try {
          reply(`${query} = ${evaluate(query)}`);
        } catch (err) {
          reply(`Could not evaluate: ${err.message}`);
        }
      },
    },
    convert: {
      description: 'Convert between common units',
      usage: 'convert 10 km mi',
      run: async ({ reply, args }) => {
        const [value, from, to] = args;
        const amount = Number(value);
        if (!amount || !from || !to) return reply('Usage: convert 10 km mi');
        const table = {
          km: 1000, m: 1, cm: 0.01, mi: 1609.34, ft: 0.3048, in: 0.0254,
          kg: 1000, g: 1, lb: 453.592, oz: 28.3495,
        };
        if (!table[from] || !table[to]) return reply('Supported units: km, m, cm, mi, ft, in, kg, g, lb, oz');
        reply(`${amount} ${from} = ${((amount * table[from]) / table[to]).toFixed(4)} ${to}`);
      },
    },
    currency: {
      description: 'Convert between currencies',
      usage: 'currency 100 USD KES',
      run: async ({ reply, args }) => {
        const [value, from, to] = args;
        const amount = Number(value);
        if (!amount || !from || !to) return reply('Usage: currency 100 USD KES');
        try {
          const { data } = await axios.get(`https://open.er-api.com/v6/latest/${from.toUpperCase()}`, {
            timeout: 15000,
          });
          const rate = data?.rates?.[to.toUpperCase()];
          if (!rate) return reply(`Unknown currency ${to}.`);
          reply(`${amount} ${from.toUpperCase()} = ${(amount * rate).toFixed(2)} ${to.toUpperCase()}`);
        } catch {
          reply('Exchange rate service is unavailable right now.');
        }
      },
    },
    bmi: {
      description: 'Calculate body mass index',
      usage: 'bmi <kg> <cm>',
      run: async ({ reply, args }) => {
        const weight = Number(args[0]);
        const height = Number(args[1]) / 100;
        if (!weight || !height) return reply('Usage: bmi 70 175');
        const bmi = weight / (height * height);
        const label = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
        reply(`BMI: ${bmi.toFixed(1)} (${label})`);
      },
    },
    age: {
      description: 'Calculate age from a birth date',
      usage: 'age 2000-05-14',
      run: async ({ reply, args }) => {
        const birth = new Date(args[0]);
        if (Number.isNaN(birth.getTime())) return reply('Usage: age 2000-05-14');
        const now = new Date();
        let years = now.getFullYear() - birth.getFullYear();
        const beforeBirthday =
          now.getMonth() < birth.getMonth() ||
          (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
        if (beforeBirthday) years -= 1;
        reply(`Age: ${years} years`);
      },
    },
    countdown: {
      description: 'Count down to a date',
      usage: 'countdown 2026-12-31',
      run: async ({ reply, args }) => {
        const target = new Date(args[0]);
        if (Number.isNaN(target.getTime())) return reply('Usage: countdown 2026-12-31');
        const diff = target.getTime() - Date.now();
        if (diff <= 0) return reply('That date has already passed.');
        const days = Math.floor(diff / 86400000);
        const hours = Math.floor((diff % 86400000) / 3600000);
        reply(`${days} days and ${hours} hours to go.`);
      },
    },
    reminder: {
      description: 'Set a reminder in minutes',
      usage: 'reminder <minutes> <text>',
      run: async ({ reply, args, sock, from }) => {
        const minutes = Number(args[0]);
        const text = args.slice(1).join(' ');
        if (!minutes || !text) return reply('Usage: reminder 10 Drink water');
        setTimeout(() => {
          sock.sendMessage(from, { text: `⏰ Reminder: ${text}` }).catch(() => {});
        }, minutes * 60000);
        reply(`Reminder set for ${minutes} minutes from now.`);
      },
    },
    todo: {
      description: 'Manage a simple todo list',
      usage: 'todo add <text> | todo list | todo clear',
      run: async ({ reply, args, sender }) => {
        const action = (args[0] || 'list').toLowerCase();
        const list = state.todos.get(sender) || [];
        if (action === 'add') {
          const text = args.slice(1).join(' ');
          if (!text) return reply('Usage: todo add <text>');
          list.push(text);
          state.todos.set(sender, list);
          return reply(`Added. You now have ${list.length} items.`);
        }
        if (action === 'clear') {
          state.todos.delete(sender);
          return reply('Todo list cleared.');
        }
        reply(list.length ? list.map((item, i) => `${i + 1}. ${item}`).join('\n') : 'Your todo list is empty.');
      },
    },
    note: {
      description: 'Save a private note',
      usage: 'note <text>',
      run: async ({ reply, query, sender }) => {
        if (!query) return reply('Usage: note <text>');
        const notes = state.notes.get(sender) || [];
        notes.push(query);
        state.notes.set(sender, notes);
        reply(`Note saved. You have ${notes.length} notes.`);
      },
    },
    save: {
      description: 'Save a key and value',
      usage: 'save <key> <value>',
      run: async ({ reply, args, sender }) => {
        const [key, ...rest] = args;
        if (!key || !rest.length) return reply('Usage: save <key> <value>');
        const notes = state.notes.get(sender) || [];
        notes.push(`${key}: ${rest.join(' ')}`);
        state.notes.set(sender, notes);
        reply(`Saved ${key}.`);
      },
    },
    get: {
      description: 'Read your saved notes',
      usage: 'get [key]',
      run: async ({ reply, args, sender }) => {
        const notes = state.notes.get(sender) || [];
        if (!notes.length) return reply('You have no saved notes.');
        const key = args[0];
        const filtered = key ? notes.filter((n) => n.startsWith(`${key}:`)) : notes;
        reply(filtered.length ? filtered.join('\n') : `No note found for ${key}.`);
      },
    },
    delete: {
      description: 'Delete a saved note by key',
      usage: 'delete <key>',
      run: async ({ reply, args, sender }) => {
        const key = args[0];
        if (!key) return reply('Usage: delete <key>');
        const notes = state.notes.get(sender) || [];
        const remaining = notes.filter((n) => !n.startsWith(`${key}:`));
        state.notes.set(sender, remaining);
        reply(remaining.length === notes.length ? `No note found for ${key}.` : `Deleted ${key}.`);
      },
    },
    list: {
      description: 'List your saved notes',
      usage: 'list',
      run: async ({ reply, sender }) => {
        const notes = state.notes.get(sender) || [];
        reply(notes.length ? notes.map((n, i) => `${i + 1}. ${n}`).join('\n') : 'Nothing saved yet.');
      },
    },
    qr: {
      description: 'Generate a QR code',
      usage: 'qr <text or link>',
      run: async ({ reply, query, sock, from }) => {
        if (!query) return reply('Usage: qr https://example.com');
        const url = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(query)}`;
        await sock.sendMessage(from, { image: { url }, caption: query });
      },
    },
    shorturl: {
      description: 'Shorten a long link',
      usage: 'shorturl <link>',
      run: async ({ reply, args }) => {
        const link = args[0];
        if (!link?.startsWith('http')) return reply('Usage: shorturl https://example.com');
        try {
          const { data } = await axios.get('https://tinyurl.com/api-create.php', {
            params: { url: link },
            timeout: 15000,
          });
          reply(String(data));
        } catch {
          reply('Shortener is unavailable right now.');
        }
      },
    },
    ip: {
      description: 'Look up an IP address',
      usage: 'ip <address>',
      run: async ({ reply, args }) => {
        const address = args[0];
        if (!address) return reply('Usage: ip 8.8.8.8');
        try {
          const { data } = await axios.get(`https://ipapi.co/${address}/json/`, { timeout: 15000 });
          if (data.error) return reply('Could not resolve that address.');
          reply(
            [
              `IP: ${data.ip}`,
              `City: ${data.city || '—'}`,
              `Region: ${data.region || '—'}`,
              `Country: ${data.country_name || '—'}`,
              `ISP: ${data.org || '—'}`,
            ].join('\n'),
          );
        } catch {
          reply('IP lookup is unavailable right now.');
        }
      },
    },
    whois: {
      description: 'Look up a domain',
      usage: 'whois <domain>',
      run: async ({ reply, args }) => {
        const domain = args[0];
        if (!domain) return reply('Usage: whois example.com');
        try {
          const { data } = await axios.get(`https://rdap.org/domain/${domain}`, { timeout: 15000 });
          reply(
            [
              `Domain: ${data.ldhName || domain}`,
              `Status: ${(data.status || []).join(', ') || '—'}`,
              `Registrar: ${data.entities?.[0]?.vcardArray?.[1]?.[1]?.[3] || '—'}`,
              `Events: ${(data.events || []).map((e) => `${e.eventAction}: ${e.eventDate?.slice(0, 10)}`).join(', ')}`,
            ].join('\n'),
          );
        } catch {
          reply('Domain lookup failed. Check the domain name.');
        }
      },
    },
    dictionary: {
      description: 'Look up a word in the dictionary',
      usage: 'dictionary <word>',
      run: async ({ reply, args }) => {
        const word = args[0];
        if (!word) return reply('Usage: dictionary hello');
        try {
          const { data } = await axios.get(
            `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
            { timeout: 15000 },
          );
          const entry = data?.[0];
          const meaning = entry?.meanings?.[0];
          reply(
            [
              `${entry?.word} ${entry?.phonetic || ''}`.trim(),
              `${meaning?.partOfSpeech || ''}: ${meaning?.definitions?.[0]?.definition || '—'}`,
              meaning?.definitions?.[0]?.example ? `Example: ${meaning.definitions[0].example}` : '',
            ]
              .filter(Boolean)
              .join('\n'),
          );
        } catch {
          reply(`No dictionary entry found for ${word}.`);
        }
      },
    },
    news: {
      description: 'Get the latest headlines',
      usage: 'news [topic]',
      run: async ({ reply, query }) => {
        const data = await apiFetch('/news', { q: query || 'world' });
        const articles = data?.articles || data?.result || [];
        if (!articles.length) return reply(NOT_CONFIGURED);
        reply(
          articles
            .slice(0, 5)
            .map((a, i) => `${i + 1}. ${a.title}\n${a.url || ''}`)
            .join('\n\n'),
        );
      },
    },
  },
};
