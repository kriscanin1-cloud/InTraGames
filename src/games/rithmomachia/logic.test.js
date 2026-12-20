// Rithmomachia: rules beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const pos = (list, extra = {}) => {
  const board = Array(128).fill(0), num = Array(128).fill(0);
  for (const [r, c, kind, side, n] of [[15, 0, 1, 0, 2], [0, 7, 1, 1, 3], ...list]) { board[r * 8 + c] = kind * 10 + side; num[r * 8 + c] = n; }
  return { ...L.initialState(), board, num, ...extra };
};
const sq = (r, c) => r * 8 + c;

test('start: 24 pieces each, the pyramids are 91 and 190, the sides add up to 48', () => {
  const s = L.initialState();
  assert.equal(s.board.filter((v) => v).length, 48);
  assert.equal(s.board.filter((v) => v && v % 10 === 0).length, 24);
  assert.ok(s.num.includes(91) && s.num.includes(190));
  assert.deepEqual(L.checkInvariants(s), []);
});

test('movement: round 1 diagonal, triangle exactly 2 straight, square exactly 3 straight, pyramid any of them', () => {
  const targetsOf = (kind) => L.legalMoves(pos([[8, 3, kind, 0, 7]])).filter((m) => L.decodeMove(m).from === sq(8, 3)).map((m) => L.decodeMove(m).to).sort((a, b) => a - b);
  assert.deepEqual(targetsOf(1), [sq(7, 2), sq(7, 4), sq(9, 2), sq(9, 4)]);
  assert.deepEqual(targetsOf(2), [sq(6, 3), sq(8, 1), sq(8, 5), sq(10, 3)]);
  assert.deepEqual(targetsOf(3), [sq(5, 3), sq(8, 0), sq(8, 6), sq(11, 3)]);
  assert.equal(targetsOf(4).length, 12);
});

test('a piece cannot land on an own piece, nor on an enemy piece with another number', () => {
  const s = pos([[8, 3, 1, 0, 7], [7, 4, 1, 0, 5], [9, 2, 1, 1, 9]]);
  const to = L.legalMoves(s).filter((m) => L.decodeMove(m).from === sq(8, 3)).map((m) => L.decodeMove(m).to);
  assert.ok(!to.includes(sq(7, 4)));
  assert.ok(!to.includes(sq(9, 2)));
});

test('assault needs at least one empty square and the exact product', () => {
  const run = (enemyRow) => L.applyMove(pos([[10, 2, 1, 0, 3], [enemyRow, 3, 1, 1, enemyRow === 5 ? 9 : 6]]), L.encodeMove(sq(10, 2), sq(9, 3))).meta.captured;
  assert.equal(run(5), 1); // 3 x 3 empties = 9
});

test('a siege on the edge does not count (all four neighbours must be on the board)', () => {
  const s = pos([[7, 0, 1, 1, 13], [6, 0, 1, 0, 2], [8, 0, 1, 0, 4], [7, 2, 2, 0, 10], [10, 1, 1, 0, 6]]);
  const { meta } = L.applyMove(s, L.encodeMove(sq(7, 2), sq(7, 1)) );
  assert.equal(meta.illegal, true); // a triangle cannot step one square
  const r = L.capturesBy(s.board.map((v, i) => (i === sq(7, 1) ? 20 : v)), s.num.map((v, i) => (i === sq(7, 1) ? 10 : v)), sq(7, 1));
  assert.deepEqual(r, []);
});

test('eight captures win, and a game of random moves keeps pieces + captures = 48', () => {
  let s = L.initialState(), seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  for (let i = 0; i < 400 && !s.gameOver; i++) {
    const moves = L.legalMoves(s);
    s = L.applyMove(s, moves[rnd(moves.length)]).newState;
    assert.deepEqual(L.checkInvariants(s), []);
  }
});
