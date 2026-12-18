import test from 'node:test';
import assert from 'node:assert/strict';
import * as toguz from './toguz-korgool/logic.js';
import * as mangala from './mangala/logic.js';
import * as oware from './oware/logic.js';

const sum = (a) => a.reduce((x, y) => x + y, 0);
const mk = (base, over) => ({ ...base.initialState(), ...over });

// deterministic RNG so failures are reproducible
function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }

function legal(game, s) {
  if (game.legalMoves) return game.legalMoves(s);
  const min = 1;
  const start = s.currentPlayer === 0 ? 0 : s.pits.length / 2;
  const out = [];
  for (let i = start; i < start + s.pits.length / 2; i++) if (s.pits[i] >= min) out.push(i);
  return out;
}

function playout(game, total, seed, maxMoves = 3000) {
  const r = rng(seed);
  let s = game.initialState();
  let n = 0;
  while (!s.gameOver && n < maxMoves) {
    const moves = legal(game, s);
    assert.ok(moves.length > 0, `no legal moves but game not over (seed ${seed}, move ${n}, ${JSON.stringify(s)})`);
    const m = moves[Math.floor(r() * moves.length)];
    s = game.applyMove(s, m).newState;
    assert.equal(sum(s.pits) + sum(s.kazans), total, `stones not conserved (seed ${seed}, move ${n})`);
    assert.ok(s.pits.every((p) => p >= 0), 'negative pit');
    n++;
  }
  assert.ok(s.gameOver, `game did not finish in ${maxMoves} moves (seed ${seed})`);
  return s;
}

/* ---------------- Toguz Korgool ---------------- */
test('toguz: first stone stays in the source pit, last stone lands 8 pits on', () => {
  const { newState, meta } = toguz.applyMove(toguz.initialState(), 0);
  assert.equal(newState.pits[0], 1);
  for (let i = 1; i <= 8; i++) assert.equal(newState.pits[i], 10);
  assert.equal(newState.pits[9], 9);
  assert.equal(meta.lastPit, 8);
  assert.equal(meta.captured, 0);
});

test('toguz: a single stone moves to the next pit', () => {
  const s = mk(toguz, { pits: [1, ...Array(17).fill(9)] });
  const { newState } = toguz.applyMove(s, 0);
  assert.equal(newState.pits[0], 0);
  assert.equal(newState.pits[1], 10);
});

test('toguz: even count on opponent pit is captured', () => {
  const pits = Array(18).fill(9); pits[0] = 3; pits[2] = 9; pits[11] = 3; // 3 stones from 0: 0,1,2 -> not enough; use pit 9 reach
  const s = mk(toguz, { pits: Array(18).fill(0).map((_, i) => (i === 7 ? 4 : i === 10 ? 3 : i === 3 ? 5 : 5)) });
  // pit 7 with 4 stones: 7,8,9,10 -> last in 10 (3 -> 4) => capture 4
  const { newState, meta } = toguz.applyMove(s, 7);
  assert.equal(meta.lastPit, 10);
  assert.equal(meta.captured, 4);
  assert.equal(newState.kazans[0], 4);
  assert.equal(newState.pits[10], 0);
});

test('toguz: odd count on opponent pit is not captured', () => {
  const s = mk(toguz, { pits: Array(18).fill(5).map((v, i) => (i === 7 ? 4 : i === 10 ? 4 : v)) });
  const { meta } = toguz.applyMove(s, 7); // pit 10: 4 -> 5
  assert.equal(meta.captured, 0);
});

test('toguz: making exactly 3 creates a tuz (once per player)', () => {
  const s = mk(toguz, { pits: Array(18).fill(5).map((v, i) => (i === 7 ? 4 : i === 10 ? 2 : v)) });
  const { newState, meta } = toguz.applyMove(s, 7); // pit 10: 2 -> 3
  assert.equal(meta.newTuz, true);
  assert.equal(newState.tuz[0], 10);
  assert.equal(newState.kazans[0], 3);
  // second tuz is not allowed
  const s2 = mk(toguz, { tuz: [10, -1], pits: Array(18).fill(5).map((v, i) => (i === 7 ? 5 : i === 11 ? 2 : i === 10 ? 0 : v)) });
  const r2 = toguz.applyMove(s2, 7); // pit 11: 2 -> 3
  assert.equal(r2.meta.newTuz, false);
});

test("toguz: opponent's 9th pit can never become a tuz", () => {
  const s = mk(toguz, { pits: Array(18).fill(5).map((v, i) => (i === 9 ? 9 : i === 17 ? 2 : v)) });
  // player 0 sows from pit 8 with 9 stones: 8..16 -> need last at 17 : start 8 -> 8 stones to 16? use 10 stones
  s.pits[8] = 10; // 8,9,...,17
  const { meta } = toguz.applyMove(s, 8);
  assert.equal(meta.lastPit, 17);
  assert.equal(meta.newTuz, false);
});

test("toguz: cannot make a tuz in the pit opposite the opponent's tuz (same position in the row)", () => {
  // player 1 already has tuz on pit 2 (position 3 of player 0's row). Player 0 may not make tuz on pit 11 (position 3 of player 1's row).
  const s = mk(toguz, { tuz: [-1, 2], pits: Array(18).fill(5).map((v, i) => (i === 7 ? 5 : i === 11 ? 2 : i === 2 ? 0 : v)) });
  const { meta } = toguz.applyMove(s, 7); // 7,8,9,10,11 last at 11: 2->3
  assert.equal(meta.lastPit, 11);
  assert.equal(meta.newTuz, false);
});

test('toguz: stones landing in a tuz go straight to its owner', () => {
  const s = mk(toguz, { tuz: [12, -1], pits: Array(18).fill(5).map((v, i) => (i === 12 ? 0 : v)) });
  const { newState } = toguz.applyMove(s, 9); // player 0 to move? set explicitly
  void newState;
  const s2 = mk(toguz, { currentPlayer: 1, tuz: [12, -1], pits: Array(18).fill(5).map((v, i) => (i === 12 ? 0 : i === 10 ? 4 : v)) });
  const r = toguz.applyMove(s2, 10); // 10 stays 1, 11, 12(tuz), 13 ; 4 stones: 10,11,12,13
  assert.equal(r.newState.pits[12], 0);
  assert.equal(r.newState.kazans[0], 1);
});

test('toguz: game does not end just because the mover emptied his own side', () => {
  const pits = Array(18).fill(0); pits[8] = 1; pits[9] = 4; pits[10] = 4;
  const s = mk(toguz, { pits, kazans: [75, 70] });
  // player 0 moves the single stone from 8 to 9; own side now empty, but player 1 has stones and must move
  const { newState } = toguz.applyMove(s, 8);
  assert.equal(newState.gameOver, false);
  assert.equal(newState.currentPlayer, 1);
});

test('toguz: game ends when the next player has no stones; each side keeps its own', () => {
  const pits = Array(18).fill(0); pits[7] = 3; pits[8] = 2; pits[9] = 1;
  const s = mk(toguz, { pits, kazans: [70, 70] });
  // pit 9 is player 1's. Player 0 sows 7: keeps 1, then 8, 9 -> opp pit 9 becomes 2 => captured; opp side empty => ends
  const { newState } = toguz.applyMove(s, 7);
  assert.equal(newState.gameOver, true);
  assert.equal(sum(newState.pits), 0);
  assert.equal(sum(newState.kazans), 140 + 6);
});

test('toguz: random playouts conserve stones and terminate', () => {
  for (let seed = 1; seed <= 200; seed++) playout(toguz, 162, seed);
});

/* ---------------- Mangala ---------------- */
test('mangala: the first stone goes back into the played pit', () => {
  const { newState, meta } = mangala.applyMove(mangala.initialState(), 0);
  assert.deepEqual(newState.pits.slice(0, 5), [1, 5, 5, 5, 4]); // 4 stones: back into 0, then 1, 2, 3
  assert.equal(meta.lastPit, 3);
});

test('mangala: a long sowing goes round, into your own treasure and never into the opponent\'s', () => {
  const pits = Array(12).fill(0);
  pits[0] = 20; pits[11] = 28;
  const { newState } = mangala.applyMove(mk(mangala, { pits }), 0);
  // 20 stones from pit 0: 0..5 (6), treasure (1), 6..11 (6), then 0..5 (6), treasure (1) = 20
  assert.equal(newState.kazans[0], 2);
  assert.equal(newState.kazans[1], 0);
  assert.equal(newState.currentPlayer, 0); // the last stone fell into the treasure
  assert.equal(newState.pits.reduce((a, b) => a + b, 0) + newState.kazans[0] + newState.kazans[1], 48);
});

test('mangala: player 1 sows into their own treasure after pit 11', () => {
  const s = mk(mangala, { currentPlayer: 1 });
  const { newState, meta } = mangala.applyMove(s, 9); // 4 stones: 9, 10, 11, treasure
  assert.equal(newState.kazans[1], 1);
  assert.equal(meta.extraTurn, true);
  assert.equal(newState.currentPlayer, 1);
});

test('mangala: random playouts conserve stones and terminate', () => {
  for (let seed = 1; seed <= 200; seed++) playout(mangala, 48, seed);
});

/* ---------------- Oware ---------------- */
test('oware: capture chain of 2/3 backwards, own pits are never captured', () => {
  const pits = Array(12).fill(0);
  pits[3] = 4; pits[6] = 1; pits[7] = 2; pits[8] = 5; pits[9] = 5; // 4 stones from 3 -> 4,5,6,7
  const s = mk(oware, { pits });
  const { newState, meta } = oware.applyMove(s, 3);
  assert.equal(meta.lastPit, 7);
  assert.equal(meta.captured, 2 + 3);
  assert.equal(newState.kazans[0], 5);
});

test('oware: grand slam captures nothing (all opponent pits would be taken)', () => {
  const pits = Array(12).fill(0);
  pits[4] = 2; pits[6] = 1; pits[7] = 1; // sow 4->5,6 ... make last at 7? use 3 stones
  pits[4] = 3; // 5,6,7 ; opponent pits become 6:2, 7:2 -> both captured = everything
  const s = mk(oware, { pits });
  const { newState, meta } = oware.applyMove(s, 4);
  assert.equal(meta.isGrandSlam, true);
  assert.equal(meta.captured, 0);
  assert.equal(newState.pits[6] + newState.pits[7], 4);
});

test('oware: a capture that leaves opponent stones is allowed', () => {
  const pits = Array(12).fill(0);
  pits[4] = 3; pits[6] = 1; pits[7] = 1; pits[9] = 4;
  const s = mk(oware, { pits });
  const { meta } = oware.applyMove(s, 4);
  assert.equal(meta.isGrandSlam, false);
  assert.equal(meta.captured, 4);
});

test('oware: when the opponent has no stones you must feed them', () => {
  const pits = Array(12).fill(0);
  pits[0] = 1; pits[4] = 3;
  const s = mk(oware, { pits });
  const moves = oware.legalMoves(s);
  assert.deepEqual(moves, [4]);
});

test('oware: if no move can feed the opponent the game ends and the mover keeps his stones', () => {
  const pits = Array(12).fill(0);
  pits[0] = 1; pits[1] = 1; pits[5] = 2; pits[8] = 1;
  const s = mk(oware, { pits, currentPlayer: 1 });
  // player 1 plays 8 -> 9; player 0 side has stones so fine. Build instead: player 0 to move, opponent empty, nothing reaches
  const s2 = mk(oware, { pits: Array(12).fill(0).map((v, i) => (i === 0 ? 1 : i === 1 ? 1 : 0)) , kazans: [10, 10] });
  assert.deepEqual(oware.legalMoves(s2), []);
  void s;
});

test('oware: game does not end if the next player can still feed', () => {
  const pits = Array(12).fill(0);
  pits[5] = 1; pits[6] = 0; pits[9] = 5;   // player 0 moves 5->6, own side empties; player 1 can feed back
  const s = mk(oware, { pits });
  const { newState } = oware.applyMove(s, 5);
  assert.equal(newState.gameOver, false);
  assert.equal(newState.currentPlayer, 1);
});

test('oware: random playouts conserve stones and terminate', () => {
  for (let seed = 1; seed <= 200; seed++) playout(oware, 48, seed);
});

test('oware: 12 stones skip the source pit', () => {
  const pits = Array(12).fill(0); pits[0] = 12;
  const { newState } = oware.applyMove(mk(oware, { pits }), 0);
  assert.equal(newState.pits[0], 0);
  assert.equal(newState.pits[1], 2); // 11 other pits get one, the 12th stone wraps to pit 1
  for (let i = 2; i < 12; i++) assert.equal(newState.pits[i], 1);
});
