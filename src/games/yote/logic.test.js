// Yoté: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const board = (light, dark) => {
  const b = Array(L.POINTS).fill(0);
  for (const l of light.split(' ').filter(Boolean)) b[at(l)] = 1;
  for (const l of dark.split(' ').filter(Boolean)) b[at(l)] = 2;
  return b;
};
const pos = (light, dark, extra = {}) => ({ ...L.initialState(), board: board(light, dark), hand: [0, 0], plies: 30, ...extra });
const step = (a, b) => L.encodeStep(at(a), at(b));

test('start: an empty 5 x 6 board, twelve pieces in each hand, Light first; a step never collides with a placement', () => {
  const s = L.initialState();
  assert.equal(s.board.every((v) => v === 0), true);
  assert.deepEqual(s.hand, [12, 12]);
  assert.deepEqual(L.decodeMove(step('a5', 'b5')), { from: at('a5'), to: at('b5') });
  assert.deepEqual(L.decodeMove(L.encodePlace(at('b5'))), { from: null, to: at('b5') });
});

test('capturing is not compulsory: a step stays legal next to a possible jump; one jump per turn', () => {
  const s = pos('c3', 'd3 a1');
  assert.ok(L.isLegalMove(s, step('c3', 'e3')));
  assert.ok(L.isLegalMove(s, step('c3', 'c4')));
  const t = L.applyMove(pos('c3', 'd3 f3 a1 f5'), step('c3', 'e3')).newState;
  assert.equal(t.removing, 1, 'the second piece is taken before the turn passes, even if e3 could jump f3');
});

test('a jump needs an empty square right behind; no jump over your own piece, over two pieces or round a corner', () => {
  const s = pos('c3 e3', 'd3 d4');
  assert.equal(L.isLegalMove(s, step('c3', 'e3')), false, 'e3 is occupied');
  assert.equal(L.isLegalMove(s, step('c3', 'c5')), false, 'c4 is empty: no jump, and no two-square step');
});

test('the extra piece comes from the board only; with nothing left on the board the turn just ends', () => {
  const s = pos('c3', 'd3', { hand: [2, 4] });
  const after = L.applyMove(s, step('c3', 'e3')).newState;
  assert.equal(after.removing, 0);
  assert.equal(after.gameOver, false, 'four pieces are still in Dark\'s hand');
  assert.equal(after.currentPlayer, 1);
  assert.ok(L.legalMoves(after).every((m) => m < 30), 'Dark can only place now');
});

test('a player who cannot move ends the game and the one with more pieces wins (a rule of this app)', () => {
  // Dark's three pieces in the corner are walled in: no step, and every jump lands on an occupied square
  const s = pos('a3 a4 b2 b3 c1 c2 d1 f5', 'a1 a2 b1');
  const after = L.applyMove(s, step('f5', 'f4')).newState;
  assert.equal(after.gameOver, true);
  assert.equal(after.winner, 0);
});

test('100 plies without a capture are a draw', () => {
  const s = pos('c3', 'a1 f5', { quiet: 99 });
  const after = L.applyMove(s, step('c3', 'c4')).newState;
  assert.equal(after.gameOver, true);
  assert.equal(after.winner, 'draw');
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(700 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 600 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 3, timeMs: 40, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 16, `won only ${wins} of ${games}`);
});
