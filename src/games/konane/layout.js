// The Kōnane board: 6 x 6 points joined by horizontal and vertical lines only (no diagonals; stones jump along the lines).
// Point i: row Math.floor(i / 6) (0 = top), column i % 6. Labels like a chess board: a..f across, 1..6 up (6 at the top).
export const N = 6;
const COLS = 'abcdef';
const STEP = 15;
const X0 = 12.5, Y0 = 12.5;
export const nodes = Array.from({ length: N * N }, (_, i) => {
  const r = Math.floor(i / N), c = i % N;
  return { x: X0 + c * STEP, y: Y0 + r * STEP, label: `${COLS[c]}${N - r}` };
});

export const edges = [];
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
  const i = r * N + c;
  if (c + 1 < N) edges.push([i, i + 1]);
  if (r + 1 < N) edges.push([i, i + N]);
}

export default {
  size: [100, 100],
  nodes,
  edges,
  pointLabels: false,
  pieceRadius: 5.6,
  hitRadius: 7,
  texts: [
    ...[...COLS].map((ch, c) => ({ x: X0 + c * STEP, y: 96, text: ch })),
    ...Array.from({ length: N }, (_, r) => ({ x: 3.5, y: Y0 + 1 + r * STEP, text: String(N - r) })),
  ],
};
