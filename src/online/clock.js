/**
 * Chess clocks and the "return within two minutes" rule for online games. Pure, so it is tested in node (clock.test.js).
 *
 * There is no game server, so nothing here trusts a client's clock:
 *  - every move carries `state.stamps[i]`, the time of the DATABASE SERVER when move i was written (the rules demand
 *    `=== now` for a new stamp and forbid changing an old one); the game starts at `players[1].joinedAt` (also server time);
 *  - at a throw (games with dice or sticks) the player who has to show a value first stamps it too (`fair/<i>/a<seat>`),
 *    so a player who stalls cannot burn the thrower's time;
 *  - each side derives the same clocks from the same data, and judges the same winner: a client that lies about its own
 *    clock only changes what is on its own screen. The database cannot stop a move that comes too late (a rule cannot add
 *    up a log), so the honest clients end the game: a move stamped after the mover's time ran out counts as a loss on time.
 *
 * Time per player (a clock of its own for each side, the sum of the turns): the longest estimate of the game's duration
 * decides, "10–25 min" counts as 25.   up to 15 min -> 10 min each,  up to 30 -> 15,  up to 40 -> 20,  longer -> 30.
 */

export const MINUTE = 60 * 1000;
/**
 * A running clock is only declared out after this much extra, because the move of a player who stopped it in time may still be on
 * its way to this device (the move's stamp is the time the server received it, so it can be a little older than what we see).
 * Stamps already in the log need no grace: they are the server's own, and the same for everyone.
 */
export const GRACE_MS = 5000;
/** How long a player who dropped out has to come back before the game is lost (a forfeit, "left"). */
export const REJOIN_MS = 2 * MINUTE;
/** The only clock lengths the database accepts (database.rules.json: `limit`). */
export const CLOCK_LIMITS = [10 * MINUTE, 15 * MINUTE, 20 * MINUTE, 30 * MINUTE];

/** meta.duration is "10–20 min" (see defineGame.js). Returns the time per player in ms, or null if it cannot be read. */
export function clockLimitFor(duration) {
  const m = /^(\d{1,3})\s*[–-]\s*(\d{1,3}) min$/.exec(duration ?? '');
  if (!m) return null;
  const longest = Math.max(Number(m[1]), Number(m[2]));
  return (longest <= 15 ? 10 : longest <= 30 ? 15 : longest <= 40 ? 20 : 30) * MINUTE;
}

const finite = (n) => typeof n === 'number' && Number.isFinite(n);

/** A list the database returns as an array or, with holes, as an object keyed by position. Null if it is not a clean list. */
export function listOf(raw, max = 5000) {
  if (raw === undefined || raw === null) return [];
  const size = Array.isArray(raw) ? raw.length : (typeof raw === 'object' ? Object.keys(raw).length : -1);
  if (size < 0 || size > max) return null;
  const list = Array.isArray(raw) ? raw : Object.keys(raw).sort((x, y) => x - y).map((k) => raw[k]);
  return list;
}

/** The server times of the moves of a state, or null if they are not one number per move in non-decreasing order from `start`. */
export function stampsOf(state, count, start) {
  const list = listOf(state?.stamps, count);
  if (!list || list.length !== count || !list.every(finite)) return null;
  if (count === 0) return list;
  if (!finite(start) || list[0] < start) return null;
  for (let i = 1; i < list.length; i++) if (list[i] < list[i - 1]) return null;
  return list;
}

/**
 * Who paid for which stretch of time, from the start of the game to the last move: [{ seat, from, to }] in order.
 *  movers[i]   the seat that wrote move i
 *  throws      positions of the log that are throws (see `verified.throws` in security.js)
 *  fairAt      { [i]: [time seat 0 showed its value, same for seat 1] } (server times)
 * A throw at position i: the other seat shows its value first, so it pays until it has done so, the thrower pays after that.
 * No valid time for the reveal: the one who had to show first pays for the whole stretch.
 */
export function chargesOf({ start, stamps, movers, throws = [], fairAt = {} }) {
  const out = [];
  const isThrow = new Set(throws);
  for (let i = 0; i < stamps.length; i++) {
    const from = i === 0 ? start : stamps[i - 1];
    const to = stamps[i];
    const mover = movers[i];
    if (isThrow.has(i)) {
      const other = 1 - mover;
      const shown = fairAt[i]?.[other];
      if (finite(shown) && shown >= from && shown <= to) {
        out.push({ seat: other, from, to: shown }, { seat: mover, from: shown, to });
      } else {
        out.push({ seat: other, from, to });
      }
    } else {
      out.push({ seat: mover, from, to });
    }
  }
  return out;
}

/**
 * The clocks at time `now` (server time).
 * @param charges  from chargesOf
 * @param pending  whose turn it is now and since when: { seat, from } (from = server time of the last move, or of the
 *                 other seat's reveal at a throw), or null when the game is over / not started
 * @param limit    ms per player
 * @param grace    extra ms before a clock that is running now counts as out (see GRACE_MS)
 * @returns {{ used: [number, number], left: [number, number], running: number|null,
 *             over: null | { loser: number, at: number } }}   `at` is the server time at which the loser's clock hit zero
 */
export function clockAt({ charges, pending, limit, now, grace = 0 }) {
  const used = [0, 0];
  let over = null;
  for (const c of charges) {
    used[c.seat] += Math.max(0, c.to - c.from);
    if (!over && used[c.seat] >= limit) over = { loser: c.seat, at: c.to - (used[c.seat] - limit) };
  }
  let running = null;
  if (pending && !over) {
    const total = used[pending.seat] + Math.max(0, now - pending.from);
    if (total >= limit + grace) over = { loser: pending.seat, at: pending.from + (limit - used[pending.seat]) };
    else { running = pending.seat; used[pending.seat] = total; }
  }
  const left = used.map((u) => Math.max(0, limit - u));
  if (over) left[over.loser] = 0;
  return { used, left, running, over };
}

/**
 * How a game ended other than by its own rules: the earliest of the loss on time and the forfeits written in the room.
 * `forfeits` is [record | null, record | null] by the seat that lost: record = { at, reason: 'left' | 'resign' }.
 * @returns null | { loser, reason: 'time' | 'left' | 'resign', at }
 */
export function endOfGame({ over, forfeits = [] }) {
  const events = [];
  if (over) events.push({ loser: over.loser, reason: 'time', at: over.at });
  forfeits.forEach((f, seat) => {
    if (f && (f.reason === 'left' || f.reason === 'resign') && finite(f.at)) events.push({ loser: seat, reason: f.reason, at: f.at });
  });
  if (events.length === 0) return null;
  return events.reduce((a, b) => (b.at < a.at ? b : a));
}

/** Time left to come back for a player who is offline (ms, 0 when it has run out), or null if they are online / unknown. */
export function rejoinLeft({ online, offlineAt, now }) {
  if (online !== false || !finite(offlineAt)) return null;
  return Math.max(0, offlineAt + REJOIN_MS - now);
}

/** 9:05 for 545000 ms; rounded up, so the display never shows 0:00 while there is still time. */
export function formatClock(ms) {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Everything the screen and the end of the game need, from the room as the transport gives it. One function, so a throw, a
 * forfeit and the running clock are judged the same way on both devices (and in the tests).
 *
 * @param room     the normalised room (transport.js): state, players, fairAt, forfeit, limit
 * @param timing   { movers, throws } of the verified log (`verified.metas[i].player`, `verified.throws`)
 * @param game     the verified game state ({ currentPlayer, gameOver }) the log leads to
 * @param chance   null, or { index, roller } while a throw is due
 * @param now      the backend's time as this device estimates it
 * @returns {{ clock: null | { limit, left: [ms, ms], running: seat|null, rejoin: [ms|null, ms|null] },
 *             end: null | { loser, reason: 'time'|'left'|'resign', at } }}
 */
export function deriveClock({ room, timing, game, chance = null, now }) {
  if (!room || !game || !timing) return { clock: null, end: null };
  const count = timing.movers.length;
  const start = room.players[1]?.joinedAt;
  const limit = CLOCK_LIMITS.includes(room.limit) ? room.limit : null;
  const stamps = limit && finite(start) ? stampsOf(room.state, count, start) : null;
  let c = null;
  if (stamps) {
    const charges = chargesOf({ start, stamps, movers: timing.movers, throws: timing.throws, fairAt: room.fairAt });
    const last = count ? stamps[count - 1] : start;
    let pending = null;
    if (!game.gameOver) {
      if (chance && chance.index === count) {
        // a throw is due: the other player shows their value first and pays until they have, the thrower pays after that
        const other = 1 - chance.roller;
        const shown = room.fairAt?.[count]?.[other];
        if (finite(shown) && shown >= last) { charges.push({ seat: other, from: last, to: shown }); pending = { seat: chance.roller, from: shown }; }
        else pending = { seat: other, from: last };
      } else {
        pending = { seat: game.currentPlayer, from: last };
      }
    }
    c = { charges, ...clockAt({ charges, pending, limit, now, grace: GRACE_MS }) };
  }
  const end = endOfGame({ over: c?.over ?? null, forfeits: room.forfeit });
  // after the end nothing runs any more
  if (end && c && c.running !== null) c = { ...c, ...clockAt({ charges: c.charges, pending: null, limit, now }) };
  const rejoin = [0, 1].map((seat) => rejoinLeft({ online: room.players[seat]?.online, offlineAt: room.players[seat]?.offlineAt, now }));
  return { clock: c && { limit, left: c.left, running: c.running, rejoin }, end };
}
