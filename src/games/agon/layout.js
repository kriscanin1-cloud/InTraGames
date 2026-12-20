// The Agon board: 91 hexagonal cells in five rings round the throne (1 + 6 + 12 + 18 + 24 + 30), see games/hexGrid.js.
// Cell 0 is the throne; ring k holds cells 1 + 3k(k-1) ... 3k(k+1). Cells are labelled with their number 1..91.
import { hexBoard } from '../hexGrid.js';

export const RINGS = 5;
export const hex = hexBoard(RINGS);
export const THRONE = 0;
export const ringStart = (k) => (k === 0 ? 0 : 1 + 3 * k * (k - 1));
export const OUTER = Array.from({ length: 6 * RINGS }, (_, i) => ringStart(RINGS) + i);
export const AROUND_THRONE = [1, 2, 3, 4, 5, 6];

// kinds: 1 guard, 2 queen
export const pieceKinds = { 1: {}, 2: { crown: true } };

export default {
  ...hex.layout({ size: [100, 92], labels: true }),
  special: { [THRONE]: 'throne' },
  pieceKinds,
};
