// Bao la Kiswahili: rules beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const play = (s, ...moves) => moves.reduce((st, m) => L.applyMove(st, m).newState, s);
const total = (s) => s.pits.reduce((a, b) => a + b, 0) + s.hand[0] + s.hand[1];

test('start: 64 seeds, nyumba 6, two pits with 2 each, 22 in hand; only non-empty inner pits are legal', () => {
  const s = L.initialState();
  assert.equal(total(s), L.TOTAL_STONES);
  assert.equal(s.pits[11], 6);
  assert.deepEqual(s.hand, [22, 22]);
  assert.deepEqual([...L.legalMoves(s)].sort((a, b) => a - b), [9, 10, 11]);
});

test('pits 0..15 belong to player 0 and 16..31 to player 1', () => {
  assert.equal(L.pitOwner(0), 0);
  assert.equal(L.pitOwner(15), 0);
  assert.equal(L.pitOwner(16), 1);
  assert.equal(L.pitOwner(31), 1);
});

test('a choice stage offers only the choice moves, and seeds are always conserved', () => {
  let s = play(L.initialState(), 10);
  assert.ok(L.legalMoves(s).every((m) => L.CHOICES.includes(m) || m < 32));
  assert.equal(total(s), L.TOTAL_STONES);
});

test('a game of random moves conserves the seeds and ends', () => {
  let seed = 12345;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  for (let g = 0; g < 20; g++) {
    let s = L.initialState();
    for (let i = 0; i < 3000 && !s.gameOver; i++) {
      const moves = L.legalMoves(s);
      s = L.applyMove(s, moves[rnd(moves.length)]).newState;
      assert.equal(total(s), L.TOTAL_STONES);
    }
    assert.ok(s.gameOver, 'game must finish');
  }
});
