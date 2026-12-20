// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points are named in half squares: a13 top left corner, k1 bottom right corner;
// the letter is the column a..k, the number the row 13..1 from the top. Corners are on the odd-lettered columns of the
// odd-numbered rows (a, c, e ... 13, 11, 9 ...), centres of squares on the others (b, d, f ... 12, 10, 8 ...).
import layout from './layout.js';
import { encodeMove, code, SOLDIER, PRINCE, KING, QUIET_LIMIT } from './logic.js';
import { POINTS } from './layout.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown point ${label}`);
  return i;
};
// board({ e7: [SOLDIER, 0], ... })
const board = (spec) => {
  const b = Array(POINTS).fill(0);
  for (const [label, [kind, player]] of Object.entries(spec)) b[at(label)] = code(kind, player);
  return b;
};
const mv = (a, b) => encodeMove(at(a), at(b));
const sorted = (a) => [...a].sort((x, y) => x - y);

export default [
  { step: 0, name: 'the starting position: soldiers on the five rows nearest to you, the prince and the king beyond them; a soldier steps forward onto a free point',
    state: {}, move: mv('c5', 'd6'),
    expect: { pieces: { [at('c5')]: 0, [at('d6')]: code(SOLDIER, 0) }, state: { currentPlayer: 1 } } },

  { step: 1, name: 'a piece steps one point along any line: sideways, forward, back or diagonally',
    state: { board: board({ e7: [SOLDIER, 0], a13: [SOLDIER, 1] }) }, move: mv('e7', 'e5'),
    expect: { legalMoves: sorted([mv('e7', 'c7'), mv('e7', 'g7'), mv('e7', 'e9'), mv('e7', 'e5'), mv('e7', 'd8'), mv('e7', 'f8'), mv('e7', 'd6'), mv('e7', 'f6')]), pieces: { [at('e5')]: code(SOLDIER, 0) } } },

  { step: 2, name: 'a jump over an enemy piece next to you onto the empty point behind it takes that piece',
    state: { board: board({ e7: [SOLDIER, 0], e9: [SOLDIER, 1], a13: [SOLDIER, 1] }) }, move: mv('e7', 'e11'),
    expect: { captured: 1, pieces: { [at('e7')]: 0, [at('e9')]: 0, [at('e11')]: code(SOLDIER, 0) } } },
  { step: 2, name: 'if you can take, you must: the quiet step of the other soldier is not allowed',
    state: { board: board({ e7: [SOLDIER, 0], e9: [SOLDIER, 1], k1: [SOLDIER, 0], a13: [SOLDIER, 1] }) },
    expect: { legalMoves: [mv('e7', 'e11')] } },

  { step: 3, name: 'after a jump the same piece must jump on if it can, and may turn: first jump e7 over e9 to e11',
    state: { board: board({ e7: [SOLDIER, 0], e9: [SOLDIER, 1], f12: [SOLDIER, 1] }) }, move: mv('e7', 'e11'),
    expect: { captured: 1, state: { chainFrom: at('e11'), currentPlayer: 0 } } },
  { step: 3, name: 'the second jump goes diagonally over f12 to g13, and then the turn passes',
    state: { board: board({ e11: [SOLDIER, 0], f12: [SOLDIER, 1], k1: [SOLDIER, 1] }), chainFrom: at('e11') }, move: mv('e11', 'g13'),
    expect: { legalMoves: [mv('e11', 'g13')], captured: 1, pieces: { [at('g13')]: code(SOLDIER, 0), [at('f12')]: 0 }, state: { chainFrom: -1, currentPlayer: 1 } } },

  { step: 4, name: 'a prince cannot take a king (and a soldier cannot take a prince): the prince can only step',
    state: { board: board({ e7: [PRINCE, 0], e9: [KING, 1] }) },
    expect: { legalMoves: sorted([mv('e7', 'c7'), mv('e7', 'g7'), mv('e7', 'e5'), mv('e7', 'd8'), mv('e7', 'f8'), mv('e7', 'd6'), mv('e7', 'f6')]) } },
  { step: 4, name: 'a king takes anything: here the prince',
    state: { board: board({ e9: [KING, 1], e7: [PRINCE, 0], k1: [SOLDIER, 0] }), currentPlayer: 1 }, move: mv('e9', 'e5'),
    expect: { legalMoves: [mv('e9', 'e5')], captured: 1, pieces: { [at('e7')]: 0, [at('e5')]: code(KING, 1) } } },

  { step: 5, name: 'taking the last enemy piece wins',
    state: { board: board({ e7: [SOLDIER, 0], e9: [SOLDIER, 1] }) }, move: mv('e7', 'e11'),
    expect: { gameOver: true, winner: 0 } },

  { step: 6, name: `${QUIET_LIMIT} moves in a row without a capture: a draw`,
    state: { board: board({ e7: [KING, 0], a13: [KING, 1] }), quiet: QUIET_LIMIT - 1 }, move: mv('e7', 'e5'),
    expect: { gameOver: true, winner: 'draw' } },
];
