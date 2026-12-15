import test from 'node:test';
import assert from 'node:assert/strict';
import { boardRows, pitLabelOf } from './boardLayout.js';

test('seat 0: own pits bottom left-to-right, opponent top right-to-left', () => {
  assert.deepEqual(boardRows(6, 0), { top: [11, 10, 9, 8, 7, 6], bottom: [0, 1, 2, 3, 4, 5] });
});

test('seat 1: board turned 180 degrees, own pits at the bottom', () => {
  assert.deepEqual(boardRows(6, 1), { top: [5, 4, 3, 2, 1, 0], bottom: [6, 7, 8, 9, 10, 11] });
});

test('every pit appears exactly once for any size and seat', () => {
  for (const n of [6, 9]) for (const seat of [0, 1]) {
    const { top, bottom } = boardRows(n, seat);
    assert.deepEqual([...top, ...bottom].sort((a, b) => a - b), Array.from({ length: 2 * n }, (_, i) => i));
  }
});

test("labels are the owner's own count 1..n, so each player sees their own row as 1..n left to right", () => {
  assert.deepEqual(boardRows(6, 0).bottom.map((i) => pitLabelOf(i, 6)), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(boardRows(6, 1).bottom.map((i) => pitLabelOf(i, 6)), [1, 2, 3, 4, 5, 6]);
  // the opponent's row is seen reversed
  assert.deepEqual(boardRows(6, 0).top.map((i) => pitLabelOf(i, 6)), [6, 5, 4, 3, 2, 1]);
});
