import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import { HOME } from './layout.js';
import { takeBack } from '../../undo.js';

const houses = (s = '') => s.split(' ').filter(Boolean).map(Number);
const pos = (light, dark, extra = {}) => {
  const board = Array(30).fill(0);
  houses(light).forEach((h) => { board[h - 1] = 1; });
  houses(dark).forEach((h) => { board[h - 1] = 2; });
  const count = (p) => board.filter((v) => v === p).length;
  return { ...L.initialState(), board, off: extra.off ?? [L.PAWNS - count(1), L.PAWNS - count(2)], ...extra };
};
const step = (a, b) => L.encodeStep(a - 1, b - 1);
const moves = (s) => L.legalMoves(s);

test('the start: five pawns each, alternating on houses 1-10, Light on the odd ones; the first move is a throw', () => {
  const s = L.initialState();
  assert.deepEqual(s.board.slice(0, 10), [1, 2, 1, 2, 1, 2, 1, 2, 1, 2]);
  assert.equal(s.board.slice(10).every((v) => v === 0), true);
  assert.deepEqual(L.legalMoves(s), [20, 21, 22, 23, 24]);
  assert.deepEqual(L.chance(s), { base: 20, weights: [1, 4, 6, 4, 1] });
});

test('the throw counts the white sides, and 5 when there is none; a throw nobody can use passes the turn', () => {
  assert.equal(L.valueOf(0), 5);
  assert.deepEqual([1, 2, 3, 4].map(L.valueOf), [1, 2, 3, 4]);
  const r = L.applyMove(L.initialState(), L.THROW);
  assert.equal(r.newState.rolled, 5);
  // no pawn can move: a single pawn behind a wall
  const walled = pos('2', '5 6 7', { rolled: -1 });
  const p = L.applyMove(walled, L.THROW + 4); // four white sides: 4
  assert.equal(p.meta.noMove, 1);
  assert.equal(p.newState.currentPlayer, 1);
  assert.equal(p.newState.rolled, -1);
});

test('a pawn moves exactly the throw and never onto a pawn of its own', () => {
  const s = pos('3 5 20', '', { rolled: 2 });
  assert.deepEqual(moves(s), [step(5, 7), step(20, 22)].sort((a, b) => a - b));
});

test('landing on an enemy pawn swaps the two', () => {
  const r = L.applyMove(pos('4 20', '6', { rolled: 2 }), step(4, 6));
  assert.equal(r.newState.board[3], 2);
  assert.equal(r.newState.board[5], 1);
  assert.equal(r.meta.captured, 1);
  assert.deepEqual(L.checkInvariants(r.newState), []);
});

test('three enemy pawns in a row are a wall: no landing on them, no jumping over; two are not', () => {
  assert.deepEqual(moves(pos('2', '5 6 7', { rolled: 4 })), []);
  assert.deepEqual(moves(pos('2', '5 6 7', { rolled: 5 })), [], 'jumping over the wall to house 7 lands in it as well');
  assert.deepEqual(moves(pos('2', '3 5 6 7 9', { rolled: 3 })), [], 'house 5 is part of the wall');
  assert.deepEqual(moves(pos('2', '5 6', { rolled: 3 })), [step(2, 5)]);
  assert.deepEqual(moves(pos('2', '8 9 10', { rolled: 1 })), [step(2, 3)], 'a wall ahead does not stop a move short of it');
  assert.deepEqual(moves(pos('2 12', '5 6 7', { rolled: 5 })), [step(12, 17)], 'the pawn behind the wall cannot jump it');
});

test('houses 28 and 29 are safe: no swap there', () => {
  assert.deepEqual(moves(pos('26', '28', { rolled: 2 })), []);
  assert.deepEqual(moves(pos('26', '29', { rolled: 3 })), []);
  assert.deepEqual(moves(pos('26', '30', { rolled: 4 })), [step(26, 30)], 'house 30 can be swapped');
});

test('house 26 cannot be passed; a pawn must stop there', () => {
  assert.deepEqual(moves(pos('24', '', { rolled: 3 })), []);
  assert.deepEqual(moves(pos('24', '', { rolled: 2 })), [step(24, 26)]);
  assert.deepEqual(moves(pos('25', '', { rolled: 1 })), [step(25, 26)]);
});

test('house 27: the pawn goes to 15, or the nearest empty house before it', () => {
  let r = L.applyMove(pos('26', '', { rolled: 1 }), step(26, 27));
  assert.equal(r.newState.board[14], 1);
  assert.equal(r.newState.board[26], 0);
  assert.equal(r.meta.fell, true);
  r = L.applyMove(pos('26', '15 14', { rolled: 1 }), step(26, 27));
  assert.equal(r.newState.board[12], 1, 'houses 15 and 14 are taken: house 13');
  r = L.applyMove(pos('26 15', '', { rolled: 1 }), step(26, 27));
  assert.equal(r.newState.board[13], 1, 'own pawn on 15 as well');
});

test('leaving the board: 26 with 5, 28 with 3, 29 with 2, 30 with 1, or with any throw when houses 1-10 hold no pawn of yours', () => {
  for (const [h, n, ok] of [[26, 5, true], [26, 4, false], [28, 3, true], [28, 2, false], [28, 1, false], [29, 2, true], [29, 3, false], [29, 1, false], [30, 1, true], [30, 2, false]]) {
    const s = pos(`${h} 3`, '', { rolled: n });
    assert.equal(moves(s).includes(L.encodeStep(h - 1, HOME[0])), ok, `house ${h} with ${n}`);
  }
  assert.equal(moves(pos('30', '', { rolled: 4 })).includes(L.encodeStep(29, HOME[0])), true, 'nothing of yours on houses 1-10');
  assert.equal(moves(pos('30 10', '', { rolled: 4 })).includes(L.encodeStep(29, HOME[0])), false);
});

test('the fifth pawn off wins; the pawns are conserved', () => {
  const r = L.applyMove(pos('30', '', { rolled: 1, off: [4, 5] }), L.encodeStep(29, HOME[0]));
  assert.equal(r.newState.gameOver, true);
  assert.equal(r.newState.winner, 0);
  assert.deepEqual(L.checkInvariants(r.newState), []);
});

test('the board shows pawns on houses and the pawns that left as counts on the home points', () => {
  const s = pos('3', '12', { off: [2, 1] });
  assert.equal(L.pieces(s)[2], 1);
  assert.equal(L.pieces(s)[11], 2);
  assert.equal(L.pieceText(s)[HOME[0]], '2');
  assert.equal(L.pieceText(s)[HOME[1]], '1');
});

test('the limit of plies ends the game: more pawns off, then further along, otherwise a draw', () => {
  const end = (light, dark, off) => L.applyMove({ ...pos(light, dark, { off }), plies: L.PLY_LIMIT - 1 }, L.THROW).newState;
  assert.equal(end('4 5 6', '7 8', [2, 1]).winner, 0);
  assert.equal(end('4 5 6', '7 8', [1, 2]).winner, 1);
  assert.equal(end('4 5 6', '7 9 11', [0, 0]).winner, 1, 'equal off: the pawns that are further along');
  assert.equal(end('4 5 6', '2 3 10', [0, 0]).winner, 'draw');
});

test('random games end before the limit and keep their invariants', () => {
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
  }
  assert.ok(longest < L.PLY_LIMIT, `a random game took ${longest} moves`);
});

test('the computer answers with a legal move, also at a throw, and beats a player who moves at random', () => {
  let seed = 5;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  assert.ok(L.isLegalMove(L.initialState(), L.aiChooseMove(L.initialState(), 'easy', rng)));
  let wins = 0;
  const games = 20;
  for (let g = 0; g < games; g++) {
    const aiSeat = g % 2;
    let s = L.initialState();
    for (let n = 0; n < 3000 && !s.gameOver; n++) {
      const m = L.legalMoves(s);
      let move;
      if (L.chance(s)) move = L.THROW + [0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4][Math.floor(rng() * 16)];
      else if (s.currentPlayer === aiSeat) move = L.aiChooseMove(s, { depth: 3, timeMs: 15, blunder: 0 }, rng);
      else move = m[Math.floor(rng() * m.length)];
      s = L.applyMove(s, move).newState;
    }
    if (s.winner === aiSeat) wins++;
  }
  assert.ok(wins >= 14, `won only ${wins} of ${games}`);
});

test('take back keeps the throw: it undoes the decision only', () => {
  // Light throws 1 (value 1) and moves the pawn on 9 to 10 (swap with Dark): the take back returns to the throw
  const log = [L.THROW + 1, step(9, 10)];
  const back = takeBack(L, log, 0);
  assert.equal(back.length, 1);
  assert.equal(back.state.rolled, 1);
});
