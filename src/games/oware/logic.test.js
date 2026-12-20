// Oware (Abapa): checks from the requirements document (OW-1..OW-6) that the worked examples in rulesScenarios.js and
// games.test.js do not cover.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const state = (pits, over = {}) => ({ ...L.initialState(), pits, ...over });
const fill = (changes, base = 4) => Array.from({ length: 12 }, (_, i) => changes[i] ?? base);
const zeros = (changes) => fill(changes, 0);
const sum = (a) => a.reduce((x, y) => x + y, 0);

test('OW-1: 6 houses each, 4 seeds in each, 48 seeds, player 0 first', () => {
  const s = L.initialState();
  assert.deepEqual(s.pits, Array(12).fill(4));
  assert.equal(sum(s.pits), L.TOTAL_STONES);
  assert.equal(s.currentPlayer, 0);
});

test('OW-2: 12 and 23 seeds skip the origin house on every lap; the stores are never sown into', () => {
  const twelve = L.applyMove(state(fill({ 0: 12 }, 0)), 0);
  assert.equal(twelve.newState.pits[0], 0);
  assert.equal(twelve.meta.lastPit, 1, '11 houses get one each, the twelfth seed starts the next lap at house 1');
  const twentyThree = L.applyMove(state(fill({ 0: 23 }, 0)), 0);
  assert.equal(twentyThree.newState.pits[0] + (twentyThree.meta.captured || 0), twentyThree.newState.pits[0], 'origin stays empty');
  assert.equal(twentyThree.newState.pits[0], 0);
  assert.equal(twentyThree.meta.lastPit, 1, '22 seeds fill the 11 houses twice, the 23rd lands in house 1 again');
  assert.equal(sum(twentyThree.newState.pits) + sum(twentyThree.newState.kazans), 23);
});

test('OW-3: only the opponent\'s house made 2 or 3 by the last seed is taken; 1 and 4 are not', () => {
  const one = L.applyMove(state(fill({ 5: 1, 6: 0 }, 5)), 5); // house 6 becomes 1
  assert.equal(one.meta.captured, 0);
  const four = L.applyMove(state(fill({ 5: 1, 6: 3 }, 5)), 5); // becomes 4
  assert.equal(four.meta.captured, 0);
  const two = L.applyMove(state(fill({ 5: 1, 6: 1 }, 5)), 5); // becomes 2
  assert.equal(two.meta.captured, 2);
  const three = L.applyMove(state(fill({ 5: 1, 6: 2 }, 5)), 5); // becomes 3
  assert.equal(three.meta.captured, 3);
});

test('OW-3: a capture chain never continues onto the mover\'s own side', () => {
  // player 0: the single seed of house 5 makes house 6 exactly 2; house 5 and house 4 are the mover's and are left alone
  const s = L.applyMove(state(fill({ 5: 1, 6: 1, 4: 2 }, 5)), 5);
  assert.equal(s.meta.captured, 2);
  assert.equal(s.newState.pits[4], 2, 'house 4 of the mover is untouched');
  // two seeds from house 4 end in house 6 and make it 2; house 5 holds 3 after the sowing, but it is the mover's own
  const r = L.applyMove(state(fill({ 4: 2, 5: 2, 6: 1 }, 5)), 4);
  assert.equal(r.meta.lastPit, 6);
  assert.equal(r.meta.captured, 2);
  assert.equal(r.newState.pits[5], 3);
  // for player 1 the chain stops at house 0 and does not run on into house 11
  const t = L.applyMove(state(fill({ 11: 1, 0: 1, 10: 2 }, 5), { currentPlayer: 1 }), 11);
  assert.equal(t.meta.captured, 2);
  assert.equal(t.newState.pits[10], 2, 'house 10 of player 1 is untouched');
});

test('OW-4: a grand slam move is legal and captures nothing', () => {
  const s = state(zeros({ 5: 6, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1 }));
  assert.ok(L.legalMoves(s).includes(5));
  const r = L.applyMove(s, 5);
  assert.equal(r.meta.captured, 0);
  assert.equal(r.meta.isGrandSlam, true);
  assert.equal(r.newState.kazans[0], 0);
});

test('OW-5: when the opponent has no seeds, every move that does not feed them is missing', () => {
  const s = state(zeros({ 0: 1, 1: 1, 4: 2, 5: 3 }));
  assert.deepEqual(L.legalMoves(s), [4, 5], 'houses 0 and 1 cannot reach the other side');
});

test('OW-5: if no move can feed the opponent the game ends and the mover keeps the seeds on their own side', () => {
  // player 1 plays the last seed to house 0; player 0 then has 2 seeds in house 0, which cannot reach player 1's side
  const r = L.applyMove(state(zeros({ 0: 1, 11: 1 }), { currentPlayer: 1, kazans: [20, 20] }), 11);
  assert.equal(r.newState.gameOver, true);
  assert.deepEqual(r.newState.kazans, [22, 20]);
  assert.equal(sum(r.newState.pits), 0);
});

test('OW-6: 25 seeds end the game at once; the rest stays with its own side', () => {
  const s = state(fill({ 5: 1, 6: 1, 7: 4 }, 4), { kazans: [23, 5] });
  const r = L.applyMove(s, 5); // takes house 6 (2 seeds): 23 + 2 = 25
  assert.equal(r.newState.gameOver, true);
  assert.equal(r.newState.winner, 0);
  assert.equal(sum(r.newState.pits), 0);
  assert.equal(sum(r.newState.kazans), sum(s.pits) + 28, 'no seed is lost');
});

test('app rule: a grand slam is legal and a capture-free game ends after 60 moves in a row, each side keeping its seeds', () => {
  assert.equal(L.QUIET_LIMIT, 60);
  const s = state(fill({}, 1), { quiet: L.QUIET_LIMIT - 1, kazans: [10, 14] });
  const r = L.applyMove(s, 0);
  assert.equal(r.newState.gameOver, true);
  assert.equal(sum(r.newState.pits), 0);
  assert.equal(sum(r.newState.kazans), 12 + 24);
});
