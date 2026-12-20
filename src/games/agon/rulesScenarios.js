// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). The examples use the cell numbers of the logic: 0 is the throne, ring k holds the cells
// 1 + 3k(k-1) .. 3k(k+1) (the history shows them plus one).
import { OUTER, THRONE } from './layout.js';
import { encodeStep, encodeRelocate, code, GUARD, QUEEN, QUIET_LIMIT, QUEEN_START, CELLS } from './logic.js';

// board({ 20: [GUARD, 0], 76: [QUEEN, 1] })
const board = (spec) => {
  const b = Array(CELLS).fill(0);
  for (const [cell, [kind, player]] of Object.entries(spec)) b[Number(cell)] = code(kind, player);
  return b;
};
const sorted = (a) => [...a].sort((x, y) => x - y);
const [Q0, Q1] = QUEEN_START;
const rest = { hand: [0, 0] }; // everybody's guards are on the board in the movement examples

export default [
  { step: 0, name: 'the starting position: the queens on opposite corners of the outer ring; any empty cell except the throne takes the first guard',
    state: {},
    expect: { legalMoves: Array.from({ length: CELLS }, (_, i) => i).filter((i) => i !== THRONE && i !== Q0 && i !== Q1) } },

  { step: 1, name: 'the guards are placed one per turn on any empty cell except the throne',
    state: {}, move: 40,
    expect: { pieces: { 40: code(GUARD, 0) }, state: { hand: [5, 6], currentPlayer: 1 } } },

  { step: 2, name: 'a guard steps along its ring or one ring inward, never outward',
    state: { ...rest, board: board({ 20: [GUARD, 0], [Q1]: [QUEEN, 1] }) }, move: encodeStep(20, 8),
    expect: { legalMoves: sorted([encodeStep(20, 21), encodeStep(20, 19), encodeStep(20, 8), encodeStep(20, 7)]), pieces: { 20: 0, 8: code(GUARD, 0) } } },
  { step: 2, name: 'only a queen may step onto the throne',
    state: { ...rest, board: board({ 3: [QUEEN, 0], 4: [GUARD, 0], [Q1]: [QUEEN, 1] }) }, move: encodeStep(3, THRONE),
    expect: { legalMoves: sorted([encodeStep(3, THRONE), encodeStep(3, 2), encodeStep(4, 5)]), pieces: { [THRONE]: code(QUEEN, 0) } } },
  { step: 2, name: 'you may not step into a gap between two enemy pieces in a straight line: cell 20 lies between 19 and 21',
    state: { ...rest, board: board({ 38: [GUARD, 0], 19: [GUARD, 1], 21: [GUARD, 1], [Q1]: [QUEEN, 1] }) },
    expect: { legalMoves: sorted([encodeStep(38, 39), encodeStep(38, 37)]) } },

  { step: 3, name: 'placing a guard so that an enemy guard has your pieces on two opposite sides captures it',
    state: { hand: [3, 3], board: board({ 21: [GUARD, 0], 20: [GUARD, 1], [Q0]: [QUEEN, 0], [Q1]: [QUEEN, 1] }) }, move: 19,
    expect: { captured: 1, pieces: { 20: 0, 19: code(GUARD, 0) }, state: { pg: [0, 1], currentPlayer: 1 } } },

  { step: 4, name: 'the owner must spend the next turn putting the guard back on an empty cell of the outer ring',
    state: { hand: [3, 3], pg: [0, 1], currentPlayer: 1, board: board({ [Q0]: [QUEEN, 0], [Q1]: [QUEEN, 1] }) }, move: encodeRelocate(70),
    expect: { legalMoves: OUTER.filter((c) => c !== Q0 && c !== Q1).map(encodeRelocate), pieces: { 70: code(GUARD, 1) }, state: { pg: [0, 0], currentPlayer: 0 } } },

  { step: 5, name: 'the queen on the throne and the sixth guard steps in: all six guards stand round her and the player wins',
    state: { ...rest, board: board({ [THRONE]: [QUEEN, 0], 1: [GUARD, 0], 2: [GUARD, 0], 3: [GUARD, 0], 4: [GUARD, 0], 5: [GUARD, 0], 17: [GUARD, 0], [Q1]: [QUEEN, 1] }) }, move: encodeStep(17, 6),
    expect: { gameOver: true, winner: 0 } },
  { step: 5, name: 'six guards round an empty throne lose the game',
    state: { ...rest, board: board({ 1: [GUARD, 0], 2: [GUARD, 0], 3: [GUARD, 0], 4: [GUARD, 0], 5: [GUARD, 0], 17: [GUARD, 0], [Q0]: [QUEEN, 0], [Q1]: [QUEEN, 1] }) }, move: encodeStep(17, 6),
    expect: { gameOver: true, winner: 1 } },

  { step: 6, name: `${QUIET_LIMIT} moves without a capture, a placement or a step inward: a draw (a rule of this app)`,
    state: { ...rest, board: board({ 20: [GUARD, 0], 30: [GUARD, 1] }), quiet: QUIET_LIMIT - 1 }, move: encodeStep(20, 21),
    expect: { gameOver: true, winner: 'draw' } },
];
