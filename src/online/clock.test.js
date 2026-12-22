import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MINUTE, REJOIN_MS, GRACE_MS, CLOCK_LIMITS, clockLimitFor, stampsOf, chargesOf, clockAt, endOfGame, rejoinLeft, formatClock, deriveClock,
} from './clock.js';

const T0 = 1_800_000_000_000;
const sec = (n) => n * 1000;

test('the time per player follows from the longest estimate of the game', () => {
  assert.equal(clockLimitFor('5–15 min'), 10 * MINUTE);
  assert.equal(clockLimitFor('10–20 min'), 15 * MINUTE);   // up to 30: 15 each
  assert.equal(clockLimitFor('10–25 min'), 15 * MINUTE);
  assert.equal(clockLimitFor('15–30 min'), 15 * MINUTE);
  assert.equal(clockLimitFor('20–40 min'), 20 * MINUTE);
  assert.equal(clockLimitFor('30–60 min'), 30 * MINUTE);
  assert.equal(clockLimitFor('10-15 min'), 10 * MINUTE, 'a plain hyphen too');
  assert.equal(clockLimitFor('long'), null);
  assert.equal(clockLimitFor(undefined), null);
  for (const d of ['5–15 min', '10–20 min', '15–30 min', '20–40 min', '30–60 min']) assert.ok(CLOCK_LIMITS.includes(clockLimitFor(d)), `${d} is a length the rules accept`);
});

test('every game of the app gets a clock the database accepts', async () => {
  const fs = await import('node:fs');
  const dirs = fs.readdirSync(new URL('../games/', import.meta.url), { withFileTypes: true }).filter((e) => e.isDirectory());
  for (const e of dirs) {
    const meta = new URL(`../games/${e.name}/meta.js`, import.meta.url);
    if (!fs.existsSync(meta)) continue;
    const { default: m } = await import(meta.href);
    assert.ok(CLOCK_LIMITS.includes(clockLimitFor(m.duration)), `${e.name}: ${m.duration}`);
  }
});

test('stamps: one number per move, never going back, none before the start', () => {
  const start = T0;
  assert.deepEqual(stampsOf({ stamps: [T0 + 1, T0 + 5] }, 2, start), [T0 + 1, T0 + 5]);
  assert.deepEqual(stampsOf({ stamps: { 0: T0 + 1, 1: T0 + 5 } }, 2, start), [T0 + 1, T0 + 5], 'as an object, like the database may return it');
  assert.deepEqual(stampsOf({}, 0, undefined), []);
  assert.equal(stampsOf({ stamps: [T0 + 1] }, 2, start), null, 'one too few');
  assert.equal(stampsOf({ stamps: [T0 + 1, T0 + 2, T0 + 3] }, 2, start), null, 'one too many');
  assert.equal(stampsOf({ stamps: [T0 + 5, T0 + 4] }, 2, start), null, 'back in time');
  assert.equal(stampsOf({ stamps: [T0 - 1] }, 1, start), null, 'before the game started');
  assert.equal(stampsOf({ stamps: [NaN] }, 1, start), null);
  assert.equal(stampsOf({ stamps: ['5'] }, 1, start), null);
  assert.equal(stampsOf({ stamps: [T0 + 1] }, 1, undefined), null, 'no start');
});

test('each move is paid by the player who made it', () => {
  const charges = chargesOf({ start: T0, stamps: [T0 + sec(10), T0 + sec(25), T0 + sec(26)], movers: [0, 1, 0] });
  assert.deepEqual(charges, [
    { seat: 0, from: T0, to: T0 + sec(10) },
    { seat: 1, from: T0 + sec(10), to: T0 + sec(25) },
    { seat: 0, from: T0 + sec(25), to: T0 + sec(26) },
  ]);
});

test('a throw: the other player pays until they show their value, the thrower after that', () => {
  const stamps = [T0 + sec(30)];
  const charges = chargesOf({ start: T0, stamps, movers: [0], throws: [0], fairAt: { 0: [T0 + sec(29), T0 + sec(20)] } });
  assert.deepEqual(charges, [
    { seat: 1, from: T0, to: T0 + sec(20) },
    { seat: 0, from: T0 + sec(20), to: T0 + sec(30) },
  ]);
  // no (valid) time for the reveal: whoever had to show first pays all of it
  for (const fairAt of [{}, { 0: [null, null] }, { 0: [null, T0 - 5] }, { 0: [null, T0 + sec(31)] }]) {
    assert.deepEqual(chargesOf({ start: T0, stamps, movers: [0], throws: [0], fairAt }), [{ seat: 1, from: T0, to: T0 + sec(30) }], JSON.stringify(fairAt));
  }
});

test('the clock runs for the player on turn and ends the game when it reaches zero', () => {
  const limit = 10 * MINUTE;
  const charges = [{ seat: 0, from: T0, to: T0 + sec(100) }, { seat: 1, from: T0 + sec(100), to: T0 + sec(160) }];
  let c = clockAt({ charges, pending: { seat: 0, from: T0 + sec(160) }, limit, now: T0 + sec(200) });
  assert.deepEqual(c.used, [140000, 60000]);
  assert.deepEqual(c.left, [limit - 140000, limit - 60000]);
  assert.equal(c.running, 0);
  assert.equal(c.over, null);
  // seat 0 has 600 - 100 = 500 s left when their turn starts: gone at +500 s
  c = clockAt({ charges, pending: { seat: 0, from: T0 + sec(160) }, limit, now: T0 + sec(160 + 499) });
  assert.equal(c.over, null);
  c = clockAt({ charges, pending: { seat: 0, from: T0 + sec(160) }, limit, now: T0 + sec(160 + 500) });
  assert.deepEqual(c.over, { loser: 0, at: T0 + sec(660) });
  assert.equal(c.left[0], 0);
  assert.equal(c.running, null);
  c = clockAt({ charges, pending: { seat: 0, from: T0 + sec(160) }, limit, now: T0 + sec(5000) });
  assert.deepEqual(c.over, { loser: 0, at: T0 + sec(660) }, 'the moment does not move with the time that has passed since');
});

test('a running clock is declared out only after a short grace: the move that stopped it may still be on its way', () => {
  const limit = 10 * MINUTE;
  const pending = { seat: 0, from: T0 };
  let c = clockAt({ charges: [], pending, limit, now: T0 + limit + 1000, grace: GRACE_MS });
  assert.equal(c.over, null);
  assert.equal(c.left[0], 0, 'the clock shows zero meanwhile');
  assert.equal(c.running, 0);
  c = clockAt({ charges: [], pending, limit, now: T0 + limit + GRACE_MS, grace: GRACE_MS });
  assert.deepEqual(c.over, { loser: 0, at: T0 + limit }, 'the moment it ran out is the same with or without the grace');
  // a move stamped inside the grace is a move made in time
  c = clockAt({ charges: [{ seat: 0, from: T0, to: T0 + limit - 500 }], pending: { seat: 1, from: T0 + limit - 500 }, limit, now: T0 + limit + 1000, grace: GRACE_MS });
  assert.equal(c.over, null);
  // but a stamp past the limit is a loss at once: stamps are the server's own and need no grace
  c = clockAt({ charges: [{ seat: 0, from: T0, to: T0 + limit + 500 }], pending: { seat: 1, from: T0 + limit + 500 }, limit, now: T0 + limit + 600, grace: GRACE_MS });
  assert.deepEqual(c.over, { loser: 0, at: T0 + limit });
});

test('a move stamped after the mover\'s time had run out is a loss on time, at the moment it ran out', () => {
  const limit = 10 * MINUTE;
  const charges = [{ seat: 0, from: T0, to: T0 + sec(700) }];
  const c = clockAt({ charges, pending: { seat: 1, from: T0 + sec(700) }, limit, now: T0 + sec(710) });
  assert.deepEqual(c.over, { loser: 0, at: T0 + sec(600) });
});

test('no pending turn (game over or not started): nothing runs', () => {
  const c = clockAt({ charges: [{ seat: 0, from: T0, to: T0 + sec(5) }], pending: null, limit: 10 * MINUTE, now: T0 + sec(5000) });
  assert.equal(c.running, null);
  assert.equal(c.over, null);
  assert.deepEqual(c.used, [5000, 0]);
});

test('how a game ends: the earliest of the loss on time and the forfeits', () => {
  assert.equal(endOfGame({ over: null, forfeits: [null, null] }), null);
  assert.deepEqual(endOfGame({ over: { loser: 0, at: 100 }, forfeits: [null, null] }), { loser: 0, reason: 'time', at: 100 });
  assert.deepEqual(endOfGame({ over: null, forfeits: [null, { at: 50, reason: 'left' }] }), { loser: 1, reason: 'left', at: 50 });
  assert.deepEqual(endOfGame({ over: { loser: 0, at: 100 }, forfeits: [null, { at: 50, reason: 'resign' }] }), { loser: 1, reason: 'resign', at: 50 });
  assert.deepEqual(endOfGame({ over: { loser: 0, at: 40 }, forfeits: [null, { at: 50, reason: 'left' }] }), { loser: 0, reason: 'time', at: 40 });
  assert.equal(endOfGame({ over: null, forfeits: [{ at: 'x', reason: 'left' }, { at: 5, reason: 'nonsense' }] }), null, 'junk in the room is not a result');
});

test('two minutes to come back', () => {
  assert.equal(rejoinLeft({ online: true, offlineAt: T0, now: T0 + 5 }), null);
  assert.equal(rejoinLeft({ online: false, offlineAt: undefined, now: T0 }), null, 'no time known: nothing to count');
  assert.equal(rejoinLeft({ online: false, offlineAt: T0, now: T0 + sec(30) }), REJOIN_MS - sec(30));
  assert.equal(rejoinLeft({ online: false, offlineAt: T0, now: T0 + sec(500) }), 0);
  assert.equal(REJOIN_MS, 120000);
});

test('the clock is shown rounded up, so it never says 0:00 with time left', () => {
  assert.equal(formatClock(10 * MINUTE), '10:00');
  assert.equal(formatClock(545000), '9:05');
  assert.equal(formatClock(1), '0:01');
  assert.equal(formatClock(0), '0:00');
  assert.equal(formatClock(-5), '0:00');
});

/* ---- the whole picture, as the screen asks for it ---- */

const room = (over = {}) => ({
  state: { stamps: [] }, limit: 15 * MINUTE, fairAt: {}, forfeit: [null, null],
  players: [{ name: 'A', uid: 'a', online: true }, { name: 'B', uid: 'b', online: true, joinedAt: T0 }], ...over,
});

test('deriveClock: both sides get the same clocks from the same room', () => {
  const r = room({ state: { stamps: [T0 + sec(20), T0 + sec(50)] } });
  const timing = { movers: [0, 1], throws: [] };
  const game = { currentPlayer: 0, gameOver: false };
  const mine = deriveClock({ room: r, timing, game, now: T0 + sec(80) });
  assert.equal(mine.end, null);
  assert.deepEqual(mine.clock.left, [15 * MINUTE - sec(20) - sec(30), 15 * MINUTE - sec(30)]);
  assert.equal(mine.clock.running, 0);
  // the other device, a little later and with a different estimate of the offset, shows the same thing for the same server time
  assert.deepEqual(deriveClock({ room: r, timing, game, now: T0 + sec(80) }), mine);
});

test('deriveClock: a player who runs out of time loses, and the clocks stop', () => {
  const r = room({ state: { stamps: [T0 + sec(20)] } });
  const out = deriveClock({ room: r, timing: { movers: [0], throws: [] }, game: { currentPlayer: 1, gameOver: false }, now: T0 + sec(20) + 15 * MINUTE + GRACE_MS });
  assert.deepEqual(out.end, { loser: 1, reason: 'time', at: T0 + sec(20) + 15 * MINUTE });
  assert.equal(out.clock.running, null);
  assert.equal(out.clock.left[1], 0);
});

test('deriveClock: a game that its rules ended does not run out of time afterwards', () => {
  const r = room({ state: { stamps: [T0 + sec(20)] } });
  const out = deriveClock({ room: r, timing: { movers: [0], throws: [] }, game: { currentPlayer: 1, gameOver: true }, now: T0 + 5 * 3600 * 1000 });
  assert.equal(out.end, null);
  assert.equal(out.clock.running, null);
});

test('deriveClock: a throw waits on the other player, whose clock runs, until they have shown their value', () => {
  const r = room({ state: { stamps: [] }, fairAt: {} });
  const timing = { movers: [], throws: [] };
  const game = { currentPlayer: 0, gameOver: false };
  // seat 0 has to throw; seat 1 shows first and has not: seat 1 pays
  let out = deriveClock({ room: r, timing, game, chance: { index: 0, roller: 0 }, now: T0 + sec(40) });
  assert.equal(out.clock.running, 1);
  assert.deepEqual(out.clock.left, [15 * MINUTE, 15 * MINUTE - sec(40)]);
  // seat 1 showed at +10 s: seat 0 (the thrower) pays from then on
  out = deriveClock({ room: room({ fairAt: { 0: [null, T0 + sec(10)] } }), timing, game, chance: { index: 0, roller: 0 }, now: T0 + sec(40) });
  assert.equal(out.clock.running, 0);
  assert.deepEqual(out.clock.left, [15 * MINUTE - sec(30), 15 * MINUTE - sec(10)]);
});

test('deriveClock: a player who stalls a throw cannot burn the thrower\'s time', () => {
  // seat 1 never shows; after 15 minutes it is seat 1 who has lost, not seat 0
  const out = deriveClock({ room: room(), timing: { movers: [], throws: [] }, game: { currentPlayer: 0, gameOver: false }, chance: { index: 0, roller: 0 }, now: T0 + 16 * MINUTE + GRACE_MS });
  assert.deepEqual(out.end, { loser: 1, reason: 'time', at: T0 + 15 * MINUTE });
});

test('deriveClock: leaving and resigning end the game at the time the room says', () => {
  const gone = room({ forfeit: [null, { at: T0 + sec(200), reason: 'left' }], state: { stamps: [T0 + sec(20)] } });
  const out = deriveClock({ room: gone, timing: { movers: [0], throws: [] }, game: { currentPlayer: 1, gameOver: false }, now: T0 + sec(300) });
  assert.deepEqual(out.end, { loser: 1, reason: 'left', at: T0 + sec(200) });
  assert.equal(out.clock.running, null);
  // with no clock in the room (an old room) forfeits still count
  const old = room({ limit: null, forfeit: [{ at: 5, reason: 'resign' }, null] });
  const o = deriveClock({ room: old, timing: { movers: [], throws: [] }, game: { currentPlayer: 0, gameOver: false }, now: T0 });
  assert.equal(o.clock, null);
  assert.deepEqual(o.end, { loser: 0, reason: 'resign', at: 5 });
});

test('deriveClock: the time to come back counts down from the moment the server saw the player go', () => {
  const r = room({ players: [{ name: 'A', uid: 'a', online: true }, { name: 'B', uid: 'b', online: false, offlineAt: T0 + sec(100), joinedAt: T0 }] });
  const out = deriveClock({ room: r, timing: { movers: [], throws: [] }, game: { currentPlayer: 0, gameOver: false }, now: T0 + sec(130) });
  assert.deepEqual(out.clock.rejoin, [null, REJOIN_MS - sec(30)]);
});

test('deriveClock: a room with damaged stamps has no clock rather than a wrong one', () => {
  const r = room({ state: { stamps: [T0 + sec(50), T0 + sec(10)] } });
  const out = deriveClock({ room: r, timing: { movers: [0, 1], throws: [] }, game: { currentPlayer: 0, gameOver: false }, now: T0 + sec(60) });
  assert.equal(out.clock, null);
});
