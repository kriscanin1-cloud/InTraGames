// Bagh-Chal: checks from the requirements document (BC-1..BC-7) that the worked examples in rulesScenarios.js do not cover.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const board = (goats, tigers = 'a5 e5 a1 e1') => {
  const b = Array(L.POINTS).fill(0);
  for (const l of goats.split(' ').filter(Boolean)) b[at(l)] = 1;
  for (const l of tigers.split(' ').filter(Boolean)) b[at(l)] = 2;
  return b;
};
// a position as it would stand in a real game: the current board is among the positions seen
const state = (over) => {
  const s = { ...L.initialState(), ...over };
  return { ...s, seen: L.positionKey(s.board) };
};
const mv = (a, b) => L.encodeMove(at(a), at(b));
const play = (s, ...moves) => moves.reduce((st, m) => {
  const r = L.applyMove(st, m);
  assert.ok(!r.meta.illegal, `illegal move ${JSON.stringify(L.decodeMove(m))}`);
  return r.newState;
}, s);

test('BC-1: diagonals only through points whose row + column is even', () => {
  for (let i = 0; i < L.POINTS; i++) {
    const r = Math.floor(i / 5), c = i % 5;
    const diagonal = layout.edges.some(([a, b]) => (a === i || b === i) && Math.floor(a / 5) !== Math.floor(b / 5) && a % 5 !== b % 5);
    assert.equal(diagonal, (r + c) % 2 === 0, `point ${layout.nodes[i].label}`);
  }
});

test('BC-4: no diagonal step or jump from a point without a diagonal', () => {
  // c4 (row + column odd) has no diagonal: neither the step to d3 nor the jump over d3 to e2
  const s = state({ board: board('d3', 'c4 e5 a1 e1'), toPlace: 0, eaten: 0, currentPlayer: 1, plies: 40 });
  assert.equal(L.isLegalMove(s, mv('c4', 'd3')), false);
  assert.equal(L.isLegalMove(s, mv('c4', 'e2')), false);
  assert.equal(L.isLegalMove(s, mv('c4', 'c3')), true);
});

test('BC-4: a tiger never jumps over a tiger or over two goats', () => {
  const s = state({ board: board('b5 c5', 'a5 e5 a4 e1'), toPlace: 0, currentPlayer: 1, plies: 40 });
  assert.equal(L.isLegalMove(s, mv('a5', 'd5')), false, 'two goats');
  assert.equal(L.isLegalMove(s, mv('a5', 'a3')), false, 'over the tiger on a4');
  assert.equal(L.isLegalMove(s, mv('a5', 'c5')), false, 'c5 is not empty');
});

test('BC-6: the goats win at once when the last tiger is blocked, even while placing', () => {
  // 17 goats shut the tigers in, except that the tigers on a1 and e1 can still jump to c1; the goat placed there ends it
  const ring = 'b5 c5 d5 a4 b4 c4 d4 e4 a3 c3 e3 a2 b2 d2 e2 b1 d1';
  const s = state({ board: board(ring), toPlace: 2, eaten: 1, plies: 40 });
  assert.ok(L.legalMoves({ ...s, currentPlayer: 1 }).length > 0);
  const after = play(s, at('c1'));
  assert.equal(after.gameOver, true);
  assert.equal(after.winner, 0);
  assert.equal(after.toPlace, 1, 'one goat was still to be placed');
});

test('BC-7: once all goats are placed, a tiger move that would bring back an earlier position is not legal', () => {
  let s = state({ board: board('c3'), toPlace: 0, eaten: 0, plies: 40 });
  s = play(s, mv('c3', 'c2'), mv('a5', 'b5'), mv('c2', 'c3'));
  // the tiger going back to a5 would rebuild the starting position
  assert.equal(L.isLegalMove(s, mv('b5', 'a5')), false);
  assert.equal(L.applyMove(s, mv('b5', 'a5')).meta.illegal, true);
  assert.ok(L.isLegalMove(s, mv('b5', 'b4')), 'a new position is fine');
});

test('BC-7: a goat move that would bring back an earlier position is not legal either', () => {
  let s = state({ board: board('c3'), toPlace: 0, eaten: 0, plies: 40 });
  s = play(s, mv('c3', 'c2'), mv('a5', 'b5'), mv('c2', 'c1'), mv('b5', 'a5'));
  // c1-c2 would rebuild the position after the first move (goat on c2, tiger on a5)
  assert.equal(L.isLegalMove(s, mv('c1', 'c2')), false);
  assert.ok(L.isLegalMove(s, mv('c1', 'd1')));
});

test('BC-7: during placing the rule does not apply', () => {
  let s = L.initialState();
  s = play(s, at('c3'), mv('a5', 'b5'), at('c1'), mv('b5', 'a5'));
  assert.equal(s.gameOver, false, 'a tiger may step back while goats are still being placed');
});

test('BC-7: the list of positions stays short and fits the database rules', () => {
  let s = L.initialState();
  let r = 7;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  let longest = 0;
  for (let n = 0; n < 600 && !s.gameOver; n++) {
    const moves = L.legalMoves(s);
    s = L.applyMove(s, moves[Math.floor(rnd() * moves.length)]).newState;
    assert.deepEqual(L.checkInvariants(s), []);
    for (const x of s.seen) assert.ok(Number.isInteger(x) && x >= 0 && x < 19683);
    longest = Math.max(longest, s.seen.length / 3);
  }
  assert.ok(longest <= 200, `kept ${longest} positions`);
});

test('app rules: captured goats count towards the twenty; 60 moves each without eating is a draw', () => {
  assert.equal(L.QUIET_LIMIT, 120);
  const s = play(L.initialState(), at('b4'), mv('a5', 'c3'));
  assert.equal(s.eaten, 1);
  assert.equal(s.toPlace, 19, 'the eaten goat was one of the twenty');
});
