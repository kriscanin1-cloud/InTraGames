// Pallanguzhi: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const zeros = (changes) => Array.from({ length: 14 }, (_, i) => changes[i] ?? 0);
const state = (pits, kazans = [0, 0], extra = {}) => ({ ...L.initialState(), pits, kazans, ...extra });

test('start: 84 seeds, six in each pit, player 0 moves first', () => {
  const s = L.initialState();
  assert.equal(s.pits.reduce((a, b) => a + b, 0), L.TOTAL_STONES);
  assert.ok(s.pits.every((v) => v === 6));
  assert.equal(s.currentPlayer, 0);
});

test('sowing wraps round the board from pit 13 to pit 0', () => {
  const after = L.applyMove(state(zeros({ 12: 3, 4: 1 }), [0, 0], { currentPlayer: 1 }), 12).newState;
  assert.equal(after.pits[13], 1);
  assert.equal(after.pits[0], 1);
  assert.equal(after.pits[1], 1);
});

test('a pit that reaches four is taken by its owner at once, also in the middle of a sowing', () => {
  // pit 1 has 3 and is passed on the way: it becomes 4 and goes to player 0
  const after = L.applyMove(state(zeros({ 0: 3, 1: 3, 12: 1 })), 0).newState;
  assert.equal(after.pits[1], 0);
  assert.equal(after.kazans[0], 4);
});


test('seeds are conserved: pits plus seeds won stay 84 in random play, and every game ends', () => {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let g = 0; g < 30; g++) {
    let s = L.initialState();
    for (let n = 0; n < 2000 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, moves[Math.floor(rnd() * moves.length)]).newState;
      assert.equal(s.pits.reduce((a, b) => a + b, 0) + s.kazans[0] + s.kazans[1], L.TOTAL_STONES);
    }
    assert.equal(s.gameOver, true);
  }
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(600 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 400 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 3, timeMs: 40, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 14, `won only ${wins} of ${games}`);
});
