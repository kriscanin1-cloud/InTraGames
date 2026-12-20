// Awithlaknannai Mosona: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout, { NEIGHBOURS, LEAPS } from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const label = (i) => layout.nodes[i].label;
const board = (light, dark) => {
  const b = Array(L.POINTS).fill(0);
  for (const l of light.split(' ').filter(Boolean)) b[at(l)] = 1;
  for (const l of dark.split(' ').filter(Boolean)) b[at(l)] = 2;
  return b;
};
const pos = (light, dark, extra = {}) => ({ ...L.initialState(), board: board(light, dark), plies: 30, ...extra });
const mv = (a, b) => L.encodeMove(at(a), at(b));

test('board: 8 + 9 + 8 points; every outer point joins the two middle points it sits between', () => {
  assert.equal(layout.nodes.length, 25);
  assert.deepEqual(NEIGHBOURS[at('a3')].map(label).sort(), ['a2', 'b2', 'b3']);
  assert.deepEqual(NEIGHBOURS[at('e2')].map(label).sort(), ['d1', 'd2', 'd3', 'e1', 'e3', 'f2']);
  assert.equal(layout.edges.length, 8 + 2 * (16 + 7));
});

test('leaps go straight on: across the middle row along a diagonal, or along a row; never round a bend', () => {
  const from = (a) => LEAPS.filter(([f]) => f === at(a)).map(([, o, t]) => `${label(o)}>${label(t)}`).sort();
  assert.deepEqual(from('c3'), ['b3>a3', 'c2>b1', 'd2>d1', 'd3>e3'].sort());
  assert.deepEqual(from('e2'), ['d2>c2', 'f2>g2'].sort(), 'from a middle point a diagonal ends at the outer row');
});

test('start: 12 each, the outer row and the four middle points on the right; the centre is empty', () => {
  const s = L.initialState();
  assert.equal(s.board.filter((v) => v === 1).length, 12);
  assert.equal(s.board.filter((v) => v === 2).length, 12);
  assert.equal(s.board[at('e2')], 0);
  for (const l of ['f2', 'g2', 'h2', 'i2']) assert.equal(s.board[at(l)], 1, l); // Light sits at the bottom: its right is f..i
  for (const l of ['a2', 'b2', 'c2', 'd2']) assert.equal(s.board[at(l)], 2, l);
});

test('a chain: the leaping piece must go on, and only that piece may move', () => {
  let s = pos('a1 g1', 'b2 c3 h3');
  s = L.applyMove(s, mv('a1', 'b3')).newState;
  assert.deepEqual(L.legalMoves(s), [mv('b3', 'd3')]);
  s = L.applyMove(s, mv('b3', 'd3')).newState;
  assert.equal(s.currentPlayer, 1);
  assert.equal(s.chainFrom, -1);
  assert.equal(s.board.filter((v) => v === 2).length, 1);
});

test('the leaping piece stops when it has nothing more to take; a player who cannot move loses', () => {
  // Dark's only piece is shut in on the left end: no free neighbour, nothing to leap over onto a free point
  const s = pos('b3 a2 b2 c3 b1', 'a3', { currentPlayer: 1 });
  assert.deepEqual(L.legalMoves(s), []);
  const t = pos('c3 b1 a2', 'b2', { currentPlayer: 0 });
  const after = L.applyMove(t, mv('a2', 'c2')).newState; // takes b2, the last dark piece
  assert.equal(after.winner, 0);
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(300 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 600 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 3, timeMs: 40, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 17, `won only ${wins} of ${games}`);
});
