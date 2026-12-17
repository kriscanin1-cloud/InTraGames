// The Nine Men's Morris board: three nested squares joined at the midpoints of their sides, 24 points.
// Points 0..7 outer square, 8..15 middle, 16..23 inner. In each square: 0 top-left, 1 top, 2 top-right, 3 right,
// 4 bottom-right, 5 bottom, 6 bottom-left, 7 left. Labels are like a chess board: a..g across, 1..7 up (7 at the top).
const STEP = 13;
const X0 = 12;
const COLS = 'abcdefg';
const grid = (c, r) => ({ x: X0 + c * STEP, y: X0 + r * STEP, label: `${COLS[c]}${7 - r}` });

export const nodes = [];
for (let k = 0; k < 3; k++) {
  const lo = k, hi = 6 - k, mid = 3;
  for (const [c, r] of [[lo, lo], [mid, lo], [hi, lo], [hi, mid], [hi, hi], [mid, hi], [lo, hi], [lo, mid]]) nodes.push(grid(c, r));
}

export const edges = [];
for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) edges.push([8 * k + i, 8 * k + ((i + 1) % 8)]);
for (const i of [1, 3, 5, 7]) { edges.push([i, 8 + i], [8 + i, 16 + i]); }

export default {
  size: [100, 103],
  pointLabels: false, // the coordinates along the edges are enough; labels beside every point would crowd the lines
  nodes,
  edges,
  // the coordinates along the edges of the board
  texts: [
    ...[...COLS].map((ch, c) => ({ x: X0 + c * STEP, y: 98, text: ch })),
    ...Array.from({ length: 7 }, (_, r) => ({ x: 3, y: X0 + r * STEP + 1.2, text: String(7 - r) })),
  ],
};
