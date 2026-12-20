// Mangala (modern Turkish rules): checks from the requirements document (MG-1..MG-8) that the worked examples in
// rulesScenarios.js do not cover.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const state = (pits, kazans = [0, 0], currentPlayer = 0) => ({ ...L.initialState(), pits, kazans, currentPlayer });
const total = (s) => s.pits.reduce((a, b) => a + b, 0) + s.kazans[0] + s.kazans[1];

test('MG-1: 6 pits each, 4 stones in every pit, 48 stones, empty treasures, player 0 first', () => {
  const s = L.initialState();
  assert.deepEqual(s.pits, Array(12).fill(4));
  assert.deepEqual(s.kazans, [0, 0]);
  assert.equal(s.currentPlayer, 0);
  assert.equal(total(s), L.TOTAL_STONES);
});

test('MG-2: player 1 sows into their own treasure after pit 11 and skips the treasure of player 0', () => {
  // pit 8 holds 12 stones: itself, 9, 10, 11, the own treasure, pits 0..5, and the last one into pit 6 (not empty, so no capture)
  const s = state([1, 1, 1, 1, 1, 1, 1, 0, 12, 0, 0, 1], [0, 0], 1);
  const r = L.applyMove(s, 8);
  assert.equal(r.newState.kazans[1], 1, 'one stone into the own treasure');
  assert.equal(r.newState.kazans[0], 0, 'the opponent\'s treasure is skipped');
  assert.deepEqual(r.newState.pits.slice(0, 6), [2, 2, 2, 2, 2, 2]);
  assert.equal(r.newState.pits[6], 2);
});

test('MG-3: a single stone moves to the next pit and does not stay in its own', () => {
  const r = L.applyMove(state([0, 0, 0, 0, 1, 4, 4, 4, 4, 4, 4, 4]), 4);
  assert.equal(r.newState.pits[4], 0);
  assert.equal(r.newState.pits[5], 5);
});

test('MG-4: several extra turns in a row, the same player each time', () => {
  // pit 5 with 2 stones, pit 4 with 3: both end in the treasure; after pit 4 the pit 5 holds 2 again
  let s = state([4, 4, 4, 4, 3, 2, 4, 4, 4, 4, 4, 4]);
  for (const pit of [5, 4, 5]) {
    const r = L.applyMove(s, pit);
    assert.equal(r.meta.extraTurn, true, `pit ${pit}`);
    assert.equal(r.newState.currentPlayer, 0);
    s = r.newState;
  }
  assert.equal(s.kazans[0], 3);
});

test('MG-5: an opponent pit made even by the last stone is taken, also when it becomes 2; an odd count is left', () => {
  const even = L.applyMove(state([4, 4, 4, 4, 4, 3, 1, 4, 4, 4, 4, 4]), 5); // pit 5, the treasure, then pit 6: it becomes exactly 2
  assert.equal(even.meta.captured, 2);
  assert.equal(even.newState.pits[6], 0);
  assert.equal(even.newState.kazans[0], 1 + 2, 'one stone passed the treasure, two captured');
  const odd = L.applyMove(state([4, 4, 4, 4, 4, 3, 2, 4, 4, 4, 4, 4]), 5); // pit 6 becomes 3
  assert.equal(odd.meta.captured, 0);
  assert.equal(odd.newState.pits[6], 3);
});

test('MG-6/MG-7: the empty-pit capture ends the turn; with the pit across empty the stone stays', () => {
  const take = L.applyMove(state([1, 0, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4]), 0);
  assert.equal(take.meta.captured, 1 + 4);
  assert.equal(take.newState.currentPlayer, 1, 'a capture ends the turn');
  const stay = L.applyMove(state([1, 0, 4, 4, 4, 4, 4, 4, 4, 4, 0, 4]), 0); // pit 10 faces pit 1
  assert.equal(stay.newState.pits[1], 1);
  assert.equal(stay.meta.captured, 0);
});

test('MG-8: the game also ends when the mover empties the opponent\'s side', () => {
  // the last stone makes pit 6 even (2) and takes it; player 1 has nothing left, so player 1 takes the rest of the stones
  const s = state([0, 0, 0, 0, 0, 3, 1, 0, 0, 0, 0, 0], [20, 20]);
  const r = L.applyMove(s, 5);
  assert.equal(r.newState.gameOver, true);
  assert.equal(r.meta.captured, 2);
  assert.equal(total(r.newState), 44, 'no stone is lost');
  assert.deepEqual(r.newState.pits, Array(12).fill(0));
});

test('MG-8: the game ends when the mover empties their own side; the leftover goes to the player whose side is empty', () => {
  const r = L.applyMove(state([0, 0, 0, 0, 0, 1, 5, 0, 0, 0, 0, 0], [20, 20]), 5);
  assert.equal(r.newState.gameOver, true);
  assert.equal(total(r.newState), 46);
  assert.equal(r.newState.kazans[0], 20 + 1 + 5, 'the stone into the treasure, then the five of the other side');
});

test('VERIFY (reported, not changed): the pit that is played is not skipped on a long sowing', () => {
  // the ring has 13 places (6 pits, the treasure, 6 pits). 14 stones from pit 0: the first goes into pit 0, the
  // fourteenth comes round into pit 0 again, so it ends with two stones (and the last stone makes no empty-pit capture)
  const s = state([14, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1], [0, 0]);
  const r = L.applyMove(s, 0);
  assert.equal(r.newState.pits[0], 2);
  assert.equal(r.meta.lastPit, 0);
  assert.equal(r.meta.captured, 0);
  assert.equal(total(r.newState), 20);
});

test('random games conserve stones', () => {
  let x = 9;
  const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
  for (let g = 0; g < 100; g++) {
    let s = L.initialState();
    for (let n = 0; n < 2000 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, moves[Math.floor(rnd() * moves.length)]).newState;
      assert.equal(total(s), L.TOTAL_STONES);
    }
  }
});

test('app rule: 50 moves each (100 plies) without a stone into a treasure end the game; everyone keeps their own side', () => {
  // pit 0 moves one stone into the empty pit 1; the pit across (10) is empty, so nothing is taken
  const s = { ...state([1, 0, 0, 2, 0, 0, 0, 0, 1, 0, 0, 0], [3, 2]), quiet: L.QUIET_LIMIT - 1 };
  const r = L.applyMove(s, 0).newState;
  assert.equal(r.gameOver, true);
  assert.deepEqual(r.kazans, [6, 3]);
  assert.equal(r.winner, 0);
  assert.equal(r.pits.reduce((a, b) => a + b, 0), 0);
});

test('app rule: a stone into a treasure resets the count; a state without the count starts from 0', () => {
  // 3 stones from pit 4 end in the own treasure (pit 4 -> 4, 5, treasure)
  const s = { ...state([0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 4], [0, 0]), quiet: 50 };
  const r = L.applyMove(s, 4).newState;
  assert.equal(r.quiet, 0);
  const { quiet, ...old } = state([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  assert.equal(L.applyMove(old, 0).newState.quiet, 1);
  assert.equal(quiet, 0);
});

test('GEN-5: every random game ends, within the proven bound (stones x limit)', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let g = 0; g < 300; g++) {
    let s = L.initialState();
    let n = 0;
    while (!s.gameOver) {
      const m = L.legalMoves(s);
      s = L.applyMove(s, m[Math.floor(rnd() * m.length)]).newState;
      assert.ok(++n <= L.TOTAL_STONES * L.QUIET_LIMIT);
    }
    assert.equal(s.kazans[0] + s.kazans[1], L.TOTAL_STONES, 'no stone is lost');
  }
});
