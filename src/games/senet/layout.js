// The Senet board: 30 houses in three rows of ten. The path runs like an ox ploughing: house 1-10 along the top row to the right,
// 11-20 along the middle row to the LEFT (house 11 under house 10), 21-30 along the bottom row to the right again. Point i is house i + 1.
// Two more points under the board only count the pawns that have left (one per player).
export const COLS = 10;
export const HOUSES = 30;
export const HOME = [30, 31];
const STEP = 9.5;
const X0 = 7.25, Y0 = 7;

/** [row, column] of house h (1..30). */
export const cellOf = (h) => {
  const r = Math.floor((h - 1) / COLS), k = (h - 1) % COLS;
  return [r, r === 1 ? COLS - 1 - k : k];
};
export const nodes = [
  ...Array.from({ length: HOUSES }, (_, i) => {
    const [r, c] = cellOf(i + 1);
    return { x: X0 + c * STEP, y: Y0 + r * STEP, label: String(i + 1) };
  }),
  { x: 38, y: 36.5, label: '⌂' },
  { x: 62, y: 36.5, label: '⌂' },
];

// the houses with a name of their own (Kendall's reconstruction)
export const SPECIAL = { 15: 'rosette', 26: 'den', 27: 'river', 28: 'refuge', 29: 'refuge', 30: 'castle' };

export default {
  size: [100, 43],
  shape: 'square',
  nodes,
  edges: [],
  pointLabels: false,
  pieceRadius: 3.3,
  cellRadius: STEP / 2 - 0.3,
  hitRadius: STEP / 2,
  // both players run the same path in the same direction: there is no "own side", so the board is never turned
  fixedView: true,
  special: { ...Object.fromEntries(Object.entries(SPECIAL).map(([h, k]) => [Number(h) - 1, k])), 30: 'tray', 31: 'tray' },
  // the number of every house, small in its corner
  texts: Array.from({ length: HOUSES }, (_, i) => {
    const [r, c] = cellOf(i + 1);
    return { x: X0 + c * STEP - 3.2, y: Y0 + r * STEP - 2.2, text: String(i + 1) };
  }),
};
