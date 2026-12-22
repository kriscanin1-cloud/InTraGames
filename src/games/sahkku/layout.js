// The Sáhkku board: three rows of fifteen lines (drawn as squares), the middle row shared. Light (player 0) has the bottom row as
// its home row, Dark (player 1) the top row, so the board turned by 180 degrees shows each player the same picture. Square i is row
// Math.floor(i / 15) (0 = top), column i % 15. The castle is the middle line of the middle row.
//
// The route of a soldier (positions 0-44): along the home row to the right (0-14), back along the middle row to the left (15-29),
// along the enemy home row to the right (30-44), and from the end of that row into the middle row again (15), round and round.
// "Right" is the player's own right: Dark runs the same road seen from the other side of the board.
export const ROWS = 3;
export const COLS = 15;
export const SQUARES = ROWS * COLS;
export const ROUTE_LENGTH = 45;
export const LOOP_FROM = 15; // after the last square of the enemy home row a soldier goes on at this position
export const CASTLE = 1 * COLS + 7;
const STEP = 6.4;
const X0 = 4.6, Y0 = 4.6;
const LETTERS = 'abcdefghijklmno';

export const nodes = Array.from({ length: SQUARES }, (_, i) => {
  const r = Math.floor(i / COLS), c = i % COLS;
  return { x: X0 + c * STEP, y: Y0 + r * STEP, label: `${LETTERS[c]}${ROWS - r}` };
});

/** The square of route position `pos` (0..44) of player `p`. */
export const squareAt = (p, pos) => {
  const seg = Math.floor(pos / COLS), k = pos % COLS;
  const row = p === 0 ? 2 - seg : seg; // Light: bottom row, middle row, top row; Dark the other way round
  const forward = p === 0 ? seg !== 1 : seg === 1;
  return row * COLS + (forward ? k : COLS - 1 - k);
};
/** The position (0..44) of a square on the route of player `p`. */
export const POSITION = [0, 1].map((p) => {
  const out = Array(SQUARES).fill(-1);
  for (let pos = 0; pos < ROUTE_LENGTH; pos++) out[squareAt(p, pos)] = pos;
  return out;
});
/** The position after `pos`. */
export const nextPos = (pos) => (pos === ROUTE_LENGTH - 1 ? LOOP_FROM : pos + 1);

export default {
  size: [100, 24],
  shape: 'square',
  nodes,
  edges: [],
  pointLabels: false,
  pieceRadius: 2.55,
  cellRadius: STEP / 2 - 0.2,
  hitRadius: STEP / 2,
  // sleeping soldiers are squares, the king is crowned (kind 2) or, while he belongs to nobody, a hexagon (kind 3)
  pieceKinds: { 1: { shape: 'square' }, 2: { crown: true }, 3: { shape: 'hex', text: '♚' } },
  special: { [CASTLE]: 'castle' },
  texts: [],
};
