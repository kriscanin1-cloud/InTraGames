// Buga-shadara: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout, { JUMPS, NEIGHBOURS } from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const position = (deer, dogs, extra = {}) => {
  const board = Array(L.POINTS).fill(0);
  const list = dogs.split(' ').filter(Boolean);
  for (const l of list) board[at(l)] = 2;
  for (const l of deer.split(' ')) board[at(l)] = 1;
  return { ...L.initialState(), board, hand: 0, taken: L.DOGS - list.length, ...extra };
};
const mv = (a, b) => L.encodeMove(at(a), at(b));

test('board: a 5 x 5 alquerque board (25 points, 56 lines) and two 3 x 3 side boards (9 points, 16 lines), joined by one line each', () => {
  assert.equal(layout.nodes.length, 43);
  assert.equal(layout.edges.length, 56 + 16 + 16 + 2);
  assert.ok(NEIGHBOURS[at('c3')].includes(at('d3')) && NEIGHBOURS[at('i3')].includes(at('h3')));
  assert.equal(NEIGHBOURS[at('c4')].includes(at('d4')), false, 'only the middle points of the two boards are joined');
  const jumps = (a) => JUMPS.filter(([f]) => f === at(a)).map(([, , t]) => layout.nodes[t].label).sort();
  assert.ok(jumps('b3').includes('d3'), 'a jump runs on across the join: b3 over c3 to d3');
  assert.ok(jumps('d3').includes('b3'));
});

test('start: two deer on the joins, eight dogs round the empty centre, sixteen in hand, the deer move first', () => {
  const s = L.initialState();
  assert.equal(L.pieces(s)[at('c3')], 4);
  assert.equal(L.pieces(s)[at('i3')], 4);
  for (const l of ['e4', 'f4', 'g4', 'e3', 'g3', 'e2', 'f2', 'g2']) assert.equal(s.board[at(l)], 2, l);
  assert.equal(s.board[at('f3')], 0);
  assert.equal(s.hand, 16);
  assert.equal(s.currentPlayer, 0);
});

test('the dogs drop all sixteen before any dog moves', () => {
  let s = L.initialState();
  for (let n = 0; n < 16; n++) {
    s = L.applyMove(s, L.legalMoves(s)[0]).newState; // a deer move
    const drops = L.legalMoves(s);
    assert.ok(drops.every((m) => m < 100), 'only drops while dogs are in hand');
    assert.equal(drops.length, s.board.filter((v) => v === 0).length);
    s = L.applyMove(s, drops[drops.length - 1]).newState;
  }
  assert.equal(s.hand, 0);
  assert.equal(s.board.filter((v) => v === 2).length - s.taken >= 0, true);
  s = L.applyMove(s, L.legalMoves(s)[0]).newState;
  assert.ok(L.legalMoves(s).every((m) => m >= 100), 'steps only, once all are down');
});

test('a deer cannot jump over two dogs in a row, over its own deer, or onto an occupied point; jumping is not compulsory', () => {
  const s = position('d3 a4', 'e3 f3 b3 c3 b4 a3 a2 c4 c2', { quiet: 0 });
  assert.equal(L.isLegalMove(s, mv('d3', 'f3')), false);
  assert.equal(L.isLegalMove(s, mv('d3', 'e3')), false);
  const t = position('d3 f3', 'e3 a2', {});
  assert.equal(L.isLegalMove(t, mv('d3', 'f3')), false, 'f3 holds the other deer');
  const u = position('d3 i3', 'e3 a2 b2 c2');
  assert.ok(L.isLegalMove(u, mv('d3', 'f3')) && L.isLegalMove(u, mv('d3', 'd4')), 'a step is allowed although a jump exists');
});

test('only one dog is taken per turn, and dogs never jump', () => {
  // after taking e3 the deer could also take g3 from f3, but the turn is over
  const after = L.applyMove(position('d3 i3', 'e3 g3 a2', { taken: 10 }), mv('d3', 'f3')).newState;
  assert.equal(after.currentPlayer, 1);
  assert.equal(after.taken, 11);
  assert.equal(after.board.filter((v) => v === 2).length, 2);
  assert.equal(after.gameOver, false);
  const dogsJump = position('i3 a4', 'd3 e3 f3', { currentPlayer: 1 });
  assert.equal(L.isLegalMove(dogsJump, mv('d3', 'f3')), false);
});

test('a draw needs all dogs down: the quiet count does not run while dogs are in hand', () => {
  let s = L.initialState();
  for (let n = 0; n < 6; n++) { s = L.applyMove(s, L.legalMoves(s)[0]).newState; s = L.applyMove(s, L.legalMoves(s)[0]).newState; }
  assert.equal(s.quiet, 0);
  assert.equal(s.hand, 10);
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer beats a random player from both sides', () => {
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(300 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 600 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 3, timeMs: 40, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 14, `won only ${wins} of ${games}`);
});
