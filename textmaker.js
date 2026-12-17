const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = LOWER.toUpperCase();
const DIGITS = '0123456789';

function mapRange(text, upperBase, lowerBase, digitBase, exceptions = {}) {
  return [...String(text)]
    .map((ch) => {
      if (exceptions[ch]) return exceptions[ch];
      const u = UPPER.indexOf(ch);
      if (u >= 0) return String.fromCodePoint(upperBase + u);
      const l = LOWER.indexOf(ch);
      if (l >= 0) return String.fromCodePoint(lowerBase + l);
      const d = DIGITS.indexOf(ch);
      if (d >= 0 && digitBase) return String.fromCodePoint(digitBase + d);
      return ch;
    })
    .join('');
}

const SCRIPT_EXCEPTIONS = {
  B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ',
  e: 'ℯ', g: 'ℊ', o: 'ℴ',
};
const DOUBLE_EXCEPTIONS = { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' };

const SMALL_CAPS = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
  k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ',
  u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

const BUBBLE = 'ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ';
const BUBBLE_UP = 'ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ';
const SQUARE = '🄰🄱🄲🄳🄴🄵🄶🄷🄸🄹🄺🄻🄼🄽🄾🄿🅀🅁🅂🅃🅄🅅🅆🅇🅈🅉';
const DARK = '🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉';

const FLIP = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ',
  k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ',
  u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: 'ᗺ', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: '⅁', H: 'H', I: 'I', J: 'ſ',
  K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ', S: 'S', T: '⊥',
  U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '.': '˙', ',': "'", '?': '¿', '!': '¡', "'": ',', '"': '„',
};

const MIRROR = { a: 'ɒ', b: 'd', c: 'ɔ', d: 'b', e: 'ɘ', f: 'ꟻ', g: 'ǫ', h: 'ʜ', i: 'i', j: 'ꞁ', k: 'ʞ', l: 'l', m: 'm', n: 'n', o: 'o', p: 'q', q: 'p', r: 'ɿ', s: 'ꙅ', t: 'ƚ', u: 'u', v: 'v', w: 'w', x: 'x', y: 'y', z: 'ƹ' };

const LEET = { a: '4', b: '8', c: '(', e: '3', g: '6', i: '1', l: '1', o: '0', s: '5', t: '7', z: '2' };

const MORSE = {
  a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....',
  i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.',
  q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-',
  y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
  5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
};

const ZALGO_MARKS = ['\u0300', '\u0301', '\u0302', '\u0303', '\u0308', '\u030A', '\u0327', '\u0331', '\u0332', '\u0335'];

function zalgo(text, intensity = 3) {
  return [...String(text)]
    .map((ch) => {
      if (ch === ' ') return ch;
      let out = ch;
      for (let i = 0; i < intensity; i += 1) {
        out += ZALGO_MARKS[Math.floor(Math.random() * ZALGO_MARKS.length)];
      }
      return out;
    })
    .join('');
}

function mapChars(text, lowerMap, upperMap) {
  return [...String(text)]
    .map((ch) => {
      const l = LOWER.indexOf(ch);
      if (l >= 0) return [...lowerMap][l];
      const u = UPPER.indexOf(ch);
      if (u >= 0) return [...upperMap][u];
      return ch;
    })
    .join('');
}

const transform = (fn, usage) => async ({ reply, query }) => {
  if (!query) return reply(`Usage: ${usage}`);
  reply(fn(query));
};

export default {
  category: 'TEXTMAKER-CMD',
  commands: {
    fancy: {
      description: 'Convert text to bold unicode',
      usage: 'fancy <text>',
      run: transform((t) => mapRange(t, 0x1d400, 0x1d41a, 0x1d7ce), 'fancy hello'),
    },
    bold: {
      description: 'Make text bold',
      usage: 'bold <text>',
      run: transform((t) => mapRange(t, 0x1d400, 0x1d41a, 0x1d7ce), 'bold hello'),
    },
    italic: {
      description: 'Make text italic',
      usage: 'italic <text>',
      run: transform((t) => mapRange(t, 0x1d434, 0x1d44e, null, { h: 'ℎ' }), 'italic hello'),
    },
    strikethrough: {
      description: 'Strike through text',
      usage: 'strikethrough <text>',
      run: transform((t) => [...t].map((c) => `${c}\u0336`).join(''), 'strikethrough hello'),
    },
    underline: {
      description: 'Underline text',
      usage: 'underline <text>',
      run: transform((t) => [...t].map((c) => `${c}\u0332`).join(''), 'underline hello'),
    },
    monospace: {
      description: 'Convert text to monospace',
      usage: 'monospace <text>',
      run: transform((t) => mapRange(t, 0x1d670, 0x1d68a, 0x1d7f6), 'monospace hello'),
    },
    smallcaps: {
      description: 'Convert text to small caps',
      usage: 'smallcaps <text>',
      run: transform((t) => [...t.toLowerCase()].map((c) => SMALL_CAPS[c] || c).join(''), 'smallcaps hello'),
    },
    bubble: {
      description: 'Convert text to bubble letters',
      usage: 'bubble <text>',
      run: transform((t) => mapChars(t, BUBBLE, BUBBLE_UP), 'bubble hello'),
    },
    square: {
      description: 'Convert text to square letters',
      usage: 'square <text>',
      run: transform((t) => mapChars(t, SQUARE, SQUARE), 'square hello'),
    },
    circle: {
      description: 'Convert text to dark circles',
      usage: 'circle <text>',
      run: transform((t) => mapChars(t, DARK, DARK), 'circle hello'),
    },
    dark: {
      description: 'Convert text to dark squares',
      usage: 'dark <text>',
      run: transform((t) => mapChars(t, DARK, DARK), 'dark hello'),
    },
    wide: {
      description: 'Convert text to full width',
      usage: 'wide <text>',
      run: transform(
        (t) => [...t].map((c) => (c === ' ' ? '　' : String.fromCharCode(c.charCodeAt(0) + 0xfee0))).join(''),
        'wide hello',
      ),
    },
    cursive: {
      description: 'Convert text to cursive script',
      usage: 'cursive <text>',
      run: transform((t) => mapRange(t, 0x1d49c, 0x1d4b6, null, SCRIPT_EXCEPTIONS), 'cursive hello'),
    },
    double: {
      description: 'Convert text to double struck',
      usage: 'double <text>',
      run: transform((t) => mapRange(t, 0x1d538, 0x1d552, 0x1d7d8, DOUBLE_EXCEPTIONS), 'double hello'),
    },
    inverted: {
      description: 'Flip text upside down',
      usage: 'inverted <text>',
      run: transform((t) => [...t].reverse().map((c) => FLIP[c] || c).join(''), 'inverted hello'),
    },
    mirror: {
      description: 'Mirror text',
      usage: 'mirror <text>',
      run: transform((t) => [...t].reverse().map((c) => MIRROR[c] || c).join(''), 'mirror hello'),
    },
    zalgo: {
      description: 'Add glitch marks to text',
      usage: 'zalgo <text>',
      run: transform((t) => zalgo(t, 3), 'zalgo hello'),
    },
    glitch: {
      description: 'Add heavy glitch marks to text',
      usage: 'glitch <text>',
      run: transform((t) => zalgo(t, 6), 'glitch hello'),
    },
    vaporwave: {
      description: 'Convert text to vaporwave style',
      usage: 'vaporwave <text>',
      run: transform(
        (t) =>
          [...t]
            .map((c) => (c === ' ' ? '　' : String.fromCharCode(c.charCodeAt(0) + 0xfee0)))
            .join(''),
        'vaporwave hello',
      ),
    },
    leetspeak: {
      description: 'Convert text to leetspeak',
      usage: 'leetspeak <text>',
      run: transform((t) => [...t.toLowerCase()].map((c) => LEET[c] || c).join(''), 'leetspeak hello'),
    },
    morse: {
      description: 'Convert text to morse code',
      usage: 'morse <text>',
      run: transform(
        (t) =>
          [...t.toLowerCase()]
            .map((c) => (c === ' ' ? '/' : MORSE[c] || ''))
            .filter(Boolean)
            .join(' '),
        'morse hello',
      ),
    },
    binary: {
      description: 'Convert text to binary',
      usage: 'binary <text>',
      run: transform(
        (t) => [...t].map((c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' '),
        'binary hello',
      ),
    },
    hex: {
      description: 'Convert text to hexadecimal',
      usage: 'hex <text>',
      run: transform(
        (t) => [...t].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join(' '),
        'hex hello',
      ),
    },
    base64: {
      description: 'Encode text as base64',
      usage: 'base64 <text>',
      run: transform((t) => Buffer.from(t, 'utf8').toString('base64'), 'base64 hello'),
    },
    'reverse-text': {
      description: 'Reverse a piece of text',
      usage: 'reverse-text <text>',
      run: transform((t) => [...t].reverse().join(''), 'reverse-text hello'),
    },
  },
};
