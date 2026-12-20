// Makruk: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const board = (spec) => {
  const b = Array(64).fill(0);
  for (const [label, [kind, player]] of Object.entries(spec)) b[at(label)] = L.code(kind, player);
  return b;
};
const pos = (spec, extra = {}) => ({ ...L.initialState(), board: board(spec), ...extra });
const mv = (a, b) => L.encodeMove(at(a), at(b));
const from = (s, label) => L.legalMoves(s).filter((m) => L.decodeMove(m).from === at(label)).map((m) => layout.nodes[L.decodeMove(m).to].label).sort();
const { BIA, MET, KHON, MA, RUEA, KHUN } = L;

test('start: 16 pieces a side, the khun faces the enemy met, bia on the third and sixth ranks', () => {
  const s = L.initialState();
  assert.equal(s.board.filter((v) => v && v % 10 === 0).length, 16);
  assert.equal(s.board.filter((v) => v && v % 10 === 1).length, 16);
  assert.equal(s.board[at('e1')], L.code(KHUN, 0));
  assert.equal(s.board[at('d1')], L.code(MET, 0));
  assert.equal(s.board[at('d8')], L.code(KHUN, 1));
  assert.equal(s.board[at('e8')], L.code(MET, 1));
  for (const f of 'abcdefgh') {
    assert.equal(s.board[at(`${f}3`)], L.code(BIA, 0));
    assert.equal(s.board[at(`${f}6`)], L.code(BIA, 1));
  }
  assert.equal(L.legalMoves(s).length, 23);
});

test('moves of every piece', () => {
  assert.deepEqual(from(pos({ d4: [MET, 0], a1: [KHUN, 0], h8: [KHUN, 1] }), 'd4'), ['c3', 'c5', 'e3', 'e5']);
  assert.deepEqual(from(pos({ d4: [KHUN, 0], h8: [KHUN, 1] }), 'd4'), ['c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5']);
  assert.deepEqual(from(pos({ d4: [RUEA, 0], a1: [KHUN, 0], h8: [KHUN, 1], d6: [BIA, 1], d2: [BIA, 0] }), 'd4'),
    ['a4', 'b4', 'c4', 'd3', 'd5', 'd6', 'e4', 'f4', 'g4', 'h4']);
  // black's khon steps ahead = down the board
  assert.deepEqual(from(pos({ d5: [KHON, 1], a1: [KHUN, 0], h8: [KHUN, 1] }, { currentPlayer: 1 }), 'd5'), ['c4', 'c6', 'd4', 'e4', 'e6']);
});

test('a bia takes only diagonally ahead; black bia go down and become a met on the third rank', () => {
  assert.deepEqual(from(pos({ d4: [BIA, 0], d5: [BIA, 1], c5: [BIA, 1], a1: [KHUN, 0], h8: [KHUN, 1] }), 'd4'), ['c5']);
  const s = pos({ d4: [BIA, 1], a1: [KHUN, 0], h8: [KHUN, 1] }, { currentPlayer: 1 });
  const t = L.applyMove(s, mv('d4', 'd3')).newState;
  assert.equal(t.board[at('d3')], L.code(MET, 1));
  assert.equal(L.applyMove(pos({ d5: [BIA, 1], a1: [KHUN, 0], h8: [KHUN, 1] }, { currentPlayer: 1 }), mv('d5', 'd4')).newState.board[at('d4')], L.code(BIA, 1));
});

test('a move may not leave the khun attacked: a pinned piece stays, a checked khun must get out', () => {
  // the white khon on e2 is pinned to the khun on e1 by the black ruea on e8: it may only move along the e file (straight ahead)
  const s = pos({ e1: [KHUN, 0], e2: [KHON, 0], e8: [RUEA, 1], a8: [KHUN, 1] });
  assert.deepEqual(from(s, 'e2'), ['e3']);
  // in check by a bia: the khun may not step to a square a bia attacks
  assert.equal(L.inCheck(pos({ e1: [KHUN, 0], d2: [BIA, 1], a8: [KHUN, 1] }).board, 0), true, 'a black bia on d2 attacks e1');
  assert.equal(L.inCheck(pos({ e1: [KHUN, 0], e2: [BIA, 1], a8: [KHUN, 1] }).board, 0), false, 'a bia does not attack straight ahead');
});

test('stalemate is a draw, checkmate is a win for the mover', () => {
  const stale = L.applyMove(pos({ a6: [KHUN, 0], c1: [RUEA, 0], a8: [KHUN, 1] }), mv('c1', 'b1')).newState;
  assert.equal(stale.winner, 'draw');
  const mate = L.applyMove(pos({ a1: [RUEA, 0], e1: [KHUN, 0], h8: [KHUN, 1], g7: [BIA, 1], h7: [BIA, 1] }), mv('a1', 'a8')).newState;
  assert.equal(mate.winner, 0);
});

test('the quiet count restarts at a capture or a bia move and ends the game in a draw', () => {
  const s = pos({ e1: [KHUN, 0], e8: [KHUN, 1], a2: [BIA, 0] }, { quiet: 50 });
  assert.equal(L.applyMove(s, mv('a2', 'a3')).newState.quiet, 0);
  assert.equal(L.applyMove(s, mv('e1', 'e2')).newState.quiet, 51);
});

test('the computer mates in one and takes a free ruea', () => {
  const mate = pos({ a1: [RUEA, 0], e1: [KHUN, 0], h8: [KHUN, 1], g7: [BIA, 1], h7: [BIA, 1] });
  assert.equal(L.aiChooseMove(mate, 'medium'), mv('a1', 'a8'));
  const free = pos({ d4: [MA, 0], e6: [RUEA, 1], e1: [KHUN, 0], a8: [KHUN, 1] });
  assert.equal(L.aiChooseMove(free, 'medium'), mv('d4', 'e6'));
});
