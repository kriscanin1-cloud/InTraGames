// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Squares are named like on a chess board: a9 top left, g1 bottom right.
import layout from './layout.js';
import { encodeMove, code, SQUARES, RAT, CAT, DOG, WOLF, TIGER, LION, ELEPHANT, QUIET_LIMIT } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown square ${label}`);
  return i;
};
// board({ d4: [LION, 0], a9: [RAT, 1] })
const board = (spec) => {
  const b = Array(SQUARES).fill(0);
  for (const [label, [rank, player]] of Object.entries(spec)) b[at(label)] = code(rank, player);
  return b;
};
const mv = (a, b) => encodeMove(at(a), at(b));
const sorted = (a) => [...a].sort((x, y) => x - y);

export default [
  { step: 0, name: 'the starting position: Blue (player 0) moves first; its first moves are steps of one square, none into the water',
    state: {},
    expect: { legalMoves: sorted([mv('a1', 'a2'), mv('a1', 'b1'), mv('g1', 'g2'), mv('g1', 'f1'), mv('b2', 'b1'), mv('b2', 'c2'), mv('b2', 'b3'), mv('b2', 'a2'),
      mv('f2', 'f1'), mv('f2', 'e2'), mv('f2', 'f3'), mv('f2', 'g2'), mv('a3', 'a2'), mv('a3', 'b3'), mv('a3', 'a4'), mv('c3', 'c2'), mv('c3', 'b3'), mv('c3', 'd3'),
      mv('e3', 'e2'), mv('e3', 'd3'), mv('e3', 'f3'), mv('g3', 'g2'), mv('g3', 'f3'), mv('g3', 'g4')]) } },

  { step: 1, name: 'a piece steps one square up, down or sideways, but never into its own den (d1)',
    state: { board: board({ d2: [LION, 0], a9: [RAT, 1] }) }, move: mv('d2', 'd3'),
    expect: { legalMoves: sorted([mv('d2', 'c2'), mv('d2', 'e2'), mv('d2', 'd3')]), state: { currentPlayer: 1 } } },

  { step: 2, name: 'the wolf takes the dog: same or lower rank',
    state: { board: board({ d5: [WOLF, 0], d6: [DOG, 1], a9: [RAT, 1] }) }, move: mv('d5', 'd6'),
    expect: { captured: 1, pieces: { [at('d5')]: 0, [at('d6')]: code(WOLF, 0) } } },
  { step: 2, name: 'the rat takes the elephant from land',
    state: { board: board({ a4: [RAT, 0], a5: [ELEPHANT, 1], g9: [CAT, 1] }) }, move: mv('a4', 'a5'),
    expect: { captured: 1, pieces: { [at('a5')]: code(RAT, 0) } } },
  { step: 2, name: 'the elephant may not take the rat, the cat may not take the dog, and neither may enter the water',
    state: { board: board({ d4: [ELEPHANT, 0], d5: [RAT, 1], a5: [CAT, 0], a6: [DOG, 1] }) },
    expect: { legalMoves: sorted([mv('d4', 'd3'), mv('a5', 'a4')]) } },

  { step: 3, name: 'the lion leaps straight across the river from b3 to b7',
    state: { board: board({ b3: [LION, 0], g9: [CAT, 1] }) }, move: mv('b3', 'b7'),
    expect: { pieces: { [at('b3')]: 0, [at('b7')]: code(LION, 0) } } },
  { step: 3, name: 'the tiger leaps sideways across the river from a5 to d5',
    state: { board: board({ a5: [TIGER, 0], g9: [CAT, 1] }) }, move: mv('a5', 'd5'),
    expect: { pieces: { [at('d5')]: code(TIGER, 0) } } },
  { step: 3, name: 'a rat in the water blocks the leap, and the cat on land cannot catch it',
    state: { board: board({ b3: [LION, 0], b5: [RAT, 1], a5: [CAT, 0] }) },
    expect: { legalMoves: sorted([mv('b3', 'a3'), mv('b3', 'c3'), mv('b3', 'b2'), mv('a5', 'a4'), mv('a5', 'a6')]) } },
  { step: 3, name: 'only the rat swims',
    state: { board: board({ b3: [RAT, 0], g9: [CAT, 1] }) }, move: mv('b3', 'b4'),
    expect: { pieces: { [at('b4')]: code(RAT, 0) } } },

  { step: 4, name: 'an enemy tiger standing in your trap (d2) is taken by your rat',
    state: { board: board({ d3: [RAT, 0], d2: [TIGER, 1], g9: [CAT, 1] }), currentPlayer: 0 }, move: mv('d3', 'd2'),
    expect: { captured: 1, pieces: { [at('d2')]: code(RAT, 0) } } },

  { step: 5, name: 'walking into the enemy den (d9) wins',
    state: { board: board({ d8: [DOG, 0], a7: [ELEPHANT, 1] }) }, move: mv('d8', 'd9'),
    expect: { gameOver: true, winner: 0 } },
  { step: 5, name: 'taking the last enemy piece wins',
    state: { board: board({ d4: [LION, 0], d5: [WOLF, 1] }) }, move: mv('d4', 'd5'),
    expect: { gameOver: true, winner: 0 } },

  { step: 6, name: `${QUIET_LIMIT} moves in a row without a capture: a draw`,
    state: { board: board({ a3: [ELEPHANT, 0], g7: [ELEPHANT, 1] }), quiet: QUIET_LIMIT - 1 }, move: mv('a3', 'a4'),
    expect: { gameOver: true, winner: 'draw' } },
];
