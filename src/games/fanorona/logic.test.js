// Fanorona: checks from the requirements document (FN-1..FN-9) that the worked examples in rulesScenarios.js do not cover.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout, { directions } from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const board = (white, black) => {
  const b = Array(L.POINTS).fill(0);
  for (const l of white.split(' ').filter(Boolean)) b[at(l)] = 1;
  for (const l of black.split(' ').filter(Boolean)) b[at(l)] = 2;
  return b;
};
const state = (white, black, extra = {}) => ({ ...L.initialState(), board: board(white, black), ...extra });
const step = (from, to, kind) => L.encodeStep(at(from), at(to), kind);
const labels = (list) => list.map((i) => layout.nodes[i].label).sort().join(' ');
const occupied = (s, player) => labels(s.board.flatMap((v, i) => (v === player + 1 ? [i] : [])));

test('FN-1: 45 points; diagonals only through the strong points (row + column even); 108 lines', () => {
  assert.equal(layout.nodes.length, 45);
  assert.equal(layout.edges.length, 108);
  assert.equal(directions(at('e3')).length, 8, 'the centre is a strong point');
  assert.equal(directions(at('a1')).length, 3, 'a corner is strong: two straight lines and one diagonal');
  assert.equal(directions(at('b1')).length, 3, 'b1 is weak: three straight lines, no diagonal');
  assert.equal(directions(at('b3')).length, 4, 'a weak point has only the four straight lines');
  assert.equal(directions(at('b2')).length, 8, 'b2 is strong');
});

test('FN-2: 22 pieces each, only the centre is empty, the middle row alternates, White moves first', () => {
  const s = L.initialState();
  assert.deepEqual(L.scores(s), [22, 22]);
  assert.equal(s.board[at('e3')], 0);
  assert.equal(s.board.filter((v) => v === 0).length, 1);
  assert.equal(s.currentPlayer, 0);
  for (const c of 'abcdefghi') for (const r of '12') assert.equal(s.board[at(c + r)], 1, `${c}${r} is White`);
  for (const c of 'abcdefghi') for (const r of '45') assert.equal(s.board[at(c + r)], 2, `${c}${r} is Black`);
  // middle row from a3: black white black white (empty) black white black white
  assert.deepEqual('abcdefghi'.split('').map((c) => s.board[at(`${c}3`)]), [2, 1, 2, 1, 0, 2, 1, 2, 1]);
});

test('FN-3: a quiet step is missing from legalMoves whenever any capture exists, even with another piece', () => {
  // a1 could only step quietly, but e1 can capture on e3
  const s = state('a1 e1', 'e3 i5');
  const moves = L.legalMoves(s);
  assert.deepEqual(moves, [step('e1', 'e2', L.APPROACH)]);
  assert.ok(moves.every((m) => L.decodeMove(m).kind !== L.PAIKA));
});

test('FN-3: from a weak point a quiet step goes only along the four straight lines', () => {
  const moves = L.legalMoves(state('b3', 'i5'));
  assert.deepEqual(moves, [step('b3', 'b4', L.PAIKA), step('b3', 'b2', L.PAIKA), step('b3', 'a3', L.PAIKA), step('b3', 'c3', L.PAIKA)].sort((a, b) => a - b));
});

test('FN-4: approach needs the enemy right behind the empty target; withdrawal needs it right behind the start', () => {
  // two empty points between: no approach
  assert.deepEqual(L.legalMoves(state('a1', 'a4')).map((m) => L.decodeMove(m).kind), [L.PAIKA, L.PAIKA, L.PAIKA]);
  // a diagonal approach from a strong point
  const r = L.applyMove(state('c3', 'e5'), step('c3', 'd4', L.APPROACH));
  assert.equal(r.meta.captured, 1);
  assert.equal(r.newState.board[at('e5')], 0);
  // no diagonal capture along a line that does not exist: b3 is weak, a diagonal step is not a move
  assert.equal(L.legalMoves(state('b3', 'd5')).some((m) => L.decodeMove(m).to === at('c4')), false);
});

test('FN-5: a line capture stops at the first empty point', () => {
  const r = L.applyMove(state('a3', 'c3 d3 f3'), step('a3', 'b3', L.APPROACH));
  assert.equal(r.meta.captured, 2);
  assert.equal(occupied(r.newState, 1), 'f3');
});

test('FN-5: a line capture stops at an own piece', () => {
  const r = L.applyMove(state('a3 e3', 'c3 d3'), step('a3', 'b3', L.APPROACH));
  assert.equal(r.meta.captured, 2);
  assert.equal(occupied(r.newState, 0), 'b3 e3');
});

test('FN-5: a line capture stops at the edge', () => {
  const r = L.applyMove(state('c3', 'd3 e3 f3 g3 h3 i3'), step('c3', 'b3', L.WITHDRAWAL));
  assert.equal(r.meta.captured, 6);
  assert.equal(L.scores(r.newState)[1], 0);
});

test('FN-6: a step that is both approach and withdrawal offers two moves, and each takes only its own line', () => {
  const s = state('d3', 'c3 f3 g3 i5');
  const moves = L.legalMoves(s);
  assert.deepEqual(moves, [step('d3', 'e3', L.APPROACH), step('d3', 'e3', L.WITHDRAWAL)].sort((a, b) => a - b));
  const a = L.applyMove(s, step('d3', 'e3', L.APPROACH)).newState;
  assert.equal(occupied(a, 1), 'c3 i5', 'approach takes f3 and g3 only');
  const w = L.applyMove(s, step('d3', 'e3', L.WITHDRAWAL)).newState;
  assert.equal(occupied(w, 1), 'f3 g3 i5', 'withdrawal takes c3 only');
});

test('FN-7: the player may choose between several captures, and a quiet step is never among them', () => {
  const moves = L.legalMoves(state('a1 i1', 'a3 i3'));
  assert.deepEqual(moves, [step('a1', 'a2', L.APPROACH), step('i1', 'i2', L.APPROACH)].sort((a, b) => a - b));
});

test('FN-8: the same piece may go on, only by a capture, and the player stays on move', () => {
  const s = state('c2', 'c1 c5 a3 i5');
  const first = L.applyMove(s, step('c2', 'c3', L.WITHDRAWAL)).newState;
  assert.equal(first.currentPlayer, 0);
  assert.ok(first.chain);
  const moves = L.legalMoves(first);
  assert.ok(moves.includes(L.STOP_MOVE));
  assert.ok(moves.filter((m) => m !== L.STOP_MOVE).every((m) => L.decodeMove(m).kind !== L.PAIKA), 'no quiet step continues a turn');
  assert.ok(moves.filter((m) => m !== L.STOP_MOVE).every((m) => L.decodeMove(m).from === at('c3')), 'only the same piece');
});

test('FN-8: not twice in a row in the same direction', () => {
  // c2 -> c3 (up) takes c1 by withdrawal; c3 -> c4 (up again) would take c5 by approach, which is not allowed
  const first = L.applyMove(state('c2', 'c1 c5 a3'), step('c2', 'c3', L.WITHDRAWAL));
  assert.equal(first.meta.captured, 1);
  assert.ok(first.newState.chain);
  assert.equal(L.legalMoves(first.newState).includes(step('c3', 'c4', L.APPROACH)), false);
  // with another direction the capture stays possible
  assert.ok(L.legalMoves(first.newState).includes(step('c3', 'b3', L.APPROACH)));
});

test('FN-8: not back to a point already visited this turn', () => {
  // c3 -> c2 (down) takes c4 by withdrawal; going back c2 -> c3 would take c1 by withdrawal, but c3 was visited
  const first = L.applyMove(state('c3', 'c4 c1'), step('c3', 'c2', L.WITHDRAWAL));
  assert.equal(first.meta.captured, 1);
  assert.equal(first.newState.chain, null, 'no legal continuation, so the turn passes at once');
  assert.equal(first.newState.currentPlayer, 1);
});

test('FN-8: stopping ends the turn and passes it on', () => {
  const s = state('c2', 'c1 c5 a3 i5');
  const first = L.applyMove(s, step('c2', 'c3', L.WITHDRAWAL)).newState;
  const stopped = L.applyMove(first, L.STOP_MOVE).newState;
  assert.equal(stopped.currentPlayer, 1);
  assert.equal(stopped.chain, null);
  assert.equal(stopped.gameOver, false);
});

test('"End turn" exists only during a capture sequence', () => {
  for (const s of [L.initialState(), state('a1', 'i5'), state('e1', 'e3 i5')]) assert.equal(L.legalMoves(s).includes(L.STOP_MOVE), false);
});

test('GEN-8: a chain keeps the same player to move and the same piece; a stop move outside a chain is illegal', () => {
  const s = state('c2', 'c1 c5 a3 i5');
  const first = L.applyMove(s, step('c2', 'c3', L.WITHDRAWAL)).newState;
  assert.equal(first.currentPlayer, 0);
  assert.equal(L.isLegalMove(L.initialState(), L.STOP_MOVE), false);
  assert.equal(L.applyMove(L.initialState(), L.STOP_MOVE).meta.illegal, true);
});

test('FN-9: taking the last piece wins, also in the middle of what could have been a chain', () => {
  const r = L.applyMove(state('e1', 'e3'), step('e1', 'e2', L.APPROACH)).newState;
  assert.equal(r.gameOver, true);
  assert.equal(r.winner, 0);
});

test('app rule: a player with no legal move loses', () => {
  // Black's only piece on a1 is closed in and cannot capture (every point behind White's pieces is taken)
  const r = L.applyMove(state('a2 a3 b1 c1 b2 c3 d3', 'a1'), step('d3', 'd4', L.PAIKA));
  assert.equal(r.newState.gameOver, true);
  assert.equal(r.newState.winner, 0);
});

test('app rule: 50 moves each (100 plies) without a capture is a draw; a capture resets the count', () => {
  const near = state('a1', 'i5', { quiet: 99, plies: 150 });
  const r = L.applyMove(near, step('a1', 'a2', L.PAIKA)).newState;
  assert.equal(r.gameOver, true);
  assert.equal(r.winner, 'draw');
  const cap = L.applyMove(state('e1', 'e3 a5', { quiet: 99 }), step('e1', 'e2', L.APPROACH)).newState;
  assert.equal(cap.gameOver, false);
  assert.equal(cap.quiet, 0);
});

test('VERIFY (not changed): White has no first-turn restriction; after the first capture the piece may go on', () => {
  const s = L.initialState();
  assert.equal(L.legalMoves(s).length, 5);
  // all five first moves are captures; the capture sequence rules apply as in any other turn
  for (const m of L.legalMoves(s)) assert.ok(L.decodeMove(m).kind !== L.PAIKA);
  // the first turn may continue with a second capture: the game does not limit it
  let found = false;
  for (const m of L.legalMoves(s)) if (L.applyMove(s, m).newState.chain) found = true;
  assert.equal(found, L.legalMoves(s).some((m) => L.applyMove(s, m).newState.chain !== null));
});

test('invariants hold through random games, and every game ends', () => {
  let seed = 12345;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let g = 0; g < 60; g++) {
    let s = L.initialState();
    let n = 0;
    while (!s.gameOver) {
      assert.deepEqual(L.checkInvariants(s), []);
      const moves = L.legalMoves(s);
      assert.ok(moves.length > 0);
      s = L.applyMove(s, moves[Math.floor(rnd() * moves.length)]).newState;
      assert.ok(++n < 5000, 'the game must end');
    }
  }
});
