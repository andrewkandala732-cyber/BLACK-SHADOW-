import { pick, randInt } from '../lib/utils.js';

const JOKES = [
  'Why did the developer go broke? Because he used up all his cache.',
  'I would tell you a UDP joke, but you might not get it.',
  'There are two hard things in computing: cache invalidation, naming things, and off-by-one errors.',
  'My code does not have bugs, it has randomly generated features.',
  'Why do Java developers wear glasses? Because they do not C sharp.',
];

const QUOTES = [
  'Discipline beats motivation every single day.',
  'Small steps taken daily become large results.',
  'You do not need permission to start.',
  'Consistency is the quiet form of talent.',
  'Do the work when nobody is watching.',
];

const FACTS = [
  'Honey never spoils — edible jars have been found in ancient tombs.',
  'Octopuses have three hearts and blue blood.',
  'A day on Venus is longer than its year.',
  'Bananas are berries, but strawberries are not.',
  'The first computer bug was an actual moth.',
];

const DARES = [
  'Send the last photo in your gallery.',
  'Type your next message with your eyes closed.',
  'Voice note the alphabet backwards.',
  'Change your status to "I lost a dare".',
  'Send a compliment to the last person you texted.',
];

const TRUTHS = [
  'What is the last lie you told?',
  'Who in this group do you talk to the most?',
  'What is your most embarrassing search history topic?',
  'What is one thing you would never do again?',
  'What is the biggest risk you have taken?',
];

const COMPLIMENTS = [
  'You make this group better just by showing up.',
  'Your energy is genuinely contagious.',
  'You have a rare kind of focus.',
  'You explain things better than most teachers.',
  'You are the person people trust with the truth.',
];

const ROASTS = [
  'Your Wi-Fi has more personality than your messages.',
  'You type like autocorrect is still loading.',
  'You are the reason the group has a mute button.',
  'Your battery percentage matches your contribution: 3%.',
  'You bring a lot to the table — mostly crumbs.',
];

const PICKUPS = [
  'Are you a Wi-Fi signal? Because I feel a connection.',
  'Do you have a map? I keep getting lost in this chat.',
  'You must be a keyboard, because you are my type.',
  'Are you a charger? Because I need you to keep me going.',
];

const WYR = [
  'Would you rather never use social media again or never watch another movie?',
  'Would you rather always be 10 minutes late or always 20 minutes early?',
  'Would you rather have unlimited data or unlimited battery?',
  'Would you rather lose your phone or lose your wallet?',
];

const NHIE = [
  'Never have I ever stayed awake past 4am scrolling.',
  'Never have I ever sent a message to the wrong chat.',
  'Never have I ever pretended to be offline.',
  'Never have I ever forgotten someone’s name mid-conversation.',
];

const HOROSCOPE = [
  'A small decision today saves you a large problem tomorrow.',
  'Someone is quietly rooting for you. Keep going.',
  'Say less and listen more — the answer is already in the room.',
  'Your patience is about to pay off.',
  'A message you have been avoiding is worth sending.',
];

const EMOJI_MAP = {
  a: '🅰️', b: '🅱️', c: '🌊', d: '🎯', e: '📧', f: '🔥', g: '🎮', h: '🏠',
  i: 'ℹ️', j: '🧃', k: '🔑', l: '🦁', m: '🌙', n: '🎵', o: '⭕', p: '🍕',
  q: '👑', r: '🚀', s: '⭐', t: '🌴', u: '☂️', v: '🎻', w: '🌊', x: '❌',
  y: '💛', z: '⚡',
};

export default {
  category: 'FUN-CMD',
  commands: {
    joke: { description: 'Tell a joke', usage: 'joke', run: async ({ reply }) => reply(pick(JOKES)) },
    quote: { description: 'Send an inspiring quote', usage: 'quote', run: async ({ reply }) => reply(pick(QUOTES)) },
    fact: { description: 'Share a random fact', usage: 'fact', run: async ({ reply }) => reply(pick(FACTS)) },
    dare: { description: 'Give a dare', usage: 'dare', run: async ({ reply }) => reply(pick(DARES)) },
    truth: { description: 'Ask a truth question', usage: 'truth', run: async ({ reply }) => reply(pick(TRUTHS)) },
    '8ball': {
      description: 'Ask the magic 8 ball',
      usage: '8ball <question>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Ask a question first.');
        const answers = ['Yes.', 'No.', 'Maybe.', 'Definitely.', 'Not now.', 'Ask again later.', 'Very likely.'];
        reply(`🎱 ${pick(answers)}`);
      },
    },
    coinflip: {
      description: 'Flip a coin',
      usage: 'coinflip',
      run: async ({ reply }) => reply(`🪙 ${pick(['Heads', 'Tails'])}`),
    },
    dice: {
      description: 'Roll a six sided dice',
      usage: 'dice',
      run: async ({ reply }) => reply(`🎲 ${randInt(1, 6)}`),
    },
    roll: {
      description: 'Roll a dice with custom sides',
      usage: 'roll <sides>',
      run: async ({ reply, args }) => {
        const sides = Math.min(1000, Math.max(2, Number(args[0]) || 6));
        reply(`🎲 ${randInt(1, sides)} (1-${sides})`);
      },
    },
    rps: {
      description: 'Play rock paper scissors',
      usage: 'rps rock|paper|scissors',
      run: async ({ reply, args }) => {
        const mine = (args[0] || '').toLowerCase();
        if (!['rock', 'paper', 'scissors'].includes(mine)) return reply('Usage: rps rock|paper|scissors');
        const bot = pick(['rock', 'paper', 'scissors']);
        const win = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
        const result = mine === bot ? 'Draw.' : win[mine] === bot ? 'You win!' : 'I win.';
        reply(`You: ${mine}\nMe: ${bot}\n${result}`);
      },
    },
    ship: {
      description: 'Calculate a compatibility score',
      usage: 'ship <name1> and <name2>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: ship Alice and Bob');
        const score = randInt(10, 100);
        reply(`💘 ${query} → ${score}%`);
      },
    },
    rate: {
      description: 'Rate something out of 10',
      usage: 'rate <thing>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: rate <thing>');
        reply(`I rate ${query} ${randInt(1, 10)}/10.`);
      },
    },
    coolrate: {
      description: 'Rate how cool you are',
      usage: 'coolrate',
      run: async ({ reply }) => reply(`Coolness: ${randInt(1, 100)}%`),
    },
    compliment: {
      description: 'Send a compliment',
      usage: 'compliment',
      run: async ({ reply }) => reply(pick(COMPLIMENTS)),
    },
    roast: {
      description: 'Send a light roast',
      usage: 'roast',
      run: async ({ reply }) => reply(pick(ROASTS)),
    },
    pickup: {
      description: 'Send a pickup line',
      usage: 'pickup',
      run: async ({ reply }) => reply(pick(PICKUPS)),
    },
    wouldyourather: {
      description: 'Ask a would you rather question',
      usage: 'wouldyourather',
      aliases: ['wyr'],
      run: async ({ reply }) => reply(pick(WYR)),
    },
    neverhaveiever: {
      description: 'Play never have I ever',
      usage: 'neverhaveiever',
      aliases: ['nhie'],
      run: async ({ reply }) => reply(pick(NHIE)),
    },
    truthordare: {
      description: 'Pick truth or dare',
      usage: 'truthordare',
      aliases: ['tod'],
      run: async ({ reply }) => {
        const choice = pick(['truth', 'dare']);
        reply(choice === 'truth' ? `TRUTH: ${pick(TRUTHS)}` : `DARE: ${pick(DARES)}`);
      },
    },
    emojify: {
      description: 'Turn text into emoji letters',
      usage: 'emojify <text>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: emojify hello');
        reply(
          query
            .toLowerCase()
            .split('')
            .map((ch) => EMOJI_MAP[ch] || ch)
            .join(' '),
        );
      },
    },
    reverse: {
      description: 'Reverse a piece of text',
      usage: 'reverse <text>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: reverse hello');
        reply([...query].reverse().join(''));
      },
    },
    mock: {
      description: 'Mock text with alternating case',
      usage: 'mock <text>',
      run: async ({ reply, query }) => {
        if (!query) return reply('Usage: mock hello there');
        reply(
          [...query]
            .map((ch, i) => (i % 2 ? ch.toUpperCase() : ch.toLowerCase()))
            .join(''),
        );
      },
    },
    ascii: {
      description: 'Show the BLACK SHADOW ascii banner',
      usage: 'ascii',
      run: async ({ reply }) =>
        reply(
          [
            '  ██████╗ ██╗      █████╗  ██████╗██╗  ██╗',
            '  ██╔══██╗██║     ██╔══██╗██╔════╝██║ ██╔╝',
            '  ██████╔╝██║     ███████║██║     █████╔╝ ',
            '  ██╔══██╗██║     ██╔══██║██║     ██╔═██╗ ',
            '  ██████╔╝███████╗██║  ██║╚██████╗██║  ██╗',
            '  ╚═════╝ ╚══════╝╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝',
            '            S H A D O W',
          ].join('\n'),
        ),
    },
    horoscope: {
      description: 'Read today’s horoscope',
      usage: 'horoscope',
      run: async ({ reply }) => reply(pick(HOROSCOPE)),
    },
    lucky: {
      description: 'Show your lucky number',
      usage: 'lucky',
      run: async ({ reply }) => reply(`🍀 Lucky number: ${randInt(1, 99)}`),
    },
  },
};
