// The board of the Royal Game of Ur, 20 squares in three rows of eight columns with a gap in the two outer rows
// (Irving Finkel's reconstruction, see about.js): a block of 3 x 4 squares, a bridge of two squares in the middle row, and a block of
// 3 x 2 squares. Light (player 0) has the bottom row, Dark (player 1) the top row, the middle row is shared.
//
// Points: 0-3 top row, columns 0-3 · 4-5 top row, columns 6-7 · 6-13 middle row, columns 0-7 · 14-17 bottom row, columns 0-3 ·
//         18-19 bottom row, columns 6-7.
// Four more points sit in the gap of the outer rows and are not squares of the route: the pieces waiting to come in (column 4) and
// the pieces that are home (column 5), one pair for each player. They show a number, and a piece that leaves the board goes to "home".
export const COLS = 8;
export const WAITING = [22, 20]; // per player: where the pieces not yet entered are counted
export const HOME = [23, 21];    // per player: where the pieces that left the board are counted
const STEP = 12.5;
const X0 = 6.25, Y0 = 7;

// [row, column] of every point
const CELLS = [
  [0, 0], [0, 1], [0, 2], [0, 3], [0, 6], [0, 7],
  [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7],
  [2, 0], [2, 1], [2, 2], [2, 3], [2, 6], [2, 7],
  [0, 4], [0, 5], [2, 4], [2, 5],
];
const names = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
export const nodes = CELLS.map(([r, c], i) => ({
  x: X0 + c * STEP,
  y: Y0 + r * STEP,
  label: i < 20 ? `${names[c]}${3 - r}` : (i === 22 || i === 20 ? '·' : '⌂'), // the counting points: a sign, so the history reads the same in every language
}));

// the squares of each player's route, in the order of travel: 14 squares, route square s is ROUTE[p][s - 1]
export const ROUTE = [
  [17, 16, 15, 14, 6, 7, 8, 9, 10, 11, 12, 13, 19, 18], // Light: bottom row to the left, middle row to the right, bottom row to the left again
  [3, 2, 1, 0, 6, 7, 8, 9, 10, 11, 12, 13, 5, 4],       // Dark: the same along the top row
];
export const ROSETTES = [4, 8, 14]; // route squares with a rosette (the same for both players; 8 is the shared one in the middle)

export default {
  size: [100, 39],
  shape: 'square',
  nodes,
  edges: [],
  pointLabels: false,
  pieceRadius: 4.3,
  cellRadius: STEP / 2 - 0.4,
  hitRadius: STEP / 2,
  special: {
    ...Object.fromEntries([...new Set(ROUTE.flatMap((r) => ROSETTES.map((s) => r[s - 1])))].map((n) => [n, 'rosette'])),
    20: 'tray', 21: 'tray', 22: 'tray', 23: 'tray',
  },
  texts: [],
};
