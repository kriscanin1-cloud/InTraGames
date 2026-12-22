/**
 * Security helpers shared by the online layer.
 * Pure functions only, so they are unit-tested in security.test.js.
 */
import { chanceProblem, isHex32, startHead, throwOutcome, verifyReveal } from './fair.js';
import { stampsOf } from './online/clock.js';
import { SERVER_TIME } from './online/serverTime.js';

// 32 symbols, no look-alikes (0/O, 1/I). 256 % 32 === 0, so random bytes map without modulo bias.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** New rooms get this many symbols. Longer codes from earlier versions are still accepted (see CODE_RE). */
export const ROOM_CODE_LENGTH = 4;
const ROOM_CODE_MAX = 6;
export const NAME_MAX = 20;

const CODE_RE = new RegExp(`^[${ALPHABET}]{${ROOM_CODE_LENGTH},${ROOM_CODE_MAX}}$`);
const GAME_RE = /^[a-z0-9-]{2,24}$/;

/** Cryptographically random room code (Math.random is predictable and must not be used for this). */
export function generateRoomCode() {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** Normalises user input to the code alphabet. Returns '' for anything that cannot be a code. */
export function normalizeRoomCode(raw) {
  const up = String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return CODE_RE.test(up) ? up : '';
}

export const isValidRoomCode = (c) => typeof c === 'string' && CODE_RE.test(c);
export const isValidGameId = (g) => typeof g === 'string' && GAME_RE.test(g);

/**
 * Builds a database path. Throws on anything that could escape the rooms/<game>/<code> namespace
 * (a code such as "../x" or "a/b" would otherwise address other parts of the database).
 */
export function roomPath(game, code) {
  if (!isValidGameId(game)) throw new Error('Invalid game id');
  if (!isValidRoomCode(code)) throw new Error('Invalid room code');
  return `rooms/${game}/${code}`;
}

/**
 * Player names come from other people and are rendered in our UI. React escapes HTML, but names can
 * still spoof the interface: bidi overrides flip text direction, zero-width and control characters
 * hide content, and very long names break layout.
 */
export function sanitizeName(raw, max = NAME_MAX) {
  const cleaned = String(raw ?? '')
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, '') // control + format (bidi, zero-width) characters
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(cleaned).slice(0, max).join('').trim();
}

/* ------------------------------------------------------------------ */
/* Peer verification: the database cannot run game rules (no backend), */
/* so each client re-plays the whole game and rejects impossible states. */
/* ------------------------------------------------------------------ */

// Sync data written next to the game state: not produced by the game's rules, so left out when states are compared.
const SYNC_KEYS = ['seq', 'lastMove', 'updatedAt', 'moves', 'stamps'];

/** The move number inside lastMove. Clients before the move log wrote it as `pit`. */
export const moveOf = (lastMove) => (typeof lastMove?.move === 'number' ? lastMove.move : lastMove?.pit);

/** Drops sync metadata and null/undefined values (Realtime Database deletes null keys). */
export function canonicalState(state) {
  const out = {};
  for (const [k, v] of Object.entries(state || {})) {
    if (SYNC_KEYS.includes(k) || v === null || v === undefined) continue;
    out[k] = v;
  }
  return out;
}

// Realtime Database returns keys in alphabetical order, our logic builds them in another one: compare without regard to key order.
const stable = (v) => {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])]));
  return v;
};
const same = (a, b) => JSON.stringify(stable(a)) === JSON.stringify(stable(b));

/**
 * The move log of a synced state: every move since the start, in order. The database drops an empty array, so a
 * fresh room has none. Returns null if the log is malformed (not a list of whole numbers in 0..99999, or longer than MAX_LOG).
 */
export const MAX_LOG = 5000; // longer than any game can last under its own draw rules; the same cap as a saved game

export function movesOf(state) {
  const raw = state?.moves;
  if (raw === undefined || raw === null) return [];
  // count before sorting or checking anything: a huge log from a tampered client must not freeze this one
  const size = Array.isArray(raw) ? raw.length : (raw && typeof raw === 'object' ? Object.keys(raw).length : -1);
  if (size < 0 || size > MAX_LOG) return null;
  const list = Array.isArray(raw) ? raw : Object.keys(raw).sort((x, y) => x - y).map((k) => raw[k]);
  if (!list || !list.every((m) => Number.isInteger(m) && m >= 0 && m < 100000)) return null;
  return list;
}

/**
 * Checks a state received from the other player by re-playing its move log from the start of the game.
 * Every client does this for every state it receives (when joining, after a reload, after a reconnect that skipped
 * several moves), so a tampered client can neither invent a position nor rig the starting board.
 *
 * A game with chance in it (`rules.chance`, see src/fair.js) has throws in its log. A throw is only accepted if it is
 * the one that the commitments and reveals of ALL seats give; `fair` carries them:
 *   { game, code, anchors: [hex, hex], reveals: { [logPosition]: [hex | null, hex | null] } }
 * Once it has moves, such a game without valid, distinct commitments is refused outright.
 *
 * @param next    the synced state as it came from the backend
 * @param rules   { initialState, applyMove, chance? } of the game
 * @param known   the result of the previous successful check ({ moves, state, metas, heads, anchors }); when the new log
 *                extends the old one (and the commitments are the same) only the new moves are re-played
 * @param fair    commitments and reveals of the room (only read for a game with `rules.chance`)
 * @param clock   { start } of a game with chess clocks (src/online/clock.js): once it has moves, the state must carry one
 *                server time per move, never going back and none before `start`. Not checked when null (local games, old tests).
 * @returns {{ ok: true, verified: { moves, state, metas, heads, anchors, throws, stamps } } | { ok: false, reason: string }}
 *          metas[i] is applyMove's meta for move i (who moved, captures, ...): the history of the game
 */
export function verifySyncedState(next, rules, known = null, fair = null, clock = null) {
  const { initialState, applyMove, chance } = rules;
  if (!next || typeof next !== 'object') return { ok: false, reason: 'missing-state' };
  const moves = movesOf(next);
  if (!moves) return { ok: false, reason: 'bad-log' };
  if (next.seq !== moves.length) return { ok: false, reason: 'bad-sequence' };
  let stamps = null;
  if (clock) {
    stamps = stampsOf(next, moves.length, clock.start);
    if (!stamps) return { ok: false, reason: 'bad-clock' };
  }

  let anchors = null;
  if (chance && moves.length > 0) {
    anchors = fair?.anchors;
    // one commitment per seat, all well formed, no two the same (a copied commitment would make the copier's reveal
    // a copy of the other's)
    if (!Array.isArray(anchors) || anchors.length < 2 || !anchors.every(isHex32) || new Set(anchors).size !== anchors.length) {
      return { ok: false, reason: 'missing-commitment' };
    }
  }

  const sameAnchors = !anchors || (known?.anchors && known.anchors.length === anchors.length && known.anchors.every((a, i) => a === anchors[i]));
  const extends_ = known && sameAnchors && known.moves.length <= moves.length && known.moves.every((m, i) => m === moves[i]);
  let state = extends_ ? known.state : canonicalState(initialState());
  const metas = extends_ ? [...known.metas] : [];
  const throws = extends_ && known.throws ? [...known.throws] : []; // log positions that are throws (they are charged to two clocks)
  let heads = anchors ? (extends_ && known.heads ? [...known.heads] : anchors.map(startHead)) : null;
  for (let i = metas.length; i < moves.length; i++) {
    if (chance) {
      const ch = chance(state);
      if (ch) {
        if (chanceProblem(ch)) return { ok: false, reason: 'illegal-move' };
        const shown = [];
        const newHeads = [];
        for (let s = 0; s < anchors.length; s++) {
          const reveal = fair?.reveals?.[i]?.[s];
          const head = verifyReveal(heads[s], i, reveal);
          if (!head) return { ok: false, reason: 'bad-reveal' };
          shown.push(reveal);
          newHeads.push(head);
        }
        const outcome = throwOutcome({ game: fair.game, code: fair.code, index: i, reveals: shown }, ch.weights);
        if (moves[i] !== ch.base + outcome) return { ok: false, reason: 'unfair-throw' };
        heads = newHeads;
        throws.push(i);
      }
    }
    let result;
    try { result = applyMove(state, moves[i]); } catch { return { ok: false, reason: 'illegal-move' }; }
    if (!result || result.meta?.illegal) return { ok: false, reason: 'illegal-move' };
    state = canonicalState(result.newState);
    metas.push(result.meta);
  }
  if (!same(state, canonicalState(next))) return { ok: false, reason: 'state-mismatch' };

  if (moves.length > 0) {
    const last = next.lastMove;
    if (!last || moveOf(last) !== moves.at(-1) || last.by !== metas.at(-1)?.player) return { ok: false, reason: 'wrong-player' };
  }
  return { ok: true, verified: { moves, state, metas, heads, anchors, throws, stamps } };
}

/**
 * The state to write after `move`: the new game state plus the sync data (seq, the grown log, who moved).
 * A game with chess clocks passes `stamps` (the server times of the moves so far, as the room has them): the new move gets the
 * placeholder SERVER_TIME, which the backend replaces with ITS time (the rules refuse anything else), and so does `updatedAt`.
 */
export function syncedAfter(verified, move, { applyMove }, now = Date.now(), stamps = null) {
  const { newState, meta } = applyMove(verified.state, move);
  if (meta?.illegal) return null;
  const moves = [...verified.moves, move];
  const out = { ...newState, seq: moves.length, moves, lastMove: { by: meta.player, move }, updatedAt: stamps ? SERVER_TIME : now };
  if (stamps) out.stamps = [...stamps, SERVER_TIME];
  return out;
}

/**
 * What Realtime Database does to JSON, so tests can reproduce it:
 *  - null / undefined values disappear, empty arrays and objects disappear;
 *  - an array with a hole becomes an object, and an object with keys 0..n (mostly dense) comes back as an array with nulls;
 *  - keys come back sorted.
 * A game state must survive this unchanged (apart from top-level nulls, which canonicalState drops on both sides).
 */
export function firebaseNormalize(value) {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    const obj = {};
    value.forEach((v, i) => { const n = firebaseNormalize(v); if (n !== undefined) obj[i] = n; });
    return firebaseNormalize(obj);
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value).sort();
    const out = {};
    for (const k of keys) {
      const n = firebaseNormalize(value[k]);
      if (n !== undefined) out[k] = n;
    }
    const present = Object.keys(out);
    if (present.length === 0) return undefined;
    const ints = present.every((k) => /^(0|[1-9]\d*)$/.test(k));
    if (ints) {
      const max = Math.max(...present.map(Number));
      if (max < 2 * present.length) return Array.from({ length: max + 1 }, (_, i) => (out[i] === undefined ? null : out[i]));
    }
    return out;
  }
  return value;
}

/**
 * Paths inside a state that Realtime Database would damage. Empty cells must be 0 (or '' / false), never null,
 * and a container must never be empty. Top-level null/undefined is allowed (canonicalState drops it).
 */
export function findStateHazards(state) {
  const out = [];
  const walk = (v, path, top) => {
    if (v === null || v === undefined) { if (!top) out.push(`${path}: ${v}`); return; }
    if (typeof v === 'number' && !Number.isFinite(v)) { out.push(`${path}: ${v}`); return; }
    if (typeof v === 'function') { out.push(`${path}: function`); return; }
    if (Array.isArray(v)) {
      if (v.length === 0) out.push(`${path}: empty array`);
      v.forEach((x, i) => walk(x, `${path}[${i}]`, false));
    } else if (typeof v === 'object') {
      const keys = Object.keys(v);
      if (keys.length === 0 && !top) out.push(`${path}: empty object`);
      keys.forEach((k) => walk(v[k], path ? `${path}.${k}` : k, top && path === ''));
    }
  };
  walk(state, '', true);
  return out;
}
