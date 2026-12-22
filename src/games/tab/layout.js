// The Tâb board: four rows of nine squares (as in Lane's diagram; he says that boards usually had 7, 9, 11, 13 or 15 in a row). Square i is
// row Math.floor(i / 9) (0 = top), column i % 9. Light (player 0) has the bottom row as its home row, Dark (player 1) the top row, the two
// middle rows are shared. Both run the same snake: along their home row, back along the next row, along the third row, and (once) along
// the enemy's home row. Light runs to the right in its home row and Dark to the left, so the board turned by 180 degrees shows each player
// the same picture.
export const ROWS = 4;
export const COLS = 9;
export const SQUARES = ROWS * COLS;
export const LENGTH = 36; // squares of one player's route: four rows of nine
const STEP = 10.4;
const X0 = 8.2, Y0 = 7;
const LETTERS = 'abcdefghi';

export const nodes = Array.from({ length: SQUARES }, (_, i) => {
  const r = Math.floor(i / COLS), c = i % COLS;
  return { x: X0 + c * STEP, y: Y0 + r * STEP, label: `${LETTERS[c]}${ROWS - r}` };
});

/** The square of position `pos` (0..35) of the route of player `p`: rows of nine, the direction of every row turns. */
export const squareAt = (p, pos) => {
  const row = Math.floor(pos / COLS) + 1, k = pos % COLS;
  const r = p === 0 ? ROWS - row : row - 1;
  const c = (row % 2 === 1) === (p === 0) ? k : COLS - 1 - k;
  return r * COLS + c;
};
/** The other way round: the route position of a square for player `p`. */
export const POSITION = [0, 1].map((p) => {
  const out = Array(SQUARES).fill(-1);
  for (let pos = 0; pos < LENGTH; pos++) out[squareAt(p, pos)] = pos;
  return out;
});

export default {
  size: [100, 47],
  shape: 'square',
  nodes,
  edges: [],
  pointLabels: false,
  pieceRadius: 4.1,
  cellRadius: STEP / 2 - 0.3,
  hitRadius: STEP / 2,
  // pieces that have not started yet (they wake up with a throw of 1) are drawn as squares
  pieceKinds: { 1: { shape: 'square' } },
  // the home rows
  special: Object.fromEntries([...Array(COLS).keys()].flatMap((c) => [[c, 'den'], [(ROWS - 1) * COLS + c, 'den']])),
  texts: [...LETTERS].map((ch, c) => ({ x: X0 + c * STEP, y: 45.2, text: ch })),
};
