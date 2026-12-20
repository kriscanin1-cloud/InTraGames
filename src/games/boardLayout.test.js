import test from 'node:test';
import assert from 'node:assert/strict';
import { boardRows, boardRows4, pitLabelOf } from './boardLayout.js';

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

test('four rows, seat 0: own back row at the bottom, front rows in the middle, every pit once', () => {
  const rows = boardRows4(8, 0);
  assert.deepEqual(rows[3], [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(rows[2], [15, 14, 13, 12, 11, 10, 9, 8]);
  assert.deepEqual(rows[1], [24, 25, 26, 27, 28, 29, 30, 31]);
  assert.deepEqual(rows[0], [23, 22, 21, 20, 19, 18, 17, 16]);
  for (const seat of [0, 1]) assert.deepEqual(boardRows4(8, seat).flat().sort((a, b) => a - b), Array.from({ length: 32 }, (_, i) => i));
});

test('four rows, seat 1 sees the board turned by 180 degrees, and the front pits of a column face each other', () => {
  const a = boardRows4(8, 0), b = boardRows4(8, 1);
  assert.deepEqual(b.map((row) => [...row].reverse()).reverse(), a); // the same board, seen from the other side
  for (let c = 0; c < 8; c++) assert.equal(a[2][c] + a[1][c], 39); // own front 15 - c faces 24 + c
  // the owner's numbering runs round their two rows: back row 1..8 left to right, front row 9..16 right to left
  assert.deepEqual(b[3].map((i) => pitLabelOf(i, 16)), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(b[2].map((i) => pitLabelOf(i, 16)), [16, 15, 14, 13, 12, 11, 10, 9]);
});
