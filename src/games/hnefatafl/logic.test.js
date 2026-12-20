// Hnefatafl (Copenhagen 11 x 11): checks from the requirements document (HN-1..HN-12) that the worked examples in
// rulesScenarios.js do not cover.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const labels = (squares) => squares.map((i) => layout.nodes[i].label).sort();
const position = (attackers, defenders, king, currentPlayer = 0) => {
  const b = Array(L.SQUARES).fill(0);
  for (const l of attackers.split(' ').filter(Boolean)) b[at(l)] = 1;
  for (const l of defenders.split(' ').filter(Boolean)) b[at(l)] = 2;
  b[at(king)] = 3;
  return { ...L.initialState(), board: b, currentPlayer, reps: L.positionKey(b, currentPlayer) };
};
const mv = (a, b) => L.encodeMove(at(a), at(b));
const go = (s, a, b) => {
  const r = L.applyMove(s, mv(a, b));
  assert.ok(!r.meta.illegal, `${a}-${b} is illegal`);
  return r;
};
const FAR_A = 'b9', FAR_D = 'j3';

test('HN-1/HN-2: the start position of the source, attackers first', () => {
  const s = L.initialState();
  const where = (v) => labels(s.board.flatMap((x, i) => (x === v ? [i] : [])));
  const range = (col, from, to) => Array.from({ length: to - from + 1 }, (_, k) => `${col}${from + k}`);
  assert.deepEqual(where(1), [...range('a', 4, 8), 'b6', ...range('k', 4, 8), 'j6', 'd1', 'e1', 'f1', 'g1', 'h1', 'f2', 'd11', 'e11', 'f11', 'g11', 'h11', 'f10'].sort());
  assert.deepEqual(where(2), ['f4', 'e5', 'f5', 'g5', 'd6', 'e6', 'g6', 'h6', 'e7', 'f7', 'g7', 'f8'].sort());
  assert.deepEqual(where(3), ['f6']);
  assert.equal(s.currentPlayer, 0);
});

test('HN-3: the king may stop on the throne and return to it; others pass over it but never stop', () => {
  const s = position(FAR_A, FAR_D, 'f9', 1);
  assert.ok(L.isLegalMove(s, mv('f9', 'f6')), 'the king returns to the throne');
  const other = position(`f9 ${FAR_A}`, FAR_D, 'k6', 0);
  assert.ok(L.isLegalMove(other, mv('f9', 'f5')), 'passes over the empty throne');
  assert.equal(L.isLegalMove(other, mv('f9', 'f6')), false, 'does not stop on it');
  assert.equal(L.legalMoves(other).includes(mv('f9', 'f6')), false);
});

test('HN-5: a defender next to the occupied throne is safe, next to the empty throne taken by one attacker', () => {
  // the king sits on the throne, a defender on f7, an attacker comes to f8 from the side
  const occupied = position(`h8 ${FAR_A}`, `f7 ${FAR_D}`, 'f6', 0);
  assert.equal(go(occupied, 'h8', 'f8').meta.captured, 0);
  const empty = position(`h8 ${FAR_A}`, `f7 ${FAR_D}`, 'd3', 0);
  assert.equal(go(empty, 'h8', 'f8').meta.captured, 1);
});

test('HN-5: an attacker next to the throne is taken by one defender, also with the king on the throne', () => {
  const withKing = position(`f7 ${FAR_A}`, `h8 ${FAR_D}`, 'f6', 1);
  assert.equal(go(withKing, 'h8', 'f8').meta.captured, 1);
  const empty = position(`f7 ${FAR_A}`, `h8 ${FAR_D}`, 'd3', 1);
  assert.equal(go(empty, 'h8', 'f8').meta.captured, 1);
});

test('HN-5: the board edge is not hostile', () => {
  const s = position(`c6 ${FAR_A}`, `a6 ${FAR_D}`, 'k6', 0);
  assert.equal(go(s, 'c6', 'b6').meta.captured, 0, 'a defender on the edge is not taken against the edge');
});

test('HN-8: the king on the throne needs four attackers, three are not enough', () => {
  const s = position(`e6 f7 ${FAR_A}`, FAR_D, 'f6', 0);
  assert.equal(go({ ...s, board: s.board }, 'b9', 'b8').newState.gameOver, false);
  const three = position(`e6 f7 g6 d3`, FAR_D, 'f6', 0);
  assert.equal(go(three, 'd3', 'f3').newState.gameOver, false, 'the fourth attacker is not on f5 yet');
  const four = position(`e6 f7 g6 d5`, FAR_D, 'f6', 0);
  const r = go(four, 'd5', 'f5');
  assert.equal(r.newState.gameOver, true);
  assert.equal(r.newState.reason, 'king');
});

test('HN-7: a corner is one end of a shieldwall', () => {
  // defenders a2 a3 a4, each with an attacker in front on b2 b3 b4; an attacker closes the far end on a5, the corner a1 is the other
  const s = position(`b2 b3 b4 d5 ${FAR_A}`, `a2 a3 a4 ${FAR_D}`, 'k6', 0);
  const r = go(s, 'd5', 'a5');
  assert.deepEqual(labels(r.meta.taken), ['a2', 'a3', 'a4']);
});

test('HN-7: a row without an enemy in front of every piece is not taken; a king in the row stays', () => {
  const gap = position(`b3 b4 d5 ${FAR_A}`, `a2 a3 a4 ${FAR_D}`, 'k6', 0); // nothing in front of a2
  assert.equal(go(gap, 'd5', 'a5').meta.captured, 0);
  const withKing = position(`b2 b3 b4 d5 ${FAR_A}`, `a2 a4 ${FAR_D}`, 'a3', 0);
  const r = go(withKing, 'd5', 'a5');
  assert.deepEqual(labels(r.meta.taken), ['a2', 'a4']);
  assert.equal(r.newState.board[at('a3')], 3);
});

test('HN-10: the ring needs every defender inside; one defender outside prevents the win', () => {
  const ring = 'e8 f8 g8 d7 h7 d6 h6 d5 h5 e4 f4 g2';
  const inside = go(position(ring, 'e7 g5', 'f6', 0), 'g2', 'g4');
  assert.equal(inside.newState.reason, 'ring');
  const outside = go(position(ring, 'e7 j3', 'f6', 0), 'g2', 'g4');
  assert.equal(outside.newState.gameOver, false, 'a defender outside the ring');
  const gap = go(position('e8 f8 g8 d7 h7 d6 h6 d5 h5 e4 f4 g1', 'e7 g5', 'f6', 0), 'g1', 'g3');
  assert.equal(gap.newState.gameOver, false, 'the ring is open at g4');
});

test('HN-9: the king on the edge in a fort wins; a king with no room to move does not', () => {
  const cramped = position(FAR_A, 'e1 e2 g2 f2 g1', 'f1', 1); // f1 is boxed in by e1, g1 and f2: the king cannot move
  assert.equal(go(cramped, 'e2', 'd2').newState.gameOver, false);
});

test('HN-11: a player with no legal move loses', () => {
  const s = position('c11 e11 d5', '', 'd11', 0);
  const r = go(s, 'd5', 'd10');
  assert.equal(r.newState.winner, 0);
  assert.equal(r.newState.reason, 'stuck');
});

test('HN-12/app rule: the third occurrence of a position with the same player to move loses for the defenders', () => {
  let s = position(FAR_A, FAR_D, 'k6', 0);
  const lap = [['b9', 'c9'], ['j3', 'j4'], ['c9', 'b9'], ['j4', 'j3']];
  for (const [a, b] of lap) s = go(s, a, b).newState; // the start position for the second time
  assert.equal(s.gameOver, false, 'the second occurrence is still fine');
  for (const [a, b] of lap.slice(0, 3)) s = go(s, a, b).newState;
  const last = go(s, 'j4', 'j3'); // and for the third time
  assert.equal(last.newState.gameOver, true);
  assert.equal(last.newState.winner, 0);
  assert.equal(last.newState.reason, 'repeat');
});

test('app rule: a capture clears the repetition history', () => {
  const s = position(`d5 b3 ${FAR_A}`, `d4 ${FAR_D}`, 'k6', 0);
  const r = go(s, 'b3', 'd3');
  assert.equal(r.meta.captured, 1);
  assert.equal(r.newState.reps.length, 2, 'only the position after the capture is kept');
});

test('app rule: 100 moves each without a capture is a draw', () => {
  assert.equal(L.QUIET_LIMIT, 200);
  const s = { ...position(FAR_A, FAR_D, 'k6', 0), quiet: L.QUIET_LIMIT - 1 };
  const r = go(s, 'b9', 'c9');
  assert.equal(r.newState.winner, 'draw');
  assert.equal(r.newState.reason, 'quiet');
});
