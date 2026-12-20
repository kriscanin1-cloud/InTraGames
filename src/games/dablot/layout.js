// The Dablot Prejjesne board: a grid of 6 x 7 points (5 x 6 squares) with both diagonals drawn in every square.
// Pieces stand on the corners of the squares and on their centres: 6 x 7 + 5 x 6 = 72 points.
// Positions are given in half squares: a corner is (even x, even y) with x 0..10 and y 0..12; a centre is (odd x, odd y).
// Point numbers run from the top row: a row of corners (6 points), then a row of centres (5 points), and so on, 11 per pair.
// Labels like a chess board, in half squares: the column letter a..k from the left, the row number 13..1 from the top.
export const X_MAX = 10, Y_MAX = 12;
export const POINTS = 72;
const LETTERS = 'abcdefghijk';

export const isPoint = (x, y) => x >= 0 && x <= X_MAX && y >= 0 && y <= Y_MAX && x % 2 === y % 2 && (x % 2 === 1 ? x >= 1 && x <= 9 && y >= 1 && y <= 11 : true);
export function indexOf(x, y) {
  if (!isPoint(x, y)) return -1;
  return y % 2 === 0 ? (y / 2) * 11 + x / 2 : ((y - 1) / 2) * 11 + 6 + (x - 1) / 2;
}
export const coords = Array.from({ length: POINTS }, (_, i) => {
  const k = Math.floor(i / 11), j = i % 11;
  return j < 6 ? [2 * j, 2 * k] : [2 * (j - 6) + 1, 2 * k + 1];
});

const STEP = 8; // one half square on the screen
const X0 = 10, Y0 = 8;
export const nodes = coords.map(([x, y]) => ({ x: X0 + x * STEP, y: Y0 + y * STEP, label: `${LETTERS[x]}${Y_MAX + 1 - y}` }));

export const DIRS = [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [1, -1], [-1, 1], [-1, -1]]; // the first four only from corners
/** The point next to (x, y) in direction d, or -1 when the line does not go that way or the board ends. */
export function neighborOf(x, y, d) {
  const [dx, dy] = DIRS[d];
  if (d < 4 && x % 2 === 1) return -1; // a centre lies only on the diagonals
  return indexOf(x + dx, y + dy);
}

export const edges = [];
coords.forEach(([x, y], i) => {
  for (const d of [0, 2, 4, 6]) { // each line once: right, down, down-right, down-left
    const j = neighborOf(x, y, d);
    if (j >= 0) edges.push([i, j]);
  }
});

// kind 1 soldier, 2 prince (a star), 3 king (a crown)
export const pieceKinds = { 1: {}, 2: { text: '★' }, 3: { crown: true } };

export default {
  size: [100, 112],
  nodes,
  edges,
  pointLabels: false,
  pieceRadius: 4.2,
  hitRadius: 5,
  pieceKinds,
};
