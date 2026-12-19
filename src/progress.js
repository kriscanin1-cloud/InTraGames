/**
 * The player's progress on this device: the one game in progress and the statistics. Pure functions plus a small
 * store in localStorage (through prefs), so the pages and the game shell share one source of truth.
 *
 * Current game (only one at a time):
 *   local:  { slug, mode: 'ai' | 'pvp', level, side, names: [a, b], moves: [..], startedAt, updatedAt }
 *           side: the player's seat against the computer (0 unless the game's sides differ and they chose the other)
 *           the position is rebuilt by re-playing `moves` with the game's rules, so nothing but numbers is stored
 *   online: { slug, mode: 'online', prefix, code, seat, startedAt, updatedAt }
 *
 * Statistics, per game slug:
 *   { ai: { w, l, d, u, best }, online: { w, l, d, u }, pvp: { n } }
 *   w/l/d = won/lost/drawn, u = left unfinished, best = the strongest computer level beaten ('easy'|'medium'|'hard'|null).
 *   Games of two people at one screen only count as played (n): whose win would it be?
 */
import { prefs } from './prefs.js';

export const MODES = ['ai', 'pvp', 'online'];
export const LEVELS = ['easy', 'medium', 'hard'];
const SLUG = /^[a-z0-9-]{2,32}$/;
const nat = (v) => (Number.isInteger(v) && v >= 0 && v < 1e7 ? v : 0);

/* ---------------- statistics ---------------- */

export const emptyEntry = () => ({ ai: { w: 0, l: 0, d: 0, u: 0, best: null }, online: { w: 0, l: 0, d: 0, u: 0 }, pvp: { n: 0 } });

/** Stored statistics are user-editable input: keep only well-formed numbers. */
export function cleanStats(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [slug, e] of Object.entries(raw)) {
    if (!SLUG.test(slug) || !e || typeof e !== 'object') continue;
    const x = emptyEntry();
    for (const k of ['w', 'l', 'd', 'u']) { x.ai[k] = nat(e.ai?.[k]); x.online[k] = nat(e.online?.[k]); }
    x.ai.best = LEVELS.includes(e.ai?.best) ? e.ai.best : null;
    x.pvp.n = nat(e.pvp?.n);
    out[slug] = x;
  }
  return out;
}

/**
 * Adds one finished (or abandoned) game. result: 'win' | 'loss' | 'draw' | 'unfinished' (seen from this device's player).
 * Two-player games add only to pvp.n, and only when finished.
 */
export function addResult(stats, { slug, mode, result, level = null }) {
  if (!SLUG.test(slug) || !MODES.includes(mode)) return stats;
  const next = { ...stats, [slug]: cleanStats({ [slug]: stats[slug] ?? emptyEntry() })[slug] };
  const e = next[slug];
  if (mode === 'pvp') {
    if (result !== 'unfinished') e.pvp.n++;
    return next;
  }
  const key = { win: 'w', loss: 'l', draw: 'd', unfinished: 'u' }[result];
  if (!key) return stats;
  e[mode][key]++;
  if (mode === 'ai' && result === 'win' && LEVELS.includes(level)) {
    if (!e.ai.best || LEVELS.indexOf(level) > LEVELS.indexOf(e.ai.best)) e.ai.best = level;
  }
  return next;
}

/** Totals for the statistics page. filter: 'all' | 'ai' | 'online'. */
export function totals(stats, filter = 'all') {
  const modes = filter === 'all' ? ['ai', 'online'] : [filter];
  const t = { w: 0, l: 0, d: 0, u: 0, pvp: 0 };
  for (const e of Object.values(stats)) {
    for (const m of modes) for (const k of ['w', 'l', 'd', 'u']) t[k] += e[m][k];
    t.pvp += e.pvp.n;
  }
  return t;
}

/* ---------------- the current game ---------------- */

/** Stored current game, validated. Returns null for anything malformed. */
export function cleanCurrentGame(raw) {
  if (!raw || typeof raw !== 'object' || !SLUG.test(raw.slug) || !MODES.includes(raw.mode)) return null;
  const startedAt = nat(raw.startedAt) || Date.now();
  const updatedAt = nat(raw.updatedAt) || startedAt;
  if (raw.mode === 'online') {
    if (typeof raw.code !== 'string' || !/^[A-Z0-9]{4,6}$/.test(raw.code) || !(raw.seat === 0 || raw.seat === 1) || !SLUG.test(raw.prefix ?? '')) return null;
    return { slug: raw.slug, mode: 'online', prefix: raw.prefix, code: raw.code, seat: raw.seat, startedAt, updatedAt };
  }
  const moves = Array.isArray(raw.moves) && raw.moves.length <= 5000 && raw.moves.every((m) => Number.isInteger(m) && m >= 0 && m < 100000) ? raw.moves : null;
  if (!moves) return null;
  const names = Array.isArray(raw.names) && raw.names.length === 2 ? raw.names.map((n) => String(n ?? '').slice(0, 40)) : ['', ''];
  return { slug: raw.slug, mode: raw.mode, level: LEVELS.includes(raw.level) ? raw.level : 'medium', side: raw.side === 1 ? 1 : 0, names, moves, startedAt, updatedAt };
}

/** Re-plays a move list from the start. Returns { state, metas } or null if any move is not legal. */
export function replay(logic, moves) {
  let state = logic.initialState();
  const metas = [];
  for (const m of moves) {
    const r = logic.applyMove(state, m);
    if (r.meta?.illegal) return null;
    state = r.newState;
    metas.push(r.meta);
  }
  return { state, metas };
}

/* ---------------- the store ---------------- */

const EVENT = 'intragames:progress';
const notify = () => { try { window.dispatchEvent(new Event(EVENT)); } catch { /* no window (tests) */ } };

export const progress = {
  currentGame: () => cleanCurrentGame(prefs.read('current')),
  setCurrentGame(game) { prefs.write('current', game ? cleanCurrentGame({ ...game, updatedAt: Date.now() }) : null); notify(); },
  stats: () => cleanStats(prefs.read('stats')),
  record(result) { prefs.write('stats', addResult(this.stats(), result)); notify(); },
  /** Calls fn whenever the current game or the statistics change (also from another tab). Returns unsubscribe. */
  subscribe(fn) {
    const onStorage = (e) => { if (!e.key || e.key.startsWith('intragames:')) fn(); };
    window.addEventListener(EVENT, fn);
    window.addEventListener('storage', onStorage);
    return () => { window.removeEventListener(EVENT, fn); window.removeEventListener('storage', onStorage); };
  },
};
