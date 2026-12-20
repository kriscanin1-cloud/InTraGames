// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a5 top left, c3 the centre, e1 bottom right.
// Light (player 0) starts at the bottom and moves up the board.
import layout from './layout.js';
import { encodeMove, POINTS } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown point ${label}`);
  return i;
};
const board = (light, dark) => {
  const b = Array(POINTS).fill(0);
  for (const l of light.split(' ').filter(Boolean)) b[at(l)] = 1;
  for (const l of dark.split(' ').filter(Boolean)) b[at(l)] = 2;
  return b;
};
const mv = (a, b) => encodeMove(at(a), at(b));
const sorted = (a) => [...a].sort((x, y) => x - y);

export default [
  { step: 0, name: 'the start: only the centre c3 is empty, so the first move goes there',
    state: {}, expect: { legalMoves: sorted([mv('d3', 'c3'), mv('b2', 'c3'), mv('c2', 'c3'), mv('d2', 'c3')]) } },

  { step: 1, name: 'a piece steps forward or sideways, and never back: from c3 Light has five steps',
    state: { board: board('c3', 'a5 e5'), plies: 10 },
    expect: { legalMoves: sorted([mv('c3', 'c4'), mv('c3', 'b4'), mv('c3', 'd4'), mv('c3', 'b3'), mv('c3', 'd3')]) } },

  { step: 2, name: 'a jump over the piece next to it takes it; the same piece must jump on, here turning from c3 over d4',
    state: { board: board('a1 c1', 'b2 d2'), plies: 10 }, move: mv('a1', 'c3'),
    expect: { pieces: { [at('a1')]: 0, [at('b2')]: 0, [at('c3')]: 1 }, captured: 1, state: { currentPlayer: 0, chainFrom: at('c3') } } },
  { step: 2, name: 'capturing is compulsory: with a capture on the board, no step is allowed, and a jump may go backwards',
    state: { board: board('c3 e1', 'c2 a5'), plies: 10 },
    expect: { legalMoves: [mv('c3', 'c1')] } },

  { step: 3, name: 'a player who cannot move loses',
    state: { board: board('b1 c1 a2 a3 b2 c3 e1', 'a1'), plies: 10 }, move: mv('e1', 'e2'),
    expect: { state: { gameOver: true, winner: 0 } } },

  { step: 4, name: 'forty moves without a capture are a draw',
    state: { board: board('c3', 'a5'), plies: 80, quiet: 39 }, move: mv('c3', 'c4'),
    expect: { state: { gameOver: true, winner: 'draw' } } },
];
