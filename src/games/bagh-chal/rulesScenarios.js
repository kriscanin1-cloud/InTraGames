// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a5 top left, e1 bottom right, c3 the centre.
import layout from './layout.js';
import { encodePlace, encodeMove, positionKey, movesOf, POINTS } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown point ${label}`);
  return i;
};
const board = (goats, tigers = 'a5 e5 a1 e1') => {
  const b = Array(POINTS).fill(0);
  for (const l of goats.split(' ').filter(Boolean)) b[at(l)] = 1;
  for (const l of tigers.split(' ').filter(Boolean)) b[at(l)] = 2;
  return b;
};
const sorted = (a) => [...a].sort((x, y) => x - y);
const corners = [at('a5'), at('e5'), at('a1'), at('e1')];
const afterRepeat = board('c3', 'b5 e5 a1 e1');
const ring = 'b5 c5 d5 a4 b4 c4 d4 e4 a3 c3 e3 a2 b2 d2 e2 b1 d1'; // around every corner, and behind each neighbour

export default [
  { step: 0, name: 'the tigers start in the corners and the goats put one goat on any of the 21 empty points',
    state: {}, expect: { legalMoves: Array.from({ length: POINTS }, (_, i) => i).filter((i) => !corners.includes(i)) } },

  { step: 1, name: 'a goat is placed, then the tigers move',
    state: {}, move: encodePlace(at('c3')),
    expect: { pieces: { [at('c3')]: 1 }, state: { toPlace: 19, currentPlayer: 1 } } },

  { step: 2, name: 'a tiger jumps over a goat along a line and eats it',
    state: { board: board('b4'), toPlace: 19, currentPlayer: 1, plies: 1 }, move: encodeMove(at('a5'), at('c3')),
    expect: { pieces: { [at('a5')]: 0, [at('b4')]: 0, [at('c3')]: 2 }, captured: 1, state: { eaten: 1, currentPlayer: 0 } } },
  { step: 2, name: 'a tiger never jumps over another tiger, and b5 has no diagonal line',
    state: { board: board('', 'a5 b5 a1 e1'), currentPlayer: 1 },
    expect: { legalMoves: sorted([[0, 5], [0, 6], [1, 2], [1, 6], [20, 15], [20, 16], [20, 21], [24, 18], [24, 19], [24, 23]].map(([f, t]) => encodeMove(f, t))) } },

  { step: 3, name: 'once every goat is placed, goats move one step along a line',
    state: { board: board('c3'), toPlace: 0, eaten: 0, plies: 40 }, move: encodeMove(at('c3'), at('c4')),
    expect: { pieces: { [at('c3')]: 0, [at('c4')]: 1 }, state: { currentPlayer: 1 } } },

  { step: 4, name: 'after c3-c2, a5-b5, c2-c3 the tiger may not go back to a5: that would repeat the position after the first goat move',
    state: { board: afterRepeat, toPlace: 0, eaten: 0, currentPlayer: 1, plies: 43,
      seen: [...positionKey(board('c3')), ...positionKey(board('c2')), ...positionKey(board('c2', 'b5 e5 a1 e1')), ...positionKey(afterRepeat)] },
    expect: { legalMoves: movesOf(afterRepeat, 0, 1).filter((m) => m !== encodeMove(at('b5'), at('a5'))) } },

  { step: 5, name: 'the fifth goat eaten wins the game for the tigers',
    state: { board: board('b4'), toPlace: 0, eaten: 4, currentPlayer: 1, plies: 60 }, move: encodeMove(at('a5'), at('c3')),
    expect: { state: { gameOver: true, winner: 1, eaten: 5 } } },
  { step: 5, name: 'the goats win when no tiger can move or jump',
    state: { board: board(ring + ' c2'), toPlace: 0, eaten: 2, plies: 70 }, move: encodeMove(at('c2'), at('c1')),
    expect: { state: { gameOver: true, winner: 0 } } },

  { step: 6, name: 'after all goats are placed, 60 moves each without eating is a draw',
    state: { board: board('c3'), toPlace: 0, eaten: 0, plies: 200, quiet: 119 }, move: encodeMove(at('c3'), at('c4')),
    expect: { state: { gameOver: true, winner: 'draw' } } },
];
