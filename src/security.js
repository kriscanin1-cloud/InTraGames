/**
 * Security helpers shared by the online layer.
 * Pure functions only, so they are unit-tested in security.test.js.
 */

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
/* so each client re-plays every move and rejects impossible states.   */
/* ------------------------------------------------------------------ */

const SYNC_KEYS = ['seq', 'lastMove', 'updatedAt'];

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
 * @param prev  previous synced state (with seq)
 * @param next  newly received synced state (with seq + lastMove)
 * @param applyMove  the game's pure applyMove(state, action) -> { newState, meta }
 * @returns {{ ok: true } | { ok: false, reason: string }}
 */
export function verifyRemoteMove(prev, next, applyMove) {
  if (!prev || !next) return { ok: false, reason: 'missing-state' };
  if (next.seq !== (prev.seq ?? 0) + 1) return { ok: false, reason: 'bad-sequence' };
  const move = next.lastMove;
  if (!move || typeof move.pit !== 'number' || move.by !== prev.currentPlayer) {
    return { ok: false, reason: 'wrong-player' };
  }
  let result;
  try {
    result = applyMove(canonicalState(prev), move.pit);
  } catch {
    return { ok: false, reason: 'illegal-move' };
  }
  if (result.meta?.illegal) return { ok: false, reason: 'illegal-move' };
  if (!same(canonicalState(result.newState), canonicalState(next))) {
    return { ok: false, reason: 'state-mismatch' };
  }
  return { ok: true };
}
