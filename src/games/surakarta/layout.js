// The Surakarta board: 6 x 6 points. Point i: row Math.floor(i / 6) (0 = top), column i % 6.
// Labels like a chess board: a..f across, 1..6 up (6 at the top).
// Two circuits run along the inner lines and turn round the corners in loops: the small one along b, e, 2 and 5, the
// large one along c, d, 3 and 4. Each loop is three quarters of a circle round a corner point, outside the grid.
const COLS = 'abcdef';
export const N = 6;
const STEP = 9.4;
const X0 = 27, Y0 = 27; // room round the grid for the large loops (radius 2 * STEP) and, on either side, the labels
const at = (c) => X0 + c * STEP;
export const nodes = Array.from({ length: N * N }, (_, i) => {
  const r = Math.floor(i / N), c = i % N;
  return { x: at(c), y: Y0 + r * STEP, label: `${COLS[c]}${N - r}` };
});

const pt = (r, c) => r * N + c;
/**
 * A circuit as the 24 positions a piece passes in one round (a point where the circuit crosses itself appears twice),
 * and loops[j]: the corner point the loop between positions j - 1 and j turns round.
 * Round: along row k to the right, down column 5 - k, along row 5 - k to the left, up column k.
 */
function circuit(k) {
  const points = [];
  for (let c = 0; c < N; c++) points.push(pt(k, c));
  for (let r = 0; r < N; r++) points.push(pt(r, N - 1 - k));
  for (let c = N - 1; c >= 0; c--) points.push(pt(N - 1 - k, c));
  for (let r = N - 1; r >= 0; r--) points.push(pt(r, k));
  const loops = [];
  loops[0] = pt(0, 0);
  loops[N] = pt(0, N - 1);
  loops[2 * N] = pt(N - 1, N - 1);
  loops[3 * N] = pt(N - 1, 0);
  return { points, loops };
}
export const CIRCUITS = [circuit(1), circuit(2)];

const edges = [];
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
  if (c + 1 < N) edges.push([pt(r, c), pt(r, c + 1)]);
  if (r + 1 < N) edges.push([pt(r, c), pt(r + 1, c)]);
}

/** A closed route round a circuit, in the form GraphBoard draws: [{ p, around? }]. */
const loopRoute = ({ points, loops }) => [...points, points[0]].map((p, j) => (loops[j % points.length] !== undefined ? { p, around: loops[j % points.length] } : { p }));

export default {
  size: [100, 100],
  nodes,
  edges,
  // the two circuits, drawn in two colours over the grid lines
  circuits: CIRCUITS.map((c, k) => ({ route: loopRoute(c), tone: k === 0 ? 'a' : 'b' })),
  pointLabels: false,
  pieceRadius: 3.2,
  hitRadius: 4.6,
  texts: [
    ...[...COLS].map((ch, c) => ({ x: at(c), y: 97.5, text: ch })),
    ...Array.from({ length: N }, (_, r) => ({ x: 3, y: Y0 + 1 + r * STEP, text: String(N - r) })),
  ],
};
