// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the rules dialog
// (rulesVisuals.js). A position is written by route squares: `lane('2 6')` is Light's lane with pieces on route squares 2 and 6;
// Light's route runs along the bottom row to the left (squares 1-4), along the middle row to the right (5-12) and back along the bottom
// row (13-14). Dark's pieces on the middle row are written by the same route squares (5-12 are shared).
import { ROUTE, HOME } from './layout.js';
import { THROW, encodeStep, encodeEnter, PIECES } from './logic.js';

const lane = (squares = '') => {
  const out = Array(14).fill(0);
  for (const s of squares.split(' ').filter(Boolean)) out[Number(s) - 1] = 1;
  return out;
};
const node = (p, s) => ROUTE[p][s - 1];
const sorted = (a) => [...a].sort((x, y) => x - y);
/** A position with the given pieces; the rest of each player's pieces wait to enter. */
const position = (light, dark, off = [0, 0], rolled = -1) => {
  const count = (s) => s.split(' ').filter(Boolean).length;
  return {
    lanes: [lane(light), lane(dark)], off, rolled,
    waiting: [PIECES - count(light) - off[0], PIECES - count(dark) - off[1]],
  };
};

export default [
  { step: 0, name: 'at the start all pieces wait, and the first thing to do is a throw',
    state: {}, expect: { legalMoves: [THROW, THROW + 1, THROW + 2, THROW + 3, THROW + 4] } },

  { step: 1, name: 'a throw of 2: the only move is to bring a piece onto the second square of the route',
    state: position('', '', [0, 0], 2), move: encodeEnter(node(0, 2)),
    expect: { legalMoves: [encodeEnter(node(0, 2))], pieces: { [node(0, 2)]: 1 }, state: { waiting: [6, 7], currentPlayer: 1, rolled: -1 } } },
  { step: 1, name: 'a throw of 0 moves nothing: the turn passes at once',
    state: position('3', ''), move: THROW,
    expect: { state: { currentPlayer: 1, rolled: -1, lastThrow: 0, noMove: 1 }, meta: { thrown: 0 } } },

  { step: 2, name: 'with a throw of 3 a piece on square 6 moves to square 9',
    state: position('2 6', '', [0, 0], 3), move: encodeStep(node(0, 6), node(0, 9)),
    expect: { pieces: { [node(0, 6)]: 0, [node(0, 9)]: 1 }, state: { currentPlayer: 1 } } },
  { step: 2, name: 'never onto a piece of your own: with a throw of 3 the piece on square 2 may not go to square 5',
    state: position('2 5', '', [0, 0], 3),
    expect: { legalMoves: sorted([encodeStep(node(0, 5), node(0, 8)), encodeEnter(node(0, 3))]) } },

  { step: 3, name: 'landing on an enemy piece in the middle row sends it back to the start',
    state: position('5', '7', [0, 0], 2), move: encodeStep(node(0, 5), node(0, 7)),
    expect: { captured: 1, pieces: { [node(0, 7)]: 1 }, state: { waiting: [6, 7], currentPlayer: 1 } } },
  { step: 3, name: 'the rosette in the middle is safe: with a throw of 2 the piece on square 6 may not land on the enemy piece on square 8',
    state: position('6', '8', [0, 0], 2),
    expect: { legalMoves: [encodeEnter(node(0, 2))] } },

  { step: 4, name: 'landing on a rosette gives another throw, here the first rosette of the route',
    state: position('2', '', [0, 0], 2), move: encodeStep(node(0, 2), node(0, 4)),
    expect: { pieces: { [node(0, 4)]: 1 }, state: { currentPlayer: 0, rolled: -1 }, meta: { extraTurn: true } } },

  { step: 5, name: 'a piece leaves the board only by the exact throw: from square 13 a throw of 3 is no move',
    state: position('13', '', [0, 0], 3),
    expect: { legalMoves: [encodeEnter(node(0, 3))] } },
  { step: 5, name: 'the seventh piece leaves with exactly 1 from square 14: Light wins',
    state: { ...position('14', '', [6, 0], 1), waiting: [0, 7] }, move: encodeStep(node(0, 14), HOME[0]),
    expect: { state: { gameOver: true, winner: 0 }, meta: { borneOff: true } } },
];
