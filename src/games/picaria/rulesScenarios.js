// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a3 top left, b2 the centre, c1 bottom right.
import layout from './layout.js';
import { encodePlace, encodeMove, positionKey, POINTS } from './logic.js';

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
const moving = (light, dark, extra = {}) => {
  const b = board(light, dark);
  return { board: b, hand: [0, 0], plies: 6, seen: [positionKey(b, extra.currentPlayer ?? 0)], ...extra };
};
// a position seen twice already, with Light to move: a3 b1 c3 against a1 b3 c1
const looped = board('a3 b1 c3', 'a1 b3 c1');
const before = board('a3 a2 c3', 'a1 b3 c1');

export default [
  { step: 0, name: 'the first piece may go on any point but the centre',
    state: {}, expect: { legalMoves: sorted(['a3', 'b3', 'c3', 'a2', 'c2', 'a1', 'b1', 'c1'].map((l) => encodePlace(at(l)))) } },

  { step: 1, name: 'a piece is placed; once both have placed one, the centre is open',
    state: { board: board('a3', 'c1'), hand: [2, 2], plies: 2 }, move: encodePlace(at('b2')),
    expect: { pieces: { [at('b2')]: 1 }, state: { hand: [1, 2], currentPlayer: 1 } } },

  { step: 2, name: 'with all pieces down, a piece steps along a line, the short diamond lines too',
    state: moving('a3 b1 c3', 'a1 b3 c1'), move: mv('b1', 'c2'),
    expect: { legalMoves: sorted([mv('a3', 'a2'), mv('a3', 'b2'), mv('b1', 'a2'), mv('b1', 'b2'), mv('b1', 'c2'), mv('c3', 'b2'), mv('c3', 'c2')]),
      pieces: { [at('b1')]: 0, [at('c2')]: 1 }, state: { currentPlayer: 1 } } },

  { step: 3, name: 'three in a row along a long diagonal wins at once',
    state: moving('a3 b1 c1', 'a1 b3 c3'), move: mv('b1', 'b2'),
    expect: { state: { gameOver: true, winner: 0 } } },
  { step: 3, name: 'three in a row while placing wins too',
    state: { board: board('a1 c1', 'a3 b2'), hand: [1, 1], plies: 4 }, move: encodePlace(at('b1')),
    expect: { state: { gameOver: true, winner: 0 } } },

  { step: 4, name: 'the same position for the third time is a draw',
    state: { board: before, hand: [0, 0], currentPlayer: 0, plies: 20, quiet: 10,
      seen: [positionKey(looped, 1), positionKey(before, 0), positionKey(looped, 1), positionKey(before, 0)] },
    move: mv('a2', 'b1'),
    expect: { state: { gameOver: true, winner: 'draw' } } },
];
