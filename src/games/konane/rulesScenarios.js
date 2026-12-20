// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named like on a chess board: a6 top left, f1 bottom right.
import layout from './layout.js';
import { encodeJump, encodeRemove, STOP_MOVE, POINTS, PLAY, OPEN_WHITE } from './logic.js';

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
const jump = (from, to) => encodeJump(at(from), at(to));
const remove = (label) => encodeRemove(at(label));
const sorted = (a) => [...a].sort((x, y) => x - y);
const empty = (labels) => Object.fromEntries(labels.split(' ').map((l) => [at(l), 0]));
// the full board with the centre point c4 already removed (light's opening move)
const afterCentre = () => { const b = Array.from({ length: POINTS }, (_, i) => ((Math.floor(i / 6) + (i % 6)) % 2 === 0 ? 1 : 2)); b[at('c4')] = 0; return b; };

export default [
  { step: 0, name: 'every point is taken; Light starts by removing one of its stones from the centre or a corner',
    state: {},
    expect: { legalMoves: sorted([remove('a6'), remove('c4'), remove('d3'), remove('f1')]) } },

  { step: 1, name: 'Light removes the stone on c4; now Dark is to move',
    state: {}, move: remove('c4'),
    expect: { pieces: empty('c4'), state: { phase: OPEN_WHITE, currentPlayer: 1 } } },
  { step: 1, name: 'Dark must remove a dark stone next to the hole: b4, d4, c5 or c3',
    state: { board: afterCentre(), phase: OPEN_WHITE, currentPlayer: 1 }, move: remove('d4'),
    expect: { legalMoves: sorted([remove('b4'), remove('d4'), remove('c5'), remove('c3')]), pieces: empty('c4 d4'), state: { phase: PLAY, currentPlayer: 0 } } },

  { step: 2, name: 'a jump over the enemy stone next to it into the empty point beyond takes that stone',
    state: { board: board('c4 f2', 'd4 f1'), phase: PLAY }, move: jump('c4', 'e4'),
    expect: { pieces: { ...empty('c4 d4'), [at('e4')]: 1 }, captured: 1, state: { currentPlayer: 1, chainFrom: -1 } } },
  { step: 2, name: 'there are no quiet moves and no diagonal jumps: only the jump over d4 is allowed',
    state: { board: board('c4', 'd4 b3 a1'), phase: PLAY },
    expect: { legalMoves: [jump('c4', 'e4')] } },

  { step: 3, name: 'after a jump the same stone may jump again in the same direction, and the player stays on move',
    state: { board: board('a4', 'b4 d4 c1'), phase: PLAY }, move: jump('a4', 'c4'),
    expect: { pieces: { ...empty('a4 b4'), [at('c4')]: 1 }, captured: 1, state: { currentPlayer: 0, chainFrom: at('c4'), chainDir: 3 } } },
  { step: 3, name: 'the chain may not turn: the jump down over c3 is not offered, the jump over d4 or stopping is',
    state: { board: board('c4', 'd4 c3'), phase: PLAY, chainFrom: at('c4'), chainDir: 3, currentPlayer: 0 }, move: jump('c4', 'e4'),
    expect: { legalMoves: sorted([STOP_MOVE, jump('c4', 'e4')]), pieces: { ...empty('c4 d4'), [at('e4')]: 1 }, captured: 1 } },
  { step: 3, name: 'the player may stop after a jump: the turn passes',
    state: { board: board('c4', 'd4 c3 a1'), phase: PLAY, chainFrom: at('c4'), chainDir: 3, currentPlayer: 0 }, move: STOP_MOVE,
    expect: { state: { currentPlayer: 1, chainFrom: -1, chainDir: -1, gameOver: false } } },

  { step: 4, name: 'a player who cannot jump on their turn loses',
    state: { board: board('c4', 'd4 b1'), phase: PLAY }, move: jump('c4', 'e4'),
    expect: { state: { gameOver: true, winner: 0 } } },
];
