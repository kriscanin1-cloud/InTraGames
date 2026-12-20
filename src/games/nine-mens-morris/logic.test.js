// Nine Men's Morris: checks from the requirements document (MM-1..MM-9) that the worked examples in rulesScenarios.js do not cover.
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
const state = (over) => ({ ...L.initialState(), ...over });
const play = (s, ...moves) => moves.reduce((st, m) => {
  const r = L.applyMove(st, m);
  assert.ok(!r.meta.illegal, `illegal move ${m}`);
  return r.newState;
}, s);

test('MM-1: 24 points, 16 mills of three, lines only along the sides of the squares and their midpoints', () => {
  assert.equal(layout.nodes.length, 24);
  assert.equal(L.MILLS.length, 16);
  for (const m of L.MILLS) {
    const [a, b, c] = m.map((i) => layout.nodes[i]);
    assert.ok((a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y), `mill ${m} is not straight`);
  }
  for (let i = 0; i < 24; i++) for (const j of L.NEIGHBOURS[i]) {
    assert.ok(L.NEIGHBOURS[j].includes(i), 'neighbours are symmetric');
    const p = layout.nodes[i], q = layout.nodes[j];
    assert.ok(p.x === q.x || p.y === q.y, `no diagonal line ${p.label}-${q.label}`);
  }
  assert.equal(L.NEIGHBOURS.reduce((n, a) => n + a.length, 0) / 2, 32);
});

test('MM-2/MM-3: empty board, nine each, player 0 first; placing alternates and moves nothing', () => {
  let s = L.initialState();
  assert.deepEqual(s.hand, [9, 9]);
  assert.equal(s.currentPlayer, 0);
  s = play(s, at('a7'), at('g1'));
  assert.deepEqual(s.hand, [8, 8]);
  assert.ok(L.legalMoves(s).every((m) => m < 24), 'only placements while pieces are in hand');
});

test('MM-9: a player blocked when the placing phase ends loses at once', () => {
  // the dark player places their ninth piece on a1 and leaves every light piece without a move
  const s = state({ board: board('a7 b6 f6 c5 a4', 'd7 d6 d5 b4 c4 f4 d3 d2'), hand: [0, 1], currentPlayer: 1, plies: 30 });
  const after = play(s, at('a1'));
  assert.equal(after.gameOver, true);
  assert.equal(after.winner, 1);
});

test('MM-7: opening a mill and closing it again on the same three points removes again', () => {
  let s = state({ board: board('a7 d7 g7 a1', 'b2 d2 f2 b6 f6'), hand: [0, 0], plies: 40 });
  s = play(s, L.encodeSlide(at('g7'), at('g4')), L.encodeSlide(at('b2'), at('b4')));
  s = play(s, L.encodeSlide(at('g4'), at('g7')));
  assert.equal(s.removing, true, 'the same mill closed again takes a piece');
  assert.equal(s.currentPlayer, 0);
});

test('MM-8: only the player with three pieces flies; the other keeps sliding', () => {
  const s = state({ board: board('a7 d7 f2', 'a1 b2 b4 f4 d3'), hand: [0, 0], plies: 40 });
  const far = L.encodeSlide(at('f2'), at('g7'));
  assert.ok(L.isLegalMove(s, far), 'three pieces: any empty point');
  const dark = { ...s, currentPlayer: 1 };
  for (const m of L.legalMoves(dark)) {
    const { from, to } = L.decodeMove(m);
    assert.ok(L.NEIGHBOURS[from].includes(to), 'five pieces: neighbours only');
  }
});

test('app rule: closing two mills with one move removes only one piece', () => {
  // placing d7 closes a7-d7-g7 and d7-d6-d5 at once
  const s = state({ board: board('a7 g7 d6 d5', 'a1 d1 g1 b4 f4'), hand: [5, 4], plies: 9 });
  let after = play(s, at('d7'));
  assert.equal(after.removing, true);
  after = play(after, L.legalMoves(after)[0]);
  assert.equal(after.removing, false);
  assert.equal(after.currentPlayer, 1, 'one removal, then the turn passes');
});

test('app rule: 40 moves each without a mill in the moving phase is a draw', () => {
  const s = state({ board: board('a7 d1 g4 d6', 'g1 a1 d3 b4'), hand: [0, 0], plies: 100, quiet: L.QUIET_LIMIT - 2 });
  const one = play(s, L.encodeSlide(at('a7'), at('d7')));
  assert.equal(one.gameOver, false);
  const two = play(one, L.encodeSlide(at('a1'), at('a4')));
  assert.equal(two.gameOver, true);
  assert.equal(two.winner, 'draw');
  assert.equal(L.QUIET_LIMIT, 80);
});
