// The Hnefatafl board: 11 x 11 squares. Square i: row Math.floor(i / 11) (0 = top), column i % 11.
// Labels like a chess board: a..k across, 1..11 up (11 at the top). The throne is f6, the corners are the refuges.
const COLS = 'abcdefghijk';
export const N = 11;
export const THRONE = 60;
export const CORNERS = [0, 10, 110, 120];
const STEP = 8.6;
const at = (c) => 9.5 + c * STEP;
export const nodes = Array.from({ length: N * N }, (_, i) => {
  const r = Math.floor(i / N), c = i % N;
  return { x: at(c), y: 5 + r * STEP, label: `${COLS[c]}${N - r}` };
});

export default {
  size: [100, 101],
  shape: 'square',
  nodes,
  edges: [],
  pointLabels: false,
  pieceRadius: 3.3,
  cellRadius: STEP / 2 - 0.25, // squares almost touching: a grid
  hitRadius: STEP / 2,
  special: Object.fromEntries([[THRONE, 'throne'], ...CORNERS.map((c) => [c, 'refuge'])]),
  texts: [
    ...[...COLS].map((ch, c) => ({ x: at(c), y: 100, text: ch })),
    ...Array.from({ length: N }, (_, r) => ({ x: 3, y: 6.1 + r * STEP, text: String(N - r) })),
  ],
};
