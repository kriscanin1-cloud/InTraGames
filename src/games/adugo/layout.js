// The Adugo board: the 5 x 5 alquerque board (as in Bagh-Chal) with a triangular den below it, after Lima (2004) and the
// Ludii reconstruction ("AlquerqueBoardWithBottomTriangle"). The den's apex is the middle point of the bottom edge; its two
// sides carry on the board's diagonals, its middle line carries on the centre column, and two cross lines join the points
// of the den: six extra points in all. Every point sits on a grid position (row, col), rows 0-4 the main board, 5-6 the den,
// so a jump is simply three points in a straight line along the lines.
// Labels: columns a..e, rows 7 (top) .. 3 on the main board, 2 and 1 in the den (b2 c2 d2, a1 c1 e1).
const COLS = 'abcde';
const GRID = [];
for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) GRID.push([r, c]);
GRID.push([5, 1], [5, 2], [5, 3], [6, 0], [6, 2], [6, 4]);
export const POINTS = GRID.length; // 31
export const CENTRE = 12;
export const rc = GRID;
export const indexOf = (r, c) => GRID.findIndex(([a, b]) => a === r && b === c);

export const edges = [];
const join = (a, b) => edges.push([Math.min(a, b), Math.max(a, b)]);
for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
  const i = r * 5 + c;
  if (c < 4) join(i, i + 1);
  if (r < 4) join(i, i + 5);
  if ((r + c) % 2 === 0 && r < 4) {
    if (c < 4) join(i, i + 6);
    if (c > 0) join(i, i + 4);
  }
}
// the den
const apex = indexOf(4, 2);
for (const [a, b] of [[apex, indexOf(5, 1)], [indexOf(5, 1), indexOf(6, 0)], [apex, indexOf(5, 3)], [indexOf(5, 3), indexOf(6, 4)],
  [apex, indexOf(5, 2)], [indexOf(5, 2), indexOf(6, 2)], [indexOf(5, 1), indexOf(5, 2)], [indexOf(5, 2), indexOf(5, 3)],
  [indexOf(6, 0), indexOf(6, 2)], [indexOf(6, 2), indexOf(6, 4)]]) join(a, b);
edges.sort((x, y) => x[0] - y[0] || x[1] - y[1]);

/** Neighbours of every point along the lines. */
export const NEIGHBOURS = Array.from({ length: POINTS }, () => []);
for (const [a, b] of edges) { NEIGHBOURS[a].push(b); NEIGHBOURS[b].push(a); }
NEIGHBOURS.forEach((n) => n.sort((a, b) => a - b));

const unit = (a, b) => {
  const dr = rc[b][0] - rc[a][0], dc = rc[b][1] - rc[a][1];
  const g = Math.max(Math.abs(dr), Math.abs(dc));
  return [dr / g, dc / g];
};
/** Jumps along a straight line: [from, over, to] where from-over and over-to are both lines going the same way. */
export const JUMPS = [];
for (let a = 0; a < POINTS; a++) for (const b of NEIGHBOURS[a]) {
  const [ur, uc] = unit(a, b);
  for (const c of NEIGHBOURS[b]) {
    if (c === a) continue;
    const [vr, vc] = unit(b, c);
    if (vr === ur && vc === uc) JUMPS.push([a, b, c]);
  }
}

const X = (c) => 12 + c * 19, Y = (r) => 10 + r * 19;
const rowLabel = (r) => String(7 - r);
export const nodes = GRID.map(([r, c]) => ({ x: X(c), y: Y(r), label: `${COLS[c]}${rowLabel(r)}` }));

export default {
  size: [100, 136],
  nodes,
  edges,
  pointLabels: false,
  texts: [
    ...[...COLS].map((ch, c) => ({ x: X(c), y: 133.5, text: ch })),
    ...Array.from({ length: 7 }, (_, r) => ({ x: 3, y: Y(r) + 1.2, text: rowLabel(r) })),
  ],
};
