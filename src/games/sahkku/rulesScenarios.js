// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the rules dialog
// (rulesVisuals.js). A position is written by the square names of the board (a1 bottom left, o3 top right): `pos('e1', 'g1/s')` has
// an awake Light soldier on e1 and a sleeping Dark one on g1. Light's home row is row 1, Dark's row 3, the castle is h2.
import { COLS, CASTLE } from './layout.js';
import { THROW, RETHROW, encodeStep, initialState } from './logic.js';

const LETTERS = 'abcdefghijklmno';
const sq = (name) => (3 - Number(name[1])) * COLS + LETTERS.indexOf(name[0]);
const put = (s, who, text = '') => {
  text.split(' ').filter(Boolean).forEach((tok) => {
    const [name, flag] = tok.split('/');
    s.b[sq(name)] = who + (flag === 's' ? 2 : 0);
  });
};
/** Soldiers by name (/s: asleep); `pend` lists the dice still to play, one slot per value 1 2 3 4; `king`: [square name, owner]. */
const pos = (light, dark, pend = [0, 0, 0, 0], king = ['h2', 0]) => {
  const s = { ...initialState(), b: Array(45).fill(0), pend, owe: 0, dice: [0, 0, 0], king: sq(king[0]), kown: king[1] };
  put(s, 1, light); put(s, 2, dark);
  return s;
};
const step = (a, b) => encodeStep(sq(a), sq(b));
const X = [1, 0, 0, 0], II = [0, 1, 0, 0], III = [0, 0, 1, 0];
void CASTLE;

export default [
  { step: 0, name: 'at the start the thirty soldiers sleep on the two home rows, the king stands on the castle, and the first thing to do is a throw of the dice',
    state: {}, expect: { legalMoves: [THROW, THROW + 1, THROW + 2, THROW + 3] } },

  { step: 1, name: 'a die with an X counts 1: the three dice are thrown one after the other and kept to be played',
    state: {}, move: THROW,
    expect: { state: { pend: [1, 0, 0, 0], owe: 2, dice: [1, 0, 0] }, meta: { thrown: 1 } } },

  { step: 1, name: 'three X: use them, or throw all three dice again',
    state: { ...pos('e1', 'a3/s', [3, 0, 0, 0]), again: 1, xs: 3, dice: [1, 1, 1] }, move: RETHROW,
    expect: { state: { pend: [0, 0, 0, 0], owe: 3, again: 0, currentPlayer: 0 } } },

  { step: 2, name: 'an X wakes the front soldier of the sleeping ones, which goes one line forward as it wakes: from o1 to o2',
    state: { ...pos('', '', X), b: initialState().b }, move: step('o1', 'o2'),
    expect: { legalMoves: [step('o1', 'o2')], pieces: { [sq('o1')]: 0, [sq('o2')]: 1 } } },
  { step: 2, name: 'only awake soldiers move: with a II the awake soldier on e1 goes to g1',
    state: pos('e1', 'a3/s', II), move: step('e1', 'g1'),
    expect: { pieces: { [sq('e1')]: 0, [sq('g1')]: 1 } } },

  { step: 3, name: 'at the end of the home row the road turns into the middle row, to the left: from o1 a die of 1 goes to o2',
    state: pos('o1', 'a3/s', X), move: step('o1', 'o2'),
    expect: { pieces: { [sq('o2')]: 1 } } },
  { step: 3, name: 'a soldier never jumps over or lands on a soldier of its own: with a III the soldier on e1 has no move past f1',
    state: pos('e1 f1', 'a3/s', III), expect: { legalMoves: [step('f1', 'i1')] } },
  { step: 3, name: 'at the end of the enemy home row the soldier goes round again: from o3 a die of 1 goes to o2',
    state: pos('o3', 'a1/s', X), move: step('o3', 'o2'),
    expect: { pieces: { [sq('o2')]: 1 } } },

  { step: 4, name: 'a soldier that lands on an enemy soldier, awake or asleep, takes it',
    state: pos('e1', 'g1/s', II), move: step('e1', 'g1'),
    expect: { captured: 1, pieces: { [sq('g1')]: 1 } } },

  { step: 5, name: 'a soldier that lands on the king\'s line wins him and pushes him one line ahead: he stands on g2 and is Light\'s',
    state: pos('k2', 'a3/s', III), move: step('k2', 'h2'),
    expect: { pieces: { [sq('h2')]: 1, [sq('g2')]: 20 }, state: { kown: 1 }, meta: { recruited: true } } },
  { step: 5, name: 'if an enemy soldier stands on the line ahead the king rams it',
    state: pos('k2', 'g2 a3/s', III), move: step('k2', 'h2'),
    expect: { captured: 1, pieces: { [sq('g2')]: 20 } } },

  { step: 6, name: 'taking the last enemy soldier wins the game',
    state: pos('g2', 'e2', II), move: step('g2', 'e2'),
    expect: { state: { gameOver: true, winner: 0 }, captured: 1 } },
];
