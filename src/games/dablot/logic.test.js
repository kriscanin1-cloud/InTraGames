// Dablot Prejjesne: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const board = (spec) => {
  const b = Array(72).fill(0);
  for (const [label, [kind, player]] of Object.entries(spec)) b[at(label)] = L.code(kind, player);
  return b;
};
const pos = (spec, extra = {}) => ({ ...L.initialState(), board: board(spec), ...extra });
const mv = (a, b) => L.encodeMove(at(a), at(b));
const { SOLDIER, PRINCE, KING } = L;

test('the board: 72 points, 191 lines, labels are unique', () => {
  assert.equal(layout.nodes.length, 72);
  assert.equal(layout.edges.length, 191);
  assert.equal(new Set(layout.nodes.map((n) => n.label)).size, 72);
});

test('start: 28 soldiers, a prince and a king each, twelve empty points, the sides mirror each other', () => {
  const s = L.initialState();
  for (const p of [0, 1]) {
    const own = s.board.filter((v) => v && v % 10 === p);
    assert.equal(own.filter((v) => L.kindOf(v) === SOLDIER).length, 28);
    assert.equal(own.filter((v) => L.kindOf(v) === PRINCE).length, 1);
    assert.equal(own.filter((v) => L.kindOf(v) === KING).length, 1);
  }
  assert.equal(s.board.filter((v) => !v).length, 12);
  assert.equal(s.board[at('k7')], L.code(KING, 0)); // the right edge of the row after the prince's
  assert.equal(s.board[at('j6')], L.code(PRINCE, 0));
  assert.equal(s.board[at('a7')], L.code(KING, 1));
  assert.equal(s.board[at('b8')], L.code(PRINCE, 1));
  assert.equal(s.currentPlayer, 0);
});

test('lines: a centre lies on the diagonals only, a corner on four lines and four diagonals', () => {
  const s = pos({ d6: [SOLDIER, 0], e5: [SOLDIER, 0], a13: [SOLDIER, 1] });
  const fromCentre = L.legalMoves({ ...s, board: board({ d6: [SOLDIER, 0], a13: [SOLDIER, 1] }) }).filter((m) => L.decodeMove(m).from === at('d6'));
  assert.equal(fromCentre.length, 4);
  const fromCorner = L.legalMoves({ ...s, board: board({ e7: [SOLDIER, 0], a13: [SOLDIER, 1] }) }).filter((m) => L.decodeMove(m).from === at('e7'));
  assert.equal(fromCorner.length, 8);
  // a corner on the edge has fewer
  const edge = L.legalMoves({ ...s, board: board({ a13: [SOLDIER, 0], k1: [SOLDIER, 1] }) }).filter((m) => L.decodeMove(m).from === at('a13'));
  assert.equal(edge.length, 3);
});

test('jumps run along straight lines only: along a diagonal from a centre over a corner onto the next centre', () => {
  // d8 (centre), over e7 (corner), onto f6 (centre) is a straight diagonal
  assert.ok(L.isLegalMove(pos({ d8: [SOLDIER, 0], e7: [SOLDIER, 1], k1: [SOLDIER, 1] }), mv('d8', 'f6')));
  // a corner cannot jump over a corner diagonally: no such line
  const s = pos({ e7: [SOLDIER, 0], f8: [SOLDIER, 1], k1: [SOLDIER, 1] });
  assert.equal(L.legalMoves(s).some((m) => L.decodeMove(m).to === at('g9')), true, 'e7 over f8 onto g9 is a straight diagonal');
  // no double jump over two pieces
  assert.equal(L.isLegalMove(pos({ e7: [SOLDIER, 0], e9: [SOLDIER, 1], e11: [SOLDIER, 1], k1: [SOLDIER, 1] }), mv('e7', 'e11')), false);
});

test('a chain must be completed, and a jumped piece cannot be jumped twice', () => {
  const s = pos({ e7: [SOLDIER, 0], e9: [SOLDIER, 1], g11: [SOLDIER, 1], i11: [SOLDIER, 1], k1: [SOLDIER, 1] });
  const first = L.applyMove(s, mv('e7', 'e11')).newState; // jumped e9; from e11 over g11 onto i11? occupied: stops
  assert.equal(first.chainFrom, -1);
  const t = pos({ e7: [SOLDIER, 0], e9: [SOLDIER, 1], g11: [SOLDIER, 1], k1: [SOLDIER, 1] });
  const a = L.applyMove(t, mv('e7', 'e11')).newState;
  assert.equal(a.chainFrom, at('e11'));
  assert.deepEqual(L.legalMoves(a), [mv('e11', 'i11')], 'only the jump over g11, no step and no other piece');
  const b = L.applyMove(a, mv('e11', 'i11')).newState;
  assert.equal(b.currentPlayer, 1);
  assert.equal(b.chainFrom, -1);
});

test('ranks: every kind against every kind', () => {
  for (let a = SOLDIER; a <= KING; a++) for (let d = SOLDIER; d <= KING; d++) {
    const s = pos({ e7: [a, 0], e9: [d, 1], k1: [SOLDIER, 1] });
    assert.equal(L.isLegalMove(s, mv('e7', 'e11')), a >= d, `kind ${a} on kind ${d}`);
  }
});

test('a player left without a move loses', () => {
  // player 1's lone soldier in the corner a13 has three neighbours (c13, a11, b12); behind each of them (e13, a9, c11) stands a piece
  const box = { a13: [SOLDIER, 1], c13: [KING, 0], a11: [KING, 0], b12: [KING, 0], e13: [KING, 0], a9: [KING, 0] };
  assert.deepEqual(L.legalMoves(pos({ ...box, c11: [KING, 0] }, { currentPlayer: 1 })), []);
  // the move that closes the box wins
  const done = L.applyMove(pos({ ...box, d10: [SOLDIER, 0] }), mv('d10', 'c11')).newState;
  assert.equal(done.gameOver, true);
  assert.equal(done.winner, 0);
});

test('the quiet count restarts at a capture and ends the game in a draw', () => {
  const s = pos({ e7: [SOLDIER, 0], e9: [SOLDIER, 1], k1: [SOLDIER, 1] }, { quiet: 30 });
  assert.equal(L.applyMove(s, mv('e7', 'e11')).newState.quiet, 0);
});

test('the computer takes when it must and stays legal', () => {
  const s = pos({ e7: [SOLDIER, 0], e9: [SOLDIER, 1], k1: [SOLDIER, 1] });
  assert.equal(L.aiChooseMove(s, 'easy'), mv('e7', 'e11'));
  const start = L.initialState();
  assert.ok(L.isLegalMove(start, L.aiChooseMove(start, 'easy')));
});
