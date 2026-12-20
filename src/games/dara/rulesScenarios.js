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
const moving = (light, dark, extra = {}) => ({ board: board(light, dark), hand: [0, 0], plies: 30, ...extra });

export default [
  { step: 0, name: 'the empty board: Light may place on any of the 30 squares',
    state: {}, expect: { legalMoves: Array.from({ length: POINTS }, (_, i) => i) } },

  { step: 1, name: 'while placing, a row of four is not allowed: Light may not put a piece on c3',
    state: { board: board('a3 b3 d3 a1', 'a5 b5 c5'), hand: [8, 9], plies: 7 },
    expect: { legalMoves: Array.from({ length: POINTS }, (_, i) => i).filter((i) => ![at('a3'), at('b3'), at('d3'), at('a1'), at('a5'), at('b5'), at('c5'), at('c3')].includes(i)) } },
  { step: 1, name: 'a row of three made while placing does not count: nothing is taken, the turn passes',
    state: { board: board('a3 b3', 'a5 b5'), hand: [10, 10], plies: 4 }, move: place('c3'),
    expect: { state: { removing: 0, currentPlayer: 1, hand: [9, 10] } } },

  { step: 2, name: 'a piece steps one square up, down, left or right to an empty square',
    state: moving('a3 c3', 'f1 f5 e3'), move: step('a3', 'a2'),
    expect: { pieces: { [at('a3')]: 0, [at('a2')]: 1 }, state: { currentPlayer: 1 } } },

  { step: 3, name: 'a step that makes exactly three in a row lets Light take a piece',
    state: moving('a3 b3 c2 f5', 'f1 e1 d5 a5'), move: step('c2', 'c3'),
    expect: { pieces: { [at('c2')]: 0, [at('c3')]: 1 }, state: { removing: 1, currentPlayer: 0 }, meta: { mill: true } } },
  { step: 3, name: 'the piece taken may not stand in a row of three: d1 and e1 and f1 are safe, so only a5 and d5 can go',
    state: moving('a3 b3 c3 f5', 'f1 e1 d1 a5 d5', { removing: 1 }), move: remove('d5'),
    expect: { legalMoves: sorted([remove('a5'), remove('d5')]), pieces: { [at('d5')]: 0 } } },

  { step: 4, name: 'taking a piece when the opponent has three left leaves two: Light wins',
    state: moving('a3 b3 c3 f5', 'f1 a5 e5', { removing: 1 }), move: remove('a5'),
    expect: { state: { gameOver: true, winner: 0 } } },

  { step: 5, name: 'fifty moves without a piece taken are a draw',
    state: moving('a3 c3 f5', 'f1 a5 e5', { quiet: 49, plies: 90 }), move: step('a3', 'a2'),
    expect: { state: { gameOver: true, winner: 'draw' } } },
];
