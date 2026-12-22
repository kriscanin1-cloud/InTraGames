// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the rules dialog
// (rulesVisuals.js). A position is written by the square names of the board (a1 bottom left, i4 top right): `pos('i3', 'a4*2')` has
// one awake Light piece on i3 and an awake Dark stack of two on a4. A suffix /9 means asleep, *3 a stack of three, /1 and /2 that the
// piece has gone round the middle rows (1) or been in the enemy home row (2).
import { COLS } from './layout.js';
import { THROW, encodeStep, SKIP, initialState } from './logic.js';

const LETTERS = 'abcdefghi';
const sq = (name) => (4 - Number(name[1])) * COLS + LETTERS.indexOf(name[0]);
const put = (s, who, text = '') => {
  text.split(' ').filter(Boolean).forEach((tok) => {
    const [head, lvl = '0'] = tok.split('/');
    const [name, count = '1'] = head.split('*');
    s.cnt[sq(name)] = Number(count); s.who[sq(name)] = who; s.lvl[sq(name)] = Number(lvl);
  });
};
/** Awake pieces by name; `pend` lists the throws still to be played, one slot per value 1 2 3 4 6. */
const pos = (light, dark, pend = [0, 0, 0, 0, 0]) => {
  const s = { ...initialState(), cnt: Array(36).fill(0), who: Array(36).fill(0), lvl: Array(36).fill(0), pend, owe: 0 };
  put(s, 1, light); put(s, 2, dark);
  return s;
};
const step = (a, b) => encodeStep(sq(a), sq(b));
const ONE = [1, 0, 0, 0, 0], TWO = [0, 1, 0, 0, 0], THREE = [0, 0, 1, 0, 0];
const ROW4 = [...LETTERS].map((c) => `${c}4/9`).join(' '); // the sleeping Dark pieces of the start

export default [
  { step: 0, name: 'at the start every piece sleeps on its home row, nine each, and the first thing to do is a throw',
    state: {}, expect: { legalMoves: [THROW, THROW + 1, THROW + 2, THROW + 3, THROW + 4] } },

  { step: 1, name: 'no white side at all counts 6, and gives another throw',
    state: {}, move: THROW,
    expect: { state: { pend: [0, 0, 0, 0, 1], owe: 1, currentPlayer: 0 }, meta: { thrown: 6, extraTurn: true } } },
  { step: 1, name: 'two white sides count 2 and end the throwing: the throw is then used for a move',
    state: { ...pos('e2', 'a4'), owe: 1 }, move: THROW + 2,
    expect: { state: { pend: [0, 1, 0, 0, 0], owe: 0, currentPlayer: 0 }, meta: { thrown: 2 } } },

  { step: 2, name: 'a throw of 1 wakes the sleeping piece at the front of the row: it steps one square',
    state: { pend: ONE, owe: 0 }, move: step('i1', 'i2'),
    expect: { pieces: { [sq('i1')]: 0, [sq('i2')]: 1 }, state: { currentPlayer: 1 } } },
  { step: 2, name: 'a throw of 2 cannot wake a piece: while every piece sleeps there is no move',
    state: { pend: TWO, owe: 0 }, expect: { legalMoves: [] } },
  { step: 2, name: 'an awake piece moves exactly the throw: with a 3 the piece on e2 goes to b2',
    state: pos('e2', 'a4', THREE), move: step('e2', 'b2'),
    expect: { pieces: { [sq('e2')]: 0, [sq('b2')]: 1 } } },

  { step: 3, name: 'at the end of the third row a 1 either goes into the enemy home row, taking a sleeping piece there, or back into the second row',
    state: pos('i3', ROW4, ONE), move: step('i3', 'i4'),
    expect: { captured: 1, legalMoves: [step('i3', 'i2'), step('i3', 'i4')].sort((a, b) => a - b), pieces: { [sq('i4')]: 1 } } },
  { step: 3, name: 'a piece in the enemy home row stays put while your own home row still has a piece',
    state: pos('c4/2 d1', 'a3', ONE), expect: { legalMoves: [step('d1', 'e1')] } },
  { step: 3, name: 'with only one stack left at home and no 1 to divide it, the piece in the enemy home row may go on',
    state: pos('c4/2 d1*2', 'a3', TWO), expect: { legalMoves: [step('c4', 'a4'), step('d1', 'f1')].sort((a, b) => a - b) } },

  { step: 4, name: 'a piece that lands on an enemy piece takes it off the board',
    state: pos('e2', 'c2*2', TWO), move: step('e2', 'c2'),
    expect: { captured: 2, pieces: { [sq('e2')]: 0, [sq('c2')]: 1 } } },
  { step: 4, name: 'a piece that lands on one of its own makes a stack',
    state: pos('e2 c2', 'a4', TWO), move: step('e2', 'c2'),
    expect: { pieces: { [sq('c2')]: 1 }, meta: { stacked: true } } },
  { step: 4, name: 'a stack of three that goes round the middle rows again is reduced to a single piece',
    state: pos('i3*3', 'e3', TWO), move: step('i3', 'h2'),
    expect: { pieces: { [sq('h2')]: 1 }, meta: { reduced: 2 } } },
  { step: 4, name: 'when every move would reduce the stack the player may pass instead',
    state: pos('i3*3', 'e3', TWO), expect: { legalMoves: [step('i3', 'h2'), SKIP].sort((a, b) => a - b) } },

  { step: 5, name: 'taking the last enemy piece wins the game',
    state: pos('e2', 'c2', TWO), move: step('e2', 'c2'),
    expect: { state: { gameOver: true, winner: 0 }, captured: 1 } },
];
