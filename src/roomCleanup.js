/**
 * Which rooms are abandoned? Pure, so it can be tested and used by scripts/cleanup-rooms.mjs.
 *  - a lobby nobody joined: 2 hours
 *  - a finished game: 1 hour
 *  - a running game with no move: 24 hours
 *  - anything malformed (no createdAt): immediately
 */
import { isValidGameId } from './security.js';

const HOUR = 60 * 60 * 1000;
export const LIMITS = { waiting: 2 * HOUR, finished: 1 * HOUR, idle: 24 * HOUR };

export function isStale(room, now, limits = LIMITS) {
  if (!room || typeof room.createdAt !== 'number') return true;
  const last = typeof room.state?.updatedAt === 'number' ? room.state.updatedAt : room.createdAt;
  if (!room.player1) return now - room.createdAt > limits.waiting;
  if (room.state?.gameOver) return now - last > limits.finished;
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
