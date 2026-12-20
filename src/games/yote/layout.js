// The Yoté board: 5 rows x 6 columns of points joined by horizontal and vertical lines only (no diagonals).
// Point i: row Math.floor(i / 6) (0 = top), column i % 6. Labels like a chess board: a..f across, 5 at the top down to 1.
export const ROWS = 5;
export const COLS = 6;
export const POINTS = ROWS * COLS;
const LETTERS = 'abcdef';
const STEP = 15;
const X0 = 12.5, Y0 = 12.5;
export const nodes = Array.from({ length: POINTS }, (_, i) => {
  const r = Math.floor(i / COLS), c = i % COLS;
  return { x: X0 + c * STEP, y: Y0 + r * STEP, label: `${LETTERS[c]}${ROWS - r}` };
});

export const edges = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const i = r * COLS + c;
  if (c + 1 < COLS) edges.push([i, i + 1]);
  if (r + 1 < ROWS) edges.push([i, i + COLS]);
}

export default {
  size: [100, 81],
  nodes,
  edges,
  pointLabels: false,
  pieceRadius: 5.6,
  hitRadius: 7,
  texts: [
    ...[...LETTERS].map((ch, c) => ({ x: X0 + c * STEP, y: 78, text: ch })),
    ...Array.from({ length: ROWS }, (_, r) => ({ x: 3.5, y: Y0 + 1 + r * STEP, text: String(ROWS - r) })),
  ],
};
