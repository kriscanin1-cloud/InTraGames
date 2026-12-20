// Adugo: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout, { JUMPS, NEIGHBOURS } from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const position = (jaguar, dogs, extra = {}) => {
  const board = Array(L.POINTS).fill(0);
  const list = dogs.split(' ').filter(Boolean);
  for (const l of list) board[at(l)] = 2;
  board[at(jaguar)] = 1;
  return { ...L.initialState(), board, eaten: L.DOGS - list.length, ...extra };
};
const mv = (a, b) => L.encodeMove(at(a), at(b));

test('board: the alquerque board (25 points, 56 lines) plus a den of 6 points and 10 lines', () => {
  assert.equal(layout.nodes.length, 31);
  assert.equal(layout.edges.length, 66);
  const apex = at('c3');
  assert.deepEqual(NEIGHBOURS[apex].map((i) => layout.nodes[i].label).sort(), ['b2', 'b4', 'c2', 'c4', 'd2', 'd4', 'b3', 'd3'].sort());
  // the den's lines: its sides go on with the board's diagonals, its middle with the centre column
  for (const line of [['d4', 'c3', 'b2'], ['b2', 'a1'], ['b4', 'c3', 'd2'], ['d2', 'e1'], ['c4', 'c3', 'c2'], ['c2', 'c1'], ['b2', 'c2', 'd2'], ['a1', 'c1', 'e1']]) {
    for (let k = 1; k < line.length; k++) assert.ok(NEIGHBOURS[at(line[k - 1])].includes(at(line[k])), `${line[k - 1]}-${line[k]}`);
  }
  const jumps = (a) => JUMPS.filter(([f]) => f === at(a)).map(([, , t]) => layout.nodes[t].label).sort();
  assert.deepEqual(jumps('c3'), ['a1', 'a3', 'a5', 'c1', 'c5', 'e1', 'e3', 'e5'].sort(), 'jumps from the apex: along the board and into the den');
  assert.deepEqual(jumps('a1'), ['c3', 'e1'].sort());
});

test('start: the jaguar in the centre, 14 dogs on the two far rows and the middle row, the jaguar moves first', () => {
  const s = L.initialState();
  assert.equal(L.pieces(s)[at('c5')], 4);
  assert.equal(s.board.filter((v) => v === 2).length, 14);
  for (const l of ['a7', 'e7', 'a6', 'e6', 'a5', 'b5', 'd5', 'e5']) assert.equal(s.board[at(l)], 2, l);
  assert.equal(s.currentPlayer, 0);
});

test('dogs never jump, and only one dog is eaten per turn (no chains)', () => {
  const dogsJump = position('c1', 'c5 c4 a7 b7', { currentPlayer: 1 });
  assert.equal(L.isLegalMove(dogsJump, mv('c5', 'c3')), false);
  // after eating c4 the jaguar could eat c2 as well, but the turn is over
  const s = L.applyMove(position('c5', 'c4 c2 a7 b7 c7 d7 e7 a6 b6 c6 d6 e6'), mv('c5', 'c3')).newState;
  assert.equal(s.currentPlayer, 1);
  assert.equal(s.eaten, 3);
});

test('the dogs lose if they cannot move (a rule of this app)', () => {
  // the last dogs sit in the den; the jaguar steps onto its apex and none of them can move
  const s = position('c4', 'a1 c1 e1 b2 c2 d2', { eaten: 0 });
  const after = L.applyMove(s, mv('c4', 'c3')).newState;
  assert.equal(after.gameOver, true);
  assert.equal(after.winner, 0);
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(200 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 600 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 3, timeMs: 40, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 16, `won only ${wins} of ${games}`);
});
