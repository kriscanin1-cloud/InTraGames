/**
 * Test kit for games with chance (not shipped: only the tests import it).
 *  - `diceRace`: a tiny game with throws (four sticks, weights 1-4-6-4-1) and ordinary moves, to test the protocol before
 *    a real game uses it;
 *  - `playFairGame`: two clients play a whole game of any game with `chance` through the in-memory backend, which enforces
 *    the same rules as database.rules.json, with the real drivers (src/online/fairPlay.js) and the real check of the log.
 */
import assert from 'node:assert/strict';
import { chanceProblem } from './fair.js';
import { createMemoryBackend } from './online/memoryTransport.js';
import { createFairDriver, fairContext, newSeatFair } from './online/fairPlay.js';
import { canonicalState, syncedAfter, verifySyncedState } from './security.js';
import { SERVER_TIME } from './online/serverTime.js';
import { listOf } from './online/clock.js';

export const diceRace = (() => {
  const GOAL = 24;
  const THROW = 10; // the throw is the move 10 + k, k = 0..4 (the number of marked sticks up)
  const WEIGHTS = [1, 4, 6, 4, 1];
  const initialState = () => ({ pos: [0, 0], rolled: -1, currentPlayer: 0, gameOver: false, winner: null, plies: 0 });
  const chance = (s) => (!s.gameOver && s.rolled < 0 ? { base: THROW, weights: WEIGHTS } : null);
  // after a throw the player either runs (move 100: as many steps as the throw, 0 sticks = 5) or steps (move 101: one step)
  const legalMoves = (s) => {
    if (s.gameOver) return [];
    return s.rolled < 0 ? WEIGHTS.map((_, k) => THROW + k) : [100, 101];
  };
  const isLegalMove = (s, m) => legalMoves(s).includes(m);
  function applyMove(s, m) {
    if (!isLegalMove(s, m)) return { newState: s, meta: { illegal: true } };
    const me = s.currentPlayer;
    if (s.rolled < 0) return { newState: { ...s, rolled: m - THROW === 0 ? 5 : m - THROW, plies: s.plies + 1 }, meta: { player: me, captured: 0, thrown: m - THROW } };
    const pos = [...s.pos];
    pos[me] += m === 100 ? s.rolled : 1;
    const won = pos[me] >= GOAL;
    return { newState: { ...s, pos, rolled: -1, currentPlayer: won ? me : 1 - me, gameOver: won, winner: won ? me : null, plies: s.plies + 1 }, meta: { player: me, captured: 0 } };
  }
  return { initialState, chance, legalMoves, isLegalMove, applyMove, THROW, WEIGHTS, GOAL };
})();

const rng = (seed) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

/**
 * Plays one game between two clients. Returns { room, final (the last synced state), throws (how many), failure }.
 * `tamper(info)` may return a replacement for the next synced state a player is about to write (to test cheating).
 * `clock: { limit, step(ply, seat, what) }` plays with chess clocks: the room has a limit, every move is stamped by the backend, and
 * `step` is how many ms pass on the backend's (fake) clock before each action (`what` is 'show' | 'move'); the result has `now`.
 */
export async function playFairGame(logic, { game = 'dice', code = 'K7M2', seed = 1, maxPlies = 400, tamper, clock = null } = {}) {
  let now = 1_800_000_000_000;
  const backend = createMemoryBackend({ now: () => now });
  const pass = (ply, seat, what) => { if (clock) now += clock.step(ply, seat, what); };
  const t = [backend.connect('uid-a'), backend.connect('uid-b')];
  const rules = { initialState: logic.initialState, applyMove: logic.applyMove, chance: logic.chance };
  const room = { game, code };
  const fairs = [newSeatFair(), newSeatFair()];
  const drivers = fairs.map((seatFair, seat) => createFairDriver({ transport: t[seat], room, seat, seatFair, rules }));
  const r = rng(seed);

  await t[0].createRoom({ ...room, name: 'Ann', state: { ...logic.initialState(), seq: 0, updatedAt: clock ? SERVER_TIME : 1 }, commit: fairs[0].anchor, ...(clock ? { limit: clock.limit } : {}) });
  await t[1].joinRoom({ ...room, name: 'Bob', commit: fairs[1].anchor });

  let known = null;
  let throws = 0;
  let failure = null;
  for (let ply = 0; ply < maxPlies; ply++) {
    const data = await t[0].getRoom(room);
    const check = verifySyncedState(data.state, rules, known, fairContext(game, code, data), clock ? { start: data.players[1].joinedAt } : null);
    if (!check.ok) { failure = check.reason; break; }
    known = check.verified;
    if (known.state.gameOver) break;
    const roller = known.state.currentPlayer;
    let move;
    if (logic.chance(known.state)) {
      pass(ply, 1 - roller, 'show');
      await drivers[1 - roller].serve(known, data);
      pass(ply, roller, 'move');
      const fresh = await t[roller].getRoom(room);
      move = await drivers[roller].throwMove(known, fresh);
      if (move === null) { failure = 'not-ready'; break; }
      throws++;
    } else {
      const legal = logic.legalMoves(known.state);
      move = legal[Math.floor(r() * legal.length)];
    }
    if (!logic.chance(known.state)) pass(ply, roller, 'move');
    let next = syncedAfter(known, move, rules, Date.now(), clock ? listOf(data.state.stamps) : null);
    if (tamper) next = tamper({ ply, roller, move, known, next, data }) ?? next;
    try { await t[roller].pushState(room, next); } catch { failure = 'write-refused'; break; }
  }
  const final = await t[0].getRoom(room);
  const closing = verifySyncedState(final.state, rules, known, fairContext(game, code, final), clock ? { start: final.players[1].joinedAt } : null);
  if (!failure && !closing.ok) failure = closing.reason;
  return { room, final, throws, failure, backend, rules, fairs, known, now, canonical: canonicalState(final.state) };
}

function deepFreeze(o) { Object.values(o).forEach((v) => typeof v === 'object' && v && deepFreeze(v)); return Object.freeze(o); }

/** The contract of a game with chance: chance() is well formed and pure, and at a throw the legal moves are exactly the outcomes. */
export function checkChanceMoves(logic) {
  const r = rng(11);
  let throws = 0;
  for (let game = 0; game < 30; game++) {
    let s = logic.initialState();
    for (let n = 0; n < 300 && !s.gameOver; n++) {
      const frozen = deepFreeze(JSON.parse(JSON.stringify(s)));
      const ch = logic.chance(frozen); // must not mutate the state
      assert.deepEqual(ch, logic.chance(frozen), 'chance() must be deterministic');
      const legal = [...logic.legalMoves(frozen)].sort((a, b) => a - b);
      if (ch) {
        throws++;
        assert.equal(chanceProblem(ch), null, `chance(): ${chanceProblem(ch)}`);
        assert.deepEqual(legal, ch.weights.map((_, k) => ch.base + k), 'at a throw the legal moves are exactly the outcomes: nobody chooses');
        const { meta } = logic.applyMove(frozen, ch.base);
        assert.equal(meta.player, frozen.currentPlayer, 'a throw is made by the player on turn (meta.player)');
      }
      s = logic.applyMove(frozen, legal[Math.floor(r() * legal.length)]).newState;
    }
  }
  assert.ok(throws > 0, 'a game that declares chance() must reach a throw');
}

/** Whole games between two clients with fair throws: every state verifies on both sides. */
export async function checkFairGames(logic, slug, seeds = 5) {
  for (let seed = 1; seed <= seeds; seed++) {
    const g = await playFairGame(logic, { game: slug, seed, maxPlies: 4000 });
    assert.equal(g.failure, null, `seed ${seed}: ${g.failure}`);
    assert.ok(g.throws > 0, 'the game had no throw');
  }
}
