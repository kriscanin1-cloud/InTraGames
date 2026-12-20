// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points: a3..h3 the top row, a2..i2 the middle row (e2 the centre), a1..h1 the bottom row;
// an outer point "a" sits between the middle points a and b.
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
  { step: 0, name: 'the start: only the centre e2 is empty, so the first move goes there',
    state: {}, expect: { legalMoves: sorted([mv('f2', 'e2'), mv('d1', 'e2'), mv('e1', 'e2')]) } },

  { step: 1, name: 'a piece steps along a line to an empty point',
    state: {}, move: mv('f2', 'e2'),
    expect: { pieces: { [at('f2')]: 0, [at('e2')]: 1 }, captured: 0, state: { currentPlayer: 1 } } },

  { step: 2, name: 'a leap straight along the diagonal takes b2; the same piece must leap on along the top row',
    state: { board: board('a1 g1', 'b2 c3 h3'), plies: 30 }, move: mv('a1', 'b3'),
    expect: { pieces: { [at('a1')]: 0, [at('b2')]: 0, [at('b3')]: 1 }, captured: 1, state: { currentPlayer: 0, chainFrom: at('b3') } } },
  { step: 2, name: 'capturing is compulsory: with a capture on the board, no step is allowed',
    state: { board: board('a1 g1', 'b2 h3'), plies: 30 },
    expect: { legalMoves: [mv('a1', 'b3')] } },

  { step: 3, name: 'taking the last enemy piece wins',
    state: { board: board('a1 g1', 'b2'), plies: 30 }, move: mv('a1', 'b3'),
    expect: { state: { gameOver: true, winner: 0 } } },

  { step: 4, name: 'after 40 moves without a capture, the player with more pieces wins',
    state: { board: board('a1 g1', 'h3'), plies: 80, quiet: 39 }, move: mv('a1', 'a2'),
    expect: { state: { gameOver: true, winner: 0 } } },
];
