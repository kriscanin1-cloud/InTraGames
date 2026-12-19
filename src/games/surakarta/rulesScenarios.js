// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a6 top left, f1 bottom right.
// The small circuit runs along b, e, 2 and 5; the large one along c, d, 3 and 4. The corners lie on neither.
import layout from './layout.js';
import { encodeMove, POINTS } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown point ${label}`);
  return i;
};
/** A position from lists of points: player 0's pieces (bottom), player 1's pieces (top). */
const position = (mine, theirs, currentPlayer = 0, extra = {}) => {
  const board = Array(POINTS).fill(0);
  for (const l of mine.split(' ').filter(Boolean)) board[at(l)] = 1;
  for (const l of theirs.split(' ').filter(Boolean)) board[at(l)] = 2;
  return { board, currentPlayer, ...extra };
};
const mv = (from, to) => encodeMove(at(from), at(to));
const sorted = (a) => [...a].sort((x, y) => x - y);
const set = (entries) => Object.fromEntries(entries.map(([l, v]) => [at(l), v]));

export default [
  { step: 0, name: 'twelve pieces each on the two nearest rows; the bottom side moves first, one step forward or aside',
    state: {},
    expect: { legalMoves: sorted([
      mv('a2', 'a3'), mv('a2', 'b3'), mv('b2', 'a3'), mv('b2', 'b3'), mv('b2', 'c3'), mv('c2', 'b3'), mv('c2', 'c3'), mv('c2', 'd3'),
      mv('d2', 'c3'), mv('d2', 'd3'), mv('d2', 'e3'), mv('e2', 'd3'), mv('e2', 'e3'), mv('e2', 'f3'), mv('f2', 'e3'), mv('f2', 'f3'),
    ]) } },

  { step: 1, name: 'a piece steps to a free neighbouring point in any direction, diagonals included',
    state: position('c3', 'f6'), move: mv('c3', 'd4'),
    expect: { pieces: set([['c3', 0], ['d4', 1]]), captured: 0, currentPlayer: 1 } },
  { step: 1, name: 'a step never captures and never lands on a piece (the corner a1 is on no circuit)',
    state: position('a1', 'a2 b2 f6'),
    expect: { legalMoves: [mv('a1', 'b1')] } },

  { step: 2, name: 'a capture runs along a circuit through a corner loop and lands on the enemy piece',
    state: position('b1', 'd2 f6'), move: mv('b1', 'd2'),
    expect: { pieces: set([['b1', 0], ['d2', 1]]), captured: 1, currentPlayer: 1 } },
  { step: 2, name: 'capturing is not compulsory: the same piece may simply step instead',
    state: position('b1', 'd2 f6'), move: mv('b1', 'c1'),
    expect: { pieces: set([['c1', 1], ['d2', 2]]), captured: 0 } },

  { step: 3, name: 'the path may pass over the point the capturing piece started from',
    state: position('b2', 'b4 f6'), move: mv('b2', 'b4'),
    expect: { pieces: set([['b2', 0], ['b4', 1]]), captured: 1 } },
  { step: 3, name: 'without a loop there is no capture, and any piece on the way blocks the path',
    state: position('a2 b2', 'b4 c2 f6'),
    expect: { legalMoves: sorted([
      mv('a2', 'a1'), mv('a2', 'a3'), mv('a2', 'b1'), mv('a2', 'b3'),
      mv('b2', 'a1'), mv('b2', 'a3'), mv('b2', 'b1'), mv('b2', 'b3'), mv('b2', 'c1'), mv('b2', 'c3'),
    ]) } },

  { step: 4, name: 'capturing the last enemy piece wins',
    state: position('b1', 'd2'), move: mv('b1', 'd2'),
    expect: { state: { gameOver: true, winner: 0, reason: 'all' } } },
  { step: 4, name: 'after 50 moves each without a capture the larger army wins (a rule of this app)',
    state: position('a1 c3', 'f6', 0, { quiet: 99 }), move: mv('c3', 'c4'),
    expect: { state: { gameOver: true, winner: 0, reason: 'quiet' } } },
  { step: 4, name: 'equal armies at that point: a draw',
    state: position('a1', 'f6', 0, { quiet: 99 }), move: mv('a1', 'b1'),
    expect: { state: { gameOver: true, winner: 'draw', reason: 'quiet' } } },
  { step: 4, name: 'a side that cannot move ends the game the same way',
    state: position('a5 b6 c5', 'a6'), move: mv('c5', 'b5'),
    expect: { state: { gameOver: true, winner: 0, reason: 'stuck' } } },
];
