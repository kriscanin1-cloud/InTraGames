// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Points: a2 the left end, b3 b2 b1 / c3 c2 c1 / d3 d2 d1 the columns, e2 the right end.
import layout from './layout.js';
import { encodeMove, POINTS } from './logic.js';

const at = (label) => {
  const i = layout.nodes.findIndex((n) => n.label === label);
  if (i < 0) throw new Error(`unknown point ${label}`);
  return i;
};
const board = (hounds, hare) => {
  const b = Array(POINTS).fill(0);
  for (const l of hounds.split(' ')) b[at(l)] = 1;
  b[at(hare)] = 2;
  return b;
};
const mv = (a, b) => encodeMove(at(a), at(b));
const sorted = (a) => [...a].sort((x, y) => x - y);

export default [
  { step: 0, name: 'the start: hounds on a2, b3 and b1, the hare on c2; the hounds move first',
    state: {}, expect: { legalMoves: sorted([mv('a2', 'b2'), mv('b3', 'b2'), mv('b3', 'c3'), mv('b1', 'b2'), mv('b1', 'c1')]) } },

  { step: 1, name: 'a hound goes forward along a line; it may not go back',
    state: { board: board('b2 c3 c1', 'd2'), plies: 6 }, move: mv('b2', 'c2'),
    expect: { pieces: { [at('b2')]: 0, [at('c2')]: 1 }, state: { currentPlayer: 1, sideways: 0 } } },
  { step: 1, name: 'the hare may step in any direction, back and sideways too',
    state: { board: board('b3 b1 d3', 'c2'), currentPlayer: 1, plies: 7 },
    expect: { legalMoves: sorted([mv('c2', 'b2'), mv('c2', 'c3'), mv('c2', 'c1'), mv('c2', 'd2'), mv('c2', 'd1')]) } },

  { step: 2, name: 'the hare at the right end has no free point once the third hound arrives: the hounds win',
    state: { board: board('d3 d1 c2', 'e2'), plies: 20 }, move: mv('c2', 'd2'),
    expect: { state: { gameOver: true, winner: 0 } } },

  { step: 3, name: 'the hare slips to c2, level with the hound on c3: no hound is behind it any more, so it has won',
    state: { board: board('c3 d3 d1', 'd2'), currentPlayer: 1, plies: 21 }, move: mv('d2', 'c2'),
    expect: { state: { gameOver: true, winner: 1 } } },

  { step: 4, name: 'the tenth sideways move of the hounds in a row gives the game to the hare',
    state: { board: board('c3 c2 d1', 'd3'), plies: 30, sideways: 9 }, move: mv('d1', 'd2'),
    expect: { state: { gameOver: true, winner: 1 } } },
];
