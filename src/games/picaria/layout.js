// The Picaria board (Pueblo peoples, New Mexico): 9 points, 3 x 3, joined along the rows and columns, by the two long
// diagonals through the centre, and by four short diagonals that join the side midpoints in a diamond.
// Point i: row Math.floor(i / 3) (0 = top), column i % 3. Labels like a chess board: a..c across, 1..3 up.
const COLS = 'abc';
export const N = 3;
export const POINTS = 9;
export const CENTRE = 4;
const X = (c) => 14 + c * 36, Y = (r) => 14 + r * 36;
export const nodes = Array.from({ length: POINTS }, (_, i) => ({ x: X(i % N), y: Y(Math.floor(i / N)), label: `${COLS[i % N]}${N - Math.floor(i / N)}` }));

export const edges = [];
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
  const i = r * N + c;
  if (c + 1 < N) edges.push([i, i + 1]);
  if (r + 1 < N) edges.push([i, i + N]);
}
edges.push([0, 4], [2, 4], [4, 6], [4, 8]);      // the long diagonals, through the centre
edges.push([1, 3], [1, 5], [3, 7], [5, 7]);      // the diamond through the side midpoints
edges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

export const NEIGHBOURS = Array.from({ length: POINTS }, () => []);
for (const [a, b] of edges) { NEIGHBOURS[a].push(b); NEIGHBOURS[b].push(a); }
NEIGHBOURS.forEach((n) => n.sort((a, b) => a - b));

/** The 8 lines of three: rows, columns and the two long diagonals (the short diagonals join only two points). */
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export default {
  size: [100, 100],
  nodes,
  edges,
  pointLabels: false,
  pieceRadius: 7.5,
  hitRadius: 11,
  texts: [
    ...[...COLS].map((ch, c) => ({ x: X(c), y: 97, text: ch })),
    ...Array.from({ length: N }, (_, r) => ({ x: 3.5, y: Y(r) + 1.2, text: String(N - r) })),
  ],
};
