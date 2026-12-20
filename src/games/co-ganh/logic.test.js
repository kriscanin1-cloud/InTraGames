// Cờ gánh: rules from the specification, beyond the worked examples in rulesScenarios.js.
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
const colour = (s, l) => s.board[at(l)];

test('start: 8 each, 16 in all; Light holds a1-e1, a2, e2 and a3, Dark a5-e5, a4, e4 and e3; the rest is empty', () => {
  const s = L.initialState();
  assert.equal(s.board.filter((v) => v === 1).length, 8);
  assert.equal(s.board.filter((v) => v === 2).length, 8);
  for (const l of ['a1', 'b1', 'c1', 'd1', 'e1', 'a2', 'e2', 'a3']) assert.equal(colour(s, l), 1, l);
  for (const l of ['a5', 'b5', 'c5', 'd5', 'e5', 'a4', 'e4', 'e3']) assert.equal(colour(s, l), 2, l);
  assert.deepEqual(L.checkInvariants(s), []);
});

test('gánh works along any line, also a diagonal, and several lines at once (chầu 4)', () => {
  // Light lands on c3: dark on b3 d3 (across) and c4 c2 (down) are all carried
  const s = pos('b2 a1', 'b3 d3 c4 c2 e5');
  const r = L.applyMove(s, mv('b2', 'c3'));
  assert.equal(r.meta.captured, 4);
  for (const l of ['b3', 'd3', 'c4', 'c2', 'c3']) assert.equal(colour(r.newState, l), 1, l);
  // and along a diagonal: c3 between b4 and d2
  const t = L.applyMove(pos('b3 a1', 'b4 d2 e5'), mv('b3', 'c3'));
  assert.equal(colour(t.newState, 'b4'), 1);
  assert.equal(colour(t.newState, 'd2'), 1);
});

test('no gánh across a gap in the lines: from a point without diagonals the diagonal neighbours are not on a line', () => {
  // c4 has no diagonals: dark on b4 and d4 is flanked across, dark on b3/d5 is not on a line through c4
  const s = pos('c3 a1', 'b4 d4 b5 d5');
  const r = L.applyMove(s, mv('c3', 'c4'));
  assert.equal(colour(r.newState, 'b4'), 1);
  assert.equal(colour(r.newState, 'd4'), 1);
  const t = L.applyMove(pos('c3 a1', 'b5 d5 e1'), mv('c3', 'c4'));
  assert.equal(colour(t.newState, 'b5'), 2, 'b5 and d5 are not on a line through c4');
});

test('a piece that steps between two enemies on its own is not turned by that: only the mover captures', () => {
  const s = pos('b3', 'a3 c3 e5', { currentPlayer: 1 });
  // Dark moves e5-d5; nothing around. Light's piece on b3 sits between two dark pieces and stays Light's
  const r = L.applyMove(s, mv('e5', 'd5'));
  assert.equal(colour(r.newState, 'b3'), 1);
});

test('vây turns a whole group of enemy pieces that has no empty point beside it', () => {
  // dark a5 and b5 form a group in the corner. a5 touches a4, b4 and b5; b5 (no diagonals) touches a5, c5 and b4.
  // Light holds a4, b4 and c5, so the group has no empty point beside it once nothing else is open: c4 is not a neighbour of b5
  const s = pos('a4 c5 b4 c3', 'a5 b5 e1');
  const r = L.applyMove(s, mv('c3', 'c4'));
  assert.equal(colour(r.newState, 'a5'), 1);
  assert.equal(colour(r.newState, 'b5'), 1);
  assert.equal(r.meta.captured, 2);
});

test('pieces never leave the board: 16 in every position of a long random game, and games always end', () => {
  let s = L.initialState();
  let r = 3;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 400 && !s.gameOver; n++) {
    const moves = L.legalMoves(s);
    s = L.applyMove(s, moves[Math.floor(rnd() * moves.length)]).newState;
    assert.deepEqual(L.checkInvariants(s), []);
  }
  assert.ok(s.gameOver);
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(900 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 600 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 3, timeMs: 40, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 16, `won only ${wins} of ${games}`);
});
