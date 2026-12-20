// The Ugolki board: 8 x 8 points joined by horizontal and vertical lines only (pieces step and jump along the lines).
// Point i: row Math.floor(i / 8) (0 = top), column i % 8. Labels like a chess board: a..h across, 8 at the top, 1 at the bottom.
export const N = 8;
const COLS = 'abcdefgh';
const STEP = 12;
const X0 = 8, Y0 = 8;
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
  pieceRadius: 4.6,
  hitRadius: 6,
  texts: [
    ...[...COLS].map((ch, c) => ({ x: X0 + c * STEP, y: 97, text: ch })),
    ...Array.from({ length: N }, (_, r) => ({ x: 2, y: Y0 + 1 + r * STEP, text: String(N - r) })),
  ],
};
