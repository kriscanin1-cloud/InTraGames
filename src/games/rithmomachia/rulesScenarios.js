// Worked examples of the rules text (rulesSteps in i18n.js). Index `step` refers to rulesSteps. Run by contract.test.js.
// Squares are named by (row, column) from the top left; a piece is [row, column, kind, side, number]
// (kinds: 1 round, 2 triangle, 3 square, 4 pyramid; side 0 = evens at the bottom, 1 = odds at the top).
import { QUIET_LIMIT, initialState, legalMoves, encodeMove } from './logic.js';

const sq = (r, c) => r * 8 + c;
const position = (list, extra = {}) => {
  const board = Array(128).fill(0), num = Array(128).fill(0);
  // two far-away pieces so that nobody is ever without a move
  for (const [r, c, kind, side, n] of [[15, 0, 1, 0, 2], [0, 7, 1, 1, 3], ...list]) { board[sq(r, c)] = kind * 10 + side; num[sq(r, c)] = n; }
  return { board, num, ...extra };
};
const mv = (r1, c1, r2, c2) => encodeMove(sq(r1, c1), sq(r2, c2));

export default [
  { step: 0, name: 'the start: each side has 24 pieces on three ranks: rounds in front, triangles, then squares with the pyramid; 30 moves are possible',
    state: {}, expect: { legalMoves: legalMoves(initialState()) } },

  { step: 1, name: 'a triangle moves exactly two squares in a straight line (it may leap); here the 6 goes two squares up',
    state: position([[10, 3, 2, 0, 6]]), move: mv(10, 3, 8, 3),
    expect: { pieces: { [sq(8, 3)]: 20, [sq(10, 3)]: 0 }, captured: 0, state: { currentPlayer: 1 } } },

  { step: 2, name: 'meeting: a piece that lands on an enemy piece with the same number captures it; the round 8 steps diagonally onto the 8',
    state: position([[9, 3, 1, 0, 8], [8, 4, 1, 1, 8]]), move: mv(9, 3, 8, 4),
    expect: { pieces: { [sq(8, 4)]: 10, [sq(9, 3)]: 0 }, captured: 1, state: { cap: [1, 0], currentPlayer: 1 } } },

  { step: 3, name: 'assault: the round 3 arrives in a line with the 9 and three empty squares between them; 3 x 3 = 9, so the 9 is captured',
    state: position([[10, 2, 1, 0, 3], [5, 3, 1, 1, 9]]), move: mv(10, 2, 9, 3),
    expect: { pieces: { [sq(9, 3)]: 10, [sq(5, 3)]: 0 }, captured: 1, state: { cap: [1, 0] } } },

  { step: 4, name: 'ambush: the round 4 arrives and could step onto the 9, the triangle 5 could leap onto it too; 4 + 5 = 9, so the 9 is captured',
    state: position([[8, 2, 1, 0, 4], [8, 4, 2, 0, 5], [6, 4, 1, 1, 9]]), move: mv(8, 2, 7, 3),
    expect: { pieces: { [sq(7, 3)]: 10, [sq(6, 4)]: 0, [sq(8, 4)]: 20 }, captured: 1, state: { cap: [1, 0] } } },

  { step: 5, name: 'siege: the 13 has three of your pieces around it; the triangle 10 leaps to the fourth side and the 13 is captured',
    state: position([[5, 3, 1, 0, 2], [6, 2, 1, 0, 4], [7, 3, 1, 0, 6], [8, 4, 2, 0, 10], [6, 3, 1, 1, 13]]), move: mv(8, 4, 6, 4),
    expect: { pieces: { [sq(6, 3)]: 0, [sq(6, 4)]: 20 }, captured: 1, state: { cap: [1, 0] } } },

  { step: 6, name: 'you win with your eighth captured piece',
    state: position([[9, 3, 1, 0, 8], [8, 4, 1, 1, 8]], { cap: [7, 0] }), move: mv(9, 3, 8, 4),
    expect: { gameOver: true, winner: 0, captured: 1 } },

  { step: 7, name: `${QUIET_LIMIT} moves without a capture: a draw (a rule of this app)`,
    state: position([[10, 3, 2, 0, 6]], { quiet: QUIET_LIMIT - 1 }), move: mv(10, 3, 8, 3),
    expect: { gameOver: true, winner: 'draw' } },
];
