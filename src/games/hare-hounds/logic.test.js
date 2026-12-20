// Hare and Hounds: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout, { NEIGHBOURS } from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const label = (i) => layout.nodes[i].label;
const board = (hounds, hare) => {
  const b = Array(L.POINTS).fill(0);
  for (const l of hounds.split(' ')) b[at(l)] = 1;
  b[at(hare)] = 2;
  return b;
};
const pos = (hounds, hare, extra = {}) => ({ ...L.initialState(), board: board(hounds, hare), plies: 10, ...extra });
const mv = (a, b) => L.encodeMove(at(a), at(b));

test('board: 11 points and 22 lines; each end point joins a whole column; the centre has eight neighbours', () => {
  assert.equal(layout.nodes.length, 11);
  assert.equal(layout.edges.length, 22);
  assert.deepEqual(NEIGHBOURS[at('a2')].map(label).sort(), ['b1', 'b2', 'b3']);
  assert.deepEqual(NEIGHBOURS[at('c2')].map(label).sort(), ['b1', 'b2', 'b3', 'c1', 'c3', 'd1', 'd2', 'd3']);
  assert.deepEqual(NEIGHBOURS[at('c3')].map(label).sort(), ['b3', 'c2', 'd3'].filter((x) => x !== 'c2').concat(['c2']).sort(), 'a corner of the middle column has no diagonal except the one through the centre');
});

test('hounds never move back, and sideways means within their column', () => {
  const s = pos('c2 c3 d1', 'b1');
  const moves = L.legalMoves(s).map(L.decodeMove).map(({ from, to }) => `${label(from)}${label(to)}`);
  assert.ok(!moves.includes('c2b2') && !moves.includes('c2b3'), 'no step back to column b');
  assert.ok(moves.includes('c2c1') && moves.includes('c2d2'), 'sideways and forward');
});

test('the hare may not step onto a hound, and the hounds win when it is shut in', () => {
  const s = pos('d3 d1 c2', 'e2');
  assert.deepEqual(L.legalMoves({ ...s, currentPlayer: 1 }), [mv('e2', 'd2')]);
  const done = L.applyMove(s, mv('c2', 'd2')).newState;
  assert.equal(done.winner, 0);
});

test('hounds with no move lose (the hare wins)', () => {
  // the hounds sit on the right end of the board: nothing left to move to except forward points that are taken
  const s = pos('e2 d3 d1', 'c2', { currentPlayer: 1 });
  const after = L.applyMove(s, mv('c2', 'd2')).newState;
  assert.equal(after.gameOver, true);
  assert.equal(after.winner, 1);
});

test('the sideways counter counts only hound moves, resets on a forward step and the hare does not reset it', () => {
  let s = pos('b3 b1 a2', 'd2');
  s = L.applyMove(s, mv('b3', 'b2')).newState;
  assert.equal(s.sideways, 1);
  s = L.applyMove(s, mv('d2', 'd3')).newState;
  assert.equal(s.sideways, 1);
  s = L.applyMove(s, mv('a2', 'b3')).newState;
  assert.equal(s.sideways, 0, 'a2 to b3 goes forward');
});

test('every game ends: the hounds cannot go back, and ten sideways moves hand the game to the hare', () => {
  let s = L.initialState();
  let r = 5;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 2000 && !s.gameOver; n++) {
    const moves = L.legalMoves(s);
    s = L.applyMove(s, moves[Math.floor(rnd() * moves.length)]).newState;
    assert.deepEqual(L.checkInvariants(s), []);
  }
  assert.ok(s.gameOver);
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(800 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 600 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 4, timeMs: 50, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 16, `won only ${wins} of ${games}`);
});
