// Alquerque: rules from the specification, beyond the worked examples in rulesScenarios.js.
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
const pos = (light, dark, extra = {}) => ({ ...L.initialState(), board: board(light, dark), plies: 10, ...extra });
const mv = (a, b) => L.encodeMove(at(a), at(b));

test('start: 12 each; the two bottom rows and d3 e3 are Light, the two top rows and a3 b3 are Dark; the centre is empty', () => {
  const s = L.initialState();
  assert.equal(s.board.filter((v) => v === 1).length, 12);
  assert.equal(s.board.filter((v) => v === 2).length, 12);
  for (const l of ['a1', 'e1', 'a2', 'e2', 'd3', 'e3']) assert.equal(s.board[at(l)], 1, l);
  for (const l of ['a5', 'e5', 'a4', 'e4', 'a3', 'b3']) assert.equal(s.board[at(l)], 2, l);
  assert.equal(s.board[at('c3')], 0);
});

test('Dark moves down the board: forward for Dark is towards row 1, and never up', () => {
  const s = pos('', 'c3', { currentPlayer: 1, board: board('a1', 'c3') });
  assert.deepEqual(L.legalMoves(s).map((m) => L.decodeMove(m).to).sort((a, b) => a - b), ['c2', 'b2', 'd2', 'b3', 'd3'].map(at).sort((a, b) => a - b));
});

test('no diagonal step or jump from a point without a diagonal', () => {
  // c4 has no diagonal lines: Light cannot step to d3's neighbours diagonally, nor jump over d3 diagonally
  const s = pos('c4', 'd3');
  assert.equal(L.isLegalMove(s, mv('c4', 'd3')), false);
  assert.equal(L.isLegalMove(s, mv('c4', 'e2')), false);
});

test('a chain may change direction, must go on, and ends when no jump is left', () => {
  let s = pos('a1', 'b2 d2');
  s = L.applyMove(s, mv('a1', 'c3')).newState;
  assert.equal(s.currentPlayer, 0);
  assert.deepEqual(L.legalMoves(s), [mv('c3', 'e1')]);
  s = L.applyMove(s, mv('c3', 'e1')).newState;
  assert.equal(s.board.filter((v) => v === 2).length, 0);
  assert.equal(s.gameOver, true);
  assert.equal(s.winner, 0);
});

test('with several captures the player chooses, and a step is never offered then', () => {
  const s = pos('c3', 'b4 d4');
  assert.deepEqual(L.legalMoves(s), [mv('c3', 'a5'), mv('c3', 'e5')].sort((a, b) => a - b));
  const moves = L.legalMoves(s).map((m) => L.decodeMove(m));
  assert.ok(moves.every((m) => Math.abs(m.to - m.from) !== 1 && Math.abs(m.to - m.from) !== 5 && Math.abs(m.to - m.from) !== 4 && Math.abs(m.to - m.from) !== 6), 'only jumps');
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(500 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 600 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 3, timeMs: 40, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 16, `won only ${wins} of ${games}`);
});
