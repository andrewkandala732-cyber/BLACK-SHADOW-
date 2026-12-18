import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import config from '../config.js';
import { attachMessageHandler, handleMessage } from './handler.js';
import { setSetting } from './store.js';

function makeSocket(userId) {
  const sent = [];
  return {
    user: { id: userId },
    sent,
    async sendMessage(chat, message) {
      sent.push({ chat, message });
    },
  };
}

function makeMessage(chat, text, fromMe = false) {
  return {
    key: { remoteJid: chat, fromMe, id: `${chat}:${text}` },
    messageTimestamp: Math.floor(Date.now() / 1000),
    message: { conversation: text },
  };
}

test('linked WhatsApp account is treated as owner in its self chat', async () => {
  const ownJid = '254700000001@s.whatsapp.net';
  const sock = makeSocket(ownJid);
  setSetting('mode', 'public');

  await handleMessage(sock, makeMessage(ownJid, `${config.prefix}mode private`, true));

  assert.match(sock.sent[0].message.text, /Mode set to private/);
  setSetting('mode', 'public');
});

test('handles and deduplicates linked-device commands delivered as notify and append', async () => {
  const ownJid = '254700000001@s.whatsapp.net';
  const sent = [];
  const sock = {
    user: { id: ownJid },
    ev: new EventEmitter(),
    async sendMessage(chat, message) {
      sent.push({ chat, message });
    },
  };
  setSetting('mode', 'public');
  attachMessageHandler(sock);
  const command = makeMessage(ownJid, `${config.prefix}menu`, true);
  for (const type of ['notify', 'append']) {
    sock.ev.emit('messages.upsert', { type, messages: [command] });
    await new Promise((resolve) => setImmediate(resolve));
  }

  assert.match(sent[0].message.text, /Commands:/);
  assert.equal(sent.length, 1);
});

test('allows an owner command sent from a linked device when WhatsApp uses a different chat JID', async () => {
  const ownJid = '254700000001@s.whatsapp.net';
  const sock = makeSocket(ownJid);
  setSetting('mode', 'private');

  await handleMessage(
    sock,
    makeMessage('123456789@lid', `${config.prefix}mode public`, true),
  );

  assert.match(sock.sent[0].message.text, /Mode set to public/);
  setSetting('mode', 'public');
});

test('self-chat is recognized as owner even if WhatsApp omits fromMe', async () => {
  const ownJid = '254700000001@s.whatsapp.net';
  const sock = makeSocket(ownJid);
  setSetting('mode', 'private');

  await handleMessage(sock, makeMessage(ownJid, `${config.prefix}mode public`));

  assert.match(sock.sent[0].message.text, /Mode set to public/);
  setSetting('mode', 'public');
});

test('public mode allows regular commands from other numbers', async () => {
  const sock = makeSocket('254700000001@s.whatsapp.net');
  setSetting('mode', 'public');

  await handleMessage(
    sock,
    makeMessage('254700000002@s.whatsapp.net', `${config.prefix}menu`),
  );

  assert.match(sock.sent[0].message.text, /Commands:/);
});

test('public mode does not allow owner-only commands from other numbers', async () => {
  const sock = makeSocket('254700000001@s.whatsapp.net');
  setSetting('mode', 'public');

  await handleMessage(
    sock,
    makeMessage('254700000002@s.whatsapp.net', `${config.prefix}setprefix !`),
  );

  assert.match(sock.sent[0].message.text, /restricted to the bot owner/);
});
