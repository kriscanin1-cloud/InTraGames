// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the rules dialog
// (rulesVisuals.js). A position is written by house numbers (1-30): `pos('3 8', '12')` has Light on houses 3 and 8, Dark on house 12.
import { HOME } from './layout.js';
import { THROW, encodeStep, PAWNS } from './logic.js';

const houses = (s = '') => s.split(' ').filter(Boolean).map(Number);
const pos = (light, dark, extra = {}) => {
  const board = Array(30).fill(0);
  houses(light).forEach((h) => { board[h - 1] = 1; });
  houses(dark).forEach((h) => { board[h - 1] = 2; });
  return { board, rolled: -1, ...extra };
};
const at = (h) => h - 1; // the point of house h
const step = (from, to) => encodeStep(at(from), at(to));
const leave = (from, p = 0) => encodeStep(at(from), HOME[p]);

export default [
  { step: 0, name: 'at the start the pawns stand alternately on houses 1-10, Light on the odd ones, and the first thing to do is a throw',
    state: {}, expect: { legalMoves: [THROW, THROW + 1, THROW + 2, THROW + 3, THROW + 4] } },

  { step: 1, name: 'no white side at all counts 5',
    state: {}, move: THROW,
    expect: { state: { rolled: 5, lastThrow: 0, currentPlayer: 0 }, meta: { thrown: 5 } } },

  { step: 2, name: 'with a throw of 2 the pawn on house 3 goes to house 5',
    state: pos('3 8', '12', { rolled: 2 }), move: step(3, 5),
    expect: { pieces: { [at(3)]: 0, [at(5)]: 1 }, state: { currentPlayer: 1 } } },
  { step: 2, name: 'never onto a pawn of your own: with a throw of 2 the pawn on house 3 may not go to house 5',
    state: pos('3 5', '12', { rolled: 2 }), expect: { legalMoves: [step(5, 7)] } },

  { step: 3, name: 'landing on an enemy pawn swaps the two: the enemy pawn goes back to where yours started',
    state: pos('4 20', '6', { rolled: 2 }), move: step(4, 6),
    expect: { captured: 1, pieces: { [at(4)]: 2, [at(6)]: 1 }, state: { currentPlayer: 1 } } },
  { step: 3, name: 'three enemy pawns side by side are a wall: the pawn on house 2 can neither land on them nor jump over them',
    state: pos('2', '5 6 7', { rolled: 4 }), expect: { legalMoves: [] } },

  { step: 4, name: 'house 26 cannot be passed: from house 24 a throw of 3 is no move',
    state: pos('24 3', '', { rolled: 3 }), expect: { legalMoves: [step(3, 6)] } },
  { step: 4, name: 'a pawn that lands on house 27 (water) goes back to house 15, or to the nearest empty house before it',
    state: pos('26', '15', { rolled: 1 }), move: step(26, 27),
    expect: { pieces: { [at(26)]: 0, [at(27)]: 0, [at(14)]: 1, [at(15)]: 2 }, meta: { fell: true } } },

  { step: 5, name: 'a pawn on house 28 leaves only with exactly 3',
    state: pos('28', '', { rolled: 3 }), move: leave(28),
    expect: { state: { off: [1, 0] }, meta: { borneOff: true } } },
  { step: 5, name: 'any other throw leaves the pawn on house 28 where it is',
    state: pos('28', '', { rolled: 2 }), expect: { legalMoves: [] } },
  { step: 5, name: 'the fifth pawn off the board wins: from house 30 with a throw of 1',
    state: pos('30', '', { rolled: 1, off: [PAWNS - 1, 0] }), move: leave(30),
    expect: { state: { gameOver: true, winner: 0 }, meta: { borneOff: true } } },
];
