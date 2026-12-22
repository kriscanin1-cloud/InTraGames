/**
 * Which rooms are abandoned? Pure, so it can be tested and used by scripts/cleanup-rooms.mjs.
 *  - a lobby nobody joined: 2 hours
 *  - a finished game (by its rules, or lost by leaving or resigning: `forfeit`): 1 hour
 *  - a running game with no move: 24 hours
 *  - anything malformed (no createdAt): immediately
 *  - a room whose createdAt lies in the future (beyond clock skew): immediately. The rules cannot check client clocks,
 *    so a tampered client could otherwise write a far-future time and keep its room out of every sweep.
 *    A future updatedAt is ignored for the same reason (the room is then judged by createdAt).
 */
import { isValidGameId } from './security.js';

const HOUR = 60 * 60 * 1000;
export const LIMITS = { waiting: 2 * HOUR, finished: 1 * HOUR, idle: 24 * HOUR, skew: 24 * HOUR };

/** Top-level nodes of the very first versions (before rooms/<game>/<code>). No client can read or write them any more. */
export const LEGACY_ROOTS = ['mangala-rooms', 'toguz-rooms'];

// when the game was lost by leaving: the later of its (server) times, ignoring a future one like `updatedAt`
const forfeitedAt = (room, now = Infinity) => Math.max(0, ...Object.values(room.forfeit ?? {}).map((f) => (typeof f?.at === 'number' && f.at <= now ? f.at : 0)));

export function isStale(room, now, limits = LIMITS) {
  if (!room || typeof room.createdAt !== 'number' || !Number.isFinite(room.createdAt)) return true;
  if (room.createdAt > now + limits.skew) return true;
  const updatedAt = room.state?.updatedAt;
  const last = typeof updatedAt === 'number' && updatedAt <= now + limits.skew ? updatedAt : room.createdAt;
  if (!room.player1) return now - room.createdAt > limits.waiting;
  if (room.state?.gameOver || room.forfeit) return now - Math.max(last, forfeitedAt(room, now + limits.skew)) > limits.finished;
  return now - last > limits.idle;
}

/**
 * @param rooms the value of /rooms: { [game]: { [code]: room } } -> ['rooms/toguz/ABCD23', ...]
 * A child of /rooms that is not a game id is a room left over from an older layout (/rooms/<code>);
 * it is judged as a whole room and removed as one path.
 */
export function findStaleRooms(rooms, now = Date.now(), limits = LIMITS) {
  const out = [];
  for (const [game, byCode] of Object.entries(rooms || {})) {
    if (!isValidGameId(game)) {
      if (isStale(byCode, now, limits)) out.push(`rooms/${game}`);
      continue;
    }
    for (const [code, room] of Object.entries(byCode || {})) {
      if (isStale(room, now, limits)) out.push(`rooms/${game}/${code}`);
    }
  }
  return out;
}
