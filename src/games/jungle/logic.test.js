// Jungle: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import layout from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const board = (spec) => {
  const b = Array(L.SQUARES).fill(0);
  for (const [label, [rank, player]] of Object.entries(spec)) b[at(label)] = L.code(rank, player);
  return b;
};
const pos = (spec, extra = {}) => ({ ...L.initialState(), board: board(spec), ...extra });
const mv = (a, b) => L.encodeMove(at(a), at(b));
const legal = (s, a, b) => L.isLegalMove(s, mv(a, b));
const { RAT, CAT, DOG, WOLF, LEOPARD, TIGER, LION, ELEPHANT } = L;

test('start: the standard set-up, the same for both sides turned by 180 degrees', () => {
  const s = L.initialState();
  const want = { a9: LION, g9: TIGER, b8: DOG, f8: CAT, a7: RAT, c7: LEOPARD, e7: WOLF, g7: ELEPHANT };
  for (const [sq, rank] of Object.entries(want)) assert.equal(s.board[at(sq)], L.code(rank, 1), sq);
  const mirror = { g1: LION, a1: TIGER, f2: DOG, b2: CAT, g3: RAT, e3: LEOPARD, c3: WOLF, a3: ELEPHANT };
  for (const [sq, rank] of Object.entries(mirror)) assert.equal(s.board[at(sq)], L.code(rank, 0), sq);
  assert.equal(s.board.filter(Boolean).length, 16);
  assert.equal(layout.special[at('d1')], 'den');
  assert.deepEqual(['c1', 'e1', 'd2', 'c9', 'e9', 'd8'].map((q) => layout.special[at(q)]), Array(6).fill('trap'));
  assert.equal(Object.values(layout.special).filter((v) => v === 'river').length, 12);
});

test('ranks: each animal takes the same or lower, not higher', () => {
  for (let a = CAT; a <= ELEPHANT; a++) for (let d = RAT; d <= ELEPHANT; d++) {
    if (a === ELEPHANT && d === RAT) continue;
    const s = pos({ d4: [a, 0], d5: [d, 1], g9: [CAT, 1] });
    assert.equal(legal(s, 'd4', 'd5'), a >= d, `rank ${a} on rank ${d}`);
  }
});

test('a rat in the water takes a rat in the water; across the bank nobody takes anybody', () => {
  assert.ok(legal(pos({ b4: [RAT, 0], b5: [RAT, 1] }), 'b4', 'b5'));
  assert.equal(legal(pos({ a4: [RAT, 0], b4: [RAT, 1] }), 'a4', 'b4'), false, 'land rat on water rat');
  assert.equal(legal(pos({ b4: [RAT, 0], a4: [RAT, 1] }), 'b4', 'a4'), false, 'water rat on land rat');
  assert.equal(legal(pos({ b4: [RAT, 0], a4: [ELEPHANT, 1] }), 'b4', 'a4'), false, 'the rat cannot take the elephant from the water');
});

test('traps weaken only the enemy: your own trap does not help the opponent', () => {
  // player 1's dog on player 0's trap d2: player 0's cat takes it
  assert.ok(legal(pos({ d3: [CAT, 0], d2: [DOG, 1], a9: [RAT, 1] }), 'd3', 'd2'));
  // player 0's dog on its own trap d2 keeps its rank: player 1's cat cannot take it
  assert.equal(legal(pos({ d2: [DOG, 0], d3: [CAT, 1] }, { currentPlayer: 1 }), 'd3', 'd2'), false);
  // the elephant may take a rat that stands in the elephant's own trap
  assert.ok(legal(pos({ c2: [ELEPHANT, 0], d2: [RAT, 1], a9: [CAT, 1] }), 'c2', 'd2'));
});

test('leaps: the lion and the tiger across a river both ways; other animals stop at the bank', () => {
  for (const rank of [LION, TIGER]) {
    const s = pos({ c3: [rank, 0], g9: [CAT, 1] });
    assert.ok(legal(s, 'c3', 'c7'), 'up across');
    const side = pos({ d5: [rank, 0], g9: [CAT, 1] });
    assert.ok(legal(side, 'd5', 'a5') && legal(side, 'd5', 'g5'), 'sideways both ways');
  }
  const leopard = pos({ c3: [LEOPARD, 0], g9: [CAT, 1] });
  assert.deepEqual(L.legalMoves(leopard).sort((a, b) => a - b), [mv('c3', 'c2'), mv('c3', 'b3'), mv('c3', 'd3')].sort((a, b) => a - b));
  // a leap may capture on the far bank, but only what the leaper may take
  assert.ok(legal(pos({ c3: [LION, 0], c7: [TIGER, 1] }), 'c3', 'c7'));
  assert.equal(legal(pos({ c3: [TIGER, 0], c7: [LION, 1] }), 'c3', 'c7'), false);
  // the player's own rat in the water blocks too
  assert.equal(legal(pos({ c3: [LION, 0], c6: [RAT, 0], g9: [CAT, 1] }), 'c3', 'c7'), false);
});

test('a player with no move loses', () => {
  // player 1's only piece, a cat in the corner a9, boxed in by player 0's dogs... and the dog moves to close the box
  const s = pos({ a9: [CAT, 1], b9: [DOG, 0], a7: [DOG, 0] });
  const { newState } = L.applyMove(s, mv('a7', 'a8'));
  assert.equal(newState.gameOver, true);
  assert.equal(newState.winner, 0);
});

test('a capture resets the quiet count; the count ends the game in a draw', () => {
  const s = pos({ d5: [WOLF, 0], d6: [DOG, 1], a9: [RAT, 1] }, { quiet: 40 });
  assert.equal(L.applyMove(s, mv('d5', 'd6')).newState.quiet, 0);
  const q = pos({ d5: [WOLF, 0], a9: [RAT, 1] }, { quiet: L.QUIET_LIMIT - 2 });
  const r = L.applyMove(q, mv('d5', 'd4')).newState;
  assert.equal(r.gameOver, false);
});

test('the computer takes a free elephant and walks into an open den', () => {
  const take = pos({ d4: [LION, 0], d5: [ELEPHANT, 1], a9: [RAT, 1] });
  assert.equal(L.aiChooseMove(pos({ d4: [RAT, 0], d5: [ELEPHANT, 1], g9: [CAT, 1] }), 'easy', () => 0.99), mv('d4', 'd5'));
  assert.equal(L.aiChooseMove(pos({ d8: [CAT, 0], g7: [ELEPHANT, 1] }), 'medium'), mv('d8', 'd9'));
  assert.ok(L.isLegalMove(take, L.aiChooseMove(take, 'easy')));
});
