// The Awithlaknannai Mosona board (Zuni, New Mexico; Culin 1907): 25 points in three rows, 8 above, 9 in the middle and 8
// below. The middle row is one straight line. Each outer point sits between two middle points and is joined to both by
// diagonals, so the diagonals of the two outer rows cross on the middle points like a long serpent. This is the version
// whose outer points are also joined along their rows (the other version leaves those lines out).
// Point indices: 0-7 the top row, 8-16 the middle row, 17-24 the bottom row. Labels: a..h on the outer rows (a sits between
// the middle row's a and b), a..i in the middle; row 3 at the top, 2 in the middle, 1 at the bottom.
const STEP = 11, X0 = 6;
const ROWS = [{ n: 8, y: 9, shift: 0.5, row: 3 }, { n: 9, y: 22, shift: 0, row: 2 }, { n: 8, y: 35, shift: 0.5, row: 1 }];
export const nodes = [];
export const col2 = []; // twice the column of each point: the middle row at 0, 2, ..., 16, the outer rows in between
for (const { n, y, shift, row } of ROWS) {
  for (let k = 0; k < n; k++) {
    nodes.push({ x: X0 + (k + shift) * STEP, y, label: `${'abcdefghi'[k]}${row}` });
    col2.push(2 * k + 2 * shift);
  }
}
export const POINTS = nodes.length; // 25
export const TOP = 0, MID = 8, BOTTOM = 17;
export const CENTRE = MID + 4;

export const edges = [];
for (let k = 0; k < 8; k++) edges.push([MID + k, MID + k + 1]);                     // the middle line
for (const o of [TOP, BOTTOM]) {
  for (let k = 0; k < 8; k++) edges.push([o + k, MID + k], [o + k, MID + k + 1]);     // the diagonals
  for (let k = 0; k < 7; k++) edges.push([o + k, o + k + 1]);                        // the outer rows
}
edges.sort((a, b) => Math.min(...a) - Math.min(...b) || Math.max(...a) - Math.max(...b));

export const NEIGHBOURS = Array.from({ length: POINTS }, () => []);
for (const [a, b] of edges) { NEIGHBOURS[a].push(b); NEIGHBOURS[b].push(a); }
NEIGHBOURS.forEach((n) => n.sort((a, b) => a - b));

export const rowOf = (i) => (i < MID ? 0 : i < BOTTOM ? 1 : 2);
/**
 * Leaps: from a over the neighbour b onto the point c just beyond it, in a straight line along the board's lines (a diagonal
 * through a middle point, the middle line, or an outer row). Culin's account does not say; Ludii's reconstruction leaps in
 * straight lines, and so do we, so that a leap never has two possible victims.
 */
export const LEAPS = [];
for (let a = 0; a < POINTS; a++) for (const b of NEIGHBOURS[a]) {
  const dx = col2[b] - col2[a], dy = rowOf(b) - rowOf(a);
  for (const c of NEIGHBOURS[b]) if (col2[c] - col2[b] === dx && rowOf(c) - rowOf(b) === dy) LEAPS.push([a, b, c]);
}

export default {
  size: [100, 44],
  nodes,
  edges,
  pointLabels: false,
  pieceRadius: 3.9,
  hitRadius: 5.4,
};
