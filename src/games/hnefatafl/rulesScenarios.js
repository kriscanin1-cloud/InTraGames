// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Squares are named like on a chess board: a11 top left, k1 bottom right, f6 the throne.
import layout from './layout.js';
import { encodeMove, SQUARES, positionKey, applyMove } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown square ${label}`);
  return i;
};
/** A position from lists of squares: attackers, defenders, the king. */
const board = (attackers, defenders, king) => {
  const b = Array(SQUARES).fill(0);
  for (const l of attackers.split(' ').filter(Boolean)) b[at(l)] = 1;
  for (const l of defenders.split(' ').filter(Boolean)) b[at(l)] = 2;
  b[at(king)] = 3;
  return b;
};
/** A position to start an example from, with its own repetition history. */
const position = (attackers, defenders, king, currentPlayer = 0) => {
  const b = board(attackers, defenders, king);
  return { board: b, currentPlayer, reps: positionKey(b, currentPlayer) };
};
const mv = (from, to) => encodeMove(at(from), at(to));
const sorted = (a) => [...a].sort((x, y) => x - y);
const set = (entries) => Object.fromEntries(entries.map(([l, v]) => [at(l), v]));
const FAR_A = 'b9', FAR_D = 'j3'; // pieces far away, so that each side always has a move and nothing else happens

// the same two moves back and forth: after seven plies the defenders are about to repeat the position a third time
const shuffle = (() => {
  let s = position(FAR_A, FAR_D, 'k6');
  for (const m of [mv('b9', 'c9'), mv('j3', 'j4'), mv('c9', 'b9'), mv('j4', 'j3'), mv('b9', 'c9'), mv('j3', 'j4'), mv('c9', 'b9')]) s = applyMove(s, m).newState;
  return s;
})();

export default [
  { step: 0, name: 'attackers on the edges, defenders and the king in the middle; the attackers move first',
    state: {}, expect: {} },

  { step: 1, name: 'a piece slides like a rook, also over the empty throne',
    state: position(`f9 ${FAR_A}`, FAR_D, 'k6'), move: mv('f9', 'f3'),
    expect: { pieces: set([['f9', 0], ['f3', 1]]), state: { currentPlayer: 1 } } },
  { step: 1, name: 'only the king may stop on the throne or a corner',
    state: position('a10 j6', 'd6', 'k6'),
    expect: { legalMoves: sorted([
      ...['a9', 'a8', 'a7', 'a6', 'a5', 'a4', 'a3', 'a2', 'b10', 'c10', 'd10', 'e10', 'f10', 'g10', 'h10', 'i10', 'j10', 'k10'].map((t) => mv('a10', t)),
      ...['j11', 'j10', 'j9', 'j8', 'j7', 'j5', 'j4', 'j3', 'j2', 'j1', 'i6', 'h6', 'g6', 'e6'].map((t) => mv('j6', t)),
    ]) } },

  { step: 2, name: 'a piece caught between two enemies on a line is taken',
    state: position('d5 b3', `d4 ${FAR_D}`, 'k6'), move: mv('b3', 'd3'),
    expect: { pieces: set([['d4', 0], ['d3', 1]]), captured: 1 } },
  { step: 2, name: 'a corner is hostile: a piece next to it is taken against it',
    state: position(`a2 ${FAR_A}`, `d3 ${FAR_D}`, 'k6', 1), move: mv('d3', 'a3'),
    expect: { pieces: set([['a2', 0], ['a3', 2]]), captured: 1 } },
  { step: 2, name: 'the empty throne is hostile to a defender next to it',
    state: position(`h8 ${FAR_A}`, `f7 ${FAR_D}`, 'd3'), move: mv('h8', 'f8'),
    expect: { pieces: set([['f7', 0]]), captured: 1 } },
  { step: 2, name: 'the king takes part in captures',
    state: position(`c5 ${FAR_A}`, `c4 ${FAR_D}`, 'h6', 1), move: mv('h6', 'c6'),
    expect: { pieces: set([['c5', 0], ['c6', 3], ['h6', 0]]), captured: 1 } },
  { step: 2, name: 'moving in between two enemies is safe',
    state: position(`e4 g4 ${FAR_A}`, `f2 ${FAR_D}`, 'k6', 1), move: mv('f2', 'f4'),
    expect: { pieces: set([['f4', 2]]), captured: 0 } },

  { step: 3, name: 'shieldwall: a row along the edge, each with an enemy in front, closed at both ends, is taken at once',
    state: position(`a7 b6 b5 b4 c3 ${FAR_A}`, `a6 a5 a4 ${FAR_D}`, 'k6'), move: mv('c3', 'a3'),
    expect: { pieces: set([['a6', 0], ['a5', 0], ['a4', 0], ['a3', 1]]), captured: 3 } },

  { step: 4, name: 'the king reaches a corner: the defenders win',
    state: position(FAR_A, FAR_D, 'a6', 1), move: mv('a6', 'a11'),
    expect: { state: { gameOver: true, winner: 1, reason: 'corner' } } },
  { step: 4, name: 'exit fort: the king on the edge, free to move, walled in by defenders that can never be taken',
    state: position(FAR_A, 'e1 e2 f2 g2 h2 j1', 'f1', 1), move: mv('j1', 'h1'),
    expect: { state: { gameOver: true, winner: 1, reason: 'fort' } } },
  { step: 4, name: 'a wall with a gap is not a fort',
    state: position(FAR_A, 'e1 e2 g2 h2 j1', 'f1', 1), move: mv('j1', 'h1'),
    expect: { state: { gameOver: false } } },

  { step: 5, name: 'the king surrounded on four sides is taken: the attackers win',
    state: position(`c8 e8 d9 d4 ${FAR_A}`, FAR_D, 'd8'), move: mv('d4', 'd7'),
    expect: { state: { gameOver: true, winner: 0, reason: 'king' } } },
  { step: 5, name: 'next to the throne three attackers are enough',
    state: position(`e7 g7 h8 ${FAR_A}`, FAR_D, 'f7'), move: mv('h8', 'f8'),
    expect: { state: { gameOver: true, winner: 0, reason: 'king' } } },
  { step: 5, name: 'on the edge the king cannot be taken',
    state: position(`a5 a7 c6 ${FAR_A}`, FAR_D, 'a6'), move: mv('c6', 'b6'),
    expect: { state: { gameOver: false } } },
  { step: 5, name: 'an unbroken ring around every defender wins for the attackers',
    state: position('e8 f8 g8 d7 h7 d6 h6 d5 h5 e4 f4 g2', 'e7 g5', 'f6'), move: mv('g2', 'g4'),
    expect: { state: { gameOver: true, winner: 0, reason: 'ring' } } },
  { step: 5, name: 'a side that cannot move loses (here the king, boxed in on the edge)',
    state: position('c11 e11 d5', '', 'd11'), move: mv('d5', 'd10'),
    expect: { state: { gameOver: true, winner: 0, reason: 'stuck' } } },
  { step: 5, name: 'the third repetition of a position loses for the defenders',
    state: shuffle, move: mv('j4', 'j3'),
    expect: { state: { gameOver: true, winner: 0, reason: 'repeat' } } },
];
