import { jidToNumber } from '../lib/utils.js';

const groupSettings = new Map();

function settingsFor(groupJid) {
  if (!groupSettings.has(groupJid)) {
    groupSettings.set(groupJid, {
      antilink: false,
      antispam: false,
      welcome: true,
      goodbye: true,
      welcomeText: 'Welcome to the group!',
      goodbyeText: 'Goodbye and good luck.',
    });
  }
  return groupSettings.get(groupJid);
}

function mentionList(participants) {
  return participants.map((p) => p.id);
}

export default {
  category: 'ADMIN-CMD',
  commands: {
    tagall: {
      description: 'Mention every member in the group',
      usage: 'tagall [message]',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, reply, query }) => {
        const meta = await sock.groupMetadata(from);
        const ids = mentionList(meta.participants);
        await sock.sendMessage(from, {
          text: `${query || 'Attention everyone'}\n\n${ids.map((id) => `@${jidToNumber(id)}`).join(' ')}`,
          mentions: ids,
        });
      },
    },
    hidetag: {
      description: 'Mention everyone without showing the list',
      usage: 'hidetag [message]',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, query }) => {
        const meta = await sock.groupMetadata(from);
        const ids = mentionList(meta.participants);
        await sock.sendMessage(from, { text: query || 'Attention everyone', mentions: ids });
      },
    },
    promote: {
      description: 'Make a member a group admin',
      usage: 'promote @member',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, msg, reply }) => {
        const target = msg.message?.extendedTextMessage?.contextInfo?.participant;
        if (!target) return reply('Reply to the member you want to promote.');
        await sock.groupParticipantsUpdate(from, [target], 'promote');
        reply('Member promoted to admin.');
      },
    },
    demote: {
      description: 'Remove admin rights from a member',
      usage: 'demote @member',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, msg, reply }) => {
        const target = msg.message?.extendedTextMessage?.contextInfo?.participant;
        if (!target) return reply('Reply to the admin you want to demote.');
        await sock.groupParticipantsUpdate(from, [target], 'demote');
        reply('Admin rights removed.');
      },
    },
    kick: {
      description: 'Remove a member from the group',
      usage: 'kick @member',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, msg, reply }) => {
        const target = msg.message?.extendedTextMessage?.contextInfo?.participant;
        if (!target) return reply('Reply to the member you want to remove.');
        await sock.groupParticipantsUpdate(from, [target], 'remove');
        reply('Member removed from the group.');
      },
    },
    add: {
      description: 'Add a number to the group',
      usage: 'add 254712345678',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, reply, args }) => {
        const number = String(args[0] || '').replace(/[^0-9]/g, '');
        if (!number) return reply('Usage: add 254712345678');
        await sock.groupParticipantsUpdate(from, [`${number}@s.whatsapp.net`], 'add');
        reply('Member added.');
      },
    },
    mute: {
      description: 'Only admins can send messages',
      usage: 'mute',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, reply }) => {
        await sock.groupSettingUpdate(from, 'announcement');
        reply('Group muted. Only admins can post.');
      },
    },
    unmute: {
      description: 'Let every member send messages',
      usage: 'unmute',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, reply }) => {
        await sock.groupSettingUpdate(from, 'not_announcement');
        reply('Group unmuted. Everyone can post.');
      },
    },
    antilink: {
      description: 'Toggle link blocking in this group',
      usage: 'antilink on|off',
      adminOnly: true,
      groupOnly: true,
      run: async ({ from, reply, args }) => {
        const s = settingsFor(from);
        s.antilink = args[0] !== 'off';
        reply(`Anti-link is now ${s.antilink ? 'on' : 'off'}.`);
      },
    },
    antispam: {
      description: 'Toggle spam detection in this group',
      usage: 'antispam on|off',
      adminOnly: true,
      groupOnly: true,
      run: async ({ from, reply, args }) => {
        const s = settingsFor(from);
        s.antispam = args[0] !== 'off';
        reply(`Anti-spam is now ${s.antispam ? 'on' : 'off'}.`);
      },
    },
    welcome: {
      description: 'Toggle welcome messages',
      usage: 'welcome on|off',
      adminOnly: true,
      groupOnly: true,
      run: async ({ from, reply, args }) => {
        const s = settingsFor(from);
        s.welcome = args[0] !== 'off';
        reply(`Welcome messages ${s.welcome ? 'enabled' : 'disabled'}.`);
      },
    },
    goodbye: {
      description: 'Toggle goodbye messages',
      usage: 'goodbye on|off',
      adminOnly: true,
      groupOnly: true,
      run: async ({ from, reply, args }) => {
        const s = settingsFor(from);
        s.goodbye = args[0] !== 'off';
        reply(`Goodbye messages ${s.goodbye ? 'enabled' : 'disabled'}.`);
      },
    },
    setwelcome: {
      description: 'Set the welcome message',
      usage: 'setwelcome <text>',
      adminOnly: true,
      groupOnly: true,
      run: async ({ from, reply, query }) => {
        if (!query) return reply('Usage: setwelcome Welcome to the group!');
        settingsFor(from).welcomeText = query;
        reply('Welcome message saved.');
      },
    },
    setgoodbye: {
      description: 'Set the goodbye message',
      usage: 'setgoodbye <text>',
      adminOnly: true,
      groupOnly: true,
      run: async ({ from, reply, query }) => {
        if (!query) return reply('Usage: setgoodbye See you soon!');
        settingsFor(from).goodbyeText = query;
        reply('Goodbye message saved.');
      },
    },
    groupinfo: {
      description: 'Show group details',
      usage: 'groupinfo',
      groupOnly: true,
      run: async ({ sock, from, reply }) => {
        const meta = await sock.groupMetadata(from);
        reply(
          [
            `Name: ${meta.subject}`,
            `Members: ${meta.participants.length}`,
            `Admins: ${meta.participants.filter((p) => p.admin).length}`,
            `Created: ${new Date(meta.creation * 1000).toDateString()}`,
            `Description: ${meta.desc || '—'}`,
          ].join('\n'),
        );
      },
    },
    groupname: {
      description: 'Rename the group',
      usage: 'groupname <new name>',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, reply, query }) => {
        if (!query) return reply('Usage: groupname New group name');
        await sock.groupUpdateSubject(from, query);
        reply('Group renamed.');
      },
    },
    groupdesc: {
      description: 'Change the group description',
      usage: 'groupdesc <text>',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, reply, query }) => {
        if (!query) return reply('Usage: groupdesc New description');
        await sock.groupUpdateDescription(from, query);
        reply('Group description updated.');
      },
    },
    lockgroup: {
      description: 'Lock group settings to admins only',
      usage: 'lockgroup',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, reply }) => {
        await sock.groupSettingUpdate(from, 'locked');
        reply('Group settings locked to admins.');
      },
    },
    unlockgroup: {
      description: 'Let members change group settings',
      usage: 'unlockgroup',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, reply }) => {
        await sock.groupSettingUpdate(from, 'unlocked');
        reply('Group settings unlocked.');
      },
    },
    resetlink: {
      description: 'Generate a fresh invite link',
      usage: 'resetlink',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, reply }) => {
        const code = await sock.groupRevokeInvite(from);
        reply(`New invite link:\nhttps://chat.whatsapp.com/${code}`);
      },
    },
    listadmins: {
      description: 'List the group admins',
      usage: 'listadmins',
      groupOnly: true,
      run: async ({ sock, from, reply }) => {
        const meta = await sock.groupMetadata(from);
        const admins = meta.participants.filter((p) => p.admin);
        reply(
          admins.length
            ? admins.map((p) => `@${jidToNumber(p.id)}`).join('\n')
            : 'This group has no admins.',
        );
      },
    },
    warn: {
      description: 'Record a warning for a member',
      usage: 'warn @member [reason]',
      adminOnly: true,
      groupOnly: true,
      run: async ({ sock, from, msg, reply, query }) => {
        const target = msg.message?.extendedTextMessage?.contextInfo?.participant;
        if (!target) return reply('Reply to the member you want to warn.');
        const meta = await sock.groupMetadata(from);
        const key = `${from}:${target}`;
        const count = (groupSettings.get(key) || 0) + 1;
        groupSettings.set(key, count);
        await sock.sendMessage(from, {
          text: `Warning ${count} for @${jidToNumber(target)}${query ? `\nReason: ${query}` : ''}`,
          mentions: [target],
        });
        if (count >= 3) {
          await sock.sendMessage(from, {
            text: `@${jidToNumber(target)} has reached 3 warnings. An admin will review this member.`,
            mentions: [target],
          });
        }
        void meta;
      },
    },
  },
};
