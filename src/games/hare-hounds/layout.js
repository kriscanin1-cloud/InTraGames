// The Hare and Hounds board (the French military game of Lucas, 1895): 11 points. Three columns of three points, with one
// end point at each side. Rows and columns are joined, the two long diagonals cross the centre point, and each end point is
// joined to the three points of the column next to it (a "spearhead"). The graph is the one of the Ludii reconstruction
// ("Jeu Militaire", Lucas version). Point indices: 0 the left end; 1-3, 4-6, 7-9 the three columns (top, middle, bottom);
// 10 the right end. Labels: a..e across, 3 at the top to 1 at the bottom (the ends are a2 and e2).
export const POINTS = 11;
export const COL_OF = [0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4]; // how far along the board a point lies (0..4)
const X = [8, 29, 50, 71, 92];
const Y = [12, 30, 48];
const LETTERS = 'abcde';
export const nodes = COL_OF.map((c, i) => {
  const row = c === 0 || c === 4 ? 1 : (i - 1) % 3; // 0 top, 1 middle, 2 bottom
  return { x: X[c], y: Y[row], label: `${LETTERS[c]}${3 - row}` };
});

export const edges = [
  [0, 1], [0, 2], [0, 3], [7, 10], [8, 10], [9, 10],      // the end points
  [1, 2], [2, 3], [4, 5], [5, 6], [7, 8], [8, 9],          // the columns
  [1, 4], [4, 7], [2, 5], [5, 8], [3, 6], [6, 9],          // the rows
  [1, 5], [5, 9], [3, 5], [5, 7],                          // the long diagonals through the centre
];
edges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

export const NEIGHBOURS = Array.from({ length: POINTS }, () => []);
for (const [a, b] of edges) { NEIGHBOURS[a].push(b); NEIGHBOURS[b].push(a); }
NEIGHBOURS.forEach((n) => n.sort((a, b) => a - b));

export default {
  size: [100, 60],
  nodes,
  edges,
  pointLabels: false,
  pieceRadius: 5.6,
  hitRadius: 8,
  texts: [
    ...[...LETTERS].map((ch, c) => ({ x: X[c], y: 58, text: ch })),
    ...[3, 2, 1].map((r, k) => ({ x: 2.5, y: Y[k] + 1.2, text: String(r) })),
  ],
};
