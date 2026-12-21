/**
 * User preferences in localStorage: language, player name, sound, and the running online room.
 * Storage can be missing or throw (private mode, blocked site data, previews), so every access is wrapped
 * and the app works without it. Values are validated on read: storage is user-editable input.
 */
import { sanitizeName } from './security.js';

export const SUPPORTED_LANGS = ['en', 'ru', 'de'];
const PREFIX = 'intragames:';

/** First supported language from the browser's preference list ("ru-RU" -> "ru"), else English. */
export function detectLang(languages) {
  for (const tag of languages || []) {
    const base = String(tag).toLowerCase().split('-')[0];
    if (SUPPORTED_LANGS.includes(base)) return base;
  }
  return 'en';
}

const SLUG = /^[a-z0-9-]{2,32}$/;
const MAX_SEEN = 200;
/** Stored list of game slugs: storage is user-editable input, so keep only well-formed, distinct slugs. */
const seenRules = (raw) => (Array.isArray(raw) ? [...new Set(raw.filter((x) => typeof x === 'string' && SLUG.test(x)))].slice(-MAX_SEEN) : []);

export function createPrefs(storage) {
  const read = (key) => {
    try { return storage ? JSON.parse(storage.getItem(PREFIX + key)) : null; } catch { return null; }
  };
  const write = (key, value) => {
    try {
      if (!storage) return;
      if (value === null || value === undefined) storage.removeItem(PREFIX + key);
      else storage.setItem(PREFIX + key, JSON.stringify(value));
    } catch { /* quota or blocked storage: ignore */ }
  };

  return {
    getLang(browserLanguages) {
      const saved = read('lang');
      return SUPPORTED_LANGS.includes(saved) ? saved : detectLang(browserLanguages);
    },
    setLang: (lang) => SUPPORTED_LANGS.includes(lang) && write('lang', lang),

    getName: () => sanitizeName(read('name')),
    setName: (name) => write('name', sanitizeName(name) || null),

    /** Computer player strength: 'easy' | 'medium' | 'hard' (medium until the person picks one). */
    getLevel: () => (['easy', 'medium', 'hard'].includes(read('level')) ? read('level') : 'medium'),
    setLevel: (level) => ['easy', 'medium', 'hard'].includes(level) && write('level', level),

    /** Colour theme: 'system' follows the device; 'light' / 'dark' when the person picked one. */
    getTheme: () => (['light', 'dark'].includes(read('theme')) ? read('theme') : 'system'),
    setTheme: (theme) => write('theme', theme === 'light' || theme === 'dark' ? theme : null),

    /** Raw access for modules that validate their own data (src/progress.js). */
    read,
    write,

    /** Two players at one screen: does the board turn to the player to move? On unless switched off. */
    getFollowTurn: () => read('followTurn') !== false,
    setFollowTurn: (on) => write('followTurn', Boolean(on)),

    /** Against the computer: say why it played each move (src/ai/explain.js). On unless switched off. */
    getExplain: () => read('explain') !== false,
    setExplain: (on) => write('explain', Boolean(on)),

    /** Games whose rules this person has already been shown once (the rules open by themselves on a game's first visit). */
    hasSeenRules: (slug) => seenRules(read('rulesSeen')).includes(slug),
    markRulesSeen(slug) {
      if (typeof slug !== 'string' || !SLUG.test(slug)) return;
      const seen = seenRules(read('rulesSeen'));
      if (!seen.includes(slug)) write('rulesSeen', [...seen, slug].slice(-MAX_SEEN));
    },

    getSound: () => read('sound') !== false, // on unless explicitly switched off
    setSound: (on) => write('sound', Boolean(on)),

    /** The online room this browser is seated in, so a reload or a dropped connection can resume it. */
    getSession(game) {
      const s = read('session:' + game);
      if (!(s && typeof s.code === 'string' && (s.seat === 0 || s.seat === 1))) return null;
      // games with chance keep this seat's fair-throw secret here (src/fair.js): 32 bytes as hex, or nothing
      return { code: s.code, seat: s.seat, ...(typeof s.secret === 'string' && /^[0-9a-f]{64}$/.test(s.secret) ? { secret: s.secret } : {}) };
    },
    setSession: (game, session) => write('session:' + game, session),
  };
}

function safeLocalStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export const prefs = createPrefs(safeLocalStorage());
