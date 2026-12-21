import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import { ROUTE, HOME, WAITING } from './layout.js';
import { takeBack } from '../../undo.js';

const lane = (squares = '') => { const o = Array(14).fill(0); for (const s of squares.split(' ').filter(Boolean)) o[Number(s) - 1] = 1; return o; };
const pos = (light, dark, extra = {}) => {
  const n = (s) => s.split(' ').filter(Boolean).length;
  const off = extra.off ?? [0, 0];
  return { ...L.initialState(), lanes: [lane(light), lane(dark)], off, waiting: [7 - n(light) - off[0], 7 - n(dark) - off[1]], ...extra };
};
const node = (p, s) => ROUTE[p][s - 1];

test('the routes: 14 squares each, the middle row of eight is shared, five rosettes', () => {
  assert.equal(ROUTE[0].length, 14);
  assert.deepEqual(ROUTE[0].slice(4, 12), ROUTE[1].slice(4, 12));
  assert.equal(new Set([...ROUTE[0], ...ROUTE[1]]).size, 20);
  assert.equal(L.chance(L.initialState()).weights.reduce((a, b) => a + b), 16);
});

test('the throws are 1, 4, 6, 4, 1 out of 16, and a throw is the only legal move set at the start', () => {
  assert.deepEqual(L.chance(L.initialState()), { base: 20, weights: [1, 4, 6, 4, 1] });
  assert.deepEqual(L.legalMoves(L.initialState()), [20, 21, 22, 23, 24]);
});

test('a throw of 0, or a throw with no possible move, passes the turn at once and is recorded', () => {
  const zero = L.applyMove(L.initialState(), 20);
  assert.equal(zero.newState.currentPlayer, 1);
  assert.equal(zero.newState.rolled, -1);
  assert.equal(zero.meta.noMove, 1);
  // two pieces on squares 13 and 14, five home: a throw of 3 passes the end for both
  const blocked = pos('13 14', '', { off: [5, 0] });
  const r = L.applyMove(blocked, 23); // throw 3
  assert.equal(r.meta.noMove, 1, 'no piece can move 3: both are too close to the end');
  assert.equal(r.newState.currentPlayer, 1);
});

test('a throw that can be used keeps the turn and stores the number', () => {
  const r = L.applyMove(L.initialState(), 22);
  assert.equal(r.newState.rolled, 2);
  assert.equal(r.newState.currentPlayer, 0);
  assert.deepEqual(L.legalMoves(r.newState), [node(0, 2)]);
});

test('entering lands on the square of the throw; own piece blocks it', () => {
  const s = pos('3', '', { rolled: 3 });
  assert.ok(!L.legalMoves(s).includes(L.encodeEnter(node(0, 3))));
});

test('capture: only in the middle row, and never the rosette in the middle', () => {
  const s = pos('5', '7', { rolled: 2 });
  const r = L.applyMove(s, L.encodeStep(node(0, 5), node(0, 7)));
  assert.equal(r.meta.captured, 1);
  assert.equal(r.newState.waiting[1], 7);
  assert.equal(r.newState.lanes[1][6], 0);
  const safe = pos('6', '8', { rolled: 2 });
  assert.ok(!L.legalMoves(safe).includes(L.encodeStep(node(0, 6), node(0, 8))));
});

test('the two players never share a square outside the middle row (private squares)', () => {
  assert.equal(new Set([...ROUTE[0].slice(0, 4), ...ROUTE[0].slice(12), ...ROUTE[1].slice(0, 4), ...ROUTE[1].slice(12)]).size, 12);
});

test('a rosette gives another throw: squares 4, 8 and 14, for either player; bearing off does not', () => {
  for (const [from, to] of [[2, 4], [5, 8], [11, 14]]) {
    const s = pos(String(from), '', { rolled: to - from });
    const r = L.applyMove(s, L.encodeStep(node(0, from), node(0, to)));
    assert.equal(r.newState.currentPlayer, 0, `square ${to}`);
    assert.equal(r.newState.rolled, -1);
    assert.ok(r.meta.extraTurn);
  }
  const dark = pos('', '3', { rolled: 1, currentPlayer: 1 });
  assert.equal(L.applyMove(dark, L.encodeStep(node(1, 3), node(1, 4))).newState.currentPlayer, 1);
  const bear = pos('14', '', { rolled: 1 });
  const r = L.applyMove(bear, L.encodeStep(node(0, 14), HOME[0]));
  assert.equal(r.newState.currentPlayer, 1);
  assert.equal(r.newState.off[0], 1);
});

test('bearing off needs the exact throw', () => {
  for (const [from, n, ok] of [[14, 1, true], [14, 2, false], [13, 2, true], [13, 3, false], [12, 3, true], [11, 4, true], [10, 4, false]]) {
    const s = pos(String(from), '', { rolled: n });
    assert.equal(L.legalMoves(s).includes(L.encodeStep(node(0, from), HOME[0])), ok, `from ${from} with ${n}`);
  }
});

test('the seventh piece off wins; the pieces are conserved', () => {
  const s = { ...pos('14', '', { off: [6, 0], rolled: 1 }), waiting: [0, 7] };
  const r = L.applyMove(s, L.encodeStep(node(0, 14), HOME[0]));
  assert.equal(r.newState.gameOver, true);
  assert.equal(r.newState.winner, 0);
  assert.deepEqual(L.checkInvariants(r.newState), []);
});

test('the board shows pieces on the squares, the waiting pieces and the pieces home as counts', () => {
  const s = pos('2', '5', { off: [1, 0] });
  const p = L.pieces(s), text = L.pieceText(s);
  assert.equal(p[node(0, 2)], 1);
  assert.equal(p[node(1, 5)], 2);
  assert.equal(text[WAITING[0]], '5');
  assert.equal(text[HOME[0]], '1');
  assert.equal(text[WAITING[1]], '6');
});

test('the limit of plies ends the game: more pieces off wins, then more progress, otherwise a draw', () => {
  const near = (extra) => ({ ...pos('', '', extra), plies: L.PLY_LIMIT - 1 });
  const throwZero = (s) => L.applyMove(s, 20).newState;
  assert.equal(throwZero(near({ off: [2, 1], waiting: [5, 6] })).winner, 0);
  assert.equal(throwZero(near({ off: [1, 1], lanes: [lane('3'), lane('2')], waiting: [5, 5] })).winner, 0);
  assert.equal(throwZero(near({ off: [0, 0], lanes: [lane('3'), lane('3')], waiting: [6, 6] })).winner, 'draw');
});

test('random games end well before the limit and keep their invariants', () => {
  let longest = 0;
  for (let g = 0; g < 40; g++) {
    let s = L.initialState(), n = 0;
    while (!s.gameOver) {
      const m = L.legalMoves(s);
      s = L.applyMove(s, m[(g * 7 + n * 13) % m.length]).newState;
      assert.deepEqual(L.checkInvariants(s), []);
      n++;
    }
    longest = Math.max(longest, n);
    assert.ok(s.winner === 0 || s.winner === 1);
  }
  assert.ok(longest < L.PLY_LIMIT, `a random game took ${longest} moves`);
});

test('the computer averages over throws (expectimax) and always answers with a legal move, also at a throw', () => {
  let s = L.initialState();
  let seed = 3;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 60 && !s.gameOver; n++) {
    const move = L.aiChooseMove(s, { depth: 3, timeMs: 30, blunder: 0 }, rng);
    assert.ok(L.isLegalMove(s, move), `illegal move ${move}`);
    s = L.applyMove(s, move).newState;
  }
});

test('the computer beats a player who moves at random', () => {
  let seed = 11;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 2000 && !s.gameOver; n++) {
      const m = L.legalMoves(s);
      let move;
      if (L.chance(s)) move = L.THROW + [0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4][Math.floor(rng() * 16)];
      else if (s.currentPlayer === aiSeat) move = L.aiChooseMove(s, { depth: 3, timeMs: 15, blunder: 0 }, rng);
      else move = m[Math.floor(rng() * m.length)];
      s = L.applyMove(s, move).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 15, `won only ${wins} of ${games}`);
});

test('take back undoes the last decision and keeps the throw in the log (no new throw for a better number)', () => {
  // Light throws 2 (move 22) and enters (square 2), Dark throws 1 (21) and enters, Light throws 3 (23)
  const log = [22, node(0, 2), 21, node(1, 1), 23];
  const back = takeBack(L, log, 0);
  assert.equal(back.length, 1, 'back to Light with the throw 2 still in the log: the entering is undone, the dice are not');
  assert.equal(back.state.rolled, 2);
  assert.equal(back.state.currentPlayer, 0);
  assert.equal(takeBack(L, log.slice(0, 1), 0), null, 'a throw alone is nothing to take back');
});
