/** Tiny in-process state shared by the command handlers. */
const state = {
  socket: null,
  startedAt: Date.now(),
  commandCount: 0,
  settings: {
    mode: null,
    prefix: null,
    autoRead: null,
    autoTyping: null,
    autoStatusView: null,
  },
  warnings: new Map(),
  notes: new Map(),
  todos: new Map(),
  reminders: new Map(),
};

export function setSocket(sock) {
  state.socket = sock;
}

export function getSocket() {
  return state.socket;
}

export function uptimeSeconds() {
  return Math.floor((Date.now() - state.startedAt) / 1000);
}

export function bumpCommandCount() {
  state.commandCount += 1;
}

export function getSettings() {
  return state.settings;
}

export function setSetting(key, value) {
  state.settings[key] = value;
}

export default state;
