import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseMove, LEVELS, LEVEL_IDS } from './search.js';

// A tiny game to check the search itself: players alternately take 1 or 2 from a pile; whoever takes the last stone wins.
// The pile loses to the side to move exactly when it is a multiple of 3.
const take = {
  legalMoves: (s) => [1, 2].filter((n) => n <= s.pile),
  applyMove: (s, n) => {
    const pile = s.pile - n;
    const over = pile === 0;
    return { newState: { pile, currentPlayer: 1 - s.currentPlayer, gameOver: over, winner: over ? s.currentPlayer : null }, meta: {} };
  },
  evaluate: () => 0,
};
const start = (pile, currentPlayer = 0) => ({ pile, currentPlayer, gameOver: false, winner: null });
const rng = () => 0.5;

test('plays the winning move when one exists (either side)', () => {
  assert.equal(chooseMove(take, start(4, 0), 'hard', rng), 1); // leaves 3
  assert.equal(chooseMove(take, start(5, 0), 'hard', rng), 2); // leaves 3
  assert.equal(chooseMove(take, start(7, 1), 'hard', rng), 1); // the second player must find it too
  assert.equal(chooseMove(take, start(2, 0), 'medium', rng), 2); // takes the last stones
});

test('always returns a legal move, at every level, and -1 without moves', () => {
  for (const level of LEVEL_IDS) for (let p = 1; p <= 9; p++) {
    assert.ok(take.legalMoves(start(p)).includes(chooseMove(take, start(p), level)));
  }
  assert.equal(chooseMove(take, { ...start(0) }, 'easy'), -1);
});

test('respects the time budget', () => {
  const slow = { ...take, legalMoves: () => [1, 2, 3, 4, 5, 6, 7, 8], applyMove: (s, n) => ({ newState: { ...s, pile: s.pile + n, currentPlayer: 1 - s.currentPlayer }, meta: {} }), evaluate: (s) => s.pile % 7 };
  const t0 = Date.now();
  chooseMove(slow, start(1), { depth: 30, timeMs: 100, blunder: 0 }, rng);
  assert.ok(Date.now() - t0 < 600);
});

test('easy sometimes plays a worse move, the others never do', () => {
  let weak = 0;
  let seed = 1;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 100; i++) if (chooseMove(take, start(4, 0), 'easy', r) !== 1) weak++;
  assert.ok(weak > 5 && weak < 60, `weak moves: ${weak}`);
  for (let i = 0; i < 20; i++) assert.equal(chooseMove(take, start(4, 0), 'medium', r), 1);
});

test('levels are ordered by strength', () => {
  assert.ok(LEVELS.easy.depth < LEVELS.medium.depth && LEVELS.medium.depth < LEVELS.hard.depth);
});
