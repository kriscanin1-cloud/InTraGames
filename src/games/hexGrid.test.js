import test from 'node:test';
import assert from 'node:assert/strict';
import { hexBoard } from './hexGrid.js';
import { validateLayout } from './defineGame.js';

test('rings round the centre: 1 + 6 + 12 + 18 + 24 + 30 = 91 cells (Agon)', () => {
  const hex = hexBoard(5);
  assert.equal(hex.count, 91);
  assert.equal(hex.ring[0], 0);
  for (let k = 1; k <= 5; k++) assert.equal(hex.ring.filter((x) => x === k).length, 6 * k);
  assert.equal(new Set(hex.coords.map(({ q, r }) => `${q},${r}`)).size, 91);
});

test('neighbours: six inside, fewer on the edge, and opposite directions undo each other', () => {
  const hex = hexBoard(5);
  assert.equal(hex.neighbors(0).length, 6);
  assert.deepEqual(hex.neighbors(0).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6]);
  for (let i = 0; i < hex.count; i++) {
    const nb = hex.neighbors(i);
    assert.equal(nb.length, hex.ring[i] < 5 ? 6 : hex.ring[i] === 5 && nb.length === 3 ? 3 : 4, `cell ${i}`);
    for (let d = 0; d < 6; d++) {
      const j = hex.neighbor(i, d);
      if (j >= 0) assert.equal(hex.neighbor(j, (d + 3) % 6), i);
    }
  }
  // the six corners of the outer ring have three neighbours
  assert.equal(hex.coords.filter((_, i) => hex.neighbors(i).length === 3).length, 6);
});

test('the layout fits its box and is a valid hex board', () => {
  const layout = hexBoard(5).layout({ size: [100, 92] });
  assert.deepEqual(validateLayout(layout, 'hex'), []);
  assert.equal(layout.shape, 'hex');
  // neighbouring cells do not overlap: centre distance is sqrt(3) * R, a little more than twice the inner radius
  const [a, b] = [layout.nodes[0], layout.nodes[1]];
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  assert.ok(d >= Math.sqrt(3) * layout.cellRadius * 0.99);
});
