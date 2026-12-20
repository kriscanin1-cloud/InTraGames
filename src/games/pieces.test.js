import test from 'node:test';
import assert from 'node:assert/strict';
import { pieceCode, pieceOwner, pieceKind, isLegacyKing, isValidPiece, validatePieceKinds } from './pieces.js';

test('the old codes 0-4 keep their meaning', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(pieceOwner), [-1, 0, 1, 1, 0]);
  assert.deepEqual([0, 1, 2, 3, 4].map(pieceKind), [0, 0, 0, 0, 0]);
  assert.deepEqual([1, 2, 3, 4].map(isLegacyKing), [false, false, true, true]);
  for (const v of [0, 1, 2, 3, 4]) assert.ok(isValidPiece(v, {}));
});

test('kind * 10 + side: owner and kind', () => {
  assert.equal(pieceCode(8, 0), 80);
  assert.equal(pieceCode(8, 1), 81);
  assert.equal(pieceOwner(80), 0);
  assert.equal(pieceOwner(81), 1);
  assert.equal(pieceKind(81), 8);
  assert.equal(pieceKind(pieceCode(42, 1)), 42);
});

test('a code is valid only for a kind the layout knows how to draw', () => {
  const layout = { pieceKinds: { 1: { text: 'E' }, 2: { shape: 'triangle' } } };
  assert.ok(isValidPiece(10, layout));
  assert.ok(isValidPiece(21, layout));
  for (const v of [5, 9, 12, 30, 31, -1, 1.5, NaN, 1000]) assert.equal(isValidPiece(v, layout), false, String(v));
  assert.equal(isValidPiece(10, {}), false);
});

test('layout.pieceKinds is checked', () => {
  assert.deepEqual(validatePieceKinds(undefined, 'x'), []);
  assert.deepEqual(validatePieceKinds({ 1: { text: '象' }, 2: { shape: 'square', text: '190' } }, 'x'), []);
  assert.equal(validatePieceKinds({ 0: {} }, 'x').length, 1);
  assert.equal(validatePieceKinds({ 1: { shape: 'star' } }, 'x').length, 1);
  assert.equal(validatePieceKinds({ 1: { text: 'long' } }, 'x').length, 1);
});

test('a layout names only known special points and draws only known piece kinds', async () => {
  const { validateLayout } = await import('./defineGame.js');
  const base = { size: [10, 10], nodes: [{ x: 1, y: 1 }, { x: 5, y: 5 }], edges: [[0, 1]] };
  assert.deepEqual(validateLayout({ ...base, special: { 0: 'river', 1: 'den' } }, 'x'), []);
  assert.equal(validateLayout({ ...base, special: { 0: 'lava' } }, 'x').length, 1);
  assert.equal(validateLayout({ ...base, special: { 5: 'trap' } }, 'x').length, 1);
  assert.equal(validateLayout({ ...base, shape: 'circle' }, 'x').length, 1);
  assert.equal(validateLayout({ ...base, pieceKinds: { 1: { shape: 'star' } } }, 'x').length, 1);
});
