// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a5 top left, i1 bottom right, e3 the centre.
import layout from './layout.js';
import { encodeStep, STOP_MOVE, POINTS, PAIKA, APPROACH, WITHDRAWAL } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown point ${label}`);
  return i;
};
const board = (white, black) => {
  const b = Array(POINTS).fill(0);
  for (const l of white.split(' ').filter(Boolean)) b[at(l)] = 1;
  for (const l of black.split(' ').filter(Boolean)) b[at(l)] = 2;
  return b;
};
const step = (from, to, kind) => encodeStep(at(from), at(to), kind);
const sorted = (a) => [...a].sort((x, y) => x - y);
const empty = (labels) => Object.fromEntries(labels.split(' ').map((l) => [at(l), 0]));

export default [
  { step: 0, name: 'every point but the centre is taken, White starts and has exactly five moves, all of them captures',
    state: {},
    expect: { legalMoves: sorted([step('d3', 'e3', APPROACH), step('d3', 'e3', WITHDRAWAL), step('d2', 'e3', APPROACH), step('e2', 'e3', APPROACH), step('f2', 'e3', APPROACH)]) } },

  { step: 1, name: 'approach: the piece steps towards an enemy piece and takes the whole line of enemy pieces behind it',
    state: {}, move: step('e2', 'e3', APPROACH),
    expect: { pieces: { ...empty('e2 e4 e5'), [at('e3')]: 1 }, captured: 2 } },

  { step: 2, name: 'withdrawal: the piece steps directly away from an enemy piece and takes that line',
    state: { board: board('c3', 'd3 e3 f3 h3 i5') }, move: step('c3', 'b3', WITHDRAWAL),
    expect: { pieces: { ...empty('c3 d3 e3 f3'), [at('b3')]: 1, [at('h3')]: 2 }, captured: 3, state: { currentPlayer: 1, chain: null } } },
  { step: 2, name: 'one step that could take either way: the player chooses which line to take',
    state: { board: board('d3', 'c3 f3') },
    expect: { legalMoves: sorted([step('d3', 'e3', APPROACH), step('d3', 'e3', WITHDRAWAL)]) } },

  { step: 3, name: 'capturing is compulsory: with a capture on the board a quiet step is not allowed',
    state: { board: board('a1 e1', 'e3 i5') }, move: step('e1', 'e2', APPROACH),
    expect: { legalMoves: [step('e1', 'e2', APPROACH)], captured: 1 } },
  { step: 3, name: 'without any capture, a piece steps to a neighbouring empty point (paika)',
    state: { board: board('a1', 'i5') },
    expect: { legalMoves: sorted([step('a1', 'a2', PAIKA), step('a1', 'b2', PAIKA), step('a1', 'b1', PAIKA)]) } },

  { step: 4, name: 'after a capture the same piece may capture again, and the player stays on move',
    state: { board: board('c2', 'c1 c5 a3 i5') }, move: step('c2', 'c3', WITHDRAWAL),
    expect: { pieces: { ...empty('c1 c2'), [at('c3')]: 1 }, captured: 1, state: { currentPlayer: 0 } } },
  { step: 4, name: 'the next capture may not go the same way again or back to a point already visited; stopping is allowed',
    state: { board: board('c3', 'c5 a3 i5'), chain: { at: at('c3'), visited: [at('c2'), at('c3')], dir: 1 } }, move: step('c3', 'b3', APPROACH),
    expect: { legalMoves: sorted([STOP_MOVE, step('c3', 'b3', APPROACH)]), pieces: { ...empty('c3 a3'), [at('b3')]: 1 }, captured: 1, state: { currentPlayer: 1, chain: null } } },

  { step: 5, name: 'taking the last enemy piece wins',
    state: { board: board('e1', 'e3') }, move: step('e1', 'e2', APPROACH),
    expect: { state: { gameOver: true, winner: 0 } } },
  { step: 5, name: 'fifty moves each without a capture is a draw',
    state: { board: board('a1', 'i5'), quiet: 99, plies: 150 }, move: step('a1', 'a2', PAIKA),
    expect: { state: { gameOver: true, winner: 'draw' } } },
];
