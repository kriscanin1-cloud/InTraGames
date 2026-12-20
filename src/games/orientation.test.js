/**
 * "My side is at the bottom": a game whose two sides start in different places puts player 0 below player 1 in its layout
 * (seat 0 sees the layout as drawn), and the 180 degree turn that player 1 sees (GraphBoard `flip`: x -> w - x, y -> h - y)
 * puts player 1 below player 0 and keeps every point inside the board. Checked for every graph-board game, new ones included.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { pieceOwner } from './pieces.js';
import { familyOf } from './defineGame.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const slugs = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const load = async (slug, file) => (fs.existsSync(path.join(dir, slug, file)) ? import(pathToFileURL(path.join(dir, slug, file)).href) : null);

/** Mean height (0 = top, size = bottom) of each player's starting pieces, or null when a side has none on the board. */
export function startHeights(logic, layout) {
  const sum = [0, 0], count = [0, 0];
  logic.pieces(logic.initialState()).forEach((v, i) => {
    if (!v || !layout.nodes[i]) return;
    const o = pieceOwner(v);
    sum[o] += layout.nodes[i].y; count[o]++;
  });
  return count[0] && count[1] ? [sum[0] / count[0], sum[1] / count[1]] : null;
}

for (const slug of slugs) {
  const meta = (await load(slug, 'meta.js'))?.default;
  const logic = await load(slug, 'logic.js');
  const layout = (await load(slug, 'layout.js'))?.default;
  if (!meta || !logic || !layout || familyOf(meta) !== 'board') continue;

  test(`${slug}: player 0 starts at the bottom of the board, player 1 at the bottom of the turned board`, () => {
    const [w, h] = layout.size;
    const heights = startHeights(logic, layout);
    if (heights && Math.abs(heights[0] - heights[1]) > 0.08 * h) {
      assert.ok(heights[0] > heights[1], `player 0 should start below player 1 (${heights[0].toFixed(0)} vs ${heights[1].toFixed(0)} of ${h})`);
      assert.ok(h - heights[1] > h - heights[0], 'turned by 180 degrees, player 1 should be below');
    }
    for (const n of layout.nodes) {
      assert.ok(n.x >= 0 && n.x <= w && n.y >= 0 && n.y <= h, 'every point lies on the board, so the turned board does too');
      assert.ok(w - n.x >= 0 && w - n.x <= w && h - n.y >= 0 && h - n.y <= h);
    }
  });
}
