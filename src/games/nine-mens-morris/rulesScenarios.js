// Worked examples of the rules text (rulesSteps in i18n.js). Replayed against logic.js by npm test, and drawn in the rules
// dialog (see rulesVisuals.js), so the pictures show exactly what the code does. Points are named like on a chess board (a7 .. g1).
import layout from './layout.js';
import { encodePlace, encodeSlide, encodeRemove, POINTS } from './logic.js';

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
const placed = (...labels) => Object.fromEntries(labels.map((l) => [at(l), 1]));
const empties = (b) => b.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
const sorted = (a) => [...a].sort((x, y) => x - y);

const movingPhase = { hand: [0, 0] };
const flyBoard = board('a7 d7 f2', 'a1 b2 b4 f4 d3');
const flyMoves = sorted(flyBoard.flatMap((v, from) => (v === 1 ? empties(flyBoard).map((to) => encodeSlide(from, to)) : [])));

export default [
  { step: 0, name: 'the board starts empty and any of the 24 points may be taken',
    state: {}, expect: { legalMoves: Array.from({ length: POINTS }, (_, i) => i) } },

  { step: 1, name: 'placing: one piece on an empty point, then the other player',
    state: {}, move: encodePlace(at('d7')),
    expect: { pieces: placed('d7'), state: { hand: [8, 9], currentPlayer: 1, removing: false } } },

  { step: 2, name: 'closing a mill by placing: the same player now removes a piece',
    state: { board: board('a7 d7', 'a1 d1'), hand: [7, 7], plies: 4 }, move: encodePlace(at('g7')),
    expect: { pieces: placed('g7'), state: { removing: true, currentPlayer: 0 }, meta: { mill: true } } },

  { step: 3, name: 'a piece in a mill is safe while another piece can be taken',
    state: { board: board('a7 d7 g7', 'a1 d1 g1 g4'), hand: [6, 5], removing: true, plies: 7 },
    move: encodeRemove(at('g4')),
    expect: { legalMoves: [encodeRemove(at('g4'))], pieces: { [at('g4')]: 0 }, state: { removing: false, currentPlayer: 1 } } },
  { step: 3, name: 'if all enemy pieces are in mills, any of them may be taken',
    state: { board: board('a7 d7 g7', 'a1 d1 g1'), hand: [6, 6], removing: true, plies: 7 },
    expect: { legalMoves: sorted([at('a1'), at('d1'), at('g1')].map(encodeRemove)) } },

  { step: 4, name: 'moving: a piece slides to an empty neighbouring point',
    state: { board: board('a7 d1 g4 d6', 'g1 a1 d3 b4'), ...movingPhase, plies: 20 }, move: encodeSlide(at('a7'), at('d7')),
    expect: { pieces: { [at('a7')]: 0, [at('d7')]: 1 }, state: { currentPlayer: 1, removing: false } } },
  { step: 4, name: 'moving a piece so that it closes a mill takes a piece too',
    state: { board: board('a7 d7 g4 d1', 'a1 b2 b4 f2'), ...movingPhase, plies: 20 }, move: encodeSlide(at('g4'), at('g7')),
    expect: { state: { removing: true, currentPlayer: 0 }, meta: { mill: true } } },

  { step: 5, name: 'with three pieces left a player may fly to any empty point, and may close a mill that way',
    state: { board: flyBoard, ...movingPhase, plies: 30 }, move: encodeSlide(at('f2'), at('g7')),
    expect: { legalMoves: flyMoves, meta: { mill: true }, state: { removing: true } } },

  { step: 6, name: 'a player left with two pieces loses',
    state: { board: board('a7 d7 g7 d1', 'a1 d3 b4'), ...movingPhase, removing: true, plies: 40 }, move: encodeRemove(at('b4')),
    expect: { pieces: { [at('b4')]: 0 }, state: { gameOver: true, winner: 0 } } },
  { step: 6, name: 'a player who cannot move loses',
    state: { board: board('a4 b4 f6 d5 g4', 'a7 d7 b6 d6'), ...movingPhase, plies: 40 }, move: encodeSlide(at('g4'), at('g7')),
    expect: { state: { gameOver: true, winner: 0 } } },

  { step: 7, name: 'after 40 moves each without a mill the game is a draw',
    state: { board: board('a7 d1 g4 d6', 'g1 a1 d3 b4'), ...movingPhase, plies: 100, quiet: 79 }, move: encodeSlide(at('a7'), at('d7')),
    expect: { state: { gameOver: true, winner: 'draw' } } },
];
