// Kōnane: rules from the specification, beyond the worked examples in rulesScenarios.js.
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
const play = (light, dark, extra = {}) => ({ ...L.initialState(), board: board(light, dark), phase: L.PLAY, ...extra });
const jump = (a, b) => L.encodeJump(at(a), at(b));
const remove = (a) => L.encodeRemove(at(a));
const sorted = (a) => [...a].sort((x, y) => x - y);

test('start: 6x6, light and dark alternate like a chessboard, 18 each, Light (player 0) moves first', () => {
  const s = L.initialState();
  assert.equal(s.board.length, 36);
  assert.equal(s.board.filter((v) => v === 1).length, 18);
  assert.equal(s.board.filter((v) => v === 2).length, 18);
  assert.equal(s.currentPlayer, 0);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) assert.equal(s.board[r * 6 + c], (r + c) % 2 === 0 ? 1 : 2);
  assert.equal(layout.edges.length, 60, 'only horizontal and vertical lines');
});

test('opening: the first removal is a light stone from the two central points of its colour or from a light corner', () => {
  const s = L.initialState();
  assert.deepEqual(L.legalMoves(s), sorted([remove('a6'), remove('c4'), remove('d3'), remove('f1')]));
  assert.ok(L.legalMoves(s).every((m) => s.board[L.decodeMove(m).to] === 1), 'only light stones');
});

test('opening: Dark then removes a dark stone orthogonally next to the hole (corner hole: two choices)', () => {
  const s = L.applyMove(L.initialState(), remove('a6')).newState;
  assert.equal(s.currentPlayer, 1);
  assert.deepEqual(L.legalMoves(s), sorted([remove('b6'), remove('a5')]));
  const t = L.applyMove(s, remove('b6')).newState;
  assert.equal(t.phase, L.PLAY);
  assert.equal(t.currentPlayer, 0, 'Light jumps first');
  assert.equal(t.board.filter((v) => v === 0).length, 2);
});

test('opening: no jumps and no stop move are offered during the opening', () => {
  const s = L.initialState();
  assert.ok(L.legalMoves(s).every((m) => m >= L.REMOVE_BASE && m !== L.STOP_MOVE));
  const t = L.applyMove(s, remove('c4')).newState;
  assert.ok(L.legalMoves(t).every((m) => m >= L.REMOVE_BASE && m !== L.STOP_MOVE));
});

test('jumps go over an enemy stone only, into an empty point, along a line (never diagonally, never over a friend)', () => {
  assert.deepEqual(L.legalMoves(play('c4', 'd4 b3')), [jump('c4', 'e4')], 'b3 is diagonal');
  assert.deepEqual(L.legalMoves(play('c4 d4', 'f4')), [], 'no jump over a friend, and f4 is not next to d4');
  assert.deepEqual(L.legalMoves(play('c4', 'd4 e4')), [], 'the landing point must be empty');
  assert.deepEqual(L.legalMoves(play('b4', 'a4')), [], 'no jump off the board');
  assert.deepEqual(L.legalMoves(play('c4', 'd4')), [jump('c4', 'e4')], 'one stone, one jump');
});

test('a jump takes exactly the jumped stone, and the stone does not stop in between', () => {
  const r = L.applyMove(play('c4', 'd4 d3 c3'), jump('c4', 'e4'));
  assert.equal(r.meta.captured, 1);
  assert.deepEqual(r.newState.board.map((v, i) => (v ? layout.nodes[i].label : '')).filter(Boolean).sort(), ['c3', 'd3', 'e4']);
});

test('chain: only the same direction, the stone that jumped, stop allowed, and the same player stays on move', () => {
  // a4 jumps right over b4; it could then go on right over d4 or down over c3
  const first = L.applyMove(play('a4', 'b4 d4 c3 f1'), jump('a4', 'c4')).newState;
  assert.equal(first.currentPlayer, 0);
  assert.equal(first.chainFrom, at('c4'));
  assert.deepEqual(L.legalMoves(first), sorted([L.STOP_MOVE, jump('c4', 'e4')]));
  // another light stone may not move during the chain
  const withOther = L.applyMove(play('a4 f2', 'b4 d4 f3 f1'), jump('a4', 'c4')).newState;
  assert.ok(L.legalMoves(withOther).every((m) => m === L.STOP_MOVE || L.decodeMove(m).from === at('c4')));
  const stopped = L.applyMove(first, L.STOP_MOVE).newState;
  assert.equal(stopped.currentPlayer, 1);
  assert.equal(stopped.chainFrom, -1);
});

test('chain: a turn ends by itself when the same direction has no further jump', () => {
  const r = L.applyMove(play('a4', 'b4 c3 f1'), jump('a4', 'c4')).newState;
  assert.equal(r.currentPlayer, 1, 'the jump down over c3 would be a turn, so the turn is over');
  assert.equal(L.legalMoves(r).includes(L.STOP_MOVE), false);
});

test('"End turn" exists only inside a chain', () => {
  for (const s of [L.initialState(), play('c4', 'd4')]) assert.equal(L.legalMoves(s).includes(L.STOP_MOVE), false);
  assert.equal(L.isLegalMove(play('c4', 'd4'), L.STOP_MOVE), false);
});

test('the player who cannot jump on their turn loses; the game has a winner, never a draw', () => {
  const r = L.applyMove(play('c4', 'd4 b1'), jump('c4', 'e4')).newState;
  assert.equal(r.gameOver, true);
  assert.equal(r.winner, 0);
  assert.deepEqual(L.legalMoves(r), []);
});

test('invariants and bound: every random game ends with a winner after at most 34 captures, whoever starts the chain', () => {
  let seed = 5;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let g = 0; g < 300; g++) {
    let s = L.initialState();
    let jumps = 0;
    while (!s.gameOver) {
      assert.deepEqual(L.checkInvariants(s), []);
      const moves = L.legalMoves(s);
      assert.ok(moves.length > 0, 'a player to move always has a move, otherwise the game would be over');
      const m = moves[Math.floor(rnd() * moves.length)];
      const r = L.applyMove(s, m);
      jumps += r.meta.captured ?? 0;
      s = r.newState;
    }
    assert.ok(s.winner === 0 || s.winner === 1);
    assert.ok(jumps <= 34);
  }
});
