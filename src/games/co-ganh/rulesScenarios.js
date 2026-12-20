// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a5 top left, c3 the centre, e1 bottom right.
// Light (player 0) starts at the bottom.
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
  { step: 0, name: 'the start: eight pieces each along their own edge; Light has twelve possible first steps',
    state: {}, expect: { legalMoves: sorted([mv('a3', 'b4'), mv('a3', 'b3'), mv('a3', 'b2'), mv('a2', 'b2'), mv('e2', 'd2'), mv('a1', 'b2'), mv('b1', 'b2'), mv('c1', 'b2'), mv('c1', 'c2'), mv('c1', 'd2'), mv('d1', 'd2'), mv('e1', 'd2')]) } },

  { step: 1, name: 'a piece steps one point along a line to an empty point, diagonals included',
    state: { board: board('c1 e1', 'a5 e5'), plies: 10 }, move: mv('c1', 'd2'),
    expect: { pieces: { [at('c1')]: 0, [at('d2')]: 1 }, captured: 0, state: { currentPlayer: 1 } } },

  { step: 2, name: 'Light steps to c3 between the dark pieces on b3 and d3: both turn Light',
    state: { board: board('c2 a1', 'b3 d3 a5 e5'), plies: 10 }, move: mv('c2', 'c3'),
    expect: { pieces: { [at('c2')]: 0, [at('c3')]: 1, [at('b3')]: 1, [at('d3')]: 1 }, captured: 2 } },

  { step: 3, name: 'Light shuts in the dark piece on a5: it has no empty point beside it, so it turns Light',
    state: { board: board('b5 b4 a3', 'a5 e1'), plies: 10 }, move: mv('a3', 'a4'),
    expect: { pieces: { [at('a5')]: 1 }, captured: 1, state: { gameOver: false, currentPlayer: 1 } } },

  { step: 4, name: 'when the last dark piece turns, every piece is Light\'s and Light wins',
    state: { board: board('b5 b4 a3', 'a5'), plies: 10 }, move: mv('a3', 'a4'),
    expect: { state: { gameOver: true, winner: 0 } } },

  { step: 5, name: 'sixty moves without a piece changing colour are a draw',
    state: { board: board('c1 a1', 'a5 e5'), plies: 100, quiet: 59 }, move: mv('c1', 'c2'),
    expect: { state: { gameOver: true, winner: 'draw' } } },

  { step: 5, name: 'after 100 moves each the player holding more pieces wins',
    state: { board: board('c1 a1 e1', 'a5 e5'), plies: 199, quiet: 5 }, move: mv('c1', 'c2'),
    expect: { state: { gameOver: true, winner: 0 } } },
];
