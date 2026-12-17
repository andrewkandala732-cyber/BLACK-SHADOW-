import general from './general.js';
import ai from './ai.js';
import admin from './admin.js';
import owner from './owner.js';
import fun from './fun.js';
import download from './download.js';
import utility from './utility.js';
import anime from './anime.js';
import textmaker from './textmaker.js';
import tools from './tools.js';

const modules = [general, ai, admin, owner, fun, download, utility, anime, textmaker, tools];

export const categoryOrder = modules.map((mod) => mod.category);

/** Canonical command registry — one entry per command, aliases resolved separately. */
export const registry = {};
const aliasMap = {};

for (const mod of modules) {
  for (const [name, cmd] of Object.entries(mod.commands)) {
    registry[name] = { ...cmd, name, category: mod.category };
    for (const alias of cmd.aliases || []) {
      aliasMap[alias] = name;
    }
  }
}

export function resolve(name) {
  const key = String(name || '').toLowerCase();
  return registry[key] || registry[aliasMap[key]] || null;
}

export const commandCount = Object.keys(registry).length;
