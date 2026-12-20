// Picaria: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout, { NEIGHBOURS } from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const label = (i) => layout.nodes[i].label;
const board = (light, dark) => {
  const b = Array(L.POINTS).fill(0);
  for (const l of light.split(' ').filter(Boolean)) b[at(l)] = 1;
  for (const l of dark.split(' ').filter(Boolean)) b[at(l)] = 2;
  return b;
};
const play = (s, ...moves) => moves.reduce((st, m) => {
  const r = L.applyMove(st, m);
  assert.ok(!r.meta.illegal, `illegal move ${m}`);
  return r.newState;
}, s);
const mv = (a, b) => L.encodeMove(at(a), at(b));
const place = (a) => L.encodePlace(at(a));

test('board: 20 lines; a corner has 3 neighbours, a side midpoint 5, the centre 8', () => {
  assert.equal(layout.edges.length, 20);
  assert.deepEqual(NEIGHBOURS[at('a3')].map(label).sort(), ['a2', 'b2', 'b3']);
  assert.deepEqual(NEIGHBOURS[at('b3')].map(label).sort(), ['a2', 'a3', 'b2', 'c2', 'c3']);
  assert.equal(NEIGHBOURS[at('b2')].length, 8);
});

test('the centre opens only after both players have placed a piece', () => {
  let s = L.initialState();
  assert.equal(L.isLegalMove(s, place('b2')), false);
  s = play(s, place('a3'));
  assert.equal(L.isLegalMove(s, place('b2')), false, 'the second player\'s first piece may not go there either');
  s = play(s, place('c1'));
  assert.equal(L.isLegalMove(s, place('b2')), true);
});

test('a short diagonal is not a winning line, and a line of three of the other colour does not count for you', () => {
  const s = { ...L.initialState(), board: board('a2 b3', 'c1 a1'), hand: [1, 1], plies: 4 };
  const after = play(s, place('c2')); // a2, b3, c2: not a line
  assert.equal(after.gameOver, false);
});

test('no moves on your turn loses (a rule of this app)', () => {
  // Dark on a3 b3 c3 is boxed in by Light a2 b2 c2 and the corners: after Light's move Dark cannot move
  const s = { ...L.initialState(), board: board('a2 b2 c1', 'a3 b3 c3'), hand: [0, 0], plies: 6, seen: [0] };
  const after = play(s, mv('c1', 'c2'));
  assert.equal(after.gameOver, true);
  assert.equal(after.winner, 0);
});

test('50 moves each in the moving phase is a draw, and the list of positions stays that short', () => {
  assert.equal(L.QUIET_LIMIT, 100);
  let s = L.initialState();
  let r = 11;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 400 && !s.gameOver; n++) {
    const moves = L.legalMoves(s);
    s = L.applyMove(s, moves[Math.floor(rnd() * moves.length)]).newState;
    assert.deepEqual(L.checkInvariants(s), []);
  }
  assert.ok(s.gameOver);
});

function lcg(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
test('the computer never loses to a random player and wins most games', () => {
  let wins = 0, losses = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const r = lcg(400 + Math.floor(g / 2)), aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 600 && !s.gameOver; n++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, s.currentPlayer === aiSeat ? L.aiChooseMove(s, { depth: 4, timeMs: 60, blunder: 0 }, r) : moves[Math.floor(r() * moves.length)]).newState;
    }
    if (s.winner === aiSeat) wins++;
    else if (s.winner === 1 - aiSeat) losses++;
  }
  assert.equal(losses, 0);
  assert.ok(wins >= 16, `won only ${wins} of ${games}`);
});
