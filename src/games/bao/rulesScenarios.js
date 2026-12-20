// Worked examples of the rules text (rulesSteps in i18n.js). Index `step` refers to rulesSteps. Run by contract.test.js.
// Pits 0..15 belong to player 0 (outer row 0..7 from left to right, inner row 8..15 from right to left), 16..31 to player 1.
// Pit 8 is the right kichwa, pit 15 the left kichwa, pit 11 the nyumba. Pit 10 faces pit 29, pit 12 faces pit 27, pit 9 faces pit 30.
import { QUIET_LIMIT, initialState, CCW, SAFARI } from './logic.js';

const zeros = (changes) => Array.from({ length: 32 }, (_, i) => changes[i] ?? 0);
const start = initialState().pits;
const withStart = (changes) => start.map((v, i) => changes[i] ?? v);
const off = { ny: [0, 1] }; // the nyumba of player 0 has lost its powers (it has been sown)

export default [
  { step: 0, name: 'the board starts with 6 seeds in the nyumba and 2 in each of the two pits to its right; 22 seeds are in hand; no pit faces a seed yet',
    state: {}, expect: { legalMoves: [9, 10, 11] } },

  { step: 1, name: 'a seed from the hand goes into a non-empty pit of the inner row; it does not face a seed, so the seeds of the pit are sown',
    state: {}, move: 10,
    expect: { pits: { 10: 3 }, state: { st: 1, pk: 10, hand: [21, 22], currentPlayer: 0 } } },
  { step: 1, name: 'the player chooses the direction; the seeds go one by one into the next pits and the turn ends in an empty pit',
    state: { pits: withStart({ 10: 3 }), hand: [21, 22], st: 1, pk: 10, md: 0, nm: 1, am: 3 }, move: CCW,
    expect: { pits: { 10: 0, 11: 7, 12: 1, 13: 1 }, currentPlayer: 1 } },

  { step: 2, name: 'a seed put in a pit that faces a seed captures: if the pit is not in a kimbi, you choose the kichwa where the captured seeds are sown from',
    state: { pits: zeros({ 10: 2, 29: 3, 25: 2 }), hand: [5, 5] }, move: 10,
    expect: { pits: { 10: 3, 29: 3 }, state: { st: 2, pk: 10, hand: [4, 5], currentPlayer: 0 } } },
  { step: 2, name: 'the captured seeds are sown from the right kichwa (counter-clockwise), the first one into the kichwa; the last one falls in a full pit, so the turn goes on',
    state: { pits: zeros({ 10: 3, 29: 3, 25: 2 }), hand: [4, 5], st: 2, pk: 10, md: 1 }, move: CCW,
    expect: { pits: { 8: 1, 9: 1, 10: 0, 11: 1, 12: 1, 13: 1, 14: 1, 29: 0 }, captured: 3, state: { currentPlayer: 1 } } },
  { step: 2, name: 'a capture in a kimbi (here pit 9, facing pit 30) is sown from the nearest kichwa without a choice',
    state: { pits: zeros({ 9: 1, 30: 2, 25: 2 }), hand: [5, 5] }, move: 9,
    expect: { pits: { 8: 1, 9: 0, 10: 1, 11: 1, 12: 1, 30: 0 }, captured: 2, state: { currentPlayer: 1 } } },

  { step: 3, name: 'in a sowing without a capture, a last seed in a full pit lifts the pit and sows on; the turn ends in an empty pit',
    state: { pits: zeros({ 9: 3, 12: 1, 25: 2 }), hand: [3, 3], st: 1, pk: 9, md: 0, nm: 1, am: 3 }, move: CCW,
    expect: { pits: { 9: 0, 10: 1, 11: 1, 12: 0, 13: 1, 14: 1 }, captured: 0, state: { currentPlayer: 1 } } },

  { step: 4, name: 'taxing the nyumba: when the turn starts from the nyumba, only two of its seeds are sown',
    state: { pits: zeros({ 11: 7, 25: 2 }), hand: [3, 3], st: 1, pk: 11, md: 0, nm: 1, am: 3 }, move: CCW,
    expect: { pits: { 11: 5, 12: 1, 13: 1 }, state: { ny: [1, 1], currentPlayer: 1 } } },
  { step: 4, name: 'safari: a capturing sowing ends in the nyumba, the player sows its seeds on and the nyumba loses its powers',
    state: { pits: zeros({ 11: 3, 25: 2 }), hand: [0, 0], st: 3, at: 11, dr: 1, md: 1 }, move: SAFARI,
    expect: { pits: { 11: 0, 12: 1, 13: 1, 14: 1 }, state: { ny: [0, 1], currentPlayer: 1 } } },

  { step: 5, name: 'with the hand empty, a sowing that ends in a pit facing seeds captures, and you must capture if you can: only pit 10 counter-clockwise does here',
    state: { pits: zeros({ 10: 2, 12: 1, 27: 4, 25: 2 }), hand: [0, 0], ...off }, move: 10,
    expect: { pits: { 8: 1, 9: 1, 10: 1, 11: 0, 12: 3, 13: 1, 27: 0 }, captured: 4, state: { currentPlayer: 1 } } },
  { step: 5, name: 'if no first sowing can capture, the turn starts from a pit of the inner row, not from pit 2 of the outer row',
    state: { pits: zeros({ 2: 3, 9: 2, 28: 1, 20: 2 }), hand: [0, 0] },
    expect: { legalMoves: [9] } },

  { step: 6, name: 'a player without seeds in the inner row has lost',
    state: { pits: zeros({ 10: 2, 12: 1, 27: 4, 20: 2 }), hand: [0, 0], ...off }, move: 10,
    expect: { gameOver: true, winner: 0 } },

  { step: 7, name: `${QUIET_LIMIT} moves without a capture: a draw (a rule of this app)`,
    state: { pits: zeros({ 2: 2, 26: 1, 20: 2 }), hand: [0, 0], st: 1, pk: 2, md: 0, nm: 0, am: 3, quiet: QUIET_LIMIT - 1 }, move: CCW,
    expect: { gameOver: true, winner: 'draw' } },
];
