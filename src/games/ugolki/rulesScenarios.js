// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a8 top left, h1 bottom right. Light starts on
// a1-c3, Dark on f6-h8.
import layout from './layout.js';
import { encodeMove, STOP_MOVE, POINTS } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown point ${label}`);
  return i;
};
// a position: Light's and Dark's points (nine each)
const position = (light, dark, extra = {}) => {
  const board = Array(POINTS).fill(0);
  const l = light.split(' '), d = dark.split(' ');
  if (l.length !== 9 || d.length !== 9) throw new Error('nine pieces each');
  for (const x of l) board[at(x)] = 1;
  for (const x of d) board[at(x)] = 2;
  return { board, turns: [10, 10], plies: 20, ...extra };
};
const mv = (a, b) => encodeMove(at(a), at(b));
const sorted = (a) => [...a].sort((x, y) => x - y);
const HOME_L = 'a1 b1 c1 a2 b2 c2 a3 b3 c3';
const HOME_D = 'f8 g8 h8 f7 g7 h7 f6 g6 h6';
const JUMP_L = 'a1 b1 c1 a2 b2 a3 b3 c3';
const JUMP_D = 'g2 f8 g8 h8 f7 g7 h7 h6';
const CHAIN = { chain: [at('d2'), at('f2')] };

export default [
  { step: 0, name: 'the start: Light has six steps and six jumps over its own pieces',
    state: {}, expect: { legalMoves: sorted([mv('c1', 'd1'), mv('c2', 'd2'), mv('c3', 'd3'), mv('c3', 'c4'), mv('b3', 'b4'), mv('a3', 'a4'), mv('b1', 'd1'), mv('b2', 'd2'), mv('b3', 'd3'), mv('a2', 'a4'), mv('b2', 'b4'), mv('c2', 'c4')]) } },

  { step: 1, name: 'a piece steps one square up, down, left or right',
    state: {}, move: mv('c3', 'c4'),
    expect: { pieces: { [at('c3')]: 0, [at('c4')]: 1 }, state: { currentPlayer: 1 } } },

  { step: 2, name: 'a piece jumps over a neighbour of either colour; it may jump again, so the turn goes on',
    state: position(`${JUMP_L} d2`, `e2 ${JUMP_D}`), move: mv('d2', 'f2'),
    expect: { pieces: { [at('d2')]: 0, [at('e2')]: 2, [at('f2')]: 1 }, state: { currentPlayer: 0, chain: [at('d2'), at('f2')] } } },
  { step: 2, name: 'the second jump, over g2 to h2: nothing is taken, and the turn ends',
    state: position(`${JUMP_L} f2`, `e2 ${JUMP_D}`, CHAIN), move: mv('f2', 'h2'),
    expect: { pieces: { [at('g2')]: 2, [at('h2')]: 1 }, state: { currentPlayer: 1, chain: [-1] } } },
  { step: 2, name: 'a player may stop in the middle of a chain of jumps',
    state: position(`${JUMP_L} f2`, `e2 ${JUMP_D}`, CHAIN), move: STOP_MOVE,
    expect: { state: { currentPlayer: 1, chain: [-1] } } },

  { step: 3, name: 'after the 40th move a piece of Light is still on a1: Dark wins',
    state: position('a1 d1 d2 d3 e1 e2 e3 f1 f2', HOME_D, { turns: [39, 39] }), move: mv('f2', 'f3'),
    expect: { state: { gameOver: true, winner: 1 } } },

  { step: 4, name: 'Light fills Dark’s corner: the game goes on for one last Dark move',
    state: position('f8 g8 h8 f7 g7 h7 g6 h6 e6', 'a1 b1 c1 a2 b2 c2 a3 b3 d3'), move: mv('e6', 'f6'),
    expect: { state: { gameOver: false, currentPlayer: 1, finish: 1 } } },
  { step: 4, name: 'Dark fills Light’s corner on the very next move: a draw',
    state: position(HOME_D, 'a1 b1 c1 a2 b2 c2 a3 b3 d3', { finish: 1, currentPlayer: 1 }), move: mv('d3', 'c3'),
    expect: { state: { gameOver: true, winner: 'draw' } } },
  { step: 4, name: 'if Dark does not fill the corner, Light wins',
    state: position(HOME_D, 'a1 b1 c1 a2 b2 c2 a3 b3 d4', { finish: 1, currentPlayer: 1 }), move: mv('d4', 'd3'),
    expect: { state: { gameOver: true, winner: 0 } } },

  { step: 5, name: 'after 80 moves each Light has one piece on Dark’s corner and Dark none: Light wins',
    state: position('a1 b1 c1 a2 b2 c2 a3 b3 f6', 'g8 h8 f8 f7 g7 h7 g6 h6 e8', { turns: [80, 79], currentPlayer: 1 }), move: mv('e8', 'e7'),
    expect: { state: { gameOver: true, winner: 0 } } },
];
