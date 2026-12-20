// Dara: rules from the specification, beyond the worked examples in rulesScenarios.js.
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
const moving = (light, dark, extra = {}) => ({ ...L.initialState(), board: board(light, dark), hand: [0, 0], plies: 30, ...extra });
const step = (a, b) => L.encodeStep(at(a), at(b));
const remove = (l) => L.encodeRemove(at(l));

test('board: 5 rows x 6 columns, orthogonal lines only (49 lines)', () => {
  assert.equal(layout.nodes.length, 30);
  assert.equal(layout.edges.length, 5 * 5 + 4 * 6);
});

test('a step and a placement never share a number (step from a1... is 100 and above)', () => {
  const s = L.initialState();
  assert.ok(L.legalMoves(s).every((m) => m < 30));
  const t = moving('a5 c3', 'f1 f2');
  assert.ok(L.legalMoves(t).every((m) => m >= 100 && m < 10000));
  assert.deepEqual(L.decodeMove(step('a5', 'b5')), { from: at('a5'), to: at('b5') });
});

test('a step that would make four in a row is not allowed', () => {
  const s = moving('a3 b3 c3 e2', 'f1 f5 e5');
  assert.equal(L.isLegalMove(s, step('e2', 'e3')), true, 'a3 b3 c3 _ e3 is no row of four');
  const t = moving('a3 b3 c3 d2', 'f1 f5 e5');
  assert.equal(L.isLegalMove(t, step('d2', 'd3')), false, 'a3 b3 c3 d3 is four in a row');
  assert.equal(L.isLegalMove(t, step('d2', 'e2')), true);
});

test('three in a row down a column counts too, and only one piece is taken for two rows at once', () => {
  const s = moving('c5 c4 a2 b3 d3 e1', 'f1 f2 f4 a5 e4');
  const r = L.applyMove(s, step('a2', 'c3'));
  assert.ok(r.meta.illegal, 'a2 is not next to c3');
  const t = moving('c5 c4 c2 b3 d3 e1', 'f1 f2 f4 a5 e4');
  const u = L.applyMove(t, step('c2', 'c3')).newState; // c5 c4 c3 down, b3 c3 d3 across
  assert.equal(u.removing, 1);
  const w = L.applyMove(u, L.legalMoves(u)[0]).newState;
  assert.equal(w.removing, 0);
  assert.equal(w.currentPlayer, 1);
  assert.equal(w.board.filter((v) => v === 2).length, 4);
});

test('a piece in a row of three is protected unless every enemy piece is in one', () => {
  const s = moving('a3 b3 c3 f5', 'f1 e1 d1', { removing: 1 });
  assert.deepEqual(L.legalMoves(s), [remove('d1'), remove('e1'), remove('f1')].sort((a, b) => a - b), 'all three are in a row: any may be taken');
});

test('a player who cannot move loses', () => {
  // Dark's three pieces in the corner are walled in by Light on a3, b2 and c1
  const s = moving('a3 b2 c1 f5', 'a1 a2 b1');
  const after = L.applyMove(s, step('f5', 'f4')).newState;
  assert.equal(after.gameOver, true);
  assert.equal(after.winner, 0);
});

test('a player with two pieces left has lost, also if they still have pieces in hand', () => {
  const s = { ...moving('a3 b3 c3', 'a5 b5 c5'), hand: [0, 0], removing: 1 };
  const after = L.applyMove(s, remove('a5')).newState;
  assert.equal(after.gameOver, true);
  assert.equal(after.winner, 0);
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(600 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 600 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 3, timeMs: 40, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 16, `won only ${wins} of ${games}`);
});
