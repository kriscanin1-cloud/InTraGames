// Fair throws end to end: two clients with their own secrets play through the in-memory backend (same rules as the
// database), then a cheater tries every way of steering a throw. The cheater's best outcome is always "the game stops".
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFairDriver, fairContext, newSeatFair, pendingThrow } from './fairPlay.js';
import { createMemoryBackend } from './memoryTransport.js';
import { normalizeFair } from './fairRoom.js';
import { checkChanceMoves, checkFairGames, diceRace, playFairGame } from '../fair.testkit.js';
import { syncedAfter, verifySyncedState } from '../security.js';
import { throwOutcome } from '../fair.js';

const rules = { initialState: diceRace.initialState, applyMove: diceRace.applyMove, chance: diceRace.chance };
const hex = (n) => n.toString(16).padStart(64, '0');
const clone = (v) => JSON.parse(JSON.stringify(v));

test('honest games: throws are agreed, every move verifies, and games finish (30 seeds)', async () => {
  let throws = 0;
  const seen = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const g = await playFairGame(diceRace, { seed, code: `K${seed % 8 + 2}M${seed % 7 + 2}` });
    assert.equal(g.failure, null, `seed ${seed}`);
    assert.equal(g.final.state.gameOver, true, `seed ${seed}: the game ends`);
    throws += g.throws;
    g.final.state.moves.forEach((m) => { if (m >= 10 && m < 15) seen.add(m); });
  }
  assert.ok(throws > 200);
  assert.equal(seen.size, 5, 'all five outcomes of the sticks occur');
});

test('both players derive the same throw, and it is the one in the log', async () => {
  const g = await playFairGame(diceRace, { seed: 3 });
  const data = await g.backend.connect('uid-b').getRoom(g.room);
  const log = [...g.final.state.moves];
  let state = diceRace.initialState();
  log.forEach((m, i) => {
    const ch = diceRace.chance(state);
    if (ch) {
      const reveals = data.fair[i];
      assert.ok(reveals[0] && reveals[1], `both revealed at ${i}`);
      assert.equal(m, ch.base + throwOutcome({ game: 'dice', code: 'K7M2', index: i, reveals }, ch.weights));
    } else assert.equal(data.fair[i], undefined, 'nobody reveals at a position without a throw');
    state = diceRace.applyMove(state, m).newState;
  });
});

/* ---------------- cheating roller ---------------- */

test('a roller who writes a throw other than the agreed one is caught by the other player', async () => {
  for (const wrong of [10, 11, 12, 13, 14]) {
    const g = await playFairGame(diceRace, {
      seed: 5,
      tamper: ({ ply, move, known, next }) => (ply === 0 && move !== wrong ? syncedAfter(known, wrong, rules) : next),
    });
    // either the move happens to be the agreed one (no tampering) or the other client stops the game
    assert.ok(g.failure === 'unfair-throw' || g.failure === null, `forced ${wrong}: ${g.failure}`);
  }
  const g = await playFairGame(diceRace, { seed: 5, tamper: ({ ply, move, known, next }) => (ply === 0 ? syncedAfter(known, 10 + ((move - 10 + 1) % 5), rules) : next) });
  assert.equal(g.failure, 'unfair-throw');
});

test('a roller who "re-rolls" by waiting or by throwing again gets the same result, never a new one', async () => {
  const backend = createMemoryBackend();
  const [ta, tb] = [backend.connect('uid-a'), backend.connect('uid-b')];
  const room = { game: 'dice', code: 'K7M2' };
  const fa = newSeatFair(); const fb = newSeatFair();
  const da = createFairDriver({ transport: ta, room, seat: 0, seatFair: fa, rules });
  const db = createFairDriver({ transport: tb, room, seat: 1, seatFair: fb, rules });
  await ta.createRoom({ ...room, name: 'A', state: { ...diceRace.initialState(), seq: 0, updatedAt: 1 }, commit: fa.anchor });
  await tb.joinRoom({ ...room, name: 'B', commit: fb.anchor });
  const data0 = await ta.getRoom(room);
  const known = verifySyncedState(data0.state, rules, null, fairContext('dice', 'K7M2', data0)).verified;
  assert.equal(await da.throwMove(known, data0), null, 'the roller must wait for the other player');
  await db.serve(known, data0);
  const data1 = await ta.getRoom(room);
  const first = await da.throwMove(known, data1);
  const again = await da.throwMove(known, await ta.getRoom(room));
  assert.equal(first, again);
  // a new driver after a reload (same secret) gets the same value too
  const reloaded = createFairDriver({ transport: ta, room, seat: 0, seatFair: newSeatFair(fa.secret), rules });
  assert.equal(await reloaded.throwMove(known, await ta.getRoom(room)), first);
});

/* ---------------- what the log check refuses ---------------- */

async function finishedGame(seed = 7) {
  const g = await playFairGame(diceRace, { seed });
  assert.equal(g.failure, null);
  const room = await g.backend.connect('uid-a').getRoom(g.room);
  return { room, ctx: () => fairContext('dice', 'K7M2', clone(room)), state: room.state, firstThrow: room.state.moves.findIndex((m) => m >= 10 && m < 15) };
}
const verdict = (state, ctx) => verifySyncedState(state, rules, null, ctx);

test('the honest log passes; the same log fails without commitments or with a game that has none', async () => {
  const { state, ctx } = await finishedGame();
  assert.equal(verdict(state, ctx()).ok, true);
  assert.equal(verdict(state, null).reason, 'missing-commitment');
  assert.equal(verdict(state, { ...ctx(), anchors: [] }).reason, 'missing-commitment');
});

test('commitments must be there, well formed and different from each other', async () => {
  const { state, ctx } = await finishedGame();
  const c = ctx();
  for (const anchors of [[c.anchors[0]], [c.anchors[0], undefined], [c.anchors[0], 'zz'], [c.anchors[0], c.anchors[0]], [c.anchors[0], c.anchors[1].toUpperCase()]]) {
    assert.equal(verdict(state, { ...c, anchors }).reason, 'missing-commitment', JSON.stringify(anchors));
  }
});

test('a throw without both reveals, with a reveal of the wrong position, of another room or made up is refused', async () => {
  const { state, ctx, firstThrow } = await finishedGame();
  const base = ctx();
  const i = firstThrow;
  const without = (seat) => { const c = ctx(); c.reveals[i][seat] = null; return c; };
  assert.equal(verdict(state, without(0)).reason, 'bad-reveal', 'the roller\'s reveal missing');
  assert.equal(verdict(state, without(1)).reason, 'bad-reveal', 'the other player\'s reveal missing');
  const c = ctx(); delete c.reveals[i];
  assert.equal(verdict(state, c).reason, 'bad-reveal', 'no reveals at all');
  const made = ctx(); made.reveals[i][1] = hex(99);
  assert.equal(verdict(state, made).reason, 'bad-reveal', 'a made-up value');
  const swapped = ctx(); [swapped.reveals[i][0], swapped.reveals[i][1]] = [swapped.reveals[i][1], swapped.reveals[i][0]];
  assert.equal(verdict(state, swapped).reason, 'bad-reveal', 'the two players\' values swapped');
  // the values of two different positions exchanged
  const positions = Object.keys(base.reveals).map(Number).sort((a, b) => a - b);
  assert.ok(positions.length >= 2);
  const [p, q] = positions;
  const shuffled = ctx(); [shuffled.reveals[p], shuffled.reveals[q]] = [shuffled.reveals[q], shuffled.reveals[p]];
  assert.equal(verdict(state, shuffled).reason, 'bad-reveal', 'reveals of two positions exchanged');
});

test('the same reveals in another room give other throws, so a log is tied to its room', async () => {
  const { state, ctx } = await finishedGame();
  let refused = 0;
  for (const code of ['K7M3', 'ABCD', 'ZZ22', 'K7M4', 'K7M5', 'K7M6']) {
    const v = verifySyncedState(state, rules, null, { ...ctx(), code });
    if (!v.ok) { assert.equal(v.reason, 'unfair-throw'); refused++; }
  }
  assert.ok(refused >= 5, 'a log is tied to its room');
});

test('a player who changes his commitment after the first throw invalidates everything he showed', async () => {
  const { state, ctx } = await finishedGame();
  for (const seat of [0, 1]) {
    const c = ctx();
    c.anchors[seat] = newSeatFair().anchor;
    assert.equal(verdict(state, c).reason, 'bad-reveal', `seat ${seat}`);
  }
});

test('a rigged log whose throw is consistent with its own state but not with the reveals is refused at that very throw', async () => {
  const { state, ctx, firstThrow } = await finishedGame();
  // rebuild the log with a different throw at the first throw position and re-play it honestly from there
  const moves = [...state.moves];
  const agreed = moves[firstThrow];
  moves[firstThrow] = 10 + ((agreed - 10 + 2) % 5);
  let s = diceRace.initialState();
  moves.forEach((m) => { s = diceRace.applyMove(s, m).newState; });
  const forged = { ...s, seq: moves.length, moves, lastMove: { by: state.lastMove.by, move: moves.at(-1) }, updatedAt: 1 };
  const v = verdict(forged, ctx());
  assert.equal(v.ok, false);
  assert.ok(['unfair-throw', 'illegal-move', 'state-mismatch', 'wrong-player'].includes(v.reason), v.reason);
});

test('re-checking from a known point gives the same verdict as checking from the start, also with new commitments', async () => {
  const { state, ctx } = await finishedGame();
  const full = verdict(state, ctx());
  assert.ok(full.ok);
  // known = the check of a shorter log (the first half)
  const half = Math.floor(state.moves.length / 2);
  let s = diceRace.initialState();
  const moves = state.moves.slice(0, half);
  moves.forEach((m) => { s = diceRace.applyMove(s, m).newState; });
  const shorter = { ...s, seq: half, moves, lastMove: { by: 0, move: moves.at(-1) }, updatedAt: 1 };
  // the shorter log's last mover is whoever moved then: take it from the full verification
  shorter.lastMove.by = full.verified.metas[half - 1].player;
  const part = verdict(shorter, ctx());
  assert.ok(part.ok, part.reason);
  const incremental = verifySyncedState(state, rules, part.verified, ctx());
  assert.deepEqual(incremental.verified.heads, full.verified.heads);
  // known from other commitments is not trusted
  const c = ctx(); c.anchors[1] = newSeatFair().anchor;
  assert.equal(verifySyncedState(state, rules, part.verified, c).reason, 'bad-reveal');
});

test('a game without chance does not care about commitments (every existing game)', () => {
  const plain = { initialState: () => ({ n: 0, currentPlayer: 0, gameOver: false }), applyMove: (s) => ({ newState: { ...s, n: s.n + 1, currentPlayer: 1 - s.currentPlayer }, meta: { player: s.currentPlayer } }) };
  const s1 = { n: 1, currentPlayer: 1, gameOver: false, seq: 1, moves: [0], lastMove: { by: 0, move: 0 }, updatedAt: 1 };
  assert.ok(verifySyncedState(s1, plain).ok);
  assert.ok(verifySyncedState(s1, plain, null, { anchors: ['x'] }).ok);
});

/* ---------------- what the database refuses (the memory backend enforces the same rules) ---------------- */

async function lobby() {
  const backend = createMemoryBackend();
  const [ta, tb, tc] = ['uid-a', 'uid-b', 'uid-c'].map((u) => backend.connect(u));
  const room = { game: 'dice', code: 'K7M2' };
  const fa = newSeatFair(); const fb = newSeatFair();
  await ta.createRoom({ ...room, name: 'A', state: { ...diceRace.initialState(), seq: 0, updatedAt: 1 }, commit: fa.anchor });
  return { ta, tb, tc, room, fa, fb, backend, join: () => tb.joinRoom({ ...room, name: 'B', commit: fb.anchor }) };
}

test('reveals: nobody before the guest joined, the roller never first, one per seat and position, only the seat\'s owner', async () => {
  const { ta, tb, tc, room, fa, fb, join } = await lobby();
  await assert.rejects(() => tb.pushReveal(room, 0, 1, fb.chain.reveal(0)), { code: 'rejected' }, 'before the guest is seated');
  await join();
  await assert.rejects(() => ta.pushReveal(room, 0, 0, fa.chain.reveal(0)), { code: 'rejected' }, 'the roller shows first');
  await assert.rejects(() => tc.pushReveal(room, 0, 1, fb.chain.reveal(0)), { code: 'rejected' }, 'a stranger shows for the guest');
  await assert.rejects(() => ta.pushReveal(room, 0, 1, fb.chain.reveal(0)), { code: 'rejected' }, 'the host shows for the guest');
  await assert.rejects(() => tb.pushReveal(room, 0, 0, fa.chain.reveal(0)), { code: 'rejected' }, 'the guest shows for the host');
  await assert.rejects(() => tb.pushReveal(room, 1, 1, fb.chain.reveal(1)), { code: 'rejected' }, 'a position the game has not reached');
  await assert.rejects(() => tb.pushReveal(room, 0, 1, 'not hex'), { code: 'rejected' }, 'not a value');
  await assert.rejects(() => tb.pushReveal(room, 0, 2, fb.chain.reveal(0)), { code: 'rejected' }, 'a third seat');
  await tb.pushReveal(room, 0, 1, fb.chain.reveal(0));
  await assert.rejects(() => tb.pushReveal(room, 0, 1, hex(5)), { code: 'rejected' }, 'a second value for the same position');
  await ta.pushReveal(room, 0, 0, fa.chain.reveal(0));
  const data = await ta.getRoom(room);
  assert.deepEqual(data.fair[0], [fa.chain.reveal(0), fb.chain.reveal(0)]);
});

test('commitments: well formed or refused, fixed when the seat is taken', async () => {
  const backend = createMemoryBackend();
  const ta = backend.connect('uid-a'); const tb = backend.connect('uid-b');
  const st = { ...diceRace.initialState(), seq: 0, updatedAt: 1 };
  await assert.rejects(() => ta.createRoom({ game: 'dice', code: 'AAAA', name: 'A', state: st, commit: 'short' }), { code: 'rejected' });
  await ta.createRoom({ game: 'dice', code: 'AAAA', name: 'A', state: st, commit: hex(1) });
  await assert.rejects(() => tb.joinRoom({ game: 'dice', code: 'AAAA', name: 'B', commit: 'x'.repeat(64) }), { code: 'rejected' });
  await tb.joinRoom({ game: 'dice', code: 'AAAA', name: 'B', commit: hex(2) });
  const room = await ta.getRoom({ game: 'dice', code: 'AAAA' });
  assert.deepEqual(room.players.map((p) => p.commit), [hex(1), hex(2)]);
});

test('the driver of the player who is not throwing shows his value once, however many updates arrive', async () => {
  const { ta, tb, room, fa, fb, join } = await lobby();
  await join();
  const db = createFairDriver({ transport: tb, room, seat: 1, seatFair: fb, rules });
  const data = await ta.getRoom(room);
  const known = verifySyncedState(data.state, rules, null, fairContext('dice', 'K7M2', data)).verified;
  assert.equal(pendingThrow(known, rules, data, 1).mine, false);
  const results = await Promise.all([db.serve(known, data), db.serve(known, data), db.serve(known, data)]);
  assert.equal(results.filter(Boolean).length, 1, 'one reveal is sent');
  const after = await ta.getRoom(room);
  assert.equal(pendingThrow(known, rules, after, 1).mine, true);
  assert.equal(await db.serve(known, after), false, 'nothing more to do');
  assert.ok(fa);
});

test('the database returns reveals as lists or with holes: both read the same, junk is dropped', () => {
  const a = hex(10); const b = hex(11);
  assert.deepEqual(normalizeFair([[a, b], [null, b], [a]]), { 0: [a, b], 1: [null, b], 2: [a, null] });
  assert.deepEqual(normalizeFair({ 3: { 1: b }, 7: [a, b] }), { 3: [null, b], 7: [a, b] });
  assert.deepEqual(normalizeFair({ x: [a, b], '01': [a, b], 4: ['nope', 5], 5: 'str', 6: null }), {});
  assert.deepEqual(normalizeFair(null), {});
  assert.deepEqual(normalizeFair('abc'), {});
});

test('the checks that every game with chance must pass (contract.test.js) pass for the fixture game', async () => {
  checkChanceMoves(diceRace);
  await checkFairGames(diceRace, 'dice-race');
  // and they notice a game that breaks the contract: a throw that is not the only legal thing to do
  const lax = { ...diceRace, legalMoves: (s) => [...diceRace.legalMoves(s), 100] };
  assert.throws(() => checkChanceMoves(lax));
  const bad = { ...diceRace, chance: (s) => (diceRace.chance(s) ? { base: 10, weights: [1] } : null) };
  assert.throws(() => checkChanceMoves(bad));
});

/* ---------------- chess clocks in a game with throws ---------------- */

test('a whole game with clocks: stamps verify, throws are charged to two players, the clocks add up', async () => {
  const { MINUTE, deriveClock } = await import('./clock.js');
  // the other player takes 2 s to show their value, the thrower 3 s to throw, a plain move 5 s
  const step = (ply, seat, what) => (what === 'show' ? 2000 : 3000);
  const g = await playFairGame(diceRace, { seed: 4, clock: { limit: 15 * MINUTE, step } });
  assert.equal(g.failure, null);
  assert.equal(g.final.state.gameOver, true);
  assert.ok(g.known.throws.length > 3, 'the game had throws');
  assert.equal(g.known.stamps.length, g.final.state.moves.length);

  const room = await g.backend.connect('uid-b').getRoom(g.room);
  const timing = { movers: g.known.metas.map((m) => m.player), throws: g.known.throws };
  const { clock, end } = deriveClock({ room, timing, game: g.known.state, chance: null, now: g.now });
  assert.equal(end, null, 'nobody ran out of time');
  assert.equal(clock.running, null, 'the game is over: nothing runs');
  const spent = clock.left.map((l) => 15 * MINUTE - l);
  // everything from the guest's arrival to the last move is on somebody's clock, none of it twice, none of it lost
  const start = room.players[1].joinedAt;
  assert.equal(spent[0] + spent[1], g.known.stamps.at(-1) - start);
  // at every throw the other player showed first and paid for 2 s of it
  const shown = Object.values(room.fairAt).filter((p) => p[0] !== null || p[1] !== null);
  assert.equal(shown.length, g.known.throws.length, 'every throw has a stamped reveal');
});

test('a thrower who is slow to throw pays for it, and the other player who is slow to show pays for that', async () => {
  const { MINUTE, chargesOf } = await import('./clock.js');
  const run = async (step) => {
    const g = await playFairGame(diceRace, { seed: 9, clock: { limit: 30 * MINUTE, step } });
    assert.equal(g.failure, null);
    const room = await g.backend.connect('uid-b').getRoom(g.room);
    const movers = g.known.metas.map((m) => m.player);
    const charges = chargesOf({ start: room.players[1].joinedAt, stamps: g.known.stamps, movers, throws: g.known.throws, fairAt: room.fairAt });
    // [the part the other player paid, the part the thrower paid] of every throw
    return g.known.throws.map((i) => {
      const other = charges.find((c) => c.seat === 1 - movers[i] && c.to === (room.fairAt[i][1 - movers[i]]) && c.from === (i ? g.known.stamps[i - 1] : room.players[1].joinedAt));
      const roller = charges.find((c) => c.seat === movers[i] && c.from === room.fairAt[i][1 - movers[i]] && c.to === g.known.stamps[i]);
      return [other.to - other.from, roller.to - roller.from];
    });
  };
  const slowShow = await run((ply, seat, what) => (what === 'show' ? 60000 : 1000));
  const slowThrow = await run((ply, seat, what) => (what === 'show' ? 1000 : 60000));
  assert.ok(slowShow.length > 3 && slowThrow.length > 3);
  for (const [other, roller] of slowShow) assert.deepEqual([other, roller], [60000, 1000], 'the one who was slow to show paid for it');
  for (const [other, roller] of slowThrow) assert.deepEqual([other, roller], [1000, 60000], 'the one who was slow to throw paid for it');
});
