// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a7 top left, c5 the centre, c3 the den's apex,
// a1 c1 e1 the den's base.
import layout from './layout.js';
import { encodeMove, POINTS, DOGS } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown point ${label}`);
  return i;
};
// a position: the jaguar's point and the dogs' points; dogs missing from the fourteen have been eaten
const position = (jaguar, dogs, extra = {}) => {
  const board = Array(POINTS).fill(0);
  const list = dogs.split(' ').filter(Boolean);
  for (const l of list) board[at(l)] = 2;
  board[at(jaguar)] = 1;
  return { board, eaten: DOGS - list.length, plies: 20, ...extra };
};
const mv = (a, b) => encodeMove(at(a), at(b));
const sorted = (a) => [...a].sort((x, y) => x - y);
const NINE = 'a7 b7 c7 d7 e7 a6 b6 c6 d6';
const TWELVE = `${NINE} e6 a5 e5`;

export default [
  { step: 0, name: 'the jaguar starts in the centre, surrounded by dogs on three sides: it can only step towards the den',
    state: {}, expect: { legalMoves: sorted([mv('c5', 'b4'), mv('c5', 'c4'), mv('c5', 'd4')]) } },

  { step: 1, name: 'a dog steps one point along a line',
    state: { currentPlayer: 1 }, move: mv('a5', 'a4'),
    expect: { pieces: { [at('a5')]: 0, [at('a4')]: 2 }, captured: 0, state: { currentPlayer: 0 } } },
  { step: 1, name: 'the jaguar may walk into the den',
    state: position('c3', TWELVE), move: mv('c3', 'b2'),
    expect: { pieces: { [at('c3')]: 0, [at('b2')]: 4 }, state: { currentPlayer: 1 } } },

  { step: 2, name: 'the jaguar jumps over a dog in a straight line onto the empty point behind it and eats it',
    state: position('c4', `${NINE} e6 c3`), move: mv('c4', 'c2'),
    expect: { pieces: { [at('c4')]: 0, [at('c3')]: 0, [at('c2')]: 4 }, captured: 1, state: { eaten: 4, currentPlayer: 1 } } },
  { step: 2, name: 'a jump needs a free point straight behind the dog; d5 has no diagonal lines, so c4 and e4 are out of reach',
    state: position('d5', 'a7 b7 c7 d7 c5 e5 d6 d4 b5 d3'),
    expect: { legalMoves: [] } },

  { step: 3, name: 'the fifth dog eaten wins the game for the jaguar',
    state: position('c5', 'a7 b7 c7 d7 e7 a6 b6 c6 d6 c4'), move: mv('c5', 'c3'),
    expect: { state: { gameOver: true, winner: 0, eaten: 5 } } },
  { step: 3, name: 'the dogs win when the jaguar cannot move',
    state: position('c1', `${NINE} a1 e1 c2 b3`, { currentPlayer: 1 }), move: mv('b3', 'c3'),
    expect: { state: { gameOver: true, winner: 1 } } },

  { step: 4, name: '60 moves each without a dog eaten is a draw',
    state: position('c5', 'a7 b7 c7 d7 e7 a6 b6 c6 d6 e6', { quiet: 119 }), move: mv('c5', 'c4'),
    expect: { state: { gameOver: true, winner: 'draw' } } },
];
