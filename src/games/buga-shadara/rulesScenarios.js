// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a4 top left of the left side board, d5 top left of
// the main board, f3 the centre, c3 and i3 the points where the side boards join the main board.
import layout from './layout.js';
import { encodeMove, encodeDrop, POINTS, DOGS } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown point ${label}`);
  return i;
};
// a position with all dogs down: the deer's points, the dogs' points; the dogs missing from the 24 have been taken
const position = (deer, dogs, extra = {}) => {
  const board = Array(POINTS).fill(0);
  const list = dogs.split(' ').filter(Boolean);
  for (const l of list) board[at(l)] = 2;
  for (const l of deer.split(' ')) board[at(l)] = 1;
  return { board, hand: 0, taken: DOGS - list.length, plies: 40, ...extra };
};
const mv = (a, b) => encodeMove(at(a), at(b));
const sorted = (a) => [...a].sort((x, y) => x - y);
const RING = 'e4 f4 g4 e3 g3 e2 f2 g2';

export default [
  { step: 0, name: 'the deer start on c3 and i3 and move first: each can only step, there is nothing to jump yet',
    state: {}, expect: { legalMoves: sorted([mv('c3', 'b3'), mv('c3', 'c4'), mv('c3', 'c2'), mv('c3', 'd3'), mv('i3', 'j3'), mv('i3', 'i4'), mv('i3', 'i2'), mv('i3', 'h3')]) } },

  { step: 1, name: 'while dogs are in hand, the dogs place a dog on any empty point and cannot move the ones on the board',
    state: { currentPlayer: 1, hand: 16 }, move: encodeDrop(at('d3')),
    expect: { pieces: { [at('d3')]: 2 }, state: { hand: 15, currentPlayer: 0 } } },

  { step: 2, name: 'a deer steps one point along a line',
    state: {}, move: mv('c3', 'd3'),
    expect: { pieces: { [at('c3')]: 0, [at('d3')]: 4 }, captured: 0, state: { currentPlayer: 1 } } },

  { step: 3, name: 'a deer jumps over the dog next to it onto the empty centre and takes it',
    state: position('d3 i3', `${RING} a4 a3 a2 k4 k3 k2`), move: mv('d3', 'f3'),
    expect: { pieces: { [at('d3')]: 0, [at('e3')]: 0, [at('f3')]: 4 }, captured: 1, state: { taken: 11, currentPlayer: 1 } } },
  { step: 4, name: 'the dogs win when neither deer can move: this dog step to c2 closes the last gap',
    state: position('a4 k4', 'b4 a3 b3 c4 a2 b2 j4 k3 j3 i4 k2 i2', { currentPlayer: 1 }), move: mv('b2', 'c2'),
    expect: { state: { gameOver: true, winner: 1 } } },
  { step: 4, name: 'the deer win when the fourteenth dog is taken and ten are left',
    state: position('d3 i3', 'e3 a2 b2 c2 a3 b3 a4 b4 c4 i4 i2', { taken: 13 }), move: mv('d3', 'f3'),
    expect: { state: { gameOver: true, winner: 0, taken: 14 } } },

  { step: 5, name: 'thirty moves each without a dog taken, once all are down, is a draw',
    state: position('c3 i3', `${RING} a4 a3 a2 k4 k3 k2`, { quiet: 59 }), move: mv('c3', 'b3'),
    expect: { state: { gameOver: true, winner: 'draw' } } },
];
