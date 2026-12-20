// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Squares are named like on a chess board: a8 top left, h1 bottom right.
import layout from './layout.js';
import { encodeMove, code, BIA, MET, KHON, MA, RUEA, KHUN, QUIET_LIMIT } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown square ${label}`);
  return i;
};
// board({ e1: [KHUN, 0], ... })
const board = (spec) => {
  const b = Array(64).fill(0);
  for (const [label, [kind, player]] of Object.entries(spec)) b[at(label)] = code(kind, player);
  return b;
};
const mv = (a, b) => encodeMove(at(a), at(b));
const sorted = (a) => [...a].sort((x, y) => x - y);

export default [
  { step: 0, name: 'the starting position: the khun faces the enemy met, the bia stand on the third rank; White plays first',
    state: {}, move: mv('e3', 'e4'),
    expect: { pieces: { [at('e3')]: 0, [at('e4')]: code(BIA, 0), [at('e1')]: code(KHUN, 0), [at('d1')]: code(MET, 0), [at('d8')]: code(KHUN, 1), [at('e8')]: code(MET, 1) }, state: { currentPlayer: 1 } } },

  { step: 1, name: 'the khon steps one square diagonally or one straight ahead, not sideways or back (the khun in the corner has three steps)',
    state: { board: board({ a1: [KHUN, 0], d4: [KHON, 0], h8: [KHUN, 1] }) }, move: mv('d4', 'd5'),
    expect: { legalMoves: sorted([mv('a1', 'a2'), mv('a1', 'b1'), mv('a1', 'b2'), mv('d4', 'c5'), mv('d4', 'e5'), mv('d4', 'c3'), mv('d4', 'e3'), mv('d4', 'd5')]), pieces: { [at('d5')]: code(KHON, 0) } } },
  { step: 1, name: 'the ma moves like a chess knight; the met steps one square diagonally',
    state: { board: board({ a1: [KHUN, 0], d4: [MA, 0], g1: [MET, 0], h8: [KHUN, 1] }) },
    expect: { legalMoves: sorted([mv('a1', 'a2'), mv('a1', 'b1'), mv('a1', 'b2'), mv('d4', 'b3'), mv('d4', 'b5'), mv('d4', 'c2'), mv('d4', 'c6'), mv('d4', 'e2'), mv('d4', 'e6'), mv('d4', 'f3'), mv('d4', 'f5'), mv('g1', 'f2'), mv('g1', 'h2')]) } },

  { step: 2, name: 'a bia steps one square ahead and takes one square diagonally ahead, never straight',
    state: { board: board({ a1: [KHUN, 0], e4: [BIA, 0], e5: [BIA, 1], d5: [BIA, 1], h8: [KHUN, 1] }) }, move: mv('e4', 'd5'),
    expect: { legalMoves: sorted([mv('a1', 'a2'), mv('a1', 'b1'), mv('a1', 'b2'), mv('e4', 'd5')]), captured: 1, pieces: { [at('d5')]: code(BIA, 0), [at('e4')]: 0 } } },
  { step: 2, name: 'a bia that reaches its sixth rank becomes a met',
    state: { board: board({ a1: [KHUN, 0], e5: [BIA, 0], h8: [KHUN, 1] }) }, move: mv('e5', 'e6'),
    expect: { pieces: { [at('e6')]: code(MET, 0) }, meta: { promoted: true } } },

  { step: 3, name: 'checkmate: the ruea attacks the khun on h8, which cannot step away (g8 is attacked, g7 and h7 are its own bia)',
    state: { board: board({ a1: [RUEA, 0], e1: [KHUN, 0], h8: [KHUN, 1], g7: [BIA, 1], h7: [BIA, 1] }) }, move: mv('a1', 'a8'),
    expect: { gameOver: true, winner: 0, meta: { check: true } } },

  { step: 4, name: 'a player who is not in check but has no legal move: the game is a draw',
    state: { board: board({ a6: [KHUN, 0], c1: [RUEA, 0], a8: [KHUN, 1] }) }, move: mv('c1', 'b1'),
    expect: { gameOver: true, winner: 'draw' } },
  { step: 4, name: `${QUIET_LIMIT} moves without a capture or a bia move: a draw (a rule of this app)`,
    state: { board: board({ e1: [KHUN, 0], e8: [KHUN, 1] }), quiet: QUIET_LIMIT - 1 }, move: mv('e1', 'e2'),
    expect: { gameOver: true, winner: 'draw' } },
];
