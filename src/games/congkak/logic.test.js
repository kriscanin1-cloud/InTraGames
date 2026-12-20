// Congkak: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const zeros = (changes) => Array.from({ length: 14 }, (_, i) => changes[i] ?? 0);
const state = (pits, kazans = [0, 0], extra = {}) => ({ ...L.initialState(), pits, kazans, ...extra });

test('start: 98 seeds, seven in each hole, player 0 moves first', () => {
  const s = L.initialState();
  assert.equal(s.pits.reduce((a, b) => a + b, 0), L.TOTAL_STONES);
  assert.ok(s.pits.every((v) => v === 7));
  assert.equal(s.currentPlayer, 0);
});

test('player 1 sows towards its own store and skips the store of player 0', () => {
  // hole 13 with 3 seeds: store, hole 0, hole 1
  const after = L.applyMove(state(zeros({ 13: 3, 4: 1, 5: 1 }), [0, 0], { currentPlayer: 1 }), 13).newState;
  assert.deepEqual(after.kazans, [0, 1]);
  assert.equal(after.pits[0], 1);
  assert.equal(after.pits[1], 1);
});

test('a relay can go on across several occupied holes', () => {
  // hole 0 (1 seed) -> hole 1 (2 seeds) -> picks up 2 -> holes 2, 3; hole 3 held 1 seed -> picks up 2 -> holes 4, 5; hole 5 is empty: capture
  const after = L.applyMove(state(zeros({ 0: 1, 1: 1, 3: 1, 13: 5, 8: 1 })), 0).newState;
  // 0 -> 1 (now 2) relay -> 2, 3 (3 holds 2) relay -> 4, 5 (5 empty): take that seed + hole 8 (across 5 is 8)
  assert.equal(after.kazans[0], 2);
  assert.equal(after.pits[8], 0);
  assert.equal(after.currentPlayer, 1);
});

test('the game ends when the player to move has no seeds, even after an extra turn', () => {
  // the last seeds of player 0 go into its store; player 0 must move again but has none: player 1 keeps its own side
  const after = L.applyMove(state(zeros({ 6: 1, 9: 4 }), [40, 53 - 4]), 6).newState;
  assert.equal(after.gameOver, true);
  assert.deepEqual(after.kazans, [41, 53]);
  assert.equal(after.winner, 1);
});

test('every turn puts at least one seed into the mover\'s store (so a game is bounded)', () => {
  let s = L.initialState();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let turns = 0;
  while (!s.gameOver) {
    const before = s.kazans[s.currentPlayer];
    const moves = L.legalMoves(s);
    const p = s.currentPlayer;
    s = L.applyMove(s, moves[Math.floor(rnd() * moves.length)]).newState;
    if (!s.gameOver) assert.ok(s.kazans[p] > before, 'the store grew');
    assert.ok(++turns <= 98 + 1);
  }
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(500 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 400 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 3, timeMs: 40, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 14, `won only ${wins} of ${games}`);
});
