// The Bagh-Chal board (an alquerque board): 5 x 5 points, joined along rows and columns, and along the diagonals of
// every point whose row + column is even, so the four big squares are crossed corner to corner and the side midpoints
// are joined in a diamond. Point i is row Math.floor(i / 5) (0 = top), column i % 5. Labels like a chess board: a..e, 1..5.
const COLS = 'abcde';
export const SIZE = 5;
export const nodes = Array.from({ length: SIZE * SIZE }, (_, i) => {
  const r = Math.floor(i / SIZE), c = i % SIZE;
  return { x: 12 + c * 19, y: 10 + r * 19, label: `${COLS[c]}${SIZE - r}` };
});

/** Directions [dr, dc] that a line leaves point i in. */
export function directions(i) {
  const r = Math.floor(i / SIZE), c = i % SIZE;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  if ((r + c) % 2 === 0) dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  return dirs.filter(([dr, dc]) => r + dr >= 0 && r + dr < SIZE && c + dc >= 0 && c + dc < SIZE);
}

export const edges = [];
for (let i = 0; i < SIZE * SIZE; i++) {
  for (const [dr, dc] of directions(i)) {
    const j = i + dr * SIZE + dc;
    if (j > i) edges.push([i, j]);
  }
}

export default {
  size: [100, 99],
  nodes,
  edges,
  pointLabels: false,
  texts: [
    ...[...COLS].map((ch, c) => ({ x: 12 + c * 19, y: 97.5, text: ch })),
    ...Array.from({ length: SIZE }, (_, r) => ({ x: 3, y: 11.2 + r * 19, text: String(SIZE - r) })),
  ],
};
