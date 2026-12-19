// The Fanorona board: 9 x 5 points. Lines run along rows and columns, and diagonals leave every "strong" point
// (row + column even), which makes the doubled alquerque pattern. Point i: row Math.floor(i / 9) (0 = top), column i % 9.
// Labels like a chess board: a..i across, 1..5 up (5 at the top).
const COLS = 'abcdefghi';
export const W = 9;
export const H = 5;
export const nodes = Array.from({ length: W * H }, (_, i) => {
  const r = Math.floor(i / W), c = i % W;
  return { x: 9.4 + c * 10.4, y: 6 + r * 10.4, label: `${COLS[c]}${H - r}` };
});

/** The directions [dr, dc] of the lines that leave point i. */
export function directions(i) {
  const r = Math.floor(i / W), c = i % W;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  if ((r + c) % 2 === 0) dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  return dirs.filter(([dr, dc]) => r + dr >= 0 && r + dr < H && c + dc >= 0 && c + dc < W);
}

export const edges = [];
for (let i = 0; i < W * H; i++) for (const [dr, dc] of directions(i)) { const j = i + dr * W + dc; if (j > i) edges.push([i, j]); }

export default {
  size: [100, 58],
  nodes,
  edges,
  pointLabels: false,
  pieceRadius: 4.3, // the points are close together
  hitRadius: 5.1,
  texts: [
    ...[...COLS].map((ch, c) => ({ x: 9.4 + c * 10.4, y: 56.6, text: ch })),
    ...Array.from({ length: H }, (_, r) => ({ x: 2.4, y: 7.1 + r * 10.4, text: String(H - r) })),
  ],
};
