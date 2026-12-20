// Ugolki: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const position = (light, dark, extra = {}) => {
  const board = Array(L.POINTS).fill(0);
  for (const x of light.split(' ')) board[at(x)] = 1;
  for (const x of dark.split(' ')) board[at(x)] = 2;
  return { ...L.initialState(), board, ...extra };
};
const mv = (a, b) => L.encodeMove(at(a), at(b));

test('start: nine pieces each in opposite 3 x 3 corners, Light on a1-c3, Dark on f6-h8, Light moves first', () => {
  const s = L.initialState();
  assert.deepEqual(L.corner(0).map((i) => layout.nodes[i].label).sort(), ['a1', 'a2', 'a3', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3']);
  assert.deepEqual(L.corner(1).map((i) => layout.nodes[i].label).sort(), ['f6', 'f7', 'f8', 'g6', 'g7', 'g8', 'h6', 'h7', 'h8']);
  assert.equal(s.board.filter((v) => v === 1).length, 9);
  assert.equal(s.board.filter((v) => v === 2).length, 9);
  assert.equal(s.currentPlayer, 0);
  assert.equal(layout.edges.length, 2 * 8 * 7, 'lines are horizontal and vertical only');
});

test('no diagonal steps or jumps', () => {
  const s = position('a1 d4 d5 d6 d7 d8 e8 e7 e6', 'h1 g1 f1 e1 h2 g2 f2 e2 h3');
  assert.equal(L.isLegalMove(s, mv('d4', 'e5')), false);
  assert.equal(L.isLegalMove(s, mv('a1', 'b2')), false);
});

test('a chain of jumps never goes back onto a point it has stood on, and steps do not mix with jumps', () => {
  // d2 jumps over e2 to f2; from f2 jumping back over e2 to d2 is not allowed, but over g2 to h2 is
  const s = position('a1 b1 c1 a2 b2 a3 b3 c3 d2', 'e2 g2 f8 g8 h8 f7 g7 h7 h6');
  const mid = L.applyMove(s, mv('d2', 'f2')).newState;
  assert.deepEqual(L.legalMoves(mid), [mv('f2', 'h2'), L.STOP_MOVE].sort((a, b) => a - b));
  const stepsAfterJump = L.legalMoves(mid).filter((m) => m !== L.STOP_MOVE && Math.abs(L.decodeMove(m).to - L.decodeMove(m).from) < 2 * 1);
  assert.deepEqual(stepsAfterJump, []);
});

test('only the first player gets the last-move chance: Dark filling Light’s corner first wins at once', () => {
  const s = position('f8 g8 h8 f7 g7 h7 g6 h6 e4', 'a1 b1 c1 a2 b2 c2 a3 b3 d3', { currentPlayer: 1 });
  const after = L.applyMove(s, mv('d3', 'c3')).newState;
  assert.equal(after.gameOver, true);
  assert.equal(after.winner, 1);
});

test('the home rule counts the player’s own moves and is checked after the 40th', () => {
  const s = position('a1 d1 d2 d3 e1 e2 e3 f1 f2', 'f8 g8 h8 f7 g7 h7 f6 g6 h6', { turns: [38, 38] });
  const after = L.applyMove(s, mv('f2', 'f3')).newState;
  assert.equal(after.gameOver, false, 'only the 39th move');
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(400 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 1500 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 2, timeMs: 30, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 16, `won only ${wins} of ${games}`);
});
