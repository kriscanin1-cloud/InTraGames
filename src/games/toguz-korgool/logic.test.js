// Toguz Korgool (the shared tournament rules): checks from the requirements document (TK-1..TK-7) that the worked examples
// in rulesScenarios.js and games.test.js do not cover.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const state = (pits, over = {}) => ({ ...L.initialState(), pits, ...over });
const fill = (changes, base = 9) => Array.from({ length: 18 }, (_, i) => changes[i] ?? base);
const sum = (a) => a.reduce((x, y) => x + y, 0);

test('TK-1: 9 pits each, 9 stones in each, 162 stones, empty kazans, player 0 first', () => {
  const s = L.initialState();
  assert.deepEqual(s.pits, Array(18).fill(9));
  assert.deepEqual(s.kazans, [0, 0]);
  assert.deepEqual(s.tuz, [-1, -1]);
  assert.equal(s.currentPlayer, 0);
  assert.equal(sum(s.pits), L.TOTAL_STONES);
});

test('TK-2: 10 stones in your first pit end in the opponent\'s first pit; 9 end in your ninth', () => {
  const ten = L.applyMove(state(fill({ 0: 10 })), 0);
  assert.equal(ten.meta.lastPit, 9);
  assert.equal(ten.newState.pits[0], 1, 'the first stone stays in the pit');
  const nine = L.applyMove(state(fill({ 0: 9 })), 0);
  assert.equal(nine.meta.lastPit, 8);
});

test('TK-2: a tuz is never chosen for a move: its stones are paid out at once, so it is always empty', () => {
  let s = state(fill({ 7: 4, 10: 2 }));
  s = L.applyMove(s, 7).newState; // player 0 makes pit 10 a tuz
  assert.equal(s.tuz[0], 10);
  assert.equal(s.pits[10], 0);
  assert.ok(!L.legalMoves({ ...s, currentPlayer: 1 }).includes(10));
});

test('TK-4: the opponent\'s ninth pit cannot become a tuz for player 1 either', () => {
  // player 1 sows 12 stones from pit 15 round to pit 8 (player 0's ninth pit): the last stone makes it exactly 3
  const r = L.applyMove(state(fill({ 8: 2, 15: 12 }), { currentPlayer: 1 }), 15);
  assert.equal(r.meta.lastPit, 8);
  assert.equal(r.newState.pits[8], 3, 'left alone');
  assert.equal(r.newState.tuz[1], -1);
});

test('TK-4: the pit with the same number as the opponent\'s tuz cannot become a tuz; another pit can', () => {
  // player 0 has a tuz in pit 10 (the second pit of player 1). Player 1 makes pit 1 (the second pit of player 0) exactly 3
  const same = L.applyMove(state(fill({ 1: 2, 16: 4, 10: 0 }), { currentPlayer: 1, tuz: [10, -1] }), 16);
  assert.equal(same.meta.lastPit, 1);
  assert.equal(same.newState.tuz[1], -1);
  assert.equal(same.newState.pits[1], 3);
  // with the tuz of player 0 in pit 11 instead, the same move makes a tuz
  const other = L.applyMove(state(fill({ 1: 2, 16: 4, 11: 0 }), { currentPlayer: 1, tuz: [11, -1] }), 16);
  assert.equal(other.newState.tuz[1], 1);
  assert.equal(other.newState.pits[1], 0);
});

test('TK-4: a second tuz is impossible, also for player 1', () => {
  const s = state(fill({ 16: 4, 1: 2 }), { currentPlayer: 1, tuz: [-1, 5], pits: fill({ 16: 4, 1: 2, 5: 0 }) });
  const r = L.applyMove(s, 16); // 16, 17, 0, 1: the last stone makes pit 1 exactly 3
  assert.equal(r.meta.lastPit, 1);
  assert.equal(r.newState.pits[1], 3, 'left alone');
  assert.equal(r.newState.tuz[1], 5);
});

test('TK-5: stones that player 1 sows through their own tuz go to player 1\'s kazan', () => {
  // player 1 owns the tuz on pit 2 (on player 0's side) and sows 13 stones from pit 9, over the tuz to pit 3
  const s = state(fill({ 2: 0, 9: 13 }), { currentPlayer: 1, tuz: [-1, 2] });
  const r = L.applyMove(s, 9);
  assert.equal(r.newState.pits[2], 0);
  assert.equal(r.meta.captured, 10, 'pit 3 became 10: even, taken');
  assert.equal(r.newState.kazans[1], 1 + 10, 'the stone that landed in the tuz, and the capture');
  assert.equal(sum(r.newState.pits) + sum(r.newState.kazans), sum(s.pits));
});

test('TK-5: stones that player 0 sows into the tuz of player 1 go to player 1', () => {
  const s = state(fill({ 2: 0, 0: 5 }), { tuz: [-1, 2] });
  const r = L.applyMove(s, 0);
  assert.equal(r.newState.pits[2], 0);
  assert.equal(r.newState.kazans[1], 1);
});

test('TK-6/TK-7: 82 stones in a kazan end the game at once; the stones left stay with their own side and are added', () => {
  // player 0 sows 4 stones from pit 6: the last one makes pit 9 exactly 2, 2 stones are taken: 80 + 2 = 82
  const s = state(fill({ 6: 4, 9: 1 }, 4), { kazans: [80, 30] });
  const r = L.applyMove(s, 6);
  assert.equal(r.newState.gameOver, true);
  assert.equal(r.newState.winner, 0);
  assert.equal(sum(r.newState.pits), 0);
  assert.equal(sum(r.newState.kazans), sum(s.pits) + 110);
  assert.ok(r.newState.kazans[0] >= 82);
});

test('TK-6: the game ends when the player to move has no stones; each side keeps its own', () => {
  // the last stones of player 0 are sown to the other side and taken: player 1 has nothing left to play
  const s = state(Array.from({ length: 18 }, (_, i) => (i === 7 ? 3 : i === 8 ? 2 : i === 9 ? 1 : 0)), { kazans: [70, 70] });
  const r = L.applyMove(s, 7);
  assert.equal(r.newState.gameOver, true);
  assert.equal(sum(r.newState.kazans), 146);
});

test('app rule: 50 moves each (100 plies) without a stone into a kazan end the game; everyone keeps their own side', () => {
  const pits = Array(18).fill(0);
  pits[0] = 2; pits[4] = 1; pits[12] = 3;
  const s = { ...L.initialState(), pits, kazans: [10, 10], quiet: L.QUIET_LIMIT - 1 };
  const r = L.applyMove(s, 4).newState;
  assert.equal(r.gameOver, true);
  assert.deepEqual(r.kazans, [13, 13]);
  assert.equal(r.winner, 'draw');
});

test('app rule: a stone into a kazan (a capture or a tuz) resets the count', () => {
  const pits = Array(18).fill(0);
  pits[0] = 1; pits[1] = 5; pits[9] = 1; pits[10] = 1;
  // pit 0 -> pit 1 is own side: no progress
  const s = { ...L.initialState(), pits, quiet: 10 };
  assert.equal(L.applyMove(s, 0).newState.quiet, 11);
  // pit 8 holds 2 stones: the last lands in pit 9 (1 -> 2, even): captured
  const p2 = Array(18).fill(0);
  p2[8] = 2; p2[9] = 1; p2[0] = 1;
  const r = L.applyMove({ ...L.initialState(), pits: p2, quiet: 10 }, 8).newState;
  assert.equal(r.quiet, 0);
});

test('GEN-5: every random game ends, within the proven bound (stones x limit)', () => {
  let seed = 11;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let g = 0; g < 200; g++) {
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
