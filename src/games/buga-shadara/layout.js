// The Buga-shadara board: the 5 x 5 alquerque board with a small square board (3 x 3 points) on each of two opposite sides,
// after Wikipedia and Winther/Michaelsen. The drawing of the side boards is not available as text, so this shape is a
// reconstruction: a side board is a 3 x 3 square with the same kind of diagonals as the main board (through its centre and
// corners), joined to the main board by one line at the middle of its inner edge. Those two joining points are where the
// deer start. Points sit on a grid (row 0-4, column 0-10), so a jump is three points in a straight line along the lines.
// Labels: columns a..k, rows 5 (top) .. 1. Left side board a-c, main board d-h, right side board i-k.
const COLS = 'abcdefghijk';
const GRID = [];
const part = [];
const add = (r, c, p) => { GRID.push([r, c]); part.push(p); };
for (let r = 0; r < 5; r++) for (let c = 3; c < 8; c++) add(r, c, 0);
for (let r = 1; r < 4; r++) for (let c = 0; c < 3; c++) add(r, c, 1);
for (let r = 1; r < 4; r++) for (let c = 8; c < 11; c++) add(r, c, 2);
export const POINTS = GRID.length; // 43
export const rc = GRID;
export const indexOf = (r, c) => GRID.findIndex(([a, b]) => a === r && b === c);
export const CENTRE = indexOf(2, 5);
export const DEER_START = [indexOf(2, 2), indexOf(2, 8)];
export const RING = [];
for (let r = 1; r <= 3; r++) for (let c = 4; c <= 6; c++) if (indexOf(r, c) !== CENTRE) RING.push(indexOf(r, c));

const local = (i) => { const [r, c] = GRID[i]; return part[i] === 0 ? [r, c - 3] : part[i] === 1 ? [r - 1, c] : [r - 1, c - 8]; };
export const edges = [];
const join = (a, b) => edges.push([Math.min(a, b), Math.max(a, b)]);
for (let i = 0; i < POINTS; i++) {
  const [r, c] = GRID[i];
  const size = part[i] === 0 ? 5 : 3;
  const [lr, lc] = local(i);
  const to = (dr, dc) => { const j = indexOf(r + dr, c + dc); return j >= 0 && part[j] === part[i] ? j : -1; };
  if (to(0, 1) >= 0) join(i, to(0, 1));
  if (to(1, 0) >= 0) join(i, to(1, 0));
  if ((lr + lc) % 2 === 0 && lr < size - 1) {
    if (to(1, 1) >= 0) join(i, to(1, 1));
    if (to(1, -1) >= 0) join(i, to(1, -1));
  }
}
join(indexOf(2, 2), indexOf(2, 3));
join(indexOf(2, 7), indexOf(2, 8));
edges.sort((x, y) => x[0] - y[0] || x[1] - y[1]);

/** Neighbours of every point along the lines. */
export const NEIGHBOURS = Array.from({ length: POINTS }, () => []);
for (const [a, b] of edges) { NEIGHBOURS[a].push(b); NEIGHBOURS[b].push(a); }
NEIGHBOURS.forEach((n) => n.sort((a, b) => a - b));

const unit = (a, b) => {
  const dr = GRID[b][0] - GRID[a][0], dc = GRID[b][1] - GRID[a][1];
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

const X = (c) => 6 + c * 8.8, Y = (r) => 7 + r * 8.8;
const rowLabel = (r) => String(5 - r);
export const nodes = GRID.map(([r, c]) => ({ x: X(c), y: Y(r), label: `${COLS[c]}${rowLabel(r)}` }));

export default {
  size: [100, 54],
  pieceRadius: 3.5,
  hitRadius: 4.3,
  nodes,
  edges,
  pointLabels: false,
  texts: [...[...COLS].map((ch, c) => ({ x: X(c), y: 51, text: ch }))],
};
