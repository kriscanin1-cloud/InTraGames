// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a5 top left, f1 bottom right.
import layout from './layout.js';
import { encodePlace, encodeStep, encodeRemove, POINTS } from './logic.js';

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
const place = (l) => encodePlace(at(l));
const step = (a, b) => encodeStep(at(a), at(b));
const remove = (l) => encodeRemove(at(l));
const sorted = (a) => [...a].sort((x, y) => x - y);

export default [
  { step: 0, name: 'the empty board: Light may put a piece on any of the 30 squares',
    state: {}, expect: { legalMoves: Array.from({ length: POINTS }, (_, i) => i) } },

  { step: 1, name: 'with a piece on c3 and one in hand, Light may place anywhere free or step; here is a step',
    state: { board: board('c3', 'a1'), hand: [4, 5], plies: 6 }, move: step('c3', 'c4'),
    expect: { pieces: { [at('c3')]: 0, [at('c4')]: 1 }, state: { currentPlayer: 1, hand: [4, 5] } } },
  { step: 1, name: 'a piece may also come into play from the hand',
    state: { board: board('c3', 'a1'), hand: [4, 5], plies: 6 }, move: place('e5'),
    expect: { pieces: { [at('e5')]: 1 }, state: { hand: [3, 5], currentPlayer: 1 } } },

  { step: 2, name: 'a jump over d3 takes it, and Light then takes a second piece of its choice from the board',
    state: { board: board('c3 a1', 'd3 f5 b5'), hand: [3, 3], plies: 12 }, move: step('c3', 'e3'),
    expect: { pieces: { [at('c3')]: 0, [at('d3')]: 0, [at('e3')]: 1 }, captured: 1, state: { removing: 1, currentPlayer: 0 } } },
  { step: 2, name: 'the second piece is any enemy piece on the board',
    state: { board: board('e3 a1', 'f5 b5'), hand: [3, 3], removing: 1, plies: 13 }, move: remove('f5'),
    expect: { legalMoves: sorted([remove('f5'), remove('b5')]), pieces: { [at('f5')]: 0 }, state: { removing: 0, currentPlayer: 1 } } },

  { step: 3, name: 'taking the last enemy piece, hand included, wins',
    state: { board: board('c3 a1', 'd3'), hand: [3, 0], plies: 30 }, move: step('c3', 'e3'),
    expect: { state: { gameOver: true, winner: 0 } } },

  { step: 4, name: 'when both players are down to three pieces or fewer, it is a draw',
    state: { board: board('e3 a1', 'f5 b5'), hand: [1, 0], removing: 1, plies: 41 }, move: remove('f5'),
    expect: { state: { gameOver: true, winner: 'draw' } } },
];
