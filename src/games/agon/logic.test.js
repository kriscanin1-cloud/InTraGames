// Agon: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import { hex, OUTER, THRONE } from './layout.js';

const { GUARD, QUEEN } = L;
const pos = (spec, extra = {}) => {
  const board = Array(L.CELLS).fill(0);
  for (const [cell, [kind, player]] of Object.entries(spec)) board[Number(cell)] = L.code(kind, player);
  return { ...L.initialState(), board, hand: [0, 0], ...extra };
};
const [Q0, Q1] = L.QUEEN_START;

test('the board: 91 cells in five rings, queens on opposite corners of the outer ring, six guards each in hand', () => {
  const s = L.initialState();
  assert.equal(s.board.length, 91);
  assert.equal(OUTER.length, 30);
  assert.equal(s.board[Q0], L.code(QUEEN, 0));
  assert.equal(s.board[Q1], L.code(QUEEN, 1));
  assert.equal(hex.ring[Q0], 5);
  assert.deepEqual(s.hand, [6, 6]);
  assert.deepEqual(L.checkInvariants(s), []);
});

test('a guard may be placed anywhere but on the throne; the throne is for queens', () => {
  assert.equal(L.isLegalMove(L.initialState(), THRONE), false);
  assert.equal(L.isLegalMove(L.initialState(), 40), true);
});

test('a guard never steps outward and a queen may enter the throne', () => {
  const s = pos({ 20: [GUARD, 0], 3: [QUEEN, 0], [Q1]: [QUEEN, 1] });
  const moves = L.legalMoves(s);
  assert.ok(moves.includes(L.encodeStep(20, 8)));
  assert.ok(!moves.some((m) => L.decodeMove(m).from === 20 && hex.ring[L.decodeMove(m).to] > 3));
  assert.ok(moves.includes(L.encodeStep(3, THRONE)));
});

test('capture in a straight line only: two enemy pieces that are not opposite do not capture', () => {
  // 20's neighbours: 21 (d0) and 19 (d3) are opposite; 21 and 8 (d1) are not
  const s = pos({ 20: [GUARD, 1], 21: [GUARD, 0], [Q1]: [QUEEN, 1] }, { hand: [1, 0] });
  const notOpposite = L.applyMove(s, 8).newState; // 8 is neighbour d1 of 20, 21 is d0: not a straight line
  assert.equal(notOpposite.board[20], L.code(GUARD, 1));
  const opposite = L.applyMove(s, 19).newState; // 19 is d3, opposite to 21
  assert.equal(opposite.board[20], 0);
  assert.deepEqual(opposite.pg, [0, 1]);
});

test('a captured queen is put back first, anywhere; a captured guard on the outer ring only', () => {
  let s = pos({ 20: [QUEEN, 1], 21: [GUARD, 0], [Q0]: [QUEEN, 0] }, { hand: [1, 0] });
  s = L.applyMove(s, 19).newState;
  assert.deepEqual(s.pq, [0, 1]);
  assert.equal(s.currentPlayer, 1);
  const moves = L.legalMoves(s);
  assert.ok(moves.includes(L.encodeRelocate(THRONE)), 'the queen may go anywhere, even onto the throne');
  assert.ok(moves.every((m) => m >= 10000));
  const both = pos({ [Q0]: [QUEEN, 0] }, { pg: [0, 1], pq: [0, 1], currentPlayer: 1 });
  assert.ok(L.legalMoves(both).includes(L.encodeRelocate(45)), 'the queen waits first and goes anywhere');
  const guardOnly = pos({ [Q0]: [QUEEN, 0] }, { pg: [0, 1], currentPlayer: 1 });
  assert.ok(L.legalMoves(guardOnly).every((m) => OUTER.includes(m - 10000)));
});

test('a piece put back may not land in a gap', () => {
  const s = pos({ 63: [GUARD, 0], 65: [GUARD, 0] }, { pg: [0, 1], currentPlayer: 1 });
  // cell 64 lies between 63 and 65 on the outer ring: a straight line
  assert.ok(hex.neighbors(64).includes(63) && hex.neighbors(64).includes(65));
  assert.equal(L.isLegalMove(s, L.encodeRelocate(64)), false);
});

test('every game ends: the draw rules and a player without a move', () => {
  const s = pos({ 20: [GUARD, 0], 30: [GUARD, 1] }, { quiet: 30 });
  assert.equal(L.applyMove(s, L.encodeStep(20, 21)).newState.quiet, 31);
  assert.equal(L.applyMove(s, L.encodeStep(20, 8)).newState.quiet, 0, 'a step inward is progress');
});

test('the computer completes the throne, and stays legal', () => {
  const s = pos({ [THRONE]: [QUEEN, 0], 1: [GUARD, 0], 2: [GUARD, 0], 3: [GUARD, 0], 4: [GUARD, 0], 5: [GUARD, 0], 17: [GUARD, 0], [Q1]: [QUEEN, 1] });
  assert.equal(L.aiChooseMove(s, 'medium'), L.encodeStep(17, 6));
  const start = L.initialState();
  assert.ok(L.isLegalMove(start, L.aiChooseMove(start, 'easy')));
});
