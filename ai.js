import { aiComplete, NOT_CONFIGURED } from '../lib/utils.js';

const ask = (system, usage) => async ({ reply, query }) => {
  if (!query) return reply(`Usage: ${usage}`);
  const answer = await aiComplete(query, system);
  reply(answer || NOT_CONFIGURED);
};

export default {
  category: 'AI-CMD',
  commands: {
    ai: {
      description: 'Ask the AI assistant anything',
      usage: 'ai <question>',
      aliases: ['gpt', 'chat'],
      run: ask('You are BLACK SHADOW, a concise and helpful WhatsApp assistant.', 'ai <question>'),
    },
    ask: {
      description: 'Ask a direct question',
      usage: 'ask <question>',
      run: ask('Answer the question directly in two or three sentences.', 'ask <question>'),
    },
    summarize: {
      description: 'Summarise a block of text',
      usage: 'summarize <text>',
      aliases: ['tldr'],
      run: ask('Summarise the text in five short bullet points.', 'summarize <text>'),
    },
    translate: {
      description: 'Translate text to another language',
      usage: 'translate <language> | <text>',
      run: async ({ reply, query }) => {
        const [target, ...rest] = query.split('|');
        if (!target || !rest.length) return reply('Usage: translate Swahili | Hello there');
        const answer = await aiComplete(
          `Translate into ${target.trim()}:\n\n${rest.join('|').trim()}`,
          'You are a professional translator. Return only the translation.',
        );
        reply(answer || NOT_CONFIGURED);
      },
    },
    explain: {
      description: 'Explain a topic simply',
      usage: 'explain <topic>',
      run: ask('Explain the topic for a beginner in under 150 words.', 'explain <topic>'),
    },
    code: {
      description: 'Generate or fix code',
      usage: 'code <request>',
      run: ask(
        'You are a senior engineer. Reply with working code and a short explanation.',
        'code <request>',
      ),
    },
    poem: {
      description: 'Write a short poem',
      usage: 'poem <topic>',
      run: ask('Write a four line poem about the topic.', 'poem <topic>'),
    },
    story: {
      description: 'Write a short story',
      usage: 'story <topic>',
      run: ask('Write a short story of about 150 words.', 'story <topic>'),
    },
    caption: {
      description: 'Write a social media caption',
      usage: 'caption <topic>',
      run: ask('Write one catchy social media caption with two hashtags.', 'caption <topic>'),
    },
    rewrite: {
      description: 'Rewrite text more clearly',
      usage: 'rewrite <text>',
      run: ask('Rewrite the text so it is clearer and shorter.', 'rewrite <text>'),
    },
    sentiment: {
      description: 'Detect the sentiment of a message',
      usage: 'sentiment <text>',
      run: ask(
        'Classify the sentiment as positive, neutral or negative and explain in one line.',
        'sentiment <text>',
      ),
    },
    define: {
      description: 'Define a word or phrase',
      usage: 'define <word>',
      run: ask('Give a dictionary style definition with one example sentence.', 'define <word>'),
    },
  },
};
